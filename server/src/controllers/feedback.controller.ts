import { Request, Response } from 'express';
import { db } from '../config/db';
import { ApiResponse, Feedback } from '../types';
import { ApiError, asyncHandler } from '../middleware/error.middleware';

// POST /api/feedback/generate - Generate AI feedback (FR6, FR14)
export const generateFeedback = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { conversationId, analysisId, type = 'text' } = req.body;

  // Verify conversation and analysis exist
  const conversation = db.conversations.find(c => c.id === conversationId);
  if (!conversation) {
    throw new ApiError(404, 'Conversation not found');
  }

  const analysis = db.speechAnalyses.find(a => a.id === analysisId);
  if (!analysis) {
    throw new ApiError(404, 'Analysis not found');
  }

  // Generate feedback based on analysis
  const strengths: string[] = [];
  const improvements: string[] = [];

  if (analysis.pronunciation.score > 80) {
    strengths.push('Excellent pronunciation clarity');
  } else {
    improvements.push('Focus on difficult sounds like "th" and "r"');
  }

  if (analysis.fluency.score > 80) {
    strengths.push('Good speaking pace and fluency');
  } else {
    improvements.push('Try to reduce filler words and pauses');
  }

  if (analysis.grammar.score > 85) {
    strengths.push('Strong grammar accuracy');
  } else {
    improvements.push('Review verb tenses and article usage');
  }

  const feedback: Feedback = {
    id: db.generateId('feedback'),
    userId,
    conversationId,
    analysisId,
    type: type as 'text' | 'voice',
    content: `Great job on your conversation! Your overall performance shows ${
      strengths.length > improvements.length ? 'strong' : 'developing'
    } English skills. ${strengths.join('. ')}. Areas for improvement: ${improvements.join('. ')}.`,
    strengths,
    improvements,
    createdAt: new Date().toISOString()
  };

  if (type === 'voice') {
    feedback.voiceUrl = `https://mock-storage.com/feedback/${feedback.id}.mp3`;
  }

  db.feedbacks.push(feedback);

  const response: ApiResponse<Feedback> = {
    success: true,
    data: feedback,
    message: 'Feedback generated successfully'
  };

  res.status(201).json(response);
});

// GET /api/feedback/history - Get feedback history (FR6)
export const getFeedbackHistory = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;

  const feedbacks = db.feedbacks
    .filter(f => f.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const response: ApiResponse<Feedback[]> = {
    success: true,
    data: feedbacks
  };

  res.json(response);
});

// GET /api/feedback/:id - Get specific feedback (FR6)
export const getFeedback = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = req.userId!;

  const feedback = db.feedbacks.find(f => f.id === id && f.userId === userId);
  if (!feedback) {
    throw new ApiError(404, 'Feedback not found');
  }

  const response: ApiResponse<Feedback> = {
    success: true,
    data: feedback
  };

  res.json(response);
});

// POST /api/feedback/voice - Generate voice feedback (FR14)
export const generateVoiceFeedback = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { feedbackId } = req.body;

  const feedback = db.feedbacks.find(f => f.id === feedbackId && f.userId === userId);
  if (!feedback) {
    throw new ApiError(404, 'Feedback not found');
  }

  // Generate voice version
  feedback.voiceUrl = `https://mock-storage.com/feedback/${feedback.id}.mp3`;
  feedback.type = 'voice';

  const response: ApiResponse<{ voiceUrl: string }> = {
    success: true,
    data: {
      voiceUrl: feedback.voiceUrl
    },
    message: 'Voice feedback generated successfully'
  };

  res.json(response);
});




