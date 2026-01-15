import React, { useState, useRef, useEffect } from "react";
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  Award,
  Target,
  Zap,
  BookOpen,
  MessageSquare,
  Clock,
  BarChart3,
  Volume2,
  FileText,
  Play,
  Pause,
  History,
  Download,
  Filter,
  X,
} from "lucide-react";
import { reportsAPI } from "../services/api";

interface ReportsProps {
  language: "en" | "tr";
}

interface PerformanceHistory {
  id: string;
  date: string;
  timestamp: number;
  mode: string;
  duration: number; // in minutes
  overallScore: number;
  pronunciation: number;
  fluency: number;
  grammar: number;
  vocabulary: number;
  feedback?: string;
}

interface HistoricalData {
  week: PerformanceHistory[];
  month: PerformanceHistory[];
  year: PerformanceHistory[];
}

export function Reports({ language }: ReportsProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<
    "week" | "month" | "year"
  >("week");
  const [selectedMetric, setSelectedMetric] = useState<
    "all" | "pronunciation" | "fluency" | "grammar"
  >("all");
  const [feedbackFormat, setFeedbackFormat] = useState<"text" | "voice">(
    "text"
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [selectedHistoryItem, setSelectedHistoryItem] =
    useState<PerformanceHistory | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [performanceHistory, setPerformanceHistory] = useState<HistoricalData>({
    week: [],
    month: [],
    year: []
  });
  const [performanceStats, setPerformanceStats] = useState<{
    practiceTime: number;
    sessionsCompleted: number;
    averageScore: number;
    improvementRate: number;
    skills: {
      pronunciation: number;
      fluency: number;
      grammar: number;
      vocabulary: number;
    };
  } | null>(null);

  // Fetch performance data from API
  useEffect(() => {
    const fetchPerformanceData = async () => {
      try {
        setIsLoading(true);
        
        // Fetch history and stats for current period
        const [historyResponse, statsResponse] = await Promise.all([
          reportsAPI.getPerformanceHistory(selectedPeriod),
          reportsAPI.getPerformanceStats(selectedPeriod)
        ]);

        if (historyResponse.success && historyResponse.data) {
          // Update current period history
          setPerformanceHistory(prev => ({
            ...prev,
            [selectedPeriod]: historyResponse.data
          }));
        }

        if (statsResponse.success && statsResponse.data) {
          setPerformanceStats(statsResponse.data);
        }
      } catch (error) {
        console.error("Failed to fetch performance data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPerformanceData();
  }, [selectedPeriod]);

  // Fetch all periods data on mount
  useEffect(() => {
    const fetchAllPeriods = async () => {
      try {
        const [weekResponse, monthResponse, yearResponse] = await Promise.all([
          reportsAPI.getPerformanceHistory("week"),
          reportsAPI.getPerformanceHistory("month"),
          reportsAPI.getPerformanceHistory("year")
        ]);

        setPerformanceHistory({
          week: weekResponse.success ? weekResponse.data || [] : [],
          month: monthResponse.success ? monthResponse.data || [] : [],
          year: yearResponse.success ? yearResponse.data || [] : []
        });
      } catch (error) {
        console.error("Failed to fetch all periods:", error);
      }
    };

    fetchAllPeriods();
  }, []);

  // Get current period data
  const currentHistory = performanceHistory[selectedPeriod];

  const t = {
    en: {
      title: "Performance Reports",
      subtitle: "Track your progress and improvement over time",
      period: "Period",
      week: "This Week",
      month: "This Month",
      year: "This Year",
      overallProgress: "Overall Progress",
      practiceTime: "Practice Time",
      hours: "hours",
      sessionsCompleted: "Sessions Completed",
      sessions: "sessions",
      averageScore: "Average Score",
      improvementRate: "Improvement Rate",
      skillsBreakdown: "Skills Breakdown",
      pronunciation: "Pronunciation",
      fluency: "Fluency",
      grammar: "Grammar",
      vocabulary: "Vocabulary",
      progressChart: "Progress Chart",
      recentSessions: "Recent Sessions",
      date: "Date",
      mode: "Mode",
      duration: "Duration",
      score: "Score",
      daily: "Daily Conversation",
      interview: "Job Interview",
      academic: "Academic",
      achievements: "Achievements",
      unlocked: "Unlocked",
      locked: "Locked",
      streakDays: "Day Streak",
      totalPracticeTime: "Total Practice Time",
      perfectScores: "Perfect Scores",
      weeklyGoal: "Weekly Goal",
      completed: "completed",
      weakAreas: "Areas to Improve",
      strongAreas: "Strong Areas",
      recommendation: "We recommend focusing on pronunciation exercises",
      viewDetails: "View Details",
      exportReport: "Export Report",
      aiFeedback: "AI Feedback",
      aiFeedbackDesc: "Get detailed feedback on your performance",
      textFormat: "Text Format",
      voiceFormat: "Voice Format",
      feedbackText:
        "Your pronunciation has improved significantly this week. Your fluency score increased by 8%, and your grammar accuracy is excellent. Continue practicing with more complex sentences to further enhance your speaking skills.",
      playFeedback: "Play Feedback",
      pauseFeedback: "Pause Feedback",
      feedbackTitle: "Performance Analysis",
      performanceHistory: "Performance History",
      performanceHistoryDesc:
        "View your complete speaking performance history over time",
      viewHistory: "View History",
      closeHistory: "Close History",
      sessionDetails: "Session Details",
      overallScore: "Overall Score",
      comparePeriods: "Compare Periods",
      exportHistory: "Export History",
      noHistoryData: "No performance data available for this period",
      averageImprovement: "Average Improvement",
      bestSession: "Best Session",
      totalSessions: "Total Sessions",
      dateRange: "Date Range",
    },
    tr: {
      title: "Performans Raporları",
      subtitle: "İlerlemenizi ve gelişiminizi zamanla takip edin",
      period: "Dönem",
      week: "Bu Hafta",
      month: "Bu Ay",
      year: "Bu Yıl",
      overallProgress: "Genel İlerleme",
      practiceTime: "Pratik Süresi",
      hours: "saat",
      sessionsCompleted: "Tamamlanan Oturumlar",
      sessions: "oturum",
      averageScore: "Ortalama Puan",
      improvementRate: "Gelişim Oranı",
      skillsBreakdown: "Beceri Dağılımı",
      pronunciation: "Telaffuz",
      fluency: "Akıcılık",
      grammar: "Gramer",
      vocabulary: "Kelime Bilgisi",
      progressChart: "İlerleme Grafiği",
      recentSessions: "Son Oturumlar",
      date: "Tarih",
      mode: "Mod",
      duration: "Süre",
      score: "Puan",
      daily: "Günlük Konuşma",
      interview: "İş Görüşmesi",
      academic: "Akademik",
      achievements: "Başarılar",
      unlocked: "Açıldı",
      locked: "Kilitli",
      streakDays: "Günlük Seri",
      totalPracticeTime: "Toplam Pratik Süresi",
      perfectScores: "Mükemmel Puanlar",
      weeklyGoal: "Haftalık Hedef",
      completed: "tamamlandı",
      weakAreas: "Geliştirilmesi Gerekenler",
      strongAreas: "Güçlü Yönler",
      recommendation: "Telaffuz egzersizlerine odaklanmanızı öneriyoruz",
      viewDetails: "Detayları Gör",
      exportReport: "Raporu Dışa Aktar",
      aiFeedback: "AI Geri Bildirimi",
      aiFeedbackDesc: "Performansınız hakkında detaylı geri bildirim alın",
      textFormat: "Metin Formatı",
      voiceFormat: "Ses Formatı",
      feedbackText:
        "Bu hafta telaffuzunuz önemli ölçüde gelişti. Akıcılık puanınız %8 arttı ve gramer doğruluğunuz mükemmel. Konuşma becerilerinizi daha da geliştirmek için daha karmaşık cümlelerle pratik yapmaya devam edin.",
      playFeedback: "Geri Bildirimi Oynat",
      pauseFeedback: "Geri Bildirimi Duraklat",
      feedbackTitle: "Performans Analizi",
      performanceHistory: "Performans Geçmişi",
      performanceHistoryDesc:
        "Zaman içindeki tüm konuşma performans geçmişinizi görüntüleyin",
      viewHistory: "Geçmişi Görüntüle",
      closeHistory: "Geçmişi Kapat",
      sessionDetails: "Oturum Detayları",
      overallScore: "Genel Puan",
      comparePeriods: "Dönemleri Karşılaştır",
      exportHistory: "Geçmişi Dışa Aktar",
      noHistoryData: "Bu dönem için performans verisi bulunmuyor",
      averageImprovement: "Ortalama İyileşme",
      bestSession: "En İyi Oturum",
      totalSessions: "Toplam Oturum",
      dateRange: "Tarih Aralığı",
    },
  };

  const content = t[language];

  // Calculate statistics from history
  const calculateStats = (history: PerformanceHistory[]) => {
    if (history.length === 0) return null;

    const avgScore =
      history.reduce((sum, h) => sum + h.overallScore, 0) / history.length;
    const bestSession = history.reduce(
      (best, h) => (h.overallScore > best.overallScore ? h : best),
      history[0]
    );
    const improvement =
      history.length > 1
        ? history[history.length - 1].overallScore - history[0].overallScore
        : 0;

    return {
      avgScore,
      bestSession,
      improvement,
      totalSessions: history.length,
    };
  };

  const stats = calculateStats(currentHistory);
  const recentSessions = currentHistory
    .slice(-5)
    .reverse()
    .map((h) => ({
      date: h.date,
      mode: h.mode,
      duration: `${h.duration} min`,
      score: h.overallScore,
    }));

  const achievements = [
    {
      id: 1,
      name: language === "en" ? "7 Day Streak" : "7 Günlük Seri",
      icon: "🔥",
      unlocked: true,
    },
    {
      id: 2,
      name: language === "en" ? "50 Sessions" : "50 Oturum",
      icon: "🎯",
      unlocked: true,
    },
    {
      id: 3,
      name: language === "en" ? "Perfect Score" : "Mükemmel Puan",
      icon: "⭐",
      unlocked: true,
    },
    {
      id: 4,
      name: language === "en" ? "100 Hours" : "100 Saat",
      icon: "⏱️",
      unlocked: false,
    },
    {
      id: 5,
      name: language === "en" ? "Master Speaker" : "Usta Konuşmacı",
      icon: "🏆",
      unlocked: false,
    },
    {
      id: 6,
      name: language === "en" ? "30 Day Streak" : "30 Günlük Seri",
      icon: "🎊",
      unlocked: false,
    },
  ];

  // FR23, FR24: Performance tracking
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2
            className="text-gray-900 dark:text-white mb-2"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 700,
              fontSize: "28px",
            }}
          >
            {content.title}
          </h2>
          <p
            className="text-gray-600 dark:text-gray-400"
            style={{ fontFamily: "Inter, sans-serif", fontSize: "16px" }}
          >
            {content.subtitle}
          </p>
        </div>
        <button className="px-4 py-2 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all">
          {content.exportReport}
        </button>
      </div>

      {/* Period Selector */}
      <div className="flex gap-2">
        {(["week", "month", "year"] as const).map((period) => (
          <button
            key={period}
            onClick={() => setSelectedPeriod(period)}
            className={`px-4 py-2 rounded-lg transition-all ${
              selectedPeriod === period
                ? "bg-[#4A6CF7] text-white shadow-lg"
                : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700"
            }`}
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 500,
              fontSize: "14px",
            }}
          >
            {content[period]}
          </button>
        ))}
      </div>

      {/* Stats Cards */}
      {isLoading ? (
        <div className="text-center py-10 text-gray-500">Loading performance data...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Practice Time */}
          <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <Clock className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              {performanceStats && performanceStats.improvementRate > 0 && (
                <TrendingUp className="w-5 h-5 text-green-600" />
              )}
            </div>
            <div className="text-3xl font-bold text-blue-900 dark:text-blue-100 mb-1">
              {performanceStats ? performanceStats.practiceTime.toFixed(1) : "0"}
            </div>
            <div className="text-sm text-blue-700 dark:text-blue-300">
              {content.practiceTime}
            </div>
            {performanceStats && performanceStats.improvementRate > 0 && (
              <div className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                +{performanceStats.improvementRate}% {language === "en" ? "vs last period" : "önceki döneme göre"}
              </div>
            )}
          </div>

          {/* Sessions Completed */}
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border border-purple-200 dark:border-purple-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <MessageSquare className="w-8 h-8 text-purple-600 dark:text-purple-400" />
              {performanceStats && performanceStats.sessionsCompleted > 0 && (
                <TrendingUp className="w-5 h-5 text-green-600" />
              )}
            </div>
            <div className="text-3xl font-bold text-purple-900 dark:text-purple-100 mb-1">
              {performanceStats ? performanceStats.sessionsCompleted : "0"}
            </div>
            <div className="text-sm text-purple-700 dark:text-purple-300">
              {content.sessionsCompleted}
            </div>
            {performanceStats && performanceStats.sessionsCompleted > 0 && (
              <div className="text-xs text-purple-600 dark:text-purple-400 mt-2">
                {language === "en" ? "This period" : "Bu dönem"}
              </div>
            )}
          </div>

          {/* Average Score */}
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border border-green-200 dark:border-green-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <Target className="w-8 h-8 text-green-600 dark:text-green-400" />
              {performanceStats && performanceStats.averageScore > 0 && (
                <TrendingUp className="w-5 h-5 text-green-600" />
              )}
            </div>
            <div className="text-3xl font-bold text-green-900 dark:text-green-100 mb-1">
              {performanceStats ? performanceStats.averageScore : "0"}%
            </div>
            <div className="text-sm text-green-700 dark:text-green-300">
              {content.averageScore}
            </div>
            {performanceStats && performanceStats.improvementRate > 0 && (
              <div className="text-xs text-green-600 dark:text-green-400 mt-2">
                +{performanceStats.improvementRate}% {language === "en" ? "improvement" : "gelişme"}
              </div>
            )}
          </div>

          {/* Improvement Rate */}
          <div className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 border border-orange-200 dark:border-orange-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <TrendingUp className="w-8 h-8 text-orange-600 dark:text-orange-400" />
              {performanceStats && performanceStats.improvementRate > 0 && (
                <TrendingUp className="w-5 h-5 text-green-600" />
              )}
            </div>
            <div className="text-3xl font-bold text-orange-900 dark:text-orange-100 mb-1">
              {performanceStats ? (performanceStats.improvementRate > 0 ? "+" : "") + performanceStats.improvementRate + "%" : "0%"}
            </div>
            <div className="text-sm text-orange-700 dark:text-orange-300">
              {content.improvementRate}
            </div>
            {performanceStats && performanceStats.improvementRate > 0 && (
              <div className="text-xs text-orange-600 dark:text-orange-400 mt-2">
                {language === "en" ? "Excellent progress!" : "Mükemmel ilerleme!"}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Skills Breakdown */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
        <h3
          className="text-gray-900 dark:text-white mb-6"
          style={{
            fontFamily: "Inter, sans-serif",
            fontWeight: 600,
            fontSize: "18px",
          }}
        >
          {content.skillsBreakdown}
        </h3>

        <div className="space-y-4">
          {/* Pronunciation */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-green-600 dark:text-green-400" />
                <span className="text-gray-700 dark:text-gray-300">
                  {content.pronunciation}
                </span>
              </div>
              <span className="text-green-600 dark:text-green-400 font-bold">
                {performanceStats ? performanceStats.skills.pronunciation : 0}%
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-green-500 to-emerald-500 h-2 rounded-full"
                style={{ width: `${performanceStats ? performanceStats.skills.pronunciation : 0}%` }}
              />
            </div>
          </div>

          {/* Fluency */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span className="text-gray-700 dark:text-gray-300">
                  {content.fluency}
                </span>
              </div>
              <span className="text-blue-600 dark:text-blue-400 font-bold">
                {performanceStats ? performanceStats.skills.fluency : 0}%
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-blue-500 to-cyan-500 h-2 rounded-full"
                style={{ width: `${performanceStats ? performanceStats.skills.fluency : 0}%` }}
              />
            </div>
          </div>

          {/* Grammar */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span className="text-gray-700 dark:text-gray-300">
                  {content.grammar}
                </span>
              </div>
              <span className="text-purple-600 dark:text-purple-400 font-bold">
                {performanceStats ? performanceStats.skills.grammar : 0}%
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full"
                style={{ width: `${performanceStats ? performanceStats.skills.grammar : 0}%` }}
              />
            </div>
          </div>

          {/* Vocabulary */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                <span className="text-gray-700 dark:text-gray-300">
                  {content.vocabulary}
                </span>
              </div>
              <span className="text-orange-600 dark:text-orange-400 font-bold">
                {performanceStats ? performanceStats.skills.vocabulary : 0}%
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-orange-500 to-red-500 h-2 rounded-full"
                style={{ width: `${performanceStats ? performanceStats.skills.vocabulary : 0}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Progress Chart */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-6">
          <h3
            className="text-gray-900 dark:text-white"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 600,
              fontSize: "18px",
            }}
          >
            {content.progressChart}
          </h3>
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-all"
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: "14px",
              fontWeight: 500,
            }}
          >
            <History className="w-4 h-4" />
            {showHistory ? content.closeHistory : content.viewHistory}
          </button>
        </div>

        {!showHistory ? (
          /* Simple bar chart visualization */
          <div className="h-64 flex items-end justify-between gap-2">
            {currentHistory.length === 0 ? (
              <div className="w-full text-center py-10 text-gray-500 dark:text-gray-400">
                {content.noHistoryData}
              </div>
            ) : (
              currentHistory.slice(-7).map((item, index) => (
                <div
                  key={item.id}
                  className="flex-1 flex flex-col items-center gap-2 group cursor-pointer"
                >
                  <div
                    className="w-full bg-gradient-to-t from-[#4A6CF7] to-purple-600 rounded-t-lg transition-all hover:opacity-80 hover:scale-105"
                    style={{ height: `${(item.overallScore / 100) * 100}%` }}
                    title={`${item.date}: ${item.overallScore}%`}
                  />
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {new Date(item.date).toLocaleDateString(
                      language === "en" ? "en-US" : "tr-TR",
                      { month: "short", day: "numeric" }
                    )}
                  </span>
                </div>
              ))
            )}
          </div>
        ) : (
          /* Performance History Table */
          <div className="space-y-4">
            {stats && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
                  <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {stats.totalSessions}
                  </div>
                  <div className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                    {content.totalSessions}
                  </div>
                </div>
                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 border border-green-200 dark:border-green-800">
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {Math.round(stats.avgScore)}%
                  </div>
                  <div className="text-sm text-green-700 dark:text-green-300 mt-1">
                    {content.averageScore}
                  </div>
                </div>
                <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4 border border-purple-200 dark:border-purple-800">
                  <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                    {stats.bestSession.overallScore}%
                  </div>
                  <div className="text-sm text-purple-700 dark:text-purple-300 mt-1">
                    {content.bestSession}
                  </div>
                </div>
                <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-4 border border-orange-200 dark:border-orange-800">
                  <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                    {stats.improvement > 0 ? "+" : ""}
                    {Math.round(stats.improvement)}%
                  </div>
                  <div className="text-sm text-orange-700 dark:text-orange-300 mt-1">
                    {content.averageImprovement}
                  </div>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                      {content.date}
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                      {content.mode}
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                      {content.duration}
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                      {content.overallScore}
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                      {content.pronunciation}
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                      {content.fluency}
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                      {content.grammar}
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300"></th>
                  </tr>
                </thead>
                <tbody>
                  {currentHistory.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="text-center py-8 text-gray-500 dark:text-gray-400"
                      >
                        {content.noHistoryData}
                      </td>
                    </tr>
                  ) : (
                    currentHistory
                      .slice()
                      .reverse()
                      .map((item) => (
                        <tr
                          key={item.id}
                          className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer"
                          onClick={() => setSelectedHistoryItem(item)}
                        >
                          <td className="py-3 px-4 text-sm text-gray-700 dark:text-gray-300">
                            {new Date(item.date).toLocaleDateString(
                              language === "en" ? "en-US" : "tr-TR",
                              {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              }
                            )}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-700 dark:text-gray-300">
                            {item.mode}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-700 dark:text-gray-300">
                            {item.duration} min
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`text-sm font-semibold ${
                                item.overallScore >= 90
                                  ? "text-green-600 dark:text-green-400"
                                  : item.overallScore >= 80
                                  ? "text-blue-600 dark:text-blue-400"
                                  : "text-orange-600 dark:text-orange-400"
                              }`}
                            >
                              {item.overallScore}%
                            </span>
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                            {item.pronunciation}%
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                            {item.fluency}%
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                            {item.grammar}%
                          </td>
                          <td className="py-3 px-4">
                            <button className="text-[#4A6CF7] dark:text-[#6B8EF8] hover:underline text-sm">
                              {content.viewDetails}
                            </button>
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>

            {currentHistory.length > 0 && (
              <div className="flex justify-end mt-4">
                <button
                  onClick={() => {
                    const dataStr = JSON.stringify(currentHistory, null, 2);
                    const dataBlob = new Blob([dataStr], {
                      type: "application/json",
                    });
                    const url = URL.createObjectURL(dataBlob);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = `performance-history-${selectedPeriod}-${
                      new Date().toISOString().split("T")[0]
                    }.json`;
                    link.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-all"
                  style={{
                    fontFamily: "Inter, sans-serif",
                    fontSize: "14px",
                    fontWeight: 500,
                  }}
                >
                  <Download className="w-4 h-4" />
                  {content.exportHistory}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Sessions */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
          <h3
            className="text-gray-900 dark:text-white mb-4"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 600,
              fontSize: "18px",
            }}
          >
            {content.recentSessions}
          </h3>
          <div className="space-y-3">
            {recentSessions.map((session, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
              >
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    {session.mode}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {session.date} • {session.duration}
                  </div>
                </div>
                <div
                  className={`text-lg font-bold ${
                    session.score >= 90
                      ? "text-green-600"
                      : session.score >= 80
                      ? "text-blue-600"
                      : "text-orange-600"
                  }`}
                >
                  {session.score}%
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Achievements */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
          <h3
            className="text-gray-900 dark:text-white mb-4"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 600,
              fontSize: "18px",
            }}
          >
            {content.achievements}
          </h3>
          <div className="grid grid-cols-3 gap-3">
            {achievements.map((achievement) => (
              <div
                key={achievement.id}
                className={`text-center p-4 rounded-xl border transition-all ${
                  achievement.unlocked
                    ? "bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 border-yellow-200 dark:border-yellow-800"
                    : "bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 opacity-50"
                }`}
              >
                <div className="text-3xl mb-2">{achievement.icon}</div>
                <div className="text-xs text-gray-700 dark:text-gray-300">
                  {achievement.name}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {achievement.unlocked ? content.unlocked : content.locked}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Feedback Section */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3
              className="text-gray-900 dark:text-white mb-1"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "18px",
              }}
            >
              {content.aiFeedback}
            </h3>
            <p
              className="text-sm text-gray-600 dark:text-gray-400"
              style={{ fontFamily: "Inter, sans-serif" }}
            >
              {content.aiFeedbackDesc}
            </p>
          </div>

          {/* Format Selector */}
          <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
            <button
              onClick={() => {
                setFeedbackFormat("text");
                setIsPlaying(false);
                if (audioRef.current) {
                  audioRef.current.pause();
                }
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-md transition-all ${
                feedbackFormat === "text"
                  ? "bg-white dark:bg-gray-600 text-[#4A6CF7] dark:text-[#6B8EF8] shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
              }`}
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "14px",
                fontWeight: 500,
              }}
            >
              <FileText className="w-4 h-4" />
              {content.textFormat}
            </button>
            <button
              onClick={() => {
                setFeedbackFormat("voice");
                setIsPlaying(false);
                if (audioRef.current) {
                  audioRef.current.pause();
                }
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-md transition-all ${
                feedbackFormat === "voice"
                  ? "bg-white dark:bg-gray-600 text-[#4A6CF7] dark:text-[#6B8EF8] shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
              }`}
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "14px",
                fontWeight: 500,
              }}
            >
              <Volume2 className="w-4 h-4" />
              {content.voiceFormat}
            </button>
          </div>
        </div>

        {/* Feedback Content */}
        <div className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl p-6 border border-blue-200 dark:border-purple-800">
          {feedbackFormat === "text" ? (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-[#4A6CF7] rounded-full flex items-center justify-center">
                  <FileText className="w-5 h-5 text-white" />
                </div>
                <h4
                  className="text-gray-900 dark:text-white font-semibold"
                  style={{ fontFamily: "Inter, sans-serif", fontSize: "16px" }}
                >
                  {content.feedbackTitle}
                </h4>
              </div>
              <p
                className="text-gray-700 dark:text-gray-300 leading-relaxed"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "15px",
                  lineHeight: "1.6",
                }}
              >
                {content.feedbackText}
              </p>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-[#4A6CF7] rounded-full flex items-center justify-center">
                  <Volume2 className="w-5 h-5 text-white" />
                </div>
                <h4
                  className="text-gray-900 dark:text-white font-semibold"
                  style={{ fontFamily: "Inter, sans-serif", fontSize: "16px" }}
                >
                  {content.feedbackTitle}
                </h4>
              </div>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => {
                    if (isPlaying) {
                      if (audioRef.current) {
                        audioRef.current.pause();
                      }
                      setIsPlaying(false);
                    } else {
                      // Simulate voice playback
                      setIsPlaying(true);
                      // In a real implementation, you would use actual audio playback
                      setTimeout(() => {
                        setIsPlaying(false);
                      }, 5000);
                    }
                  }}
                  className="flex items-center gap-2 px-6 py-3 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all shadow-lg"
                  style={{
                    fontFamily: "Inter, sans-serif",
                    fontSize: "14px",
                    fontWeight: 500,
                  }}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-5 h-5" />
                      {content.pauseFeedback}
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5" />
                      {content.playFeedback}
                    </>
                  )}
                </button>
                <div className="flex-1">
                  {isPlaying ? (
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
                  ) : (
                    <p
                      className="text-sm text-gray-600 dark:text-gray-400 italic"
                      style={{ fontFamily: "Inter, sans-serif" }}
                    >
                      {language === "en"
                        ? "Click play to hear your AI feedback"
                        : "AI geri bildiriminizi dinlemek için oynat'a tıklayın"}
                    </p>
                  )}
                </div>
              </div>
              <audio ref={audioRef} style={{ display: "none" }} />
            </div>
          )}
        </div>
      </div>

      {/* Session Details Modal */}
      {selectedHistoryItem && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedHistoryItem(null)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h3
                className="text-gray-900 dark:text-white text-xl font-semibold"
                style={{ fontFamily: "Inter, sans-serif" }}
              >
                {content.sessionDetails}
              </h3>
              <button
                onClick={() => setSelectedHistoryItem(null)}
                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                    {content.date}
                  </div>
                  <div className="text-gray-900 dark:text-white font-medium">
                    {new Date(selectedHistoryItem.date).toLocaleDateString(
                      language === "en" ? "en-US" : "tr-TR",
                      {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      }
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                    {content.mode}
                  </div>
                  <div className="text-gray-900 dark:text-white font-medium">
                    {selectedHistoryItem.mode}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                    {content.duration}
                  </div>
                  <div className="text-gray-900 dark:text-white font-medium">
                    {selectedHistoryItem.duration} min
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                    {content.overallScore}
                  </div>
                  <div
                    className={`text-2xl font-bold ${
                      selectedHistoryItem.overallScore >= 90
                        ? "text-green-600 dark:text-green-400"
                        : selectedHistoryItem.overallScore >= 80
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-orange-600 dark:text-orange-400"
                    }`}
                  >
                    {selectedHistoryItem.overallScore}%
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <h4
                  className="text-gray-900 dark:text-white mb-4 font-semibold"
                  style={{ fontFamily: "Inter, sans-serif" }}
                >
                  {content.skillsBreakdown}
                </h4>
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {content.pronunciation}
                      </span>
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">
                        {selectedHistoryItem.pronunciation}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-green-500 to-emerald-500 h-2 rounded-full"
                        style={{
                          width: `${selectedHistoryItem.pronunciation}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {content.fluency}
                      </span>
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">
                        {selectedHistoryItem.fluency}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-cyan-500 h-2 rounded-full"
                        style={{ width: `${selectedHistoryItem.fluency}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {content.grammar}
                      </span>
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">
                        {selectedHistoryItem.grammar}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full"
                        style={{ width: `${selectedHistoryItem.grammar}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {content.vocabulary}
                      </span>
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">
                        {selectedHistoryItem.vocabulary}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-orange-500 to-red-500 h-2 rounded-full"
                        style={{ width: `${selectedHistoryItem.vocabulary}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recommendations */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 border border-blue-200 dark:border-purple-800 rounded-xl p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-[#4A6CF7] rounded-full flex items-center justify-center flex-shrink-0">
            <Target className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <h4 className="text-gray-900 dark:text-white mb-2 font-semibold">
              {content.weakAreas}
            </h4>
            <p className="text-gray-700 dark:text-gray-300 text-sm mb-3">
              {content.recommendation}
            </p>
            <button className="px-4 py-2 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg text-sm transition-all">
              {content.viewDetails}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
