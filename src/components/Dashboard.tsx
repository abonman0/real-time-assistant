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
import { dashboardAPI } from "../services/api";

interface DashboardProps {
  language: "en" | "tr";
  onStartSession?: (mode: "daily" | "interview" | "academic", level: string) => void;
  onResumeSession?: (sessionId: string, mode: "daily" | "interview" | "academic") => void;
}

export function Dashboard({ language, onStartSession, onResumeSession }: DashboardProps) {
  // Kullanıcı Bilgileri
  const [userName, setUserName] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("B1");
  const [selectedPurpose, setSelectedPurpose] = useState("daily");
  const [selectedAccent, setSelectedAccent] = useState(() => {
    try {
      const settings = JSON.parse(window.localStorage.getItem("conversationSettings") || "{}");
      return settings.accent?.toLowerCase() || "us";
    } catch {
      return "us";
    }
  });
  
  // Streak Bilgileri
  const [streakData, setStreakData] = useState({
    currentStreak: 0,
    longestStreak: 0,
  });
  
  // İstatistikler
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [practiceTime, setPracticeTime] = useState(0);
  const [averageScore, setAverageScore] = useState(0);
  
  // Son Oturum Puanları
  const [lastSessionScores, setLastSessionScores] = useState({
    pronunciation: 0,
    fluency: 0,
    accuracy: 0,
  });
  
  // Loading State
  const [isLoading, setIsLoading] = useState(true);

  // Fetch dashboard data on mount
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true);
        
        const response = await dashboardAPI.getStats();

        if (response.success && response.data) {
          const data = response.data;
          
          // 1. Kullanıcı Bilgileri
          setUserName(data.firstName || "User");
          
          // 2. Streak Bilgileri
          setStreakData({
            currentStreak: data.streak,
            longestStreak: data.longestStreak || 0,
          });

          // 3. İstatistikler
          setSessionsCompleted(data.sessionsCompleted || 0);
          setPracticeTime(data.practiceTime || 0);
          setAverageScore(data.averageScore || 0);

          // 4. Son Oturum Puanları (Sadece gerçek veri varsa göster)
          if (data.lastSessionScores) {
            setLastSessionScores({
              pronunciation: data.lastSessionScores.pronunciation || 0,
              fluency: data.lastSessionScores.fluency || 0,
              accuracy: data.lastSessionScores.grammar || 0,
            });
          }
          // Eğer hiç oturum yoksa varsayılan 0 değerleri kalır

          // 5. Seviye ve Amaç
          if (data.level) setSelectedLevel(data.level);
          if (data.purpose) setSelectedPurpose(data.purpose.toLowerCase());
        }
      } catch (error) {
        console.error("Failed to fetch dashboard stats:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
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
      startConversation: "Start Conversation",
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
      startConversation: "Sohbet Başlat",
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

  // Seviye değiştiğinde API'ye kaydet
  const handleLevelChange = async (newLevel: string) => {
    setSelectedLevel(newLevel);
    try {
      const response = await dashboardAPI.updateLevel(newLevel);
      if (response.success) {
        console.log("✅ Seviye güncellendi:", newLevel);
      } else {
        console.error("Seviye güncellenemedi:", response.error);
      }
    } catch (error) {
      console.error("Seviye güncelleme hatası:", error);
    }
  };

  // Amaç değiştiğinde API'ye kaydet
  const handlePurposeChange = async (newPurpose: string) => {
    setSelectedPurpose(newPurpose);
    try {
      const response = await dashboardAPI.updateLevel(undefined, newPurpose);
      if (response.success) {
        console.log("✅ Öğrenme amacı güncellendi:", newPurpose);
      } else {
        console.error("Amaç güncellenemedi:", response.error);
      }
    } catch (error) {
      console.error("Amaç güncelleme hatası:", error);
    }
  };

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
    console.log("Starting voice session:", mode, "Level:", selectedLevel);
    const modeType =
      mode === content.dailyConversation
        ? "daily"
        : mode === content.jobInterview
        ? "interview"
        : "academic";
    onStartSession?.(modeType, selectedLevel);
  };

  const handleStartChat = (mode: string) => {
    // FR20: Start chat session
    console.log("Starting chat session:", mode, "Level:", selectedLevel);
    const modeType =
      mode === content.dailyConversation
        ? "daily"
        : mode === content.jobInterview
        ? "interview"
        : "academic";
    onStartSession?.(modeType, selectedLevel);
  };

  return (
    <div className="space-y-6">
      {/* YENİ EKLENEN BAŞLIK KISMI */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          {language === 'en' ? `Welcome back, ${userName || 'Guest'}!` : `Tekrar hoşgeldin, ${userName || 'Misafir'}!`}
        </h1>
        <p className="text-gray-500 dark:text-gray-400">
          {language === 'en' ? "Let's learn something new today!" : "Bugün yeni bir şeyler öğrenelim!"}
        </p>
      </div>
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
              {isLoading ? "..." : streakData.currentStreak}
            </span>
            <span
              className="text-gray-500 dark:text-gray-400 mb-2"
              style={{ fontFamily: "Inter, sans-serif", fontSize: "16px" }}
            >
              {content.days}
            </span>
          </div>
          <p
            className={`text-sm mt-2 ${streakData.currentStreak > 0 ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}`}
            style={{ fontFamily: "Inter, sans-serif", fontWeight: 500 }}
          >
            {streakData.currentStreak > 0 
              ? content.keepGoing 
              : (language === "en" ? "Start practicing today!" : "Bugün pratik yapmaya başla!")}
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
            {isLoading ? (
              <div className="text-center text-gray-400 py-4">...</div>
            ) : lastSessionScores.pronunciation === 0 && lastSessionScores.fluency === 0 ? (
              <div className="text-center text-gray-400 py-4 text-sm">
                {language === "en" ? "No session data yet" : "Henüz oturum verisi yok"}
              </div>
            ) : (
              <>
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
              </>
            )}
          </div>
          <button className="w-full mt-4 py-2 text-[#4A6CF7] dark:text-[#6B8EF8] hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-all text-sm font-medium">
            {content.viewDetails}
          </button>
        </div>

        {/* Next Goal - DİNAMİK VERSİYON */}
        <div className="bg-gradient-to-br from-[#4A6CF7] to-purple-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm">
              {content.nextGoal}
            </h3>
            <Trophy className="w-5 h-5" />
          </div>
          
          {isLoading ? (
            <div className="text-center py-4 opacity-70">...</div>
          ) : sessionsCompleted === 0 ? (
            // Hiç oturum yoksa
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-3">
                <Calendar className="w-4 h-4" />
                <span className="text-sm">
                  {language === "en" ? "30-Day Challenge" : "30 Günlük Meydan Okuma"}
                </span>
              </div>
              <p className="text-white/80 text-sm mb-3">
                {language === "en" 
                  ? "Complete your first session to start the challenge!" 
                  : "Meydan okumayı başlatmak için ilk oturumunu tamamla!"}
              </p>
              <div className="w-full bg-white/20 rounded-full h-2">
                <div className="bg-white/40 h-2 rounded-full w-0"></div>
              </div>
              <p className="text-xs opacity-70 mt-2">0/30</p>
            </div>
          ) : (
            // Oturum varsa normal gösterim
            <>
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4" />
                  <span className="text-sm">
                    {language === "en" ? "30-Day Challenge" : "30 Günlük Meydan Okuma"}
                  </span>
                </div>
              </div>
              {/* İlerleme Çubuğu (Progress Bar) */}
              <div className="w-full bg-white/20 rounded-full h-2 mb-2">
                <div
                  className="bg-white h-2 rounded-full transition-all duration-1000 ease-out"
                  style={{ 
                    width: `${Math.min((sessionsCompleted / 30) * 100, 100)}%` 
                  }}
                ></div>
              </div>
              
              <p className="text-xs opacity-90">
                {sessionsCompleted}/30 {language === "en" ? "completed" : "tamamlandı"}
                {' • '} 
                {Math.max(30 - sessionsCompleted, 0)} {language === "en" ? "to go" : "kaldı"}
              </p>
            </>
          )}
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
                  onClick={() => handleLevelChange(level)}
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
              onChange={(e) => handlePurposeChange(e.target.value)}
              className="w-full py-2 px-4 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#4A6CF7] focus:border-transparent outline-none"
              style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
            >
              <option value="daily">{content.daily}</option>
              <option value="academic">{content.academic}</option>
              <option value="interview">{content.interview}</option>
            </select>
          </div>
        </div>
        
        {/* Start Conversation Button */}
        <div className="mt-6">
          <button
            onClick={() => handleStartChat(selectedPurpose)}
            className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-[#4A6CF7] to-[#6B8EF8] hover:from-[#3A5CE7] hover:to-[#5B7EE8] text-white rounded-lg transition-all shadow-md hover:shadow-lg transform hover:scale-[1.02]"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 600,
              fontSize: "15px",
            }}
          >
            <MessageSquare className="w-5 h-5" />
            {content.startConversation || (language === "en" ? "Start Conversation" : "Sohbet Başlat")}
          </button>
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
                  {/* Accent Selector for Voice Session */}
                  <div>
                    <label className="text-white/80 text-xs mb-1.5 block" style={{ fontFamily: "Inter, sans-serif" }}>
                      {language === "en" ? "Accent" : "Aksan"}
                    </label>
                    <select
                      value={selectedAccent}
                      onChange={(e) => {
                        const newAccent = e.target.value.toLowerCase();
                        setSelectedAccent(newAccent);
                        // Save to localStorage
                        try {
                          const settings = JSON.parse(window.localStorage.getItem("conversationSettings") || "{}");
                          settings.accent = newAccent;
                          window.localStorage.setItem("conversationSettings", JSON.stringify(settings));
                        } catch {}
                      }}
                      className="w-full px-3 py-2 bg-white/10 dark:bg-gray-700/50 backdrop-blur-sm text-white border border-white/20 dark:border-gray-600 rounded-lg hover:bg-white/20 dark:hover:bg-gray-700 transition-all"
                      style={{ fontFamily: "Inter, sans-serif", fontSize: "13px" }}
                    >
                      <option value="us">🇺🇸 American (US)</option>
                      <option value="uk">🇬🇧 British (UK)</option>
                      <option value="au">🇦🇺 Australian (AU)</option>
                      <option value="ca">🇨🇦 Canadian (CA)</option>
                      <option value="ie">🇮🇪 Irish (IE)</option>
                      <option value="in">🇮🇳 Indian (IN)</option>
                      <option value="za">🇿🇦 South African (ZA)</option>
                    </select>
                  </div>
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
