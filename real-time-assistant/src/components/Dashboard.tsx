import React, { useState, useEffect } from "react";
import {
  Flame,
  Target,
  Trophy,
  Mic,
  MessageSquare,
  Calendar,
  TrendingUp,
} from "lucide-react";
import { userAPI } from "../services/api";

interface DashboardProps {
  language: "en" | "tr";
  onStartSession?: (mode: "daily" | "interview" | "academic") => void;
}

export function Dashboard({ language, onStartSession }: DashboardProps) {
  const [selectedLevel, setSelectedLevel] = useState("B1");
  const [selectedPurpose, setSelectedPurpose] = useState("daily");
  const [streakData, setStreakData] = useState({
    currentStreak: 0,
    longestStreak: 0,
  });
  const [isLoadingStreaks, setIsLoadingStreaks] = useState(true);
  const [lastSessionScores, setLastSessionScores] = useState({
    pronunciation: 92,
    fluency: 88,
    accuracy: 90,
  });

  // Fetch streak data on mount
  useEffect(() => {
    const fetchStreaks = async () => {
      try {
        const response = await userAPI.getStreaks();
        if (response.success && response.data) {
          setStreakData(response.data);
        }
      } catch (error) {
        console.error("Failed to fetch streaks:", error);
      } finally {
        setIsLoadingStreaks(false);
      }
    };

    fetchStreaks();
  }, []);

  const t = {
    en: {
      todayStreak: "Today's Streak",
      days: "days",
      keepGoing: "Keep it up!",
      lastSession: "Last Session Score",
      pronunciation: "Pronunciation",
      fluency: "Fluency",
      accuracy: "Accuracy",
      viewDetails: "View Details",
      nextGoal: "Next Goal",
      sessionsToGo: "sessions to go",
      practiceModes: "Practice Modes",
      dailyConversation: "Daily Conversation",
      dailyDesc: "Practice everyday English with natural AI conversations",
      jobInterview: "Job Interview",
      jobDesc: "Prepare for professional interviews with realistic scenarios",
      academicInstructor: "Academic Instructor",
      academicDesc: "Master academic English for university and research",
      startVoiceSession: "Start Voice Session",
      startChatSession: "Start Chat Session",
      levelAndPurpose: "Level & Learning Purpose",
      selectLevel: "Select Your Level",
      selectPurpose: "Select Purpose",
      daily: "Daily Conversation",
      academic: "Academic English",
      interview: "Job Interview",
      recentActivity: "Recent Activity",
      practiced: "Practiced",
      minutes: "min",
    },
    tr: {
      todayStreak: "Bugünkü Seri",
      days: "gün",
      keepGoing: "Devam et!",
      lastSession: "Son Oturum Puanı",
      pronunciation: "Telaffuz",
      fluency: "Akıcılık",
      accuracy: "Doğruluk",
      viewDetails: "Detayları Gör",
      nextGoal: "Sonraki Hedef",
      sessionsToGo: "oturum kaldı",
      practiceModes: "Pratik Modları",
      dailyConversation: "Günlük Konuşma",
      dailyDesc: "Doğal AI konuşmalarıyla günlük İngilizce pratik yapın",
      jobInterview: "İş Görüşmesi",
      jobDesc: "Gerçekçi senaryolarla profesyonel görüşmelere hazırlanın",
      academicInstructor: "Akademik Eğitmen",
      academicDesc: "Üniversite ve araştırma için akademik İngilizce ustalaşın",
      startVoiceSession: "Sesli Oturum Başlat",
      startChatSession: "Sohbet Oturumu Başlat",
      levelAndPurpose: "Seviye & Öğrenme Amacı",
      selectLevel: "Seviyenizi Seçin",
      selectPurpose: "Amaç Seçin",
      daily: "Günlük Konuşma",
      academic: "Akademik İngilizce",
      interview: "İş Görüşmesi",
      recentActivity: "Son Aktiviteler",
      practiced: "Pratik yapıldı",
      minutes: "dk",
    },
  };

  const content = t[language];

  const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];

  const practiceCards = [
    {
      id: "daily",
      title: content.dailyConversation,
      description: content.dailyDesc,
      color: "from-blue-500 to-cyan-500",
      icon: MessageSquare,
    },
    {
      id: "interview",
      title: content.jobInterview,
      description: content.jobDesc,
      color: "from-purple-500 to-pink-500",
      icon: Target,
    },
    {
      id: "academic",
      title: content.academicInstructor,
      description: content.academicDesc,
      color: "from-orange-500 to-red-500",
      icon: Trophy,
    },
  ];

  const handleStartVoice = (mode: string) => {
    // FR4: Start voice session
    console.log("Starting voice session:", mode);
    const modeType =
      mode === content.dailyConversation
        ? "daily"
        : mode === content.jobInterview
        ? "interview"
        : "academic";
    onStartSession?.(modeType);
  };

  const handleStartChat = (mode: string) => {
    // FR20: Start chat session
    console.log("Starting chat session:", mode);
    const modeType =
      mode === content.dailyConversation
        ? "daily"
        : mode === content.jobInterview
        ? "interview"
        : "academic";
    onStartSession?.(modeType);
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards - FR7 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Today's Streak */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3
              className="text-gray-700 dark:text-gray-300"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "14px",
              }}
            >
              {content.todayStreak}
            </h3>
            <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
              <Flame className="w-5 h-5 text-orange-600 dark:text-orange-400" />
            </div>
          </div>
          <div className="flex items-end gap-2">
            <span
              className="text-gray-900 dark:text-white"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 700,
                fontSize: "36px",
              }}
            >
              {isLoadingStreaks ? "..." : streakData.currentStreak}
            </span>
            <span
              className="text-gray-500 dark:text-gray-400 mb-2"
              style={{ fontFamily: "Inter, sans-serif", fontSize: "16px" }}
            >
              {content.days}
            </span>
          </div>
          <p
            className="text-green-600 dark:text-green-400 text-sm mt-2"
            style={{ fontFamily: "Inter, sans-serif", fontWeight: 500 }}
          >
            {content.keepGoing}
          </p>
        </div>

        {/* Last Session Score */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3
              className="text-gray-700 dark:text-gray-300"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "14px",
              }}
            >
              {content.lastSession}
            </h3>
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400 text-sm">
                {content.pronunciation}
              </span>
              <span className="text-green-600 dark:text-green-400 font-semibold">
                {lastSessionScores.pronunciation}%
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400 text-sm">
                {content.fluency}
              </span>
              <span className="text-blue-600 dark:text-blue-400 font-semibold">
                {lastSessionScores.fluency}%
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600 dark:text-gray-400 text-sm">
                {content.accuracy}
              </span>
              <span className="text-purple-600 dark:text-purple-400 font-semibold">
                {lastSessionScores.accuracy}%
              </span>
            </div>
          </div>
          <button className="w-full mt-4 py-2 text-[#4A6CF7] dark:text-[#6B8EF8] hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-all text-sm font-medium">
            {content.viewDetails}
          </button>
        </div>

        {/* Next Goal */}
        <div className="bg-gradient-to-br from-[#4A6CF7] to-purple-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <h3
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "14px",
              }}
            >
              {content.nextGoal}
            </h3>
            <Trophy className="w-5 h-5" />
          </div>
          <div className="mb-4">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-4 h-4" />
              <span
                style={{ fontFamily: "Inter, sans-serif", fontSize: "13px" }}
              >
                {language === "en"
                  ? "30-Day Challenge"
                  : "30 Günlük Meydan Okuma"}
              </span>
            </div>
            <div className="w-full bg-white/20 rounded-full h-2 mb-2">
              <div
                className="bg-white h-2 rounded-full"
                style={{ width: "70%" }}
              ></div>
            </div>
            <p
              style={{ fontFamily: "Inter, sans-serif", fontSize: "12px" }}
              className="opacity-90"
            >
              21/30 {content.days} • 9 {content.sessionsToGo}
            </p>
          </div>
        </div>
      </div>

      {/* Level & Purpose Selection - FR8 */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm">
        <h3
          className="text-gray-900 dark:text-white mb-4"
          style={{
            fontFamily: "Inter, sans-serif",
            fontWeight: 600,
            fontSize: "16px",
          }}
        >
          {content.levelAndPurpose}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Level Selection */}
          <div>
            <label
              className="block text-gray-700 dark:text-gray-300 mb-2 text-sm"
              style={{ fontFamily: "Inter, sans-serif", fontWeight: 500 }}
            >
              {content.selectLevel}
            </label>
            <div className="flex gap-2">
              {levels.map((level) => (
                <button
                  key={level}
                  onClick={() => setSelectedLevel(level)}
                  className={`flex-1 py-2 px-3 rounded-lg transition-all ${
                    selectedLevel === level
                      ? "bg-[#4A6CF7] text-white shadow-lg"
                      : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                  }`}
                  style={{
                    fontFamily: "Inter, sans-serif",
                    fontWeight: 600,
                    fontSize: "14px",
                  }}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {/* Purpose Selection */}
          <div>
            <label
              className="block text-gray-700 dark:text-gray-300 mb-2 text-sm"
              style={{ fontFamily: "Inter, sans-serif", fontWeight: 500 }}
            >
              {content.selectPurpose}
            </label>
            <select
              value={selectedPurpose}
              onChange={(e) => setSelectedPurpose(e.target.value)}
              className="w-full py-2 px-4 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#4A6CF7] focus:border-transparent outline-none"
              style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
            >
              <option value="daily">{content.daily}</option>
              <option value="academic">{content.academic}</option>
              <option value="interview">{content.interview}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Practice Modes - FR3 */}
      <div>
        <h3
          className="text-gray-900 dark:text-white mb-4"
          style={{
            fontFamily: "Inter, sans-serif",
            fontWeight: 600,
            fontSize: "20px",
          }}
        >
          {content.practiceModes}
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {practiceCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-lg transition-all overflow-hidden"
              >
                {/* Card Header */}
                <div
                  className={`bg-gradient-to-r ${card.color} p-6 text-white`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <Icon className="w-8 h-8" />
                    <div className="px-3 py-1 bg-white/20 backdrop-blur-sm rounded-full text-xs font-medium">
                      {selectedLevel}
                    </div>
                  </div>
                  <h4
                    className="mb-2"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontWeight: 700,
                      fontSize: "18px",
                    }}
                  >
                    {card.title}
                  </h4>
                  <p
                    className="text-white/90 text-sm"
                    style={{ fontFamily: "Inter, sans-serif" }}
                  >
                    {card.description}
                  </p>
                </div>

                {/* Card Actions */}
                <div className="p-6 space-y-3">
                  {/* FR4: Voice Session Button */}
                  <button
                    onClick={() => handleStartVoice(card.title)}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all shadow-md hover:shadow-lg"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontWeight: 600,
                      fontSize: "14px",
                    }}
                  >
                    <Mic className="w-4 h-4" />
                    {content.startVoiceSession}
                  </button>

                  {/* FR20: Chat Session Button */}
                  <button
                    onClick={() => handleStartChat(card.title)}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-white dark:bg-gray-700 border-2 border-[#4A6CF7] dark:border-[#6B8EF8] text-[#4A6CF7] dark:text-[#6B8EF8] hover:bg-gray-50 dark:hover:bg-gray-600 rounded-lg transition-all"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontWeight: 600,
                      fontSize: "14px",
                    }}
                  >
                    <MessageSquare className="w-4 h-4" />
                    {content.startChatSession}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
