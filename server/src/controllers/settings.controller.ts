import { Request, Response } from "express";
import { db } from "../config/db";
import {
  ApiResponse,
  UserSettings,
  VoiceSettings,
  AudioSettings,
} from "../types";
import { asyncHandler } from "../middleware/error.middleware";

// Helper to get or create settings
const getOrCreateSettings = (userId: string): UserSettings => {
  let settings = db.settings.find((s) => s.userId === userId);

  if (!settings) {
    settings = {
      userId,
      voice: {
        accent: "us",
        speed: 1.0,
        pitch: 1.0,
      },
      audio: {
        microphoneSensitivity: 50,
        echoCancellation: true,
        noiseReduction: true,
        autoGainControl: true,
      },
      language: "en",
      notifications: true,
      updatedAt: new Date().toISOString(),
    };
    db.settings.push(settings);
  }

  return settings;
};

// GET /api/settings - Get user settings (FR15, FR19)
export const getSettings = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const settings = getOrCreateSettings(userId);

  const response: ApiResponse<UserSettings> = {
    success: true,
    data: settings,
  };

  res.json(response);
});

// PUT /api/settings - Update general settings (FR15, FR19)
export const updateSettings = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.userId!;
    const { language, notifications } = req.body;

    const settings = getOrCreateSettings(userId);

    if (language !== undefined) settings.language = language;
    if (notifications !== undefined) settings.notifications = notifications;
    settings.updatedAt = new Date().toISOString();

    const response: ApiResponse<UserSettings> = {
      success: true,
      data: settings,
      message: "Settings updated successfully",
    };

    res.json(response);
  }
);

// PUT /api/settings/voice - Update AI voice settings (FR11)
export const updateVoiceSettings = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.userId!;
    const { accent, speed, pitch } = req.body;

    const settings = getOrCreateSettings(userId);

    if (accent !== undefined) settings.voice.accent = accent;
    if (speed !== undefined) settings.voice.speed = speed;
    if (pitch !== undefined) settings.voice.pitch = pitch;
    settings.updatedAt = new Date().toISOString();

    const response: ApiResponse<VoiceSettings> = {
      success: true,
      data: settings.voice,
      message: "Voice settings updated successfully",
    };

    res.json(response);
  }
);

// PUT /api/settings/audio - Update audio settings (FR15)
export const updateAudioSettings = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.userId!;
    const {
      microphoneSensitivity,
      echoCancellation,
      noiseReduction,
      autoGainControl,
    } = req.body;

    const settings = getOrCreateSettings(userId);

    if (microphoneSensitivity !== undefined)
      settings.audio.microphoneSensitivity = microphoneSensitivity;
    if (echoCancellation !== undefined)
      settings.audio.echoCancellation = echoCancellation;
    if (noiseReduction !== undefined)
      settings.audio.noiseReduction = noiseReduction;
    if (autoGainControl !== undefined)
      settings.audio.autoGainControl = autoGainControl;
    settings.updatedAt = new Date().toISOString();

    const response: ApiResponse<AudioSettings> = {
      success: true,
      data: settings.audio,
      message: "Audio settings updated successfully",
    };

    res.json(response);
  }
);

// GET /api/settings/audio - Get audio settings (FR15)
export const getAudioSettings = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.userId!;
    const settings = getOrCreateSettings(userId);

    const response: ApiResponse<AudioSettings> = {
      success: true,
      data: settings.audio,
    };

    res.json(response);
  }
);
