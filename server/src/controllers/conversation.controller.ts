import { Request, Response } from "express";
import { db } from "../config/db";
import {
  ApiResponse,
  ConversationSession,
  ConversationMode,
  PracticeMode,
} from "../types";
import { ApiError, asyncHandler } from "../middleware/error.middleware";

// POST /api/conversation/start - Start conversation session (FR4)
export const startConversation = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.userId; // Required, no guests
    const { practiceMode, mode = "free" } = req.body;

    if (!userId) {
      throw new ApiError(401, "Authentication required");
    }

    const conversation: ConversationSession = {
      id: db.generateId("conv"),
      userId: userId,
      practiceMode: practiceMode as PracticeMode,
      mode: mode as ConversationMode,
      startedAt: new Date().toISOString(),
      messages: [],
    };

    db.conversations.push(conversation);

    // Add initial AI greeting (FR21)
    const greetingMessage = {
      id: db.generateId("msg"),
      role: "ai" as const,
      content: "How are you? I'm excited to practice English with you today!",
      timestamp: new Date().toISOString(),
    };
    conversation.messages.push(greetingMessage);

    const response: ApiResponse<ConversationSession> = {
      success: true,
      data: conversation,
      message: "Conversation started",
    };

    res.status(201).json(response);
  }
);

// POST /api/conversation/:id/end - End conversation session (FR4)
export const endConversation = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.params;

    const conversation = db.conversations.find((c) => c.id === id);
    if (!conversation) {
      throw new ApiError(404, "Conversation not found");
    }

    // End conversation
    conversation.endedAt = new Date().toISOString();
    const duration = Math.floor(
      (new Date(conversation.endedAt).getTime() -
        new Date(conversation.startedAt).getTime()) /
        1000
    );
    conversation.duration = duration;

    // Mock recording URL (in real app, would save actual recording)
    conversation.recordingUrl = `https://mock-storage.com/recordings/${id}.mp3`;

    const response: ApiResponse<ConversationSession> = {
      success: true,
      data: conversation,
      message: "Conversation ended",
    };

    res.json(response);
  }
);

// PUT /api/conversation/:id/mode - Switch conversation mode (FR18)
export const switchMode = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { mode } = req.body;

  const conversation = db.conversations.find((c) => c.id === id);
  if (!conversation) {
    throw new ApiError(404, "Conversation not found");
  }

  if (conversation.endedAt) {
    throw new ApiError(400, "Cannot switch mode of ended conversation");
  }

  conversation.mode = mode as ConversationMode;

  const response: ApiResponse<ConversationSession> = {
    success: true,
    data: conversation,
    message: `Switched to ${mode} conversation mode`,
  };

  res.json(response);
});

// GET /api/conversation/:id - Get conversation details (FR7)
export const getConversation = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.params;

    const conversation = db.conversations.find((c) => c.id === id);
    if (!conversation) {
      throw new ApiError(404, "Conversation not found");
    }

    const response: ApiResponse<ConversationSession> = {
      success: true,
      data: conversation,
    };

    res.json(response);
  }
);

// GET /api/conversation/history - Get conversation history (FR7)
export const getHistory = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId;

  if (!userId) {
    throw new ApiError(401, "Authentication required");
  }

  const conversations = db.conversations
    .filter((c) => c.userId === userId)
    .sort(
      (a, b) =>
        new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
    );

  const response: ApiResponse<ConversationSession[]> = {
    success: true,
    data: conversations,
  };

  res.json(response);
});

// GET /api/conversation/:id/recording - Get audio recording URL (FR7)
export const getRecording = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.params;

    const conversation = db.conversations.find((c) => c.id === id);
    if (!conversation) {
      throw new ApiError(404, "Conversation not found");
    }

    if (!conversation.recordingUrl) {
      throw new ApiError(404, "Recording not available");
    }

    const response: ApiResponse<{ recordingUrl: string }> = {
      success: true,
      data: {
        recordingUrl: conversation.recordingUrl,
      },
    };

    res.json(response);
  }
);

// GET /api/conversation/examples/questions - Get example questions (FR22)
export const getExampleQuestions = asyncHandler(
  async (req: Request, res: Response) => {
    // level could be used to filter questions by difficulty in a real implementation
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { practiceMode, level } = req.query;

    // Example questions for different modes and levels
    const exampleQuestions: Record<string, string[]> = {
      "daily-conversation": [
        "What did you do today?",
        "Tell me about your hobbies",
        "What's your favorite food?",
        "Describe your perfect weekend",
      ],
      "job-interview": [
        "Tell me about yourself",
        "What are your strengths and weaknesses?",
        "Why do you want this job?",
        "Where do you see yourself in 5 years?",
      ],
      "academic-instructor": [
        "Explain a concept you recently learned",
        "Describe your research interests",
        "What challenges do you face in your studies?",
        "Present your opinion on this topic",
      ],
    };

    const questions = practiceMode
      ? exampleQuestions[practiceMode as string] ||
        exampleQuestions["daily-conversation"]
      : Object.values(exampleQuestions).flat().slice(0, 4);

    const response: ApiResponse<string[]> = {
      success: true,
      data: questions,
    };

    res.json(response);
  }
);
