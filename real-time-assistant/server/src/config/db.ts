/**
 * Mock Database Implementation
 *
 * TODO: Gercek database ile degistirilecek, su anda mock database kullaniliyor.
 * When implementing real database:
 * - Use PostgreSQL or MongoDB
 * - Implement proper connection pooling
 * - Add migrations
 * - Add transactions support
 * - Add proper error handling
 * - Add data persistence
 * - Implement all indexes defined in database.schema.ts
 */
import bcrypt from "bcrypt";
import {
  User,
  PracticeModeInfo,
  PracticeModule,
  ConversationSession,
  SpeechAnalysis,
  Feedback,
  Exercise,
  ExerciseCompletion,
  SpeakingTest,
  TestSubmission,
  TestResult,
  VocabularyItem,
  PerformanceEntry,
  Milestone,
  ProgressReport,
  UserSettings,
  PasswordResetToken,
} from "../types";

// Import database schema types for reference
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import type * as Schema from "../types/database.schema";

// In-memory mock database
// Note: Guest sessions (FR2) are handled in-memory and NOT stored in database
export class MockDatabase {
  users: User[] = [];
  practiceModes: PracticeModeInfo[] = [];
  practiceModules: PracticeModule[] = [];
  conversations: ConversationSession[] = [];
  speechAnalyses: SpeechAnalysis[] = [];
  feedbacks: Feedback[] = [];
  exercises: Exercise[] = [];
  exerciseCompletions: ExerciseCompletion[] = [];
  speakingTests: SpeakingTest[] = [];
  testSubmissions: TestSubmission[] = [];
  testResults: TestResult[] = [];
  vocabulary: VocabularyItem[] = [];
  performanceEntries: PerformanceEntry[] = [];
  milestones: Milestone[] = [];
  reports: ProgressReport[] = [];
  settings: UserSettings[] = [];
  passwordResetTokens: PasswordResetToken[] = [];

  constructor() {
    this.seedInitialData();
  }

  // Seed initial data
  private seedInitialData() {
    // Seed practice modes (FR3)
    const mockUserPassword = bcrypt.hashSync("123", 10);
    this.users = [
      {
        id: "user-1",
        name: "John Doe",
        email: "a@a.com",
        password: mockUserPassword,
        has2FA: false,
        twoFactorSecret: undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    this.practiceModes = [
      {
        id: "pm-1",
        name: "Daily Conversation",
        type: "daily-conversation",
        description: "Practice everyday English conversations",
        levels: ["A1", "A2", "B1", "B2", "C1", "C2"],
        icon: "💬",
      },
      {
        id: "pm-2",
        name: "Job Interview",
        type: "job-interview",
        description: "Prepare for job interviews in English",
        levels: ["B1", "B2", "C1", "C2"],
        icon: "💼",
      },
      {
        id: "pm-3",
        name: "Academic Instructor",
        type: "academic-instructor",
        description: "Academic English and presentations",
        levels: ["B2", "C1", "C2"],
        icon: "🎓",
      },
    ];

    // Seed practice modules (FR8)
    this.practiceModules = [
      {
        id: "mod-1",
        topic: "greetings",
        title: "Greetings and Introductions",
        description: "Learn how to greet people and introduce yourself",
        level: "A1",
        duration: 10,
        objectives: [
          "Greet people formally and informally",
          "Introduce yourself",
          "Ask basic questions",
        ],
      },
      {
        id: "mod-2",
        topic: "shopping",
        title: "Shopping and Services",
        description: "Practice conversations in shops and service locations",
        level: "A2",
        duration: 15,
        objectives: ["Ask for prices", "Request services", "Make complaints"],
      },
      {
        id: "mod-3",
        topic: "business-meetings",
        title: "Business Meetings",
        description: "Professional communication in business settings",
        level: "B2",
        duration: 20,
        objectives: [
          "Present ideas",
          "Negotiate",
          "Express opinions professionally",
        ],
      },
    ];

    // Seed exercises (FR9)
    this.exercises = [
      {
        id: "ex-1",
        type: "pronunciation",
        title: "TH Sound Practice",
        description: 'Practice the "th" sound in various words',
        difficulty: "A2",
        targetWeakness: "th-sound",
        content: {
          words: ["think", "thank", "three", "mouth", "both"],
        },
        estimatedTime: 5,
      },
      {
        id: "ex-2",
        type: "grammar",
        title: "Present Perfect Tense",
        description: "Practice using present perfect in conversations",
        difficulty: "B1",
        targetWeakness: "present-perfect",
        content: {
          examples: ["I have lived here for 5 years", "She has just finished"],
        },
        estimatedTime: 10,
      },
    ];

    // Seed speaking tests (FR10)
    this.speakingTests = [
      {
        id: "test-1",
        title: "CEFR A2 Speaking Test",
        description: "Evaluate your A2 level speaking skills",
        level: "A2",
        duration: 10,
        questions: [
          {
            id: "q1",
            prompt: "Tell me about your daily routine",
            timeLimit: 60,
            expectedLength: 50,
          },
          {
            id: "q2",
            prompt: "Describe your favorite place",
            timeLimit: 90,
            expectedLength: 75,
          },
        ],
      },
    ];
  }

  // Helper method to generate IDs
  generateId(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  // Clear all data (useful for testing)
  clear() {
    this.users = [];
    this.conversations = [];
    this.speechAnalyses = [];
    this.feedbacks = [];
    this.exerciseCompletions = [];
    this.testSubmissions = [];
    this.testResults = [];
    this.vocabulary = [];
    this.performanceEntries = [];
    this.milestones = [];
    this.reports = [];
    this.settings = [];
    this.passwordResetTokens = [];
    this.seedInitialData();
  }
}

// Singleton instance
export const db = new MockDatabase();
