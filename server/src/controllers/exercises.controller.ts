import { Request, Response } from 'express';
import { db } from '../config/db';
import { ApiResponse, Exercise, ExerciseCompletion } from '../types';
import { ApiError, asyncHandler } from '../middleware/error.middleware';

// GET /api/exercises/suggestions - Get suggested exercises (FR9)
export const getSuggestions = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;

  // Get user's recent analyses to find weaknesses
  const userAnalyses = db.speechAnalyses
    .filter(a => a.userId === userId)
    .sort((a, b) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime())
    .slice(0, 5);

  // Suggest exercises based on weaknesses
  const suggestedExercises: Exercise[] = [];

  if (userAnalyses.length > 0) {
    const avgPronunciation = userAnalyses.reduce((sum, a) => sum + a.pronunciation.score, 0) / userAnalyses.length;
    const avgGrammar = userAnalyses.reduce((sum, a) => sum + a.grammar.score, 0) / userAnalyses.length;

    if (avgPronunciation < 75) {
      suggestedExercises.push(...db.exercises.filter(e => e.type === 'pronunciation'));
    }

    if (avgGrammar < 75) {
      suggestedExercises.push(...db.exercises.filter(e => e.type === 'grammar'));
    }
  }

  // If no specific weaknesses, suggest general exercises
  if (suggestedExercises.length === 0) {
    suggestedExercises.push(...db.exercises.slice(0, 3));
  }

  const response: ApiResponse<Exercise[]> = {
    success: true,
    data: suggestedExercises
  };

  res.json(response);
});

// GET /api/exercises/:id - Get specific exercise (FR9)
export const getExercise = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const exercise = db.exercises.find(e => e.id === id);
  if (!exercise) {
    throw new ApiError(404, 'Exercise not found');
  }

  const response: ApiResponse<Exercise> = {
    success: true,
    data: exercise
  };

  res.json(response);
});

// POST /api/exercises/:id/complete - Mark exercise completed (FR9)
export const completeExercise = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { id } = req.params;
  const { score, feedback } = req.body;

  const exercise = db.exercises.find(e => e.id === id);
  if (!exercise) {
    throw new ApiError(404, 'Exercise not found');
  }

  const completion: ExerciseCompletion = {
    id: db.generateId('completion'),
    userId,
    exerciseId: id,
    completedAt: new Date().toISOString(),
    score,
    feedback
  };

  db.exerciseCompletions.push(completion);

  const response: ApiResponse<ExerciseCompletion> = {
    success: true,
    data: completion,
    message: 'Exercise completed successfully'
  };

  res.status(201).json(response);
});

// GET /api/exercises/history - Get completed exercises (FR9)
export const getHistory = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;

  const completions = db.exerciseCompletions
    .filter(c => c.userId === userId)
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
    .map(completion => {
      const exercise = db.exercises.find(e => e.id === completion.exerciseId);
      return {
        ...completion,
        exercise
      };
    });

  const response: ApiResponse<typeof completions> = {
    success: true,
    data: completions
  };

  res.json(response);
});




