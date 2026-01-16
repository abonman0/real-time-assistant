import React, { useState, useEffect } from "react";
import {
  Mic,
  Zap,
  Target,
  Globe,
  MessageCircle,
  Briefcase,
  GraduationCap,
  Languages,
  Moon,
  Sun,
} from "lucide-react";
import { ImageWithFallback } from "./components/figma/ImageWithFallback";
import { LoginModal } from "./components/LoginModal";
import { SignupModal } from "./components/SignupModal";
import { ForgotPasswordModal } from "./components/ForgotPasswordModal";
import { ResetPasswordModal } from "./components/ResetPasswordModal";
import { PracticeModeCard } from "./components/PracticeModeCard";
import { Footer } from "./components/Footer";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { DashboardPage } from "./pages/DashboardPage";
import { PracticeChatsPage } from "./pages/PracticeChatsPage";
import { SpeakingTest } from "./components/SpeakingTest";
import { Reports } from "./components/Reports";
import { ProfilePage } from "./components/ProfilePage";
import { SettingsPage } from "./components/SettingsPage";
import { Vocabulary } from "./components/Vocabulary";
import { guestAPI, userAPI } from "./services/api";
import { useAuth } from "./contexts/AuthContext";

export default function App() {
  const { isAuthenticated, isLoading, logout, login: refreshAuth } = useAuth();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSignupModal, setShowSignupModal] = useState(false);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [resetToken, setResetToken] = useState<string>("");
  const [language, setLanguage] = useState<"en" | "tr">("en");
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [activePage, setActivePage] = useState("home");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isGuest, setIsGuest] = useState(() => localStorage.getItem("isGuest") === "true");

  // Initialize dark mode from localStorage or system preference
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;

    if (savedTheme === "dark" || (!savedTheme && prefersDark)) {
      setIsDarkMode(true);
      document.documentElement.classList.add("dark");
    }

  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const token = params.get("resetToken") || "";
      if (token.trim()) {
        setResetToken(token);
        setShowResetPasswordModal(true);
        setShowLoginModal(false);
        setShowSignupModal(false);
        setShowForgotPasswordModal(false);
      }
    } catch {
      // ignore
    }
  }, []);

  const clearResetTokenFromUrl = () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete("resetToken");
      window.history.replaceState({}, "", url.toString());
    } catch {
      // ignore
    }
  };

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => {
      const newValue = !prev;
      if (newValue) {
        document.documentElement.classList.add("dark");
        localStorage.setItem("theme", "dark");
      } else {
        document.documentElement.classList.remove("dark");
        localStorage.setItem("theme", "light");
      }

      // Persist to backend if authenticated
      if (isAuthenticated) {
        userAPI
          .updatePreferences({ theme: newValue ? "dark" : "light" })
          .catch((err) => {
            console.error("Failed to save theme preference:", err);
          });
      }

      return newValue;
    });
  };

  const handleResetPasswordSuccess = async () => {
    clearResetTokenFromUrl();
    setShowResetPasswordModal(false);
    setResetToken("");

    try {
      await logout();
    } catch {
      // ignore
    }

    setIsGuest(false);
    localStorage.removeItem("isGuest");
    setActivePage("home");
    setShowLoginModal(true);
  };

  const toggleLanguage = () => {
    setLanguage((prev) => {
      const newLang = prev === "en" ? "tr" : "en";

      // Persist to backend if authenticated
      if (isAuthenticated) {
        userAPI.updatePreferences({ language: newLang }).catch((err) => {
          console.error("Failed to save language preference:", err);
        });
      }

      return newLang;
    });
  };

  const handleGetStarted = () => {
    setShowSignupModal(true);
  };

  const handleLogin = () => {
    setShowLoginModal(true);
  };

  const handleLoginSuccess = () => {
    refreshAuth(); // Refresh user data from context
    setIsGuest(localStorage.getItem("isGuest") === "true");
    setShowLoginModal(false);
  };

  const handleSignupSuccess = () => {
    refreshAuth(); // Refresh user data from context
    setIsGuest(localStorage.getItem("isGuest") === "true");
    setShowSignupModal(false);
  };

  useEffect(() => {
    if (isGuest && activePage === "test") {
      setActivePage("home");
    }
  }, [isGuest, activePage]);

  const handleGuestAccess = async () => {
    try {
      const response = await guestAPI.startGuestSession();
      if (response.success && response.data?.user) {
        localStorage.setItem("userId", response.data.user.id);
        localStorage.setItem("isGuest", "true");
        setIsGuest(true);
        refreshAuth();
      }
    } catch (error) {
      console.error("Guest login failed:", error);
    }
  };

  const handleOpenSettings = () => {
    setActivePage("settings");
  };

  const handleLogout = async () => {
    if (
      confirm(
        language === "en"
          ? "Are you sure you want to logout?"
          : "Çıkış yapmak istediğinizden emin misiniz?"
      )
    ) {
      await logout(); // Use context logout
      setIsGuest(false);
      localStorage.removeItem("isGuest");
      setActivePage("home");
    }
  };

  // Avoid auth flicker on hard refresh: wait for auth bootstrap before deciding which UI to show.
  // (Guest mode is read synchronously from localStorage, so it won't flicker.)
  if (isLoading && !isGuest) {
    return <div className="min-h-screen bg-gray-50 dark:bg-gray-900" />;
  }

  // If logged in or guest, show dashboard
  const isLoggedIn = isAuthenticated || isGuest;
  if (isLoggedIn) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Sidebar
          activePage={activePage}
          onNavigate={setActivePage}
          language={language}
          isGuest={isGuest}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />
        <TopBar
          language={language}
          isDarkMode={isDarkMode}
          onToggleLanguage={toggleLanguage}
          onToggleDarkMode={toggleDarkMode}
          onOpenSettings={handleOpenSettings}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onNavigate={setActivePage}
          onLogout={handleLogout}
        />

        <main className="px-4 pb-4 lg:px-6 lg:pb-6" style={{ paddingTop: 64 }}>
          {activePage === "home" && <DashboardPage language={language} />}
          {activePage === "practice" && <PracticeChatsPage language={language} />}
          {activePage === "test" && !isGuest && <SpeakingTest language={language} />}
          {activePage === "vocabulary" && <Vocabulary language={language} />}
          {activePage === "reports" && <Reports language={language} />}
          {activePage === "settings" && (
            <SettingsPage
              language={language}
              isDarkMode={isDarkMode}
              onToggleDarkMode={toggleDarkMode}
              currentLanguage={language}
              onToggleLanguage={toggleLanguage}
            />
          )}
          {activePage === "profile" && <ProfilePage language={language} />}
        </main>

        <ResetPasswordModal
          isOpen={showResetPasswordModal}
          onClose={() => {
            setShowResetPasswordModal(false);
            clearResetTokenFromUrl();
            setResetToken("");
          }}
          token={resetToken}
          language={language}
          onResetSuccess={handleResetPasswordSuccess}
        />
      </div>
    );
  }

  // Landing page content
  const t = {
    en: {
      logo: "SpeakAI",
      headline: "Practice English Speaking in Real-Time",
      subtitle:
        "Daily conversations, job interviews, and academic English — powered by AI.",
      getStarted: "Get Started",
      login: "Log In",
      tryAsGuest: "Try as Guest",
      practiceModes: "Choose Your Practice Mode",
      dailyConversation: "Daily Conversation",
      dailyDesc: "Practice everyday English with natural conversations",
      jobInterview: "Job Interview",
      jobDesc: "Prepare for professional interviews with AI feedback",
      academicInstructor: "Academic Instructor",
      academicDesc: "Master academic English for university and research",
      feature1: "Real-time speech processing within milliseconds",
      feature2: "Accurate pronunciation scoring",
      feature3: "Supports English–Turkish language toggle",
      rightCaption: "Start speaking with AI instantly.",
      footer: "© 2025 SpeakAI",
    },
    tr: {
      logo: "SpeakAI",
      headline: "Gerçek Zamanlı İngilizce Konuşma Pratiği",
      subtitle:
        "Günlük konuşmalar, iş görüşmeleri ve akademik İngilizce — yapay zeka destekli.",
      getStarted: "Başlayın",
      login: "Giriş Yap",
      tryAsGuest: "Misafir Olarak Dene",
      practiceModes: "Pratik Modunuzu Seçin",
      dailyConversation: "Günlük Konuşma",
      dailyDesc: "Doğal konuşmalarla günlük İngilizce pratik yapın",
      jobInterview: "İş Görüşmesi",
      jobDesc: "AI geri bildirimi ile profesyonel görüşmelere hazırlanın",
      academicInstructor: "Akademik Eğitmen",
      academicDesc: "Üniversite ve araştırma için akademik İngilizce ustalaşın",
      feature1: "Milisaniyeler içinde gerçek zamanlı konuşma işleme",
      feature2: "Doğru telaffuz puanlama",
      feature3: "İngilizce–Türkçe dil değiştirmeyi destekler",
      rightCaption: "AI ile anında konuşmaya başlayın.",
      footer: "© 2025 SpeakAI",
    },
  };

  const content = t[language];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F5F7FF] to-[#EEF1FF] dark:bg-gradient-to-br dark:from-[#1F2937] dark:to-[#374151]">
      {/* Desktop Layout */}
      <div className="hidden lg:flex items-center justify-center p-8 min-h-screen">
        <div className="max-w-[1440px] w-full min-h-[1024px] grid grid-cols-12 gap-8 items-center">
          {/* LEFT SIDE CONTENT */}
          <div className="col-span-6 flex flex-col justify-center space-y-8 pl-12">
            {/* Logo and Controls */}
            <div className="flex items-center justify-between">
              <h1
                className="text-[#4A6CF7] dark:text-[#6B8EF8]"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 700,
                  fontSize: "26px",
                }}
              >
                {content.logo}
              </h1>

              <div className="flex items-center gap-3">
                <button
                  onClick={toggleDarkMode}
                  className="flex items-center gap-2 px-4 py-2 bg-white/60 dark:bg-gray-700/60 backdrop-blur-sm border border-white/80 dark:border-gray-600/80 rounded-lg hover:bg-white dark:hover:bg-gray-700 transition-all"
                  aria-label="Toggle dark mode"
                >
                  {isDarkMode ? (
                    <Sun className="w-5 h-5 text-yellow-500" />
                  ) : (
                    <Moon className="w-5 h-5 text-gray-700" />
                  )}
                </button>

                <button
                  onClick={toggleLanguage}
                  className="flex items-center gap-2 px-4 py-2 bg-white/60 dark:bg-gray-700/60 backdrop-blur-sm border border-white/80 dark:border-gray-600/80 rounded-lg hover:bg-white dark:hover:bg-gray-700 transition-all"
                  style={{
                    fontFamily: "Inter, sans-serif",
                    fontSize: "14px",
                    fontWeight: 500,
                  }}
                >
                  <Languages className="w-4 h-4 text-[#4A6CF7] dark:text-[#6B8EF8]" />
                  <span className="text-gray-700 dark:text-gray-300">
                    {language === "en" ? "English" : "Türkçe"}
                  </span>
                </button>
              </div>
            </div>

            {/* Main Headline */}
            <div className="space-y-4">
              <h2
                className="text-gray-900 dark:text-white leading-tight"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 700,
                  fontSize: "56px",
                }}
              >
                {content.headline}
              </h2>

              <p
                className="text-gray-600 dark:text-gray-400 max-w-xl"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "20px",
                  lineHeight: "1.6",
                }}
              >
                {content.subtitle}
              </p>
            </div>

            {/* CTA Buttons */}
            <div className="flex items-center gap-4">
              <button
                onClick={handleGetStarted}
                className="px-8 py-4 bg-[#4A6CF7] text-white rounded-lg hover:bg-[#3A5CE7] transition-colors shadow-lg shadow-blue-200 dark:shadow-blue-900/30"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 600,
                  fontSize: "16px",
                }}
              >
                {content.getStarted}
              </button>
              <button
                onClick={handleLogin}
                className="px-8 py-4 bg-white dark:bg-gray-800 text-[#4A6CF7] dark:text-[#6B8EF8] border-2 border-[#4A6CF7] dark:border-[#6B8EF8] rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 600,
                  fontSize: "16px",
                }}
              >
                {content.login}
              </button>
              <button
                onClick={handleGuestAccess}
                className="px-8 py-4 text-gray-700 dark:text-gray-300 hover:bg-white/50 dark:hover:bg-gray-700/50 rounded-lg transition-colors"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 500,
                  fontSize: "16px",
                }}
              >
                {content.tryAsGuest}
              </button>
            </div>

            {/* Practice Modes Preview */}
            <div className="space-y-3 pt-4">
              <h3
                className="text-gray-800 dark:text-gray-200"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 600,
                  fontSize: "16px",
                }}
              >
                {content.practiceModes}
              </h3>
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-white/60 dark:bg-gray-700/60 backdrop-blur-sm rounded-lg p-3 border border-white/80 dark:border-gray-600/80 hover:shadow-md transition-all cursor-pointer">
                  <MessageCircle className="w-5 h-5 text-[#4A6CF7] dark:text-[#6B8EF8] mb-2" />
                  <p
                    className="text-gray-700 dark:text-gray-300"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "12px",
                      fontWeight: 500,
                    }}
                  >
                    {content.dailyConversation}
                  </p>
                </div>
                <div className="bg-white/60 dark:bg-gray-700/60 backdrop-blur-sm rounded-lg p-3 border border-white/80 dark:border-gray-600/80 hover:shadow-md transition-all cursor-pointer">
                  <Briefcase className="w-5 h-5 text-purple-600 dark:text-purple-400 mb-2" />
                  <p
                    className="text-gray-700 dark:text-gray-300"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "12px",
                      fontWeight: 500,
                    }}
                  >
                    {content.jobInterview}
                  </p>
                </div>
                <div className="bg-white/60 dark:bg-gray-700/60 backdrop-blur-sm rounded-lg p-3 border border-white/80 dark:border-gray-600/80 hover:shadow-md transition-all cursor-pointer">
                  <GraduationCap className="w-5 h-5 text-blue-600 dark:text-blue-400 mb-2" />
                  <p
                    className="text-gray-700 dark:text-gray-300"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "12px",
                      fontWeight: 500,
                    }}
                  >
                    {content.academicInstructor}
                  </p>
                </div>
              </div>
            </div>

            {/* Feature Chips */}
            <div className="space-y-3">
              <div className="flex items-start gap-3 bg-white/60 dark:bg-gray-700/60 backdrop-blur-sm rounded-lg p-4 max-w-xl border border-white/80 dark:border-gray-600/80">
                <div className="flex-shrink-0 w-10 h-10 bg-[#4A6CF7]/10 dark:bg-[#6B8EF8]/20 rounded-lg flex items-center justify-center">
                  <Zap className="w-5 h-5 text-[#4A6CF7] dark:text-[#6B8EF8]" />
                </div>
                <p
                  className="text-gray-700 dark:text-gray-300"
                  style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
                >
                  {content.feature1}
                </p>
              </div>

              <div className="flex items-start gap-3 bg-white/60 dark:bg-gray-700/60 backdrop-blur-sm rounded-lg p-4 max-w-xl border border-white/80 dark:border-gray-600/80">
                <div className="flex-shrink-0 w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                  <Target className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                </div>
                <p
                  className="text-gray-700 dark:text-gray-300"
                  style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
                >
                  {content.feature2}
                </p>
              </div>

              <div className="flex items-start gap-3 bg-white/60 dark:bg-gray-700/60 backdrop-blur-sm rounded-lg p-4 max-w-xl border border-white/80 dark:border-gray-600/80">
                <div className="flex-shrink-0 w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                  <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <p
                  className="text-gray-700 dark:text-gray-300"
                  style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
                >
                  {content.feature3}
                </p>
              </div>
            </div>

            <div className="pt-8">
              <p
                className="text-gray-500 dark:text-gray-400"
                style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
              >
                {content.footer}
              </p>
            </div>
          </div>

          {/* RIGHT SIDE CONTENT */}
          <div className="col-span-6 flex flex-col items-center justify-center pr-12">
            <div className="relative w-full max-w-[600px]">
              <div className="absolute inset-0 bg-gradient-to-br from-[#4A6CF7]/30 to-purple-500/30 dark:from-[#6B8EF8]/40 dark:to-purple-600/40 rounded-3xl blur-3xl animate-pulse"></div>

              <div className="relative space-y-4">
                <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-2xl p-6 border border-white/60 dark:border-gray-600/60 shadow-xl transform hover:scale-105 transition-all duration-300">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-14 h-14 bg-gradient-to-br from-[#4A6CF7] to-purple-600 rounded-2xl flex items-center justify-center animate-pulse shadow-lg">
                      <Mic className="w-8 h-8 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3
                        className="text-gray-900 dark:text-white mb-1"
                        style={{
                          fontFamily: "Inter, sans-serif",
                          fontWeight: 600,
                          fontSize: "16px",
                        }}
                      >
                        {language === "en"
                          ? "AI Speaking with You..."
                          : "AI Seninle Konuşuyor..."}
                      </h3>
                      <div className="flex items-center gap-1">
                        <div className="w-1 h-6 bg-[#4A6CF7] rounded-full animate-pulse"></div>
                        <div
                          className="w-1 h-8 bg-purple-500 rounded-full animate-pulse"
                          style={{ animationDelay: "0.1s" }}
                        ></div>
                        <div
                          className="w-1 h-4 bg-[#4A6CF7] rounded-full animate-pulse"
                          style={{ animationDelay: "0.2s" }}
                        ></div>
                        <div
                          className="w-1 h-10 bg-purple-500 rounded-full animate-pulse"
                          style={{ animationDelay: "0.3s" }}
                        ></div>
                        <div
                          className="w-1 h-6 bg-[#4A6CF7] rounded-full animate-pulse"
                          style={{ animationDelay: "0.4s" }}
                        ></div>
                        <div
                          className="w-1 h-7 bg-purple-500 rounded-full animate-pulse"
                          style={{ animationDelay: "0.5s" }}
                        ></div>
                      </div>
                    </div>
                  </div>
                  <p
                    className="text-gray-600 dark:text-gray-400 italic"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    "
                    {language === "en"
                      ? "Your pronunciation is excellent! Let's practice some more..."
                      : "Telaffuzunuz mükemmel! Biraz daha pratik yapalım..."}
                    "
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/30 dark:to-emerald-900/30 backdrop-blur-xl rounded-2xl p-5 border border-green-200 dark:border-green-800/60 shadow-lg transform hover:scale-105 transition-all duration-300">
                    <div className="flex items-center gap-2 mb-2">
                      <Target className="w-5 h-5 text-green-600 dark:text-green-400" />
                      <h4
                        className="text-green-900 dark:text-green-300"
                        style={{
                          fontFamily: "Inter, sans-serif",
                          fontWeight: 600,
                          fontSize: "13px",
                        }}
                      >
                        {language === "en" ? "Pronunciation" : "Telaffuz"}
                      </h4>
                    </div>
                    <div
                      className="text-green-700 dark:text-green-400"
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontWeight: 700,
                        fontSize: "32px",
                      }}
                    >
                      94%
                    </div>
                    <p className="text-green-600 dark:text-green-500 text-xs mt-1">
                      {language === "en" ? "Excellent!" : "Mükemmel!"}
                    </p>
                  </div>

                  <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/30 dark:to-cyan-900/30 backdrop-blur-xl rounded-2xl p-5 border border-blue-200 dark:border-blue-800/60 shadow-lg transform hover:scale-105 transition-all duration-300">
                    <div className="flex items-center gap-2 mb-2">
                      <Zap className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      <h4
                        className="text-blue-900 dark:text-blue-300"
                        style={{
                          fontFamily: "Inter, sans-serif",
                          fontWeight: 600,
                          fontSize: "13px",
                        }}
                      >
                        {language === "en" ? "Fluency" : "Akıcılık"}
                      </h4>
                    </div>
                    <div
                      className="text-blue-700 dark:text-blue-400"
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontWeight: 700,
                        fontSize: "32px",
                      }}
                    >
                      89%
                    </div>
                    <p className="text-blue-600 dark:text-blue-500 text-xs mt-1">
                      {language === "en" ? "Very Good!" : "Çok İyi!"}
                    </p>
                  </div>
                </div>

                <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-2xl p-5 border border-white/60 dark:border-gray-600/60 shadow-xl">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                    <h4
                      className="text-gray-900 dark:text-white"
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontWeight: 600,
                        fontSize: "14px",
                      }}
                    >
                      {language === "en"
                        ? "Live Transcription"
                        : "Canlı Transkripsiyon"}
                    </h4>
                  </div>
                  <p
                    className="text-gray-700 dark:text-gray-300"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "13px",
                      lineHeight: "1.6",
                    }}
                  >
                    {language === "en"
                      ? '"Hello, I would like to improve my English speaking skills through daily practice..."'
                      : '"Merhaba, günlük pratik yaparak İngilizce konuşma becerilerimi geliştirmek istiyorum..."'}
                  </p>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/30 dark:to-pink-900/30 backdrop-blur-xl rounded-2xl p-5 border border-purple-200 dark:border-purple-800/60 shadow-lg">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center">
                      <div
                        className="text-purple-700 dark:text-purple-400"
                        style={{
                          fontFamily: "Inter, sans-serif",
                          fontWeight: 700,
                          fontSize: "24px",
                        }}
                      >
                        24
                      </div>
                      <p className="text-purple-600 dark:text-purple-500 text-xs mt-1">
                        {language === "en" ? "Sessions" : "Oturum"}
                      </p>
                    </div>
                    <div className="text-center">
                      <div
                        className="text-purple-700 dark:text-purple-400"
                        style={{
                          fontFamily: "Inter, sans-serif",
                          fontWeight: 700,
                          fontSize: "24px",
                        }}
                      >
                        12h
                      </div>
                      <p className="text-purple-600 dark:text-purple-500 text-xs mt-1">
                        {language === "en" ? "Practice" : "Pratik"}
                      </p>
                    </div>
                    <div className="text-center">
                      <div
                        className="text-purple-700 dark:text-purple-400"
                        style={{
                          fontFamily: "Inter, sans-serif",
                          fontWeight: 700,
                          fontSize: "24px",
                        }}
                      >
                        92%
                      </div>
                      <p className="text-purple-600 dark:text-purple-500 text-xs mt-1">
                        {language === "en" ? "Accuracy" : "Doğruluk"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-center mt-8">
                <p
                  className="text-gray-700 dark:text-gray-300"
                  style={{
                    fontFamily: "Inter, sans-serif",
                    fontSize: "18px",
                    fontWeight: 500,
                  }}
                >
                  {content.rightCaption}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Layout */}
      <div className="lg:hidden min-h-screen p-4 sm:p-6 flex flex-col">
        <div className="flex items-center justify-between mb-8">
          <h1
            className="text-[#4A6CF7] dark:text-[#6B8EF8]"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 700,
              fontSize: "22px",
            }}
          >
            {content.logo}
          </h1>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleDarkMode}
              className="flex items-center px-3 py-2 bg-white/60 dark:bg-gray-700/60 backdrop-blur-sm border border-white/80 dark:border-gray-600/80 rounded-lg hover:bg-white dark:hover:bg-gray-700 transition-all"
              aria-label="Toggle dark mode"
            >
              {isDarkMode ? (
                <Sun className="w-4 h-4 text-yellow-500" />
              ) : (
                <Moon className="w-4 h-4 text-gray-700" />
              )}
            </button>

            <button
              onClick={toggleLanguage}
              className="flex items-center gap-2 px-3 py-2 bg-white/60 dark:bg-gray-700/60 backdrop-blur-sm border border-white/80 dark:border-gray-600/80 rounded-lg hover:bg-white dark:hover:bg-gray-700 transition-all"
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "13px",
                fontWeight: 500,
              }}
            >
              <Languages className="w-4 h-4 text-[#4A6CF7] dark:text-[#6B8EF8]" />
              <span className="text-gray-700 dark:text-gray-300">
                {language === "en" ? "EN" : "TR"}
              </span>
            </button>
          </div>
        </div>

        <div className="mb-8 space-y-3">
          <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-xl p-4 border border-white/60 dark:border-gray-600/60 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-[#4A6CF7] to-purple-600 rounded-xl flex items-center justify-center animate-pulse shadow-md">
                <Mic className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h3
                  className="text-gray-900 dark:text-white mb-1"
                  style={{
                    fontFamily: "Inter, sans-serif",
                    fontWeight: 600,
                    fontSize: "14px",
                  }}
                >
                  {language === "en" ? "AI Speaking" : "AI Konuşuyor"}
                </h3>
                <div className="flex items-center gap-1">
                  <div className="w-1 h-4 bg-[#4A6CF7] rounded-full animate-pulse"></div>
                  <div
                    className="w-1 h-6 bg-purple-500 rounded-full animate-pulse"
                    style={{ animationDelay: "0.1s" }}
                  ></div>
                  <div
                    className="w-1 h-3 bg-[#4A6CF7] rounded-full animate-pulse"
                    style={{ animationDelay: "0.2s" }}
                  ></div>
                  <div
                    className="w-1 h-7 bg-purple-500 rounded-full animate-pulse"
                    style={{ animationDelay: "0.3s" }}
                  ></div>
                  <div
                    className="w-1 h-4 bg-[#4A6CF7] rounded-full animate-pulse"
                    style={{ animationDelay: "0.4s" }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/30 dark:to-emerald-900/30 rounded-xl p-4 border border-green-200 dark:border-green-800/60">
              <div className="flex items-center gap-2 mb-1">
                <Target className="w-4 h-4 text-green-600 dark:text-green-400" />
                <span
                  className="text-green-900 dark:text-green-300 text-xs"
                  style={{ fontFamily: "Inter, sans-serif", fontWeight: 600 }}
                >
                  {language === "en" ? "Pronunciation" : "Telaffuz"}
                </span>
              </div>
              <div
                className="text-green-700 dark:text-green-400"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 700,
                  fontSize: "24px",
                }}
              >
                94%
              </div>
            </div>

            <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/30 dark:to-cyan-900/30 rounded-xl p-4 border border-blue-200 dark:border-blue-800/60">
              <div className="flex items-center gap-2 mb-1">
                <Zap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span
                  className="text-blue-900 dark:text-blue-300 text-xs"
                  style={{ fontFamily: "Inter, sans-serif", fontWeight: 600 }}
                >
                  {language === "en" ? "Fluency" : "Akıcılık"}
                </span>
              </div>
              <div
                className="text-blue-700 dark:text-blue-400"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 700,
                  fontSize: "24px",
                }}
              >
                89%
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 flex-1">
          <div className="space-y-3 text-center">
            <h2
              className="text-gray-900 dark:text-white leading-tight"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 700,
                fontSize: "32px",
              }}
            >
              {content.headline}
            </h2>

            <p
              className="text-gray-600 dark:text-gray-400"
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "16px",
                lineHeight: "1.6",
              }}
            >
              {content.subtitle}
            </p>
          </div>

          <div className="space-y-3">
            <button
              onClick={handleGetStarted}
              className="w-full px-6 py-4 bg-[#4A6CF7] text-white rounded-lg hover:bg-[#3A5CE7] transition-colors shadow-lg shadow-blue-200 dark:shadow-blue-900/30"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "16px",
              }}
            >
              {content.getStarted}
            </button>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleLogin}
                className="px-6 py-3 bg-white dark:bg-gray-800 text-[#4A6CF7] dark:text-[#6B8EF8] border-2 border-[#4A6CF7] dark:border-[#6B8EF8] rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 600,
                  fontSize: "14px",
                }}
              >
                {content.login}
              </button>
              <button
                onClick={handleGuestAccess}
                className="px-6 py-3 text-gray-700 dark:text-gray-300 bg-white/50 dark:bg-gray-700/50 hover:bg-white/70 dark:hover:bg-gray-700/70 rounded-lg transition-colors border border-white/80 dark:border-gray-600/80"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 500,
                  fontSize: "14px",
                }}
              >
                {content.tryAsGuest}
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <h3
              className="text-gray-800 dark:text-gray-200 text-center"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "16px",
              }}
            >
              {content.practiceModes}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <PracticeModeCard
                icon={MessageCircle}
                title={content.dailyConversation}
                description={content.dailyDesc}
                color="text-[#4A6CF7] dark:text-[#6B8EF8]"
                iconBg="bg-blue-50 dark:bg-blue-900/30"
              />
              <PracticeModeCard
                icon={Briefcase}
                title={content.jobInterview}
                description={content.jobDesc}
                color="text-purple-600 dark:text-purple-400"
                iconBg="bg-purple-50 dark:bg-purple-900/30"
              />
              <PracticeModeCard
                icon={GraduationCap}
                title={content.academicInstructor}
                description={content.academicDesc}
                color="text-blue-600 dark:text-blue-400"
                iconBg="bg-blue-100 dark:bg-blue-900/30"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-3 bg-white/60 dark:bg-gray-700/60 backdrop-blur-sm rounded-lg p-4 border border-white/80 dark:border-gray-600/80">
              <div className="flex-shrink-0 w-10 h-10 bg-[#4A6CF7]/10 dark:bg-[#6B8EF8]/20 rounded-lg flex items-center justify-center">
                <Zap className="w-5 h-5 text-[#4A6CF7] dark:text-[#6B8EF8]" />
              </div>
              <p
                className="text-gray-700 dark:text-gray-300"
                style={{ fontFamily: "Inter, sans-serif", fontSize: "13px" }}
              >
                {content.feature1}
              </p>
            </div>

            <div className="flex items-start gap-3 bg-white/60 dark:bg-gray-700/60 backdrop-blur-sm rounded-lg p-4 border border-white/80 dark:border-gray-600/80">
              <div className="flex-shrink-0 w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                <Target className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
              <p
                className="text-gray-700 dark:text-gray-300"
                style={{ fontFamily: "Inter, sans-serif", fontSize: "13px" }}
              >
                {content.feature2}
              </p>
            </div>

            <div className="flex items-start gap-3 bg-white/60 dark:bg-gray-700/60 backdrop-blur-sm rounded-lg p-4 border border-white/80 dark:border-gray-600/80">
              <div className="flex-shrink-0 w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <p
                className="text-gray-700 dark:text-gray-300"
                style={{ fontFamily: "Inter, sans-serif", fontSize: "13px" }}
              >
                {content.feature3}
              </p>
            </div>
          </div>

          <div className="text-center pt-6 pb-4">
            <p
              className="text-gray-500 dark:text-gray-400"
              style={{ fontFamily: "Inter, sans-serif", fontSize: "12px" }}
            >
              {content.footer}
            </p>
          </div>
        </div>
      </div>

      <Footer language={language} />

      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onSwitchToSignup={() => {
          setShowLoginModal(false);
          setShowSignupModal(true);
        }}
        onForgotPassword={() => {
          setShowLoginModal(false);
          setShowForgotPasswordModal(true);
        }}
        onLoginSuccess={handleLoginSuccess}
        language={language}
      />

      <SignupModal
        isOpen={showSignupModal}
        onClose={() => setShowSignupModal(false)}
        onSwitchToLogin={() => {
          setShowSignupModal(false);
          setShowLoginModal(true);
        }}
        onSignupSuccess={handleSignupSuccess}
        language={language}
      />

      <ForgotPasswordModal
        isOpen={showForgotPasswordModal}
        onClose={() => setShowForgotPasswordModal(false)}
        language={language}
      />

      <ResetPasswordModal
        isOpen={showResetPasswordModal}
        onClose={() => {
          setShowResetPasswordModal(false);
          clearResetTokenFromUrl();
          setResetToken("");
        }}
        token={resetToken}
        language={language}
        onResetSuccess={handleResetPasswordSuccess}
      />
    </div>
  );
}
