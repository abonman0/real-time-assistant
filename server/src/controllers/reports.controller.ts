import { Request, Response } from 'express';
import { db } from '../config/db';
import { ApiResponse, ProgressReport } from '../types';
import { ApiError, asyncHandler } from '../middleware/error.middleware';

// Helper function to generate report
const createReport = (
  userId: string,
  type: 'weekly' | 'monthly' | 'custom',
  startDate: Date,
  endDate: Date
): ProgressReport => {
  // Get conversations in date range
  const conversations = db.conversations.filter(c => {
    if (c.userId !== userId || !c.endedAt) return false;
    const convDate = new Date(c.startedAt);
    return convDate >= startDate && convDate <= endDate;
  });

  // Get analyses in date range
  const analyses = db.speechAnalyses.filter(a => {
    if (a.userId !== userId) return false;
    const analysisDate = new Date(a.analyzedAt);
    return analysisDate >= startDate && analysisDate <= endDate;
  });

  // Calculate metrics
  const totalDuration = conversations.reduce((sum, c) => sum + (c.duration || 0), 0);
  
  let averageScore = 0;
  if (analyses.length > 0) {
    const totalScore = analyses.reduce((sum, a) => {
      return sum + (a.pronunciation.score + a.fluency.score + a.grammar.score) / 3;
    }, 0);
    averageScore = totalScore / analyses.length;
  }

  // Calculate improvement (compare to previous period)
  const periodLength = endDate.getTime() - startDate.getTime();
  const prevStartDate = new Date(startDate.getTime() - periodLength);
  const prevEndDate = new Date(startDate.getTime());
  
  const prevAnalyses = db.speechAnalyses.filter(a => {
    if (a.userId !== userId) return false;
    const analysisDate = new Date(a.analyzedAt);
    return analysisDate >= prevStartDate && analysisDate < prevEndDate;
  });

  let improvement = 0;
  if (prevAnalyses.length > 0) {
    const prevAverage = prevAnalyses.reduce((sum, a) => {
      return sum + (a.pronunciation.score + a.fluency.score + a.grammar.score) / 3;
    }, 0) / prevAnalyses.length;
    improvement = averageScore - prevAverage;
  }

  // Performance graph data (daily averages)
  const performanceGraph: Array<{ date: string; score: number }> = [];
  const currentDate = new Date(startDate);
  while (currentDate <= endDate) {
    const dateStr = currentDate.toISOString().split('T')[0];
    const dayAnalyses = analyses.filter(a => 
      new Date(a.analyzedAt).toISOString().split('T')[0] === dateStr
    );
    
    if (dayAnalyses.length > 0) {
      const dayAverage = dayAnalyses.reduce((sum, a) => {
        return sum + (a.pronunciation.score + a.fluency.score + a.grammar.score) / 3;
      }, 0) / dayAnalyses.length;
      performanceGraph.push({ date: dateStr, score: Math.round(dayAverage) });
    }
    
    currentDate.setDate(currentDate.getDate() + 1);
  }

  // Identify strengths and improvements
  const strengths: string[] = [];
  const areasForImprovement: string[] = [];

  if (analyses.length > 0) {
    const avgPronunciation = analyses.reduce((sum, a) => sum + a.pronunciation.score, 0) / analyses.length;
    const avgFluency = analyses.reduce((sum, a) => sum + a.fluency.score, 0) / analyses.length;
    const avgGrammar = analyses.reduce((sum, a) => sum + a.grammar.score, 0) / analyses.length;

    if (avgPronunciation > 80) strengths.push('Excellent pronunciation clarity');
    else if (avgPronunciation < 70) areasForImprovement.push('Work on pronunciation accuracy');

    if (avgFluency > 80) strengths.push('Strong speaking fluency');
    else if (avgFluency < 70) areasForImprovement.push('Practice speaking more fluently with fewer pauses');

    if (avgGrammar > 85) strengths.push('Great grammar accuracy');
    else if (avgGrammar < 75) areasForImprovement.push('Review grammar rules and practice more');
  }

  // Recommendations
  const recommendations: string[] = [];
  if (conversations.length < 3) {
    recommendations.push('Try to practice more frequently for better progress');
  }
  if (areasForImprovement.includes('Work on pronunciation accuracy')) {
    recommendations.push('Complete pronunciation exercises focusing on difficult sounds');
  }
  if (areasForImprovement.includes('Practice speaking more fluently with fewer pauses')) {
    recommendations.push('Practice speaking on familiar topics to build confidence');
  }

  const report: ProgressReport = {
    id: db.generateId('report'),
    userId,
    type,
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    generatedAt: new Date().toISOString(),
    summary: {
      totalSessions: conversations.length,
      totalDuration: Math.floor(totalDuration / 60), // minutes
      averageScore: Math.round(averageScore),
      improvement: Math.round(improvement)
    },
    performanceGraph,
    strengths,
    areasForImprovement,
    recommendations
  };

  return report;
};

