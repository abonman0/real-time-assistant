// API service for real backend integration
// Base URL configured via environment variables

// --- BUNLARI DOSYANIN EN ÜST KISMINA EKLE (Eğer yoksa) ---



const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// AI Service URL (Python FastAPI backend)
const AI_API_BASE_URL =
  import.meta.env.VITE_AI_API_URL || "http://127.0.0.1:8000/api";

// ============================================================================
// Types & Interfaces
// ============================================================================

// --- EKSİK OLAN YARDIMCI FONKSİYONLAR ---

// 1. Token ve UserID'yi başlıklara ekleyen fonksiyon
const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  const userId = localStorage.getItem("userId"); 
  
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(userId ? { "x-user-id": userId } : {}),
  };
};

// 2. Backend cevabını kontrol eden fonksiyon
const handleResponse = async (response: Response) => {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Bir hata oluştu");
  }
  return data;
};
// ----------------------------------------

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface SignupData {
  name: string;
  email: string;
  password: string;
  enable2FA?: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  has2FA: boolean;
  createdAt: string;
  targetLevel?: string;
  learningGoal?: string;
  phone?: string;
  location?: string;
  bio?: string;
  currentLevel?: string;
  learningPurpose?: string;
  avatarUrl?: string;
  stats?: {
    totalSessions?: number;
    totalHours?: number;
    averageScore?: number;
  };
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface ConversationListItem {
  id: string;
  title: string;
  date: string;
  preview?: string;
  mode?: "daily" | "interview" | "academic";
  level?: string;
}


// --- YENİ EKLENECEK TİPLER (Mevcut interface'lerin altına ekle) ---

export interface DashboardStats {
  firstName: string;
  streak: number;
  longestStreak: number;
  level: string;
  purpose: string;
  practiceTime: number;
  sessionsCompleted: number;
  averageScore: number;
  improvementRate: number;
  todayLiveMinutes?: number;
  liveStreak?: number;
  liveLongestStreak?: number;
  lastSessionScores: {
    pronunciation: number;
    fluency: number;
    grammar: number;
  };
  skills: {
    pronunciation: number;
    fluency: number;
    grammar: number;
    vocabulary: number;
  };
}

export interface DashboardVocabularyWord {
  id: number;
  word: string;
  definition: string;
  status: 'new' | 'learning' | 'mastered';
  isFavorite: boolean;
}

export interface DashboardVocabularyData {
  stats: {
    total: number;
    mastered: number;
    learning: number;
    favorites: number;
  };
  words: DashboardVocabularyWord[];
}
// ------------------------------------------------------------------

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get stored authentication user ID
 */
const getUserId = (): string | null => {
  return localStorage.getItem("userId");
};

/**
 * Set user ID in localStorage
 */
const setUserId = (userId: string): void => {
  localStorage.setItem("userId", userId);
};

/**
 * Clear authentication data
 */
const clearAuth = (): void => {
  localStorage.removeItem("userId");
};

/**
 * Make authenticated fetch request
 */
const apiFetch = async (
  url: string,
  options: RequestInit = {}
): Promise<any> => {
  const userId = getUserId();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> || {}),
  };

  // Add user ID header if authenticated
  if (userId) {
    headers["x-user-id"] = userId;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${url}`, {
      ...options,
      headers,
    });

    // Check if response is ok before trying to parse JSON
    if (!response.ok) {
      // Try to parse error message from response
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.error || errorData.message || errorMessage;
      } catch (e) {
        // If response is not JSON, use status text
        errorMessage = response.statusText || errorMessage;
      }
      throw new Error(errorMessage);
    }

    // Parse JSON response
    const data = await response.json();
    return data;
  } catch (error: any) {
    // Handle network errors, CORS errors, etc.
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error(
        `Failed to connect to server. Please make sure the backend is running on ${API_BASE_URL}`
      );
    }
    // Re-throw other errors
    throw error;
  }
};

// ============================================================================
// Authentication API (FR1)
// ============================================================================

export const authAPI = {
  /**
   * Login user
   * FR1: Secure login with optional 2FA
   */
  login: async (
    credentials: LoginCredentials
  ): Promise<ApiResponse<{ user?: User; requires2FA: boolean; email?: string; message?: string }>> => {
    try {
      const data = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: credentials.email,
          password: credentials.password,
        }),
      });

      console.log("🔍 API login response:", data);

      // Store user ID if login successful and 2FA not required
      if (data.success && data.data?.user && !data.data.requires2FA) {
        setUserId(data.data.user.id);
      }

      return data;
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Login failed",
      };
    }
  },

  addLiveMinutes: async (minutes: number): Promise<ApiResponse<{ todayLiveMinutes: number; liveStreak: number; liveLongestStreak: number }>> => {
    try {
      return await apiFetch("/dashboard/live-minutes", {
        method: "POST",
        body: JSON.stringify({ minutes }),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to save live minutes",
      };
    }
  },

  /**
   * Verify 2FA code
   * FR1: Two-factor authentication
   */
  verify2FA: async (
    email: string,
    code: string
  ): Promise<ApiResponse<{ verified: boolean; user?: User }>> => {
    try {
      const data = await apiFetch("/auth/verify-2fa", {
        method: "POST",
        body: JSON.stringify({ email, code }),
      });

      // If verification successful, store user ID
      if (data.success && data.data?.verified && data.data?.user) {
        setUserId(data.data.user.id);
      }

      return data;
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "2FA verification failed",
      };
    }
  },

  /**
   * Resend 2FA verification code
   */
  resend2FA: async (email: string): Promise<ApiResponse> => {
    try {
      return await apiFetch("/auth/resend-2fa", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to resend code",
      };
    }
  },

  /**
   * Get 2FA status
   */
  get2FAStatus: async (): Promise<ApiResponse<{ enabled: boolean }>> => {
    try {
      return await apiFetch("/auth/2fa-status");
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to get 2FA status",
      };
    }
  },

  /**
   * Verify email address (for signup)
   */
  verifyEmail: async (
    email: string,
    code: string
  ): Promise<ApiResponse<{ verified: boolean; user?: User }>> => {
    try {
      const data = await apiFetch("/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({ email, code }),
      });

      // If verification successful, store user ID
      if (data.success && data.data?.verified && data.data?.user) {
        setUserId(data.data.user.id);
      }

      return data;
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Email verification failed",
      };
    }
  },

  /**
   * Resend email verification code
   */
  resendEmailVerification: async (email: string): Promise<ApiResponse> => {
    try {
      return await apiFetch("/auth/resend-email-verification", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to resend code",
      };
    }
  },

  requestPasswordResetLink: async (email?: string): Promise<ApiResponse> => {
    try {
      return await apiFetch("/auth/request-password-reset", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to request password reset",
      };
    }
  },

  resetPasswordWithToken: async (token: string, newPassword: string): Promise<ApiResponse> => {
    try {
      return await apiFetch("/auth/reset-password-link", {
        method: "POST",
        body: JSON.stringify({ token, newPassword }),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to reset password",
      };
    }
  },

  /**
   * Register new user
   * FR1: User account creation
   * NFR4: Password will be hashed on backend
   */
  signup: async (
    signupData: SignupData
  ): Promise<ApiResponse<{ user: User; qrCode?: string }>> => {
    try {
      const data = await apiFetch("/auth/signup", {
        method: "POST",
        body: JSON.stringify(signupData),
      });

      // Store user ID if signup successful
      if (data.success && data.data?.user) {
        setUserId(data.data.user.id);
      }

      return data;
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Signup failed",
      };
    }
  },

  /**
   * Request password reset
   * NFR2: Code should be sent within 3 minutes
   */
  forgotPassword: async (email: string): Promise<ApiResponse> => {
    try {
      return await apiFetch("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to send reset code",
      };
    }
  },

  /**
   * Reset password with code
   */
  resetPassword: async (
    email: string,
    code: string,
    newPassword: string
  ): Promise<ApiResponse> => {
    try {
      return await apiFetch("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ email, code, newPassword }),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Password reset failed",
      };
    }
  },

  /**
   * Logout user
   */
  logout: async (): Promise<ApiResponse> => {
    try {
      const data = await apiFetch("/auth/logout", {
        method: "POST",
      });

      // Clear local auth data
      clearAuth();

      return data;
    } catch (error: any) {
      // Clear auth data even if request fails
      clearAuth();
      return {
        success: false,
        error: error.message || "Logout failed",
      };
    }
  },

  /**
   * Enable 2FA for user
   * FR1: Two-factor authentication management
   */
  enable2FA: async (): Promise<
    ApiResponse<{ enabled: boolean; qrCode: string }>
  > => {
    try {
      return await apiFetch("/auth/enable-2fa", {
        method: "POST",
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to enable 2FA",
      };
    }
  },

  /**
   * Disable 2FA for user
   * FR1: Two-factor authentication management
   */
  disable2FA: async (): Promise<ApiResponse<{ enabled: boolean }>> => {
    try {
      return await apiFetch("/auth/disable-2fa", {
        method: "POST",
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to disable 2FA",
      };
    }
  },

  /**
   * Change user password
   */
  changePassword: async (
    currentPassword: string,
    newPassword: string
  ): Promise<ApiResponse> => {
    try {
      return await apiFetch("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to change password",
      };
    }
  },
};

// ============================================================================
// User API (FR1)
// ============================================================================

export const userAPI = {
  /**
   * Get user profile
   */
  getProfile: async (): Promise<ApiResponse<User>> => {
    try {
      return await apiFetch("/user/profile");
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to fetch profile",
      };
    }

    
  },

  /**
   * Update user profile
   */
  updateProfile: async (updates: Partial<User>): Promise<ApiResponse<User>> => {
    try {
      return await apiFetch("/user/profile", {
        method: "PUT",
        body: JSON.stringify(updates),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to update profile",
      };
    }
  },

  /**
   * Get user settings
   */
  getSettings: async (): Promise<ApiResponse<any>> => {
    try {
      return await apiFetch("/user/settings");
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to fetch settings",
      };
    }
  },

  /**
   * Update user settings
   */
  updateSettings: async (settings: any): Promise<ApiResponse<any>> => {
    try {
      return await apiFetch("/user/settings", {
        method: "PUT",
        body: JSON.stringify(settings),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to update settings",
      };
    }
  },

  /**
   * Delete user account
   * FR1: Account management
   */
  deleteAccount: async (): Promise<ApiResponse> => {
    try {
      const data = await apiFetch("/user/account", {
        method: "DELETE",
      });

      // Clear auth data after account deletion
      if (data.success) {
        clearAuth();
      }

      return data;
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to delete account",
      };
    }
  },

  /**
   * Get user streaks
   * FR7: Daily speaking streaks
   */
  getStreaks: async (): Promise<
    ApiResponse<{ currentStreak: number; longestStreak: number }>
  > => {
    try {
      return await apiFetch("/user/streaks");
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to fetch streaks",
      };
    }
  },

  /**
   * Get user milestones
   * FR7: Progress milestones
   */
  getMilestones: async (): Promise<ApiResponse<any[]>> => {
    try {
      return await apiFetch("/user/milestones");
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to fetch milestones",
      };
    }
  },

  /**
   * Get user achievements
   */
  getAchievements: async (): Promise<ApiResponse<any[]>> => {
    try {
      return await apiFetch("/user/achievements");
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to fetch achievements",
      };
    }
  },

  /**
   * Update user preferences (language, theme, etc.)
   */
  updatePreferences: async (preferences: {
    language?: string;
    theme?: string;
    [key: string]: any;
  }): Promise<ApiResponse<User>> => {
    try {
      return await apiFetch("/user/preferences", {
        method: "PUT",
        body: JSON.stringify(preferences),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to update preferences",
      };
    }
  },

  

  getConversations: async () => {
    const response = await fetch(`${API_BASE_URL}/user/conversations`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(response);
  },

  
};

// ============================================================================
// Conversation API (for messaging and sessions)
// ============================================================================

export const conversationAPI = {
  /**
   * Send a message in a conversation
   */
  sendMessage: async (
    sessionId: string,
    message: string,
    mode?: string,
    history?: Array<{ role: "user" | "assistant"; content: string }>,
    level?: string
  ): Promise<ApiResponse<{ reply: string; analysis?: any }>> => {
    try {
      const data = await apiFetch("/conversation/message", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          message,
          mode,
          history,
          level,
        }),
      });

      return data;
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to send message",
      };
    }
  },

  analyzeConversation: async (
    sessionId: string,
    transcript: string,
    language: "en" | "tr",
    mode?: string,
    level?: string
  ): Promise<
    ApiResponse<{
      scores: any;
      feedback: string;
      spoken_feedback: string;
    }>
  > => {
    try {
      return await apiFetch("/conversation/analyze", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          transcript,
          language,
          mode,
          level,
        }),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to analyze conversation",
      };
    }
  },

  /**
   * Start a new conversation session
   */
  startSession: async (
    mode: string,
    level?: string
  ): Promise<ApiResponse<{ sessionId: string }>> => {
    try {
      const data = await apiFetch("/conversation/start", {
        method: "POST",
        body: JSON.stringify({
          mode,
          level,
        }),
      });

      return data;
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to start session",
      };
    }
  },

  getUserConversations: async (): Promise<ApiResponse<ConversationListItem[]>> => {
    try {
      return await apiFetch("/user/conversations");
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to fetch conversations",
      };
    }
  },

  deleteConversation: async (id: string): Promise<ApiResponse> => {
    try {
      return await apiFetch(`/conversation/${id}`, {
        method: "DELETE",
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to delete conversation",
      };
    }
  },

  updateConversationTitle: async (
    id: string,
    title: string
  ): Promise<ApiResponse<{ id: string; title: string }>> => {
    try {
      return await apiFetch(`/conversation/${id}/title`, {
        method: "PUT",
        body: JSON.stringify({ title }),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to update title",
      };
    }
  },

  /**
   * Get conversation history
   */
  getHistory: async (
    sessionId: string
  ): Promise<ApiResponse<{ messages: any[] }>> => {
    try {
      return await apiFetch(`/conversation/history/${sessionId}`);
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to fetch history",
      };
    }
  },

  /**
   * Transcribe audio to text
   */
  transcribeAudio: async (
    audioData: Blob
  ): Promise<ApiResponse<{ text: string }>> => {
    try {
      const formData = new FormData();
      formData.append("audio", audioData);

      const userId = getUserId();
      const headers: HeadersInit = {};
      if (userId) {
        headers["x-user-id"] = userId;
      }

      const response = await fetch(`${API_BASE_URL}/conversation/transcribe`, {
        method: "POST",
        headers,
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Transcription failed");
      }

      return data;
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to transcribe audio",
      };
    }
  },
};

// ============================================================================
// Guest API (FR2)
// ============================================================================

export const guestAPI = {
  /**
   * Start guest session
   * FR2: Guest data not permanently stored
   */
  startGuestSession: async (): Promise<
    ApiResponse<{ user?: User; requires2FA: boolean }>
  > => {
    try {
      return await apiFetch("/guest/session", {
        method: "POST",
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to start guest session",
      };
    }
  },
};


// ============================================================================
// Dashboard API (YENİ)
// ============================================================================

export const dashboardAPI = {
  /**
   * Get dashboard statistics
   */
  getStats: async (): Promise<ApiResponse<DashboardStats>> => {
    try {
      return await apiFetch("/dashboard/stats");
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to fetch dashboard stats",
      };
    }
  },

  /**
   * Update user level and learning purpose
   * FR8: CEFR level selection (A1-C2)
   */
  updateLevel: async (
    level?: string,
    purpose?: string
  ): Promise<ApiResponse<{ level: string; purpose: string }>> => {
    try {
      return await apiFetch("/user/level", {
        method: "PUT",
        body: JSON.stringify({ level, purpose }),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to update level",
      };
    }
  },
};

export interface SpeakingTestEvaluateRequest {
  level: string;
  purpose: "general" | "interview" | "academic";
  responses: Array<{
    questionId: number;
    question: string;
    transcript: string;
    durationSeconds?: number;
  }>;
}

export interface SpeakingTestEvaluateResult {
  questionId: number;
  verdict: "correct" | "incorrect";
  answerLevel?: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
  scores?: {
    pronunciation: number;
    fluency: number;
    grammar: number;
    vocabulary: number;
    coherence: number;
  };
  strengths?: string[];
  issues: string[];
  suggestions: string[];
  mispronouncedWordsLikely?: string[];
  improvedAnswer?: string;
}

export interface SpeakingTestEvaluateResponse {
  summary: {
    correctCount: number;
    incorrectCount: number;
  };
  results: SpeakingTestEvaluateResult[];
}

export interface SpeakingTestHistoryItem {
  id: string;
  userId: string;
  level: string;
  purpose: string;
  correctCount: number;
  incorrectCount: number;
  createdAt: string;
}

export interface SpeakingTestHistoryDetail extends SpeakingTestHistoryItem {
  evaluation: SpeakingTestEvaluateResponse | null;
}

export const speakingTestAPI = {
  evaluate: async (
    payload: SpeakingTestEvaluateRequest
  ): Promise<ApiResponse<SpeakingTestEvaluateResponse>> => {
    try {
      return await apiFetch("/speaking-test/evaluate", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to evaluate speaking test",
      };
    }
  },

  getHistory: async (): Promise<ApiResponse<SpeakingTestHistoryItem[]>> => {
    try {
      return await apiFetch("/speaking-test/history");
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to fetch speaking test history",
      };
    }
  },

  getHistoryItem: async (
    id: string
  ): Promise<ApiResponse<SpeakingTestHistoryDetail>> => {
    try {
      return await apiFetch(`/speaking-test/history/${id}`);
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to fetch speaking test history item",
      };
    }
  },

  saveHistory: async (payload: {
    level: string;
    purpose: "general" | "interview" | "academic";
    evaluation: SpeakingTestEvaluateResponse;
  }): Promise<ApiResponse<SpeakingTestHistoryItem>> => {
    try {
      return await apiFetch("/speaking-test/history", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to save speaking test history",
      };
    }
  },

  deleteHistoryItem: async (id: string): Promise<ApiResponse> => {
    try {
      return await apiFetch(`/speaking-test/history/${id}`, {
        method: "DELETE",
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to delete speaking test history",
      };
    }
  },
};

// Vocabulary API
// ============================================================================

export interface VocabularyWord {
  id: number;
  userId?: string;
  word: string;
  translation?: string;
  pronunciation?: string;
  definition?: string;
  example?: string;
  category?: string;
  difficulty?: string;
  status?: string;
  isFavorite?: boolean;
  createdAt: string;
}

export const vocabularyAPI = {
  /**
   * Get all vocabulary words
   */
  getWords: async (): Promise<ApiResponse<VocabularyWord[]>> => {
    try {
      return await apiFetch("/vocabulary");
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to fetch vocabulary",
      };
    }
  },

  /**
   * Add a new word
   */
  addWord: async (payload: {
    english: string;
    turkish: string;
    pronunciation?: string;
    definition?: string;
    example_sentence?: string;
    category?: string;
    difficulty?: string;
  }): Promise<ApiResponse<VocabularyWord>> => {
    try {
      return await apiFetch("/vocabulary", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to add word",
      };
    }
  },

  /**
   * Update a word
   */
  updateWord: async (
    id: number,
    updates: {
      english?: string;
      turkish?: string;
      pronunciation?: string;
      definition?: string;
      example_sentence?: string;
      category?: string;
      difficulty?: string;
      status?: string;
      is_favorite?: boolean;
    }
  ): Promise<ApiResponse<VocabularyWord>> => {
    try {
      return await apiFetch(`/vocabulary/${id}`, {
        method: "PUT",
        body: JSON.stringify(updates),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to update word",
      };
    }
  },

  /**
   * Delete a word
   */
  deleteWord: async (id: number): Promise<ApiResponse> => {
    try {
      return await apiFetch(`/vocabulary/${id}`, {
        method: "DELETE",
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to delete word",
      };
    }
  },
};

// ============================================================================
// Reports API
// ============================================================================

export interface PerformanceHistoryItem {
  id: string;
  date: string;
  timestamp: number;
  mode: string;
  duration: number;
  overallScore: number;
  pronunciation: number;
  fluency: number;
  grammar: number;
  vocabulary: number;
}

export interface PerformanceStats {
  practiceTime: number; // hours
  sessionsCompleted: number;
  averageScore: number;
  improvementRate: number;
  skills: {
    pronunciation: number;
    fluency: number;
    grammar: number;
    vocabulary: number;
    coherence?: number;
    accuracy?: number;
  };
  comment?: string;
}

export interface AiFeedbackReport {
  period: "week" | "month" | "year";
  from: string;
  to: string;
  generatedAt: string;
  feedbackText: string;
  source?: "ai" | "fallback";
}

export const reportsAPI = {
  /**
   * Get performance history for a period
   */
  getPerformanceHistory: async (
    period: "week" | "month" | "year"
  ): Promise<ApiResponse<PerformanceHistoryItem[]>> => {
    try {
      return await apiFetch(`/reports/performance?period=${period}`);
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to fetch performance history",
      };
    }
  },

  /**
   * Get performance statistics for a period
   */
  getPerformanceStats: async (
    period: "week" | "month" | "year"
  ): Promise<ApiResponse<PerformanceStats>> => {
    try {
      return await apiFetch(`/reports/stats?period=${period}`);
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to fetch performance stats",
      };
    }
  },

  getAiFeedbackReport: async (
    period: "week" | "month" | "year",
    lang?: "en" | "tr"
  ): Promise<ApiResponse<AiFeedbackReport>> => {
    try {
      const l = lang === "en" ? "en" : lang === "tr" ? "tr" : undefined;
      const langQuery = l ? `&lang=${l}` : "";
      return await apiFetch(`/reports/ai-feedback?period=${period}${langQuery}`);
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to fetch AI feedback report",
      };
    }
  },
};

// ============================================================================
// Notification API
// ============================================================================

export interface Notification {
  id: string;
  userId: string;
  type: "success" | "info" | "warning" | "error";
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export const notificationAPI = {
  /**
   * Get user notifications
   */
  getNotifications: async (): Promise<ApiResponse<Notification[]>> => {
    try {
      return await apiFetch("/notifications");
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to fetch notifications",
      };
    }
  },

  /**
   * Mark notification as read
   */
  markAsRead: async (id: string): Promise<ApiResponse<Notification>> => {
    try {
      return await apiFetch(`/notifications/${id}/read`, {
        method: "POST",
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to mark as read",
      };
    }
  },

  /**
   * Mark all notifications as read
   */
  markAllAsRead: async (): Promise<ApiResponse> => {
    try {
      return await apiFetch("/notifications/read-all", {
        method: "POST",
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to mark all as read",
      };
    }
  },

  /**
   * Delete all notifications
   */
  deleteAll: async (): Promise<ApiResponse> => {
    try {
      return await apiFetch("/notifications", {
        method: "DELETE",
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to delete notifications",
      };
    }
  },
};

// Export helper functions for use in components
export { getUserId, clearAuth, setUserId };
