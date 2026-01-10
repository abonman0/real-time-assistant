/**
 * Database Schema Types
 *
 * This file defines the complete database schema for the Real-Time Speaking Partner application.
 * All types match the frontend requirements and functional requirements from REQUIREMENTS.md
 *
 * Note: Guest sessions (FR2) are handled in-memory only and NOT stored in database.
 *
 * TODO: Gercek database ile degistirilecek, su anda mock database kullaniliyor.
 */

import { CEFRLevel } from "../types";

// ============================================================================
// USER MANAGEMENT & AUTHENTICATION (FR1)
// ============================================================================

export interface User {
  id: string;
  name: string;
  email: string;
  password: string; // Hashed with bcrypt (NFR4)
  has2FA: boolean;
  twoFactorSecret?: string;
  profileImage?: string;
  preferredLanguage: "en" | "tr"; // NFR6
  cefrLevel: CEFRLevel; // A1-C2
  learningGoals: string[];
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  isActive: boolean;
}

export interface PasswordResetToken {
  id: string;
  userId: string;
  email: string;
  code: string; // 6-digit code
  expiresAt: string; // 3 minutes expiry (NFR2)
  createdAt: string;
  used: boolean;
}

// ============================================================================
// PRACTICE MODES & MODULES (FR3, FR8)
// ============================================================================

export type PracticeModeType =
  | "daily-conversation"
  | "job-interview"
  | "academic-instructor";

export interface PracticeMode {
  id: string;
  name: string;
  type: PracticeModeType;
  description: string;
  levels: CEFRLevel[];
  icon: string;
  isActive: boolean;
  createdAt: string;
}

export interface PracticeModule {
  id: string;
  practiceModeId: string;
  topic: string;
  title: string;
  description: string;
  level: CEFRLevel;
  duration: number; // minutes
  objectives: string[];
  exampleQuestions: string[]; // FR22
  isActive: boolean;
  createdAt: string;
}

// ============================================================================
// CONVERSATIONS (FR4, FR7, FR18, FR20, FR21, FR22)
// Note: Guest users handled in-memory, not stored in database
// ============================================================================

export type ConversationMode = "free" | "guided";
export type ConversationStatus = "active" | "ended" | "paused";

export interface ConversationSession {
  id: string;
  userId: string;
  practiceModeId: string;
  practiceModuleId?: string;
  mode: ConversationMode; // FR18
  status: ConversationStatus;
  startedAt: string;
  endedAt?: string;
  duration?: number; // seconds
  recordingUrl?: string; // FR7
  transcriptUrl?: string;
  averageScore?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationMessage {
  id: string;
  conversationId: string;
  role: "user" | "ai";
  content: string; // Text content
  audioUrl?: string; // For user voice input
  transcription?: string; // FR12, FR20
  timestamp: string;
  sequence: number; // Order of messages
}

// Initial greeting message (FR21)
export interface GreetingMessage {
  id: string;
  practiceModeId: string;
  level: CEFRLevel;
  greeting: string;
  isActive: boolean;
}

// ============================================================================
// SPEECH ANALYSIS (FR5, FR6)
// ============================================================================

export interface SpeechAnalysis {
  id: string;
  conversationId: string;
  messageId?: string;
  userId: string;
  audioUrl: string;
  transcript: string;
  analyzedAt: string;

  // Scores
  pronunciationScore: number; // 0-100
  fluencyScore: number; // 0-100
  grammarScore: number; // 0-100
  vocabularyScore: number; // 0-100
  coherenceScore: number; // 0-100
  overallScore: number; // 0-100

