import { Request, Response } from 'express';
import { db } from '../config/db';
import { ApiResponse, UserProfile, Milestone } from '../types';
import { ApiError, asyncHandler } from '../middleware/error.middleware';

// GET /api/user/profile - Get user profile (FR1)
export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;

  const user = db.users.find(u => u.id === userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const userProfile: UserProfile = {
    id: user.id,
    name: user.name,
    email: user.email,
    has2FA: user.has2FA,
    createdAt: user.createdAt
  };

  const response: ApiResponse<UserProfile> = {
    success: true,
    data: userProfile
  };

  res.json(response);
});

// PUT /api/user/profile - Update user profile (FR1)
export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { name, email } = req.body;

  const user = db.users.find(u => u.id === userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // Check if email is already taken by another user
  if (email && email !== user.email) {
    const emailExists = db.users.some(u => u.email === email && u.id !== userId);
    if (emailExists) {
      throw new ApiError(400, 'Email already in use');
    }
  }

  // Update user
  if (name) user.name = name;
  if (email) user.email = email;
  user.updatedAt = new Date().toISOString();

  const userProfile: UserProfile = {
    id: user.id,
    name: user.name,
    email: user.email,
    has2FA: user.has2FA,
    createdAt: user.createdAt
  };

  const response: ApiResponse<UserProfile> = {
    success: true,
    data: userProfile,
    message: 'Profile updated successfully'
  };

  res.json(response);
});

// DELETE /api/user/account - Delete user account (FR1)
export const deleteAccount = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;

  const userIndex = db.users.findIndex(u => u.id === userId);
  if (userIndex === -1) {
    throw new ApiError(404, 'User not found');
  }

  // Delete user and all associated data
  db.users.splice(userIndex, 1);
  db.conversations = db.conversations.filter(c => c.userId !== userId);
  db.speechAnalyses = db.speechAnalyses.filter(a => a.userId !== userId);
  db.feedbacks = db.feedbacks.filter(f => f.userId !== userId);
  db.exerciseCompletions = db.exerciseCompletions.filter(e => e.userId !== userId);
  db.testSubmissions = db.testSubmissions.filter(t => t.userId !== userId);
  db.testResults = db.testResults.filter(t => t.userId !== userId);
  db.vocabulary = db.vocabulary.filter(v => v.userId !== userId);
  db.performanceEntries = db.performanceEntries.filter(p => p.userId !== userId);
  db.reports = db.reports.filter(r => r.userId !== userId);
  db.settings = db.settings.filter(s => s.userId !== userId);

  const response: ApiResponse = {
    success: true,
    message: 'Account deleted successfully'
  };

  res.json(response);
});

// GET /api/user/streaks - Get daily speaking streaks (FR7)
export const getStreaks = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;

  // Get user's conversations
  const conversations = db.conversations
    .filter(c => c.userId === userId && c.endedAt)
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

  // Calculate streak
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const conversationDates = new Set(
    conversations.map(c => {
      const date = new Date(c.startedAt);
      date.setHours(0, 0, 0, 0);
      return date.getTime();
    })
  );

  // Calculate current streak
  const checkDate = new Date(today);
  while (conversationDates.has(checkDate.getTime())) {
    currentStreak++;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  // Calculate longest streak
  const sortedDates = Array.from(conversationDates).sort((a, b) => b - a);
  for (let i = 0; i < sortedDates.length; i++) {
    if (i === 0 || sortedDates[i] === sortedDates[i - 1] - 86400000) {
      tempStreak++;
      longestStreak = Math.max(longestStreak, tempStreak);
    } else {
      tempStreak = 1;
    }
  }

  const response: ApiResponse<{ currentStreak: number; longestStreak: number }> = {
    success: true,
    data: {
      currentStreak,
      longestStreak
    }
  };

  res.json(response);
});

// GET /api/user/milestones - Get achievement milestones (FR7)
export const getMilestones = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;

  // Get user's milestones (in real app, these would be calculated based on achievements)
  const userMilestones: Milestone[] = [];

  // Check for milestones
  const conversationCount = db.conversations.filter(c => c.userId === userId).length;
  const vocabularyCount = db.vocabulary.filter(v => v.userId === userId).length;
  const testsCompleted = db.testSubmissions.filter(t => t.userId === userId).length;

  if (conversationCount >= 1) {
    userMilestones.push({
      id: 'milestone-first-conversation',
      name: 'First Conversation',
      description: 'Completed your first conversation',
      icon: '🎉',
      unlockedAt: db.conversations.find(c => c.userId === userId)?.startedAt || new Date().toISOString()
    });
  }

  if (conversationCount >= 10) {
    userMilestones.push({
      id: 'milestone-10-conversations',
      name: 'Conversation Master',
      description: 'Completed 10 conversations',
      icon: '🏆',
      unlockedAt: new Date().toISOString()
    });
  }

  if (vocabularyCount >= 50) {
    userMilestones.push({
      id: 'milestone-50-words',
      name: 'Word Collector',
      description: 'Learned 50 new words',
      icon: '📚',
      unlockedAt: new Date().toISOString()
    });
  }

  if (testsCompleted >= 1) {
    userMilestones.push({
      id: 'milestone-first-test',
      name: 'Test Taker',
      description: 'Completed your first speaking test',
      icon: '✅',
      unlockedAt: db.testSubmissions.find(t => t.userId === userId)?.submittedAt || new Date().toISOString()
    });
  }

  const response: ApiResponse<Milestone[]> = {
    success: true,
    data: userMilestones
  };

  res.json(response);
});




