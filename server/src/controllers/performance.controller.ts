import { Request, Response } from "express";
import { db } from "../config/db";
import { ApiResponse, PerformanceEntry, UserStats } from "../types";
import { asyncHandler } from "../middleware/error.middleware";

// GET /api/performance/history - Get performance history (FR17)
export const getHistory = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { startDate, endDate, limit } = req.query;

  // Get all conversations and their analyses
  const conversations = db.conversations.filter(
    (c) => c.userId === userId && c.endedAt
  );

  const performanceHistory: PerformanceEntry[] = conversations.map((conv) => {
    // Find analysis for this conversation
    const analysis = db.speechAnalyses.find(
      (a) => a.conversationId === conv.id
    );

    const entry: PerformanceEntry = {
      id: db.generateId("perf"),
      userId,
      date: conv.startedAt,
      conversationId: conv.id,
      duration: conv.duration ? Math.floor(conv.duration / 60) : 0, // convert seconds to minutes
      pronunciationScore: analysis?.pronunciation.score || 0,
      fluencyScore: analysis?.fluency.score || 0,
      grammarScore: analysis?.grammar.score || 0,
      vocabularyScore: 0, // Would be calculated from analysis in real implementation
      overallScore: analysis
        ? (analysis.pronunciation.score +
            analysis.fluency.score +
            analysis.grammar.score) /
          3
        : 0,
      practiceMode: conv.practiceMode,
      createdAt: conv.startedAt,
    };

    return entry;
  });

  // Filter by date range if provided
  let filteredHistory = performanceHistory;
  if (startDate) {
    filteredHistory = filteredHistory.filter(
      (e) => new Date(e.date) >= new Date(startDate as string)
    );
  }
  if (endDate) {
    filteredHistory = filteredHistory.filter(
      (e) => new Date(e.date) <= new Date(endDate as string)
    );
  }

  // Sort by date descending
  filteredHistory.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  // Apply limit if provided
  if (limit) {
    filteredHistory = filteredHistory.slice(0, parseInt(limit as string));
  }

  const response: ApiResponse<PerformanceEntry[]> = {
    success: true,
    data: filteredHistory,
  };

  res.json(response);
});

// GET /api/performance/stats - Get performance statistics (FR17)
export const getStats = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;

  // Calculate statistics
  const conversations = db.conversations.filter(
    (c) => c.userId === userId && c.endedAt
  );
  const analyses = db.speechAnalyses.filter((a) => a.userId === userId);
  const vocabulary = db.vocabulary.filter((v) => v.userId === userId);
  const testSubmissions = db.testSubmissions.filter(
    (t) => t.userId === userId && t.submittedAt
  );

  const totalDuration = conversations.reduce(
    (sum, c) => sum + (c.duration || 0),
    0
  );

  let averageScore = 0;
  if (analyses.length > 0) {
    const totalScore = analyses.reduce((sum, a) => {
      return (
        sum + (a.pronunciation.score + a.fluency.score + a.grammar.score) / 3
      );
    }, 0);
    averageScore = totalScore / analyses.length;
  }

  // Calculate streak
  const conversationDates = new Set(
    conversations.map((c) => {
      const date = new Date(c.startedAt);
      date.setHours(0, 0, 0, 0);
      return date.getTime();
    })
  );

  let currentStreak = 0;
  let longestStreak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const checkDate = new Date(today);
  while (conversationDates.has(checkDate.getTime())) {
    currentStreak++;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  // Calculate longest streak
  const sortedDates = Array.from(conversationDates).sort((a, b) => b - a);
  let tempStreak = 0;
  for (let i = 0; i < sortedDates.length; i++) {
    if (i === 0 || sortedDates[i] === sortedDates[i - 1] - 86400000) {
      tempStreak++;
      longestStreak = Math.max(longestStreak, tempStreak);
    } else {
      tempStreak = 1;
    }
  }

  const stats: UserStats = {
    totalConversations: conversations.length,
    totalDuration: Math.floor(totalDuration / 60), // convert to minutes
    averageScore: Math.round(averageScore),
    streak: currentStreak,
    longestStreak,
    vocabularyCount: vocabulary.length,
    testsCompleted: testSubmissions.length,
  };

  const response: ApiResponse<UserStats> = {
    success: true,
    data: stats,
  };

  res.json(response);
});