  // Detailed analysis
  pronunciation: PronunciationAnalysis;
  fluency: FluencyAnalysis;
  grammar: GrammarAnalysis;
  vocabulary: VocabularyAnalysis;
}

export interface PronunciationAnalysis {
  accuracy: number; // 0-1
  mispronounced: Array<{
    word: string;
    expected: string;
    actual: string;
    position: number;
    confidence: number;
  }>;
  phonemeErrors: Array<{
    phoneme: string;
    count: number;
  }>;
}

export interface FluencyAnalysis {
  wordsPerMinute: number;
  pauseCount: number;
  averagePauseLength: number; // seconds
  fillerWords: Array<{
    word: string;
    count: number;
  }>;
  repeatWords: string[];
  selfCorrections: number;
}

export interface GrammarAnalysis {
  errors: Array<{
    type: string;
    message: string;
    suggestion: string;
    position: number;
    severity: "low" | "medium" | "high";
  }>;
  complexity: number; // 0-10
  sentenceVariety: number; // 0-10
}

export interface VocabularyAnalysis {
  uniqueWords: number;
  totalWords: number;
  lexicalDiversity: number; // 0-1
  advancedWords: string[];
  repeatedWords: Array<{
    word: string;
    count: number;
  }>;
}

// ============================================================================
// FEEDBACK (FR6, FR14)
// ============================================================================

export interface Feedback {
  id: string;
  userId: string;
  conversationId: string;
  analysisId: string;
  type: "text" | "voice"; // FR14
  content: string;
  voiceUrl?: string; // FR14
  strengths: string[];
  improvements: string[];
  recommendations: string[];
  createdAt: string;
}

// ============================================================================
// CORRECTIVE EXERCISES (FR9)
// ============================================================================

export type ExerciseType =
  | "pronunciation"
  | "grammar"
  | "vocabulary"
  | "fluency"
  | "listening";

export interface Exercise {
  id: string;
  type: ExerciseType;
  title: string;
  description: string;
  difficulty: CEFRLevel;
  targetWeakness: string; // e.g., "th-sound", "present-perfect"
  content: Record<string, unknown>; // Exercise-specific content (JSON)
  estimatedTime: number; // minutes
  isActive: boolean;
  createdAt: string;
}

export interface ExerciseCompletion {
  id: string;
  userId: string;
  exerciseId: string;
  completedAt: string;
  score?: number; // 0-100
  timeSpent: number; // seconds
  attempts: number;
  feedback?: string;
}

// ============================================================================
// SPEAKING TESTS (FR10)
// ============================================================================

export interface SpeakingTest {
  id: string;
  title: string;
  description: string;
  level: CEFRLevel;
  duration: number; // minutes
  totalQuestions: number;
  passingScore: number;
  isActive: boolean;
  createdAt: string;
}

export interface TestQuestion {
  id: string;
  testId: string;
  questionNumber: number;
  type: "describe" | "opinion" | "experience" | "compare" | "narrate";
  prompt: string;
  timeLimit: number; // seconds
  expectedLength: number; // words
  rubric?: Record<string, unknown>; // Scoring rubric (JSON)
}

export interface TestSubmission {
  id: string;
  userId: string;
  testId: string;
  startedAt: string;
  submittedAt?: string;
  status: "in-progress" | "submitted" | "graded";
  timeSpent: number; // seconds
}

export interface TestResponse {
  id: string;
  submissionId: string;
  questionId: string;
  audioUrl: string;
  transcript: string;
  recordedAt: string;
  duration: number; // seconds
}

export interface TestResult {
  id: string;
  submissionId: string;
  userId: string;
  testId: string;

  // Overall scores
  overallScore: number; // 0-100
  pronunciationScore: number;
  fluencyScore: number;
  grammarScore: number;
  vocabularyScore: number;
  coherenceScore: number;

  // CEFR level assessment
  assessedLevel: CEFRLevel;
  passed: boolean;

  // Detailed feedback
  detailedFeedback: string;
  strengths: string[];
  areasForImprovement: string[];
  recommendations: string[];

  gradedAt: string;
  gradedBy?: "ai" | "human";
}

// ============================================================================
// VOCABULARY BUILDER (FR13)
// ============================================================================

export interface VocabularyItem {
  id: string;
  userId: string;
  word: string;
  translation: string; // Turkish translation
  pronunciation: string; // IPA
  definition: string; // English definition
  example: string;
  partOfSpeech: string; // noun, verb, adjective, etc.
  category: string; // business, daily, academic, etc.
  difficulty: CEFRLevel;

  // Learning status
  isFavorite: boolean;
  masteryLevel: "learning" | "practicing" | "mastered"; // 0-2
  reviewCount: number;
  lastReviewedAt?: string;
  nextReviewAt?: string;

  // Context
  learnedInConversationId?: string; // FR13
  learnedInSessionId?: string;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// PERFORMANCE & PROGRESS (FR17, FR7)
// ============================================================================

export interface PerformanceEntry {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  conversationId?: string;
  testId?: string;

  // Metrics
  duration: number; // minutes
  pronunciationScore: number;
  fluencyScore: number;
  grammarScore: number;
  vocabularyScore: number;
  overallScore: number;

  // Context
  practiceMode: PracticeMode;
  level: CEFRLevel;

  createdAt: string;
}

// Streaks and milestones (FR7)
export interface UserStreak {
  id: string;
  userId: string;
  currentStreak: number; // days
  longestStreak: number; // days
  lastActivityDate: string; // YYYY-MM-DD
  updatedAt: string;
}

export interface Milestone {
  id: string;
  name: string;
  description: string;
  icon: string;
  type: "streak" | "sessions" | "score" | "time" | "vocabulary" | "tests";
  requirement: number; // e.g., 7 for 7-day streak
  sortOrder: number;
  isActive: boolean;
}

export interface UserMilestone {
  id: string;
  userId: string;
  milestoneId: string;
  unlockedAt: string;
  progress: number; // 0-100
}

// ============================================================================
// PROGRESS REPORTS (FR23, FR24)
// ============================================================================

export interface ProgressReport {
  id: string;
  userId: string;
  type: "weekly" | "monthly" | "custom";
  startDate: string;
  endDate: string;
  generatedAt: string;

