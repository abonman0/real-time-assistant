// API service for real backend integration
// Base URL configured via environment variables

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3001/api";

// ============================================================================
// Types & Interfaces
// ============================================================================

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
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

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
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  // Add user ID header if authenticated
  if (userId) {
    headers["x-user-id"] = userId;
  }

  const response = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || data.message || `HTTP error! status: ${response.status}`
    );
  }

  return data;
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
  ): Promise<ApiResponse<{ user: User; requires2FA: boolean }>> => {
    try {
      const data = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: credentials.email,
          password: credentials.password,
        }),
      });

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

  /**
   * Verify 2FA code
   * FR1: Two-factor authentication
   */
  verify2FA: async (
    email: string,
    code: string
  ): Promise<ApiResponse<{ verified: boolean }>> => {
    try {
      const data = await apiFetch("/auth/verify-2fa", {
        method: "POST",
        body: JSON.stringify({ email, code }),
      });

      // If verification successful, find and store user ID
      if (data.success && data.data?.verified) {
        // We need to get the user after 2FA verification
        // The user ID should be passed from login flow
        const tempUserId = sessionStorage.getItem("temp_user_id");
        if (tempUserId) {
          setUserId(tempUserId);
          sessionStorage.removeItem("temp_user_id");
        }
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
    mode?: string
  ): Promise<ApiResponse<{ reply: string; analysis?: any }>> => {
    try {
      return await apiFetch("/conversation/message", {
        method: "POST",
        body: JSON.stringify({ sessionId, message, mode }),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to send message",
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
      return await apiFetch("/conversation/start", {
        method: "POST",
        body: JSON.stringify({ mode, level }),
      });
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Failed to start session",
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
    ApiResponse<{ sessionId: string; expiresAt: string }>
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

// Export helper functions for use in components
export { getUserId, clearAuth, setUserId };
