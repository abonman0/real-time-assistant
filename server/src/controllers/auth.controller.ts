import { Request, Response } from "express";
import bcrypt from "bcrypt";
import { db } from "../config/db";
import { ApiResponse, User, UserProfile } from "../types";
import { ApiError, asyncHandler } from "../middleware/error.middleware";

// Helper to generate 6-digit code
const generateCode = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// POST /api/auth/signup - User registration (FR1, NFR4)
export const signup = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, enable2FA } = req.body;

  // Check if user already exists
  const existingUser = db.users.find((u) => u.email === email);
  if (existingUser) {
    throw new ApiError(400, "User with this email already exists");
  }

  // Hash password (NFR4)
  const hashedPassword = await bcrypt.hash(password, 10);

  // Create user
  const user: User = {
    id: db.generateId("user"),
    name,
    email,
    password: hashedPassword,
    has2FA: enable2FA || false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.users.push(user);

  // Create default settings
  const defaultSettings = {
    userId: user.id,
    voice: {
      accent: "us" as const,
      speed: 1.0,
      pitch: 1.0,
    },
    audio: {
      microphoneSensitivity: 50,
      echoCancellation: true,
      noiseReduction: true,
      autoGainControl: true,
    },
    language: "en" as const,
    notifications: true,
    updatedAt: new Date().toISOString(),
  };
  db.settings.push(defaultSettings);

  // Return user profile (without password)
  const userProfile: UserProfile = {
    id: user.id,
    name: user.name,
    email: user.email,
    has2FA: user.has2FA,
    createdAt: user.createdAt,
  };

  const response: ApiResponse<{ user: UserProfile; qrCode?: string }> = {
    success: true,
    data: {
      user: userProfile,
      qrCode: user.has2FA ? "mock-qr-code-base64" : undefined,
    },
    message: "Account created successfully",
  };

  res.status(201).json(response);
});

// POST /api/auth/login - User login (FR1)
export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  // Find user
  const user = db.users.find((u) => u.email === email);
  console.log("db.users", db.users);
  console.log(req.body, "req.body");
  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  // Verify password
  const isPasswordValid = bcrypt.compareSync(password, user.password);
  console.log(isPasswordValid, "isPasswordValid");
  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid email or password");
  }

  const userProfile: UserProfile = {
    id: user.id,
    name: user.name,
    email: user.email,
    has2FA: user.has2FA,
    createdAt: user.createdAt,
  };

  const response: ApiResponse<{ user: UserProfile; requires2FA: boolean }> = {
    success: true,
    data: {
      user: userProfile,
      requires2FA: user.has2FA,
    },
    message: user.has2FA ? "2FA verification required" : "Login successful",
  };

  res.json(response);
});

// POST /api/auth/logout - User logout (FR1)
export const logout = asyncHandler(async (req: Request, res: Response) => {
  // In a real implementation, this would invalidate the JWT token
  const response: ApiResponse = {
    success: true,
    message: "Logged out successfully",
  };

  res.json(response);
});

// POST /api/auth/forgot-password - Request password reset (NFR2)
export const forgotPassword = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { email } = req.body;

    // Find user
    const user = db.users.find((u) => u.email === email);
    if (!user) {
      // Don't reveal if email exists for security
      const response: ApiResponse = {
        success: true,
        message:
          "If an account exists, a password reset code will be sent within 3 minutes",
      };
      res.json(response);
      return;
    }

    // Generate reset code
    const code = generateCode();
    const resetToken = {
      email,
      code,
      expiresAt: new Date(Date.now() + 3 * 60 * 1000).toISOString(), // 3 minutes (NFR2)
      createdAt: new Date().toISOString(),
    };

    // Remove any existing tokens for this email
    db.passwordResetTokens = db.passwordResetTokens.filter(
      (t) => t.email !== email
    );
    db.passwordResetTokens.push(resetToken);

    // In a real implementation, send email here
    console.log(`Password reset code for ${email}: ${code}`);

    const response: ApiResponse = {
      success: true,
      message: "Password reset code sent. Check your email within 3 minutes.",
    };

    res.json(response);
  }
);

// POST /api/auth/reset-password - Reset password with code (NFR2)
export const resetPassword = asyncHandler(
  async (req: Request, res: Response) => {
    const { email, code, newPassword } = req.body;

    // Find reset token
    const token = db.passwordResetTokens.find(
      (t) => t.email === email && t.code === code
    );
    if (!token) {
      throw new ApiError(400, "Invalid or expired reset code");
    }

    // Check if token expired
    if (new Date(token.expiresAt) < new Date()) {
      throw new ApiError(400, "Reset code has expired");
    }

    // Find user
    const user = db.users.find((u) => u.email === email);
    if (!user) {
      throw new ApiError(404, "User not found");
    }

    // Hash new password (NFR4)
    user.password = await bcrypt.hash(newPassword, 10);
    user.updatedAt = new Date().toISOString();

    // Remove used token
    db.passwordResetTokens = db.passwordResetTokens.filter(
      (t) => t.email !== email
    );

    const response: ApiResponse = {
      success: true,
      message: "Password reset successfully",
    };

    res.json(response);
  }
);
