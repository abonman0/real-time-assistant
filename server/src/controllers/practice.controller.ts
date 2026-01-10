import { Request, Response } from 'express';
import { db } from '../config/db';
import { ApiResponse, PracticeModeInfo, PracticeModule, CEFRLevel } from '../types';
import { ApiError, asyncHandler } from '../middleware/error.middleware';

// GET /api/practice-modes - Get all practice modes (FR3)
export const getAllModes = asyncHandler(async (req: Request, res: Response) => {
  const response: ApiResponse<PracticeModeInfo[]> = {
    success: true,
    data: db.practiceModes
  };

  res.json(response);
});

// GET /api/practice-modes/:level - Get modes by CEFR level (FR8)
export const getModesByLevel = asyncHandler(async (req: Request, res: Response) => {
  const { level } = req.params;
  const validLevels: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

  if (!validLevels.includes(level as CEFRLevel)) {
    throw new ApiError(400, 'Invalid CEFR level. Must be one of: A1, A2, B1, B2, C1, C2');
  }

  const modes = db.practiceModes.filter(mode => 
    mode.levels.includes(level as CEFRLevel)
  );

  const response: ApiResponse<PracticeModeInfo[]> = {
    success: true,
    data: modes
  };

  res.json(response);
});

// GET /api/practice-modules - Get all practice modules
export const getAllModules = asyncHandler(async (req: Request, res: Response) => {
  const { level, topic } = req.query;

  let modules = db.practiceModules;

  if (level) {
    modules = modules.filter(m => m.level === level);
  }

  if (topic) {
    modules = modules.filter(m => m.topic === topic);
  }

  const response: ApiResponse<PracticeModule[]> = {
    success: true,
    data: modules
  };

  res.json(response);
});

// GET /api/practice-modules/:topic - Get specific module by topic
export const getModuleByTopic = asyncHandler(async (req: Request, res: Response) => {
  const { topic } = req.params;

  const module = db.practiceModules.find(m => m.topic === topic);
  if (!module) {
    throw new ApiError(404, 'Practice module not found');
  }

  const response: ApiResponse<PracticeModule> = {
    success: true,
    data: module
  };

  res.json(response);
});