// POST /api/reports/generate - Generate progress report (FR23)
export const generateReport = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { type, startDate: customStartDate, endDate: customEndDate } = req.body;

  let startDate: Date;
  let endDate = new Date();

  if (type === 'custom') {
    if (!customStartDate || !customEndDate) {
      throw new ApiError(400, 'Start date and end date required for custom reports');
    }
    startDate = new Date(customStartDate);
    endDate = new Date(customEndDate);
  } else if (type === 'weekly') {
    startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);
  } else if (type === 'monthly') {
    startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 1);
  } else {
    throw new ApiError(400, 'Invalid report type');
  }

  const report = createReport(userId, type, startDate, endDate);
  db.reports.push(report);

  const response: ApiResponse<ProgressReport> = {
    success: true,
    data: report,
    message: 'Report generated successfully'
  };

  res.status(201).json(response);
});

// GET /api/reports/weekly - Get weekly report (FR23, FR24)
export const getWeeklyReport = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;

  // Check if recent weekly report exists
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  
  let report = db.reports.find(r => 
    r.userId === userId && 
    r.type === 'weekly' && 
    new Date(r.generatedAt) > weekAgo
  );

  // If not, generate new one
  if (!report) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);
    report = createReport(userId, 'weekly', startDate, new Date());
    db.reports.push(report);
  }

  const response: ApiResponse<ProgressReport> = {
    success: true,
    data: report
  };

  res.json(response);
});

// GET /api/reports/monthly - Get monthly report (FR23, FR24)
export const getMonthlyReport = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;

  // Check if recent monthly report exists
  const monthAgo = new Date();
  monthAgo.setMonth(monthAgo.getMonth() - 1);
  
  let report = db.reports.find(r => 
    r.userId === userId && 
    r.type === 'monthly' && 
    new Date(r.generatedAt) > monthAgo
  );

  // If not, generate new one
  if (!report) {
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 1);
    report = createReport(userId, 'monthly', startDate, new Date());
    db.reports.push(report);
  }

  const response: ApiResponse<ProgressReport> = {
    success: true,
    data: report
  };

  res.json(response);
});

// GET /api/reports/:id - Get specific report (FR24)
export const getReport = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { id } = req.params;

  const report = db.reports.find(r => r.id === id && r.userId === userId);
  if (!report) {
    throw new ApiError(404, 'Report not found');
  }

  const response: ApiResponse<ProgressReport> = {
    success: true,
    data: report
  };

  res.json(response);
});

// GET /api/reports/history - Get all reports (FR24)
export const getHistory = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { type } = req.query;

  let reports = db.reports
    .filter(r => r.userId === userId)
    .sort((a, b) => new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime());

  if (type) {
    reports = reports.filter(r => r.type === type);
  }

  const response: ApiResponse<ProgressReport[]> = {
    success: true,
    data: reports
  };

  res.json(response);
});




