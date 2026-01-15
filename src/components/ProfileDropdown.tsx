import React, { useState, useRef, useEffect } from "react";
import {
  User,
  Settings,
  BarChart3,
  BookOpen,
  LogOut,
} from "lucide-react";
import { authAPI, dashboardAPI } from "../services/api";
import { useAuth } from "../contexts/AuthContext";

interface ProfileDropdownProps {
  language: "en" | "tr";
  onNavigate: (page: string) => void;
  onLogout: () => void;
}

export function ProfileDropdown({
  language,
  onNavigate,
  onLogout,
}: ProfileDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [stats, setStats] = useState({
    currentLevel: "A1",
    currentStreak: 0,
    sessionsCompleted: 0,
    practiceTime: 0,
    averageScore: 0,
  });
  const [isLoading, setIsLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  // Get user initials for avatar
  const getInitials = (name?: string) => {
    if (!name || typeof name !== 'string') return "U";
    const trimmedName = name.trim();
    if (!trimmedName) return "U";
    
    const parts = trimmedName.split(" ").filter(part => part.length > 0);
    if (parts.length >= 2) {
      const first = parts[0]?.[0] || "";
      const second = parts[1]?.[0] || "";
      if (first && second) {
        return (first + second).toUpperCase();
      }
      return first ? first.toUpperCase() : "U";
    }
    return trimmedName[0]?.toUpperCase() || "U";
  };

  const displayName = user?.name || "User";
  const displayEmail = user?.email || "user@example.com";
  const initials = getInitials(user?.name);

  const t = {
    en: {
      profile: "Profile",
      settings: "Settings",
      reports: "Reports",
      vocabulary: "Vocabulary",
      logout: "Logout",
      level: "Level B2",
      streak: "7 day streak",
      premium: "Upgrade to Premium",
    },
    tr: {
      profile: "Profil",
      settings: "Ayarlar",
      reports: "Raporlar",
      vocabulary: "Kelime Deposu",
      logout: "Çıkış",
      level: "Seviye B2",
      streak: "7 günlük seri",
      premium: "Premium'a Yükselt",
    },
  };

  const content = t[language] || t.en;

  // Fetch stats when component mounts or user changes
  useEffect(() => {
    const fetchStats = async () => {
      if (!user) return;
      
      setIsLoading(true);
      try {
        const response = await dashboardAPI.getStats();
        if (response.success && response.data) {
          setStats({
            currentLevel: response.data.level || response.data.currentLevel || "A1",
            currentStreak: response.data.streak || response.data.streakData?.currentStreak || 0,
            sessionsCompleted: response.data.sessionsCompleted || 0,
            practiceTime: response.data.practiceTime || 0, // minutes
            averageScore: response.data.averageScore || 0,
          });
        }
      } catch (error) {
        console.error("Failed to fetch stats:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleNavigate = (page: string) => {
    onNavigate(page);
    setIsOpen(false);
  };

  const handleLogout = async () => {
    setIsOpen(false);
    setIsLoggingOut(true);

    try {
      // Call API logout
      await authAPI.logout();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setIsLoggingOut(false);
      // Call parent logout handler to update app state
      onLogout();
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
      >
        <div
          className="w-5 h-5 bg-gradient-to-br from-[#4A6CF7] to-purple-600 rounded-full flex items-center justify-center text-white"
          style={{
            fontFamily: "Inter, sans-serif",
            fontWeight: 600,
            fontSize: "12px",
          }}
        >
          {initials}
        </div>
        <div className="hidden md:block text-left">
          <div
            className="text-sm font-medium text-gray-900 dark:text-white"
            style={{ fontFamily: "Inter, sans-serif" }}
          >
            {displayName}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {displayEmail}
          </div>
        </div>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden z-50">
          {/* Profile Header */}
          <div className="p-4 bg-gradient-to-br from-[#4A6CF7] to-purple-600 text-white">
            <div className="flex items-center gap-3 mb-3">
              <div
                className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-white"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 700,
                  fontSize: "24px",
                }}
              >
                {initials}
              </div>
              <div className="flex-1">
                <h3
                  className="font-semibold text-lg"
                  style={{ fontFamily: "Inter, sans-serif" }}
                >
                  {displayName}
                </h3>
                <p className="text-sm opacity-90">{displayEmail}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-sm">
              <div className="px-3 py-1 bg-white/20 backdrop-blur-sm rounded-full">
                {language === "en" ? `Level ${stats.currentLevel}` : `Seviye ${stats.currentLevel}`}
              </div>
              <div className="flex items-center gap-1 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-full">
                <span>🔥</span>
                <span>
                  {stats.currentStreak} {language === "en" ? "day streak" : "günlük seri"}
                </span>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-2 p-3 border-b border-gray-200 dark:border-gray-700">
            <div className="text-center">
              <div className="text-xl font-bold text-[#4A6CF7] dark:text-[#6B8EF8]">
                {isLoading ? "..." : stats.sessionsCompleted}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                {language === "en" ? "Sessions" : "Oturum"}
              </div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-purple-600 dark:text-purple-400">
                {isLoading ? "..." : `${Math.round(stats.practiceTime / 60)}h`}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                {language === "en" ? "Hours" : "Saat"}
              </div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-green-600 dark:text-green-400">
                {isLoading ? "..." : `${Math.round(stats.averageScore)}%`}
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-400">
                {language === "en" ? "Score" : "Puan"}
              </div>
            </div>
          </div>

          {/* Menu Items */}
          <div className="p-2">
            <button
              onClick={() => handleNavigate("profile")}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-all text-left"
              style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
            >
              <User className="w-5 h-5" />
              {content.profile}
            </button>

            <button
              onClick={() => handleNavigate("reports")}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-all text-left"
              style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
            >
              <BarChart3 className="w-5 h-5" />
              {content.reports}
            </button>

            <button
              onClick={() => handleNavigate("vocabulary")}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-all text-left"
              style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
            >
              <BookOpen className="w-5 h-5" />
              {content.vocabulary}
            </button>

            <button
              onClick={() => handleNavigate("settings")}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-all text-left"
              style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
            >
              <Settings className="w-5 h-5" />
              {content.settings}
            </button>
          </div>

          {/* Logout */}
          <div className="p-2 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
            >
              <LogOut className="w-5 h-5" />
              {isLoggingOut
                ? language === "en"
                  ? "Logging out..."
                  : "Çıkış yapılıyor..."
                : content.logout}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
