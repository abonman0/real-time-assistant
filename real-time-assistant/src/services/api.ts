// Mock API service for backend integration
// NFR4: Passwords will be hashed before sending to backend
// NFR5: All requests will be made over HTTPS in production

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
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// Simulate API delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Mock hash function (in production, hashing should be done server-side)
const mockHash = (password: string): string => {
  // This is just a mock - real hashing happens on backend
  return `hashed_${password.split('').reverse().join('')}_${Date.now()}`;
};

/**
 * FR1: User Authentication API
 */
export const authAPI = {
  /**
   * Login user
   * FR1: Secure login with optional 2FA
   */
  login: async (credentials: LoginCredentials): Promise<ApiResponse<{ user: User; token: string; requires2FA?: boolean }>> => {
    await delay(1000);
    
    console.log('API: Login attempt', {
      email: credentials.email,
      passwordHash: mockHash(credentials.password),
      rememberMe: credentials.rememberMe
    });

    // Mock successful login
    return {
      success: true,
      data: {
        user: {
          id: 'user_123',
          name: 'John Doe',
          email: credentials.email,
          has2FA: true,
          createdAt: new Date().toISOString()
        },
        token: 'mock_jwt_token_' + Date.now(),
        requires2FA: true // Simulate 2FA requirement
      },
      message: 'Login successful'
    };
  },

  /**
   * Verify 2FA code
   * FR1: Two-factor authentication
   */
  verify2FA: async (code: string): Promise<ApiResponse<{ verified: boolean }>> => {
    await delay(800);
    
    console.log('API: 2FA verification attempt', { code });

    return {
      success: true,
      data: { verified: true },
      message: '2FA verified successfully'
    };
  },

  /**
   * Register new user
   * FR1: User account creation
   * NFR4: Password will be hashed
   */
  signup: async (data: SignupData): Promise<ApiResponse<{ user: User; token: string }>> => {
    await delay(1500);
    
    console.log('API: Signup attempt', {
      name: data.name,
      email: data.email,
      passwordHash: mockHash(data.password),
      enable2FA: data.enable2FA
    });

    // Mock successful signup
    return {
      success: true,
      data: {
        user: {
          id: 'user_' + Date.now(),
          name: data.name,
          email: data.email,
          has2FA: data.enable2FA || false,
          createdAt: new Date().toISOString()
        },
        token: 'mock_jwt_token_' + Date.now()
      },
      message: 'Account created successfully'
    };
  },

  /**
   * Request password reset
   * NFR2: Code should be sent within 3 minutes
   */
  forgotPassword: async (email: string): Promise<ApiResponse<{ codeSent: boolean }>> => {
    await delay(1000);
    
    console.log('API: Password reset request', { email });

    // NFR2: Code delivery within 3 minutes
    return {
      success: true,
      data: { codeSent: true },
      message: 'Password reset code sent. Check your email within 3 minutes.'
    };
  },

  /**
   * Reset password with code
   */
  resetPassword: async (email: string, code: string, newPassword: string): Promise<ApiResponse<{ reset: boolean }>> => {
    await delay(1000);
    
    console.log('API: Password reset', {
      email,
      code,
      newPasswordHash: mockHash(newPassword)
    });

    return {
      success: true,
      data: { reset: true },
      message: 'Password reset successfully'
    };
  },

  /**
   * Logout user
   */
  logout: async (): Promise<ApiResponse<null>> => {
    await delay(500);
    
    console.log('API: User logged out');

    return {
      success: true,
      message: 'Logged out successfully'
    };
  }
};

/**
 * FR2: Guest session API
 */
export const guestAPI = {
  /**
   * Start guest session
   * FR2: Guest data not permanently stored
   */
  startGuestSession: async (): Promise<ApiResponse<{ sessionId: string; expiresAt: string }>> => {
    await delay(500);
    
    const sessionId = 'guest_' + Date.now();
    const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(); // 2 hours

    console.log('API: Guest session started', { sessionId, expiresAt });

    return {
      success: true,
      data: {
        sessionId,
        expiresAt
      },
      message: 'Guest session started (data will not be permanently stored)'
    };
  }
};

/**
 * User profile API
 * FR1: Account management
 */
export const userAPI = {
  /**
   * Get user profile
   */
  getProfile: async (): Promise<ApiResponse<User>> => {
    await delay(800);

    return {
      success: true,
      data: {
        id: 'user_123',
        name: 'John Doe',
        email: 'john@example.com',
        has2FA: true,
        createdAt: '2025-01-01T00:00:00.000Z'
      }
    };
  },

  /**
   * Update user profile
   */
  updateProfile: async (updates: Partial<User>): Promise<ApiResponse<User>> => {
    await delay(1000);

    console.log('API: Profile update', updates);

    return {
      success: true,
      data: {
        id: 'user_123',
        name: updates.name || 'John Doe',
        email: updates.email || 'john@example.com',
        has2FA: updates.has2FA ?? true,
        createdAt: '2025-01-01T00:00:00.000Z'
      },
      message: 'Profile updated successfully'
    };
  },

  /**
   * Enable/disable 2FA
   * FR1: Two-factor authentication management
   */
  toggle2FA: async (enable: boolean): Promise<ApiResponse<{ enabled: boolean; qrCode?: string }>> => {
    await delay(1000);

    console.log('API: Toggle 2FA', { enable });

    return {
      success: true,
      data: {
        enabled: enable,
        qrCode: enable ? 'mock_qr_code_data' : undefined
      },
      message: enable ? '2FA enabled successfully' : '2FA disabled'
    };
  }
};