  // Summary
  summary: {
    totalSessions: number;
    totalDuration: number; // minutes
    averageScore: number;
    improvement: number; // percentage compared to previous period
    bestSessionScore: number;
    mostImprovedSkill: string;
  };

  // Performance graph data
  performanceGraph: Array<{
    date: string;
    score: number;
    sessions: number;
  }>;

  // Skills breakdown
  skills: {
    pronunciation: { current: number; change: number };
    fluency: { current: number; change: number };
    grammar: { current: number; change: number };
    vocabulary: { current: number; change: number };
  };

  // Feedback
  strengths: string[];
  areasForImprovement: string[];
  recommendations: string[];
  suggestedExercises: string[]; // exercise IDs

  // Report data (full JSON)
  reportData: Record<string, unknown>;
}

// ============================================================================
// SETTINGS (FR15, FR19, FR11)
// ============================================================================

export interface UserSettings {
  id: string;
  userId: string;

  // Voice settings (FR11)
  voice: {
    accent: "us" | "uk" | "au" | "neutral";
    speed: number; // 0.5 - 2.0
    pitch: number; // 0.5 - 2.0
    gender: "male" | "female";
  };

  // Audio settings (FR15, FR16)
  audio: {
    microphoneSensitivity: number; // 0-100
    echoCancellation: boolean;
    noiseReduction: boolean;
    autoGainControl: boolean;
    inputDevice?: string;
    outputDevice?: string;
  };

  // General settings (FR19)
  general: {
    language: "en" | "tr"; // NFR6
    theme: "light" | "dark" | "auto";
    notifications: boolean;
    emailNotifications: boolean;
    soundEffects: boolean;
  };

  // Privacy settings
  privacy: {
    saveConversations: boolean;
    shareDataForImprovement: boolean;
  };

  updatedAt: string;
}

// ============================================================================
// SESSION & ACTIVITY LOGS
// ============================================================================

export interface ActivityLog {
  id: string;
  userId: string;
  activityType:
    | "login"
    | "logout"
    | "conversation"
    | "test"
    | "exercise"
    | "report";
  activityData: Record<string, unknown>; // JSON
  ipAddress?: string;
  userAgent?: string;
  timestamp: string;
}

// ============================================================================
// AUDIO & FILE STORAGE (NFR8)
// ============================================================================

export interface AudioFile {
  id: string;
  userId: string;
  conversationId?: string;
  testId?: string;
  messageId?: string;
  fileUrl: string; // S3/Azure/Local storage URL
  fileSize: number; // bytes
  duration: number; // seconds
  mimeType: string;
  uploadedAt: string;
}

// ============================================================================
// DATABASE INDEXES AND RELATIONSHIPS
// ============================================================================

/*
INDEXES NEEDED FOR PERFORMANCE:

Users:
- email (unique)
- createdAt

Conversations:
- userId + startedAt
- status
- practiceMode

SpeechAnalyses:
- userId + analyzedAt
- conversationId

Feedback:
- userId + createdAt
- conversationId

Vocabulary:
- userId + word (unique composite)
- userId + nextReviewAt (for spaced repetition)

PerformanceEntries:
- userId + date
- userId + createdAt

Reports:
- userId + type + generatedAt

Settings:
- userId (unique)

FOREIGN KEY RELATIONSHIPS:

Conversations -> Users (userId)
Conversations -> PracticeModes (practiceModeId)

Messages -> Conversations (conversationId)

SpeechAnalyses -> Conversations (conversationId)
SpeechAnalyses -> Users (userId)

Feedback -> SpeechAnalyses (analysisId)
Feedback -> Conversations (conversationId)
Feedback -> Users (userId)

ExerciseCompletions -> Exercises (exerciseId)
ExerciseCompletions -> Users (userId)

TestSubmissions -> Tests (testId)
TestSubmissions -> Users (userId)

TestResponses -> TestSubmissions (submissionId)
TestResponses -> TestQuestions (questionId)

TestResults -> TestSubmissions (submissionId)

Vocabulary -> Users (userId)
Vocabulary -> Conversations (learnedInConversationId)

PerformanceEntries -> Users (userId)

Reports -> Users (userId)

Settings -> Users (userId)
*/
