// Shared TypeScript types for the Real-Time Speaking Partner API

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// User types (FR1)
export interface User {
  id: string;
  name: string;
  email: string;
  password: string; // Hashed (NFR4)
  has2FA: boolean;
  twoFactorSecret?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  has2FA: boolean;
  createdAt: string;
}

// Guest session (FR2)
// Note: Guest sessions are handled in-memory only, NOT stored in database
export interface GuestSession {
  id: string;
  sessionId: string;
  createdAt: string;
  expiresAt: string;
  chatHistory: ConversationMessage[];
}

// Practice modes (FR3, FR8)
export type CEFRLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type PracticeMode =
  | "daily-conversation"
  | "job-interview"
  | "academic-instructor";

export interface PracticeModeInfo {
  id: string;
  name: string;
  type: PracticeMode;
  description: string;
  levels: CEFRLevel[];
  icon?: string;
}

export interface PracticeModule {
  id: string;
  topic: string;
  title: string;
  description: string;
  level: CEFRLevel;
  duration: number; // minutes
  objectives: string[];
}

// Conversation (FR4, FR7, FR18)
export type ConversationMode = "free" | "guided";

export interface ConversationSession {
  id: string;
  userId: string;
  practiceMode: PracticeMode;
  mode: ConversationMode;
  startedAt: string;
  endedAt?: string;
  duration?: number; // seconds
  messages: ConversationMessage[];
  recordingUrl?: string;
}

export interface ConversationMessage {
  id: string;
  role: "user" | "ai";
  content: string;
  timestamp: string;
  audioUrl?: string;
}

// Speech analysis (FR5)
export interface SpeechAnalysis {
  id: string;
  conversationId: string;
  userId: string;
  audioUrl: string;
  transcript: string;
  pronunciation: PronunciationAnalysis;
  fluency: FluencyAnalysis;
  grammar: GrammarAnalysis;
  analyzedAt: string;
}

export interface PronunciationAnalysis {
  score: number; // 0-100
  mispronounced: Array<{
    word: string;
    expected: string;
    actual: string;
    position: number;
  }>;
  accuracy: number; // 0-1
}

export interface FluencyAnalysis {
  score: number; // 0-100
  wordsPerMinute: number;
  pauseCount: number;
  fillerWords: string[];
}

export interface GrammarAnalysis {
  score: number; // 0-100
  errors: Array<{
    type: string;
    message: string;
    suggestion: string;
    position: number;
  }>;
}

// Feedback (FR6, FR14)
export interface Feedback {
  id: string;
  userId: string;
  conversationId: string;
  analysisId: string;
  type: "text" | "voice";
  content: string;
  voiceUrl?: string;
  strengths: string[];
  improvements: string[];
  createdAt: string;
}

// Exercises (FR9)
export interface Exercise {
  id: string;
  type: "pronunciation" | "grammar" | "vocabulary" | "fluency";
  title: string;
  description: string;
  difficulty: CEFRLevel;
  targetWeakness: string;
  content: Record<string, unknown>; // Exercise-specific content
  estimatedTime: number; // minutes
}

export interface ExerciseCompletion {
  id: string;
  userId: string;
  exerciseId: string;
  completedAt: string;
  score?: number;
  feedback?: string;
}

// Speaking tests (FR10)
export interface SpeakingTest {
  id: string;
  title: string;
  description: string;
  level: CEFRLevel;
  duration: number; // minutes
  questions: TestQuestion[];
}

export interface TestQuestion {
  id: string;
  prompt: string;
  timeLimit: number; // seconds
  expectedLength: number; // words
}

export interface TestSubmission {
  id: string;
  userId: string;
  testId: string;
  startedAt: string;
  submittedAt: string;
  responses: Array<{
    questionId: string;
    audioUrl: string;
    transcript: string;
  }>;
}

export interface TestResult {
  id: string;
  submissionId: string;
  userId: string;
  testId: string;
  overallScore: number; // 0-100
  pronunciation: number;
  fluency: number;
  grammar: number;
  vocabulary: number;
  detailedFeedback: string;
  generatedAt: string;
}

// Vocabulary (FR13)
export interface VocabularyItem {
  id: string;
  userId: string;
  word: string;
  definition: string;
  example: string;
  learnedInSession?: string;
  createdAt: string;
  reviewed: boolean;
}

// Performance (FR17, FR7)
export interface PerformanceHistory {
  userId: string;
  entries: PerformanceEntry[];
}

export interface PerformanceEntry {
  id: string;
  userId: string;
  date: string;
  conversationId?: string;
  testId?: string;
  duration: number; // minutes
  pronunciationScore: number;
  fluencyScore: number;
  grammarScore: number;
  vocabularyScore: number;
  overallScore: number;
  practiceMode?: PracticeMode;
  level?: CEFRLevel;
  createdAt: string;
}

export interface UserStats {
  totalConversations: number;
  totalDuration: number; // minutes
  averageScore: number;
  streak: number; // days
  longestStreak: number;
  vocabularyCount: number;
  testsCompleted: number;
}

export interface Milestone {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt: string;
}

// Reports (FR23, FR24)
export interface ProgressReport {
  id: string;
  userId: string;
  type: "weekly" | "monthly" | "custom";
  startDate: string;
  endDate: string;
  generatedAt: string;
  summary: {
    totalSessions: number;
    totalDuration: number;
    averageScore: number;
    improvement: number; // percentage
  };
  performanceGraph: Array<{
    date: string;
    score: number;
  }>;
  strengths: string[];
  areasForImprovement: string[];
  recommendations: string[];
}

// Settings (FR15, FR19, FR11)
export interface UserSettings {
  userId: string;
  voice: VoiceSettings;
  audio: AudioSettings;
  language: "en" | "tr"; // NFR6
  notifications: boolean;
  updatedAt: string;
}

export interface VoiceSettings {
  accent: "us" | "uk" | "au" | "neutral";
  speed: number; // 0.5 - 2.0
  pitch: number; // 0.5 - 2.0
}

export interface AudioSettings {
  microphoneSensitivity: number; // 0-100
  echoCancellation: boolean;
  noiseReduction: boolean;
  autoGainControl: boolean;
}

// Password reset (NFR2)
export interface PasswordResetToken {
  email: string;
  code: string;
  expiresAt: string;
  createdAt: string;
}
