import { Request, Response } from 'express';
import { db } from '../config/db';
import { ApiResponse, SpeakingTest, TestSubmission, TestResult } from '../types';
import { ApiError, asyncHandler } from '../middleware/error.middleware';

// POST /api/tests/start - Start speaking test (FR10)
export const startTest = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { testId } = req.body;

  const test = db.speakingTests.find(t => t.id === testId);
  if (!test) {
    throw new ApiError(404, 'Test not found');
  }

  // Create test submission
  const submission: TestSubmission = {
    id: db.generateId('submission'),
    userId,
    testId,
    startedAt: new Date().toISOString(),
    submittedAt: '',
    responses: []
  };

  db.testSubmissions.push(submission);

  const response: ApiResponse<{ test: SpeakingTest; submissionId: string }> = {
    success: true,
    data: {
      test,
      submissionId: submission.id
    },
    message: 'Test started'
  };

  res.status(201).json(response);
});

// POST /api/tests/:id/submit - Submit test (FR10)
export const submitTest = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { id } = req.params;
  const { responses } = req.body;

  const submission = db.testSubmissions.find(s => s.id === id && s.userId === userId);
  if (!submission) {
    throw new ApiError(404, 'Test submission not found');
  }

  // Update submission
  submission.responses = responses;
  submission.submittedAt = new Date().toISOString();

  // Generate results
  const result: TestResult = {
    id: db.generateId('result'),
    submissionId: submission.id,
    userId,
    testId: submission.testId,
    overallScore: 70 + Math.random() * 25,
    pronunciation: 70 + Math.random() * 25,
    fluency: 70 + Math.random() * 25,
    grammar: 70 + Math.random() * 25,
    vocabulary: 70 + Math.random() * 25,
    detailedFeedback: 'Your speaking test shows good overall performance. Continue practicing pronunciation and fluency. Your grammar is strong, and vocabulary usage is appropriate for the level.',
    generatedAt: new Date().toISOString()
  };

  db.testResults.push(result);

  const response: ApiResponse<TestResult> = {
    success: true,
    data: result,
    message: 'Test submitted successfully'
  };

  res.status(201).json(response);
});

// GET /api/tests/:id/results - Get test results (FR10)
export const getResults = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { id } = req.params;

  // ID could be submission ID or result ID
  let result = db.testResults.find(r => r.id === id && r.userId === userId);
  
  if (!result) {
    result = db.testResults.find(r => r.submissionId === id && r.userId === userId);
  }

  if (!result) {
    throw new ApiError(404, 'Test results not found');
  }

  const response: ApiResponse<TestResult> = {
    success: true,
    data: result
  };

  res.json(response);
});

// GET /api/tests/history - Get test history (FR10)
export const getHistory = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;

  const submissions = db.testSubmissions
    .filter(s => s.userId === userId && s.submittedAt)
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
    .map(submission => {
      const test = db.speakingTests.find(t => t.id === submission.testId);
      const result = db.testResults.find(r => r.submissionId === submission.id);
      return {
        submission,
        test,
        result
      };
    });

  const response: ApiResponse<typeof submissions> = {
    success: true,
    data: submissions
  };

  res.json(response);
});




