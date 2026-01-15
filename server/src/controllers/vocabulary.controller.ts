import { Request, Response } from 'express';
import { db } from '../config/db';
import { ApiResponse, VocabularyItem } from '../types';
import { ApiError, asyncHandler } from '../middleware/error.middleware';

// POST /api/vocabulary - Save new word (FR13)
export const addWord = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { word, definition, example, learnedInSession } = req.body;

  // Check if word already exists
  const existingWord = db.vocabulary.find(
    v => v.userId === userId && v.word.toLowerCase() === word.toLowerCase()
  );

  if (existingWord) {
    throw new ApiError(400, 'This word is already in your vocabulary');
  }

  const vocabularyItem: VocabularyItem = {
    id: db.generateId('vocab'),
    userId,
    word,
    definition,
    example: example || '',
    learnedInSession,
    createdAt: new Date().toISOString(),
    reviewed: false
  };

  db.vocabulary.push(vocabularyItem);

  const response: ApiResponse<VocabularyItem> = {
    success: true,
    data: vocabularyItem,
    message: 'Word added to vocabulary'
  };

  res.status(201).json(response);
});

// GET /api/vocabulary - Get vocabulary list (FR13)
export const getVocabulary = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { reviewed } = req.query;

  let vocabularyItems = db.vocabulary
    .filter(v => v.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  if (reviewed !== undefined) {
    const isReviewed = reviewed === 'true';
    vocabularyItems = vocabularyItems.filter(v => v.reviewed === isReviewed);
  }

  const response: ApiResponse<VocabularyItem[]> = {
    success: true,
    data: vocabularyItems
  };

  res.json(response);
});

// PUT /api/vocabulary/:id - Update vocabulary item (FR13)
export const updateWord = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { id } = req.params;
  const { word, definition, example, reviewed } = req.body;

  const vocabularyItem = db.vocabulary.find(v => v.id === id && v.userId === userId);
  if (!vocabularyItem) {
    throw new ApiError(404, 'Vocabulary item not found');
  }

  // Update fields
  if (word !== undefined) vocabularyItem.word = word;
  if (definition !== undefined) vocabularyItem.definition = definition;
  if (example !== undefined) vocabularyItem.example = example;
  if (reviewed !== undefined) vocabularyItem.reviewed = reviewed;

  const response: ApiResponse<VocabularyItem> = {
    success: true,
    data: vocabularyItem,
    message: 'Vocabulary item updated'
  };

  res.json(response);
});

// DELETE /api/vocabulary/:id - Delete vocabulary item (FR13)
export const deleteWord = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { id } = req.params;

  const index = db.vocabulary.findIndex(v => v.id === id && v.userId === userId);
  if (index === -1) {
    throw new ApiError(404, 'Vocabulary item not found');
  }

  db.vocabulary.splice(index, 1);

  const response: ApiResponse = {
    success: true,
    message: 'Vocabulary item deleted'
  };

  res.json(response);
});

// GET /api/vocabulary/session/:sessionId - Get words from session (FR13)
export const getWordsFromSession = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { sessionId } = req.params;

  const vocabularyItems = db.vocabulary.filter(
    v => v.userId === userId && v.learnedInSession === sessionId
  );

  const response: ApiResponse<VocabularyItem[]> = {
    success: true,
    data: vocabularyItems
  };

  res.json(response);
});




