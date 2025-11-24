import React, { useState } from 'react';
import { TrendingUp, TrendingDown, Calendar, Award, Target, Zap, BookOpen, MessageSquare, Clock, BarChart3 } from 'lucide-react';

interface ReportsProps {
  language: 'en' | 'tr';
}

export function Reports({ language }: ReportsProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'year'>('week');
  const [selectedMetric, setSelectedMetric] = useState<'all' | 'pronunciation' | 'fluency' | 'grammar'>('all');

  const t = {
    en: {
      title: 'Performance Reports',
      subtitle: 'Track your progress and improvement over time',
      period: 'Period',
      week: 'This Week',
      month: 'This Month',
      year: 'This Year',
      overallProgress: 'Overall Progress',
      practiceTime: 'Practice Time',
      hours: 'hours',
      sessionsCompleted: 'Sessions Completed',
      sessions: 'sessions',
      averageScore: 'Average Score',
      improvementRate: 'Improvement Rate',
      skillsBreakdown: 'Skills Breakdown',
      pronunciation: 'Pronunciation',
      fluency: 'Fluency',
      grammar: 'Grammar',
      vocabulary: 'Vocabulary',
      progressChart: 'Progress Chart',
      recentSessions: 'Recent Sessions',
      date: 'Date',
      mode: 'Mode',
      duration: 'Duration',
      score: 'Score',
      daily: 'Daily Conversation',
      interview: 'Job Interview',
      academic: 'Academic',
      achievements: 'Achievements',
      unlocked: 'Unlocked',
      locked: 'Locked',
      streakDays: 'Day Streak',
      totalPracticeTime: 'Total Practice Time',
      perfectScores: 'Perfect Scores',
      weeklyGoal: 'Weekly Goal',
      completed: 'completed',
      weakAreas: 'Areas to Improve',
      strongAreas: 'Strong Areas',
      recommendation: 'We recommend focusing on pronunciation exercises',
      viewDetails: 'View Details',
      exportReport: 'Export Report'
    },
    tr: {
      title: 'Performans Raporları',
      subtitle: 'İlerlemenizi ve gelişiminizi zamanla takip edin',
      period: 'Dönem',
      week: 'Bu Hafta',
      month: 'Bu Ay',
      year: 'Bu Yıl',
      overallProgress: 'Genel İlerleme',
      practiceTime: 'Pratik Süresi',
      hours: 'saat',
      sessionsCompleted: 'Tamamlanan Oturumlar',
      sessions: 'oturum',
      averageScore: 'Ortalama Puan',
      improvementRate: 'Gelişim Oranı',
      skillsBreakdown: 'Beceri Dağılımı',
      pronunciation: 'Telaffuz',
      fluency: 'Akıcılık',
      grammar: 'Gramer',
      vocabulary: 'Kelime Bilgisi',
      progressChart: 'İlerleme Grafiği',
      recentSessions: 'Son Oturumlar',
      date: 'Tarih',
      mode: 'Mod',
      duration: 'Süre',
      score: 'Puan',
      daily: 'Günlük Konuşma',
      interview: 'İş Görüşmesi',
      academic: 'Akademik',
      achievements: 'Başarılar',
      unlocked: 'Açıldı',
      locked: 'Kilitli',
      streakDays: 'Günlük Seri',
      totalPracticeTime: 'Toplam Pratik Süresi',
      perfectScores: 'Mükemmel Puanlar',
      weeklyGoal: 'Haftalık Hedef',
      completed: 'tamamlandı',
      weakAreas: 'Geliştirilmesi Gerekenler',
      strongAreas: 'Güçlü Yönler',
      recommendation: 'Telaffuz egzersizlerine odaklanmanızı öneriyoruz',
      viewDetails: 'Detayları Gör',
      exportReport: 'Raporu Dışa Aktar'
    }
  };

  const content = t[language];

  const recentSessions = [
    { date: '2024-01-23', mode: content.daily, duration: '25 min', score: 92 },
    { date: '2024-01-22', mode: content.interview, duration: '30 min', score: 88 },
    { date: '2024-01-21', mode: content.academic, duration: '20 min', score: 90 },
    { date: '2024-01-20', mode: content.daily, duration: '15 min', score: 85 },
    { date: '2024-01-19', mode: content.interview, duration: '28 min', score: 87 }
  ];

  const achievements = [
    { id: 1, name: language === 'en' ? '7 Day Streak' : '7 Günlük Seri', icon: '🔥', unlocked: true },
    { id: 2, name: language === 'en' ? '50 Sessions' : '50 Oturum', icon: '🎯', unlocked: true },
    { id: 3, name: language === 'en' ? 'Perfect Score' : 'Mükemmel Puan', icon: '⭐', unlocked: true },
    { id: 4, name: language === 'en' ? '100 Hours' : '100 Saat', icon: '⏱️', unlocked: false },
    { id: 5, name: language === 'en' ? 'Master Speaker' : 'Usta Konuşmacı', icon: '🏆', unlocked: false },
    { id: 6, name: language === 'en' ? '30 Day Streak' : '30 Günlük Seri', icon: '🎊', unlocked: false }
  ];

  // FR23, FR24: Performance tracking
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-gray-900 dark:text-white mb-2" style={{ fontFamily: 'Inter, sans-serif', fontWeight: 700, fontSize: '28px' }}>
            {content.title}
          </h2>
          <p className="text-gray-600 dark:text-gray-400" style={{ fontFamily: 'Inter, sans-serif', fontSize: '16px' }}>
            {content.subtitle}
          </p>
        </div>
        <button className="px-4 py-2 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all">
          {content.exportReport}
        </button>
      </div>

      {/* Period Selector */}
      <div className="flex gap-2">
        {(['week', 'month', 'year'] as const).map((period) => (
          <button
            key={period}
            onClick={() => setSelectedPeriod(period)}
            className={`px-4 py-2 rounded-lg transition-all ${
              selectedPeriod === period
                ? 'bg-[#4A6CF7] text-white shadow-lg'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700'
            }`}
            style={{ fontFamily: 'Inter, sans-serif', fontWeight: 500, fontSize: '14px' }}
          >
            {content[period]}
          </button>
        ))}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Practice Time */}
        <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <Clock className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            <TrendingUp className="w-5 h-5 text-green-600" />
          </div>
          <div className="text-3xl font-bold text-blue-900 dark:text-blue-100 mb-1">12.5</div>
          <div className="text-sm text-blue-700 dark:text-blue-300">{content.practiceTime}</div>
          <div className="text-xs text-blue-600 dark:text-blue-400 mt-2">+15% {language === 'en' ? 'vs last week' : 'geçen haftaya göre'}</div>
        </div>

        {/* Sessions Completed */}
        <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border border-purple-200 dark:border-purple-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <MessageSquare className="w-8 h-8 text-purple-600 dark:text-purple-400" />
            <TrendingUp className="w-5 h-5 text-green-600" />
          </div>
          <div className="text-3xl font-bold text-purple-900 dark:text-purple-100 mb-1">24</div>
          <div className="text-sm text-purple-700 dark:text-purple-300">{content.sessionsCompleted}</div>
          <div className="text-xs text-purple-600 dark:text-purple-400 mt-2">+8 {language === 'en' ? 'this week' : 'bu hafta'}</div>
        </div>

        {/* Average Score */}
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border border-green-200 dark:border-green-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <Target className="w-8 h-8 text-green-600 dark:text-green-400" />
            <TrendingUp className="w-5 h-5 text-green-600" />
          </div>
          <div className="text-3xl font-bold text-green-900 dark:text-green-100 mb-1">88%</div>
          <div className="text-sm text-green-700 dark:text-green-300">{content.averageScore}</div>
          <div className="text-xs text-green-600 dark:text-green-400 mt-2">+5% {language === 'en' ? 'improvement' : 'gelişme'}</div>
        </div>

        {/* Improvement Rate */}
        <div className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 border border-orange-200 dark:border-orange-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <TrendingUp className="w-8 h-8 text-orange-600 dark:text-orange-400" />
            <TrendingUp className="w-5 h-5 text-green-600" />
          </div>
          <div className="text-3xl font-bold text-orange-900 dark:text-orange-100 mb-1">+12%</div>
          <div className="text-sm text-orange-700 dark:text-orange-300">{content.improvementRate}</div>
          <div className="text-xs text-orange-600 dark:text-orange-400 mt-2">{language === 'en' ? 'Excellent progress!' : 'Mükemmel ilerleme!'}</div>
        </div>
      </div>

      {/* Skills Breakdown */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
        <h3 className="text-gray-900 dark:text-white mb-6" style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: '18px' }}>
          {content.skillsBreakdown}
        </h3>
        
        <div className="space-y-4">
          {/* Pronunciation */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-green-600 dark:text-green-400" />
                <span className="text-gray-700 dark:text-gray-300">{content.pronunciation}</span>
              </div>
              <span className="text-green-600 dark:text-green-400 font-bold">92%</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div className="bg-gradient-to-r from-green-500 to-emerald-500 h-2 rounded-full" style={{ width: '92%' }} />
            </div>
          </div>

          {/* Fluency */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span className="text-gray-700 dark:text-gray-300">{content.fluency}</span>
              </div>
              <span className="text-blue-600 dark:text-blue-400 font-bold">88%</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div className="bg-gradient-to-r from-blue-500 to-cyan-500 h-2 rounded-full" style={{ width: '88%' }} />
            </div>
          </div>

          {/* Grammar */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span className="text-gray-700 dark:text-gray-300">{content.grammar}</span>
              </div>
              <span className="text-purple-600 dark:text-purple-400 font-bold">85%</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full" style={{ width: '85%' }} />
            </div>
          </div>

          {/* Vocabulary */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                <span className="text-gray-700 dark:text-gray-300">{content.vocabulary}</span>
              </div>
              <span className="text-orange-600 dark:text-orange-400 font-bold">90%</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div className="bg-gradient-to-r from-orange-500 to-red-500 h-2 rounded-full" style={{ width: '90%' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Progress Chart */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
        <h3 className="text-gray-900 dark:text-white mb-6" style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: '18px' }}>
          {content.progressChart}
        </h3>
        
        {/* Simple bar chart visualization */}
        <div className="h-64 flex items-end justify-between gap-4">
          {[65, 72, 78, 82, 85, 88, 92].map((value, index) => (
            <div key={index} className="flex-1 flex flex-col items-center gap-2">
              <div className="w-full bg-gradient-to-t from-[#4A6CF7] to-purple-600 rounded-t-lg transition-all hover:opacity-80" style={{ height: `${value}%` }} />
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {language === 'en' ? `Day ${index + 1}` : `Gün ${index + 1}`}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Sessions */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-gray-900 dark:text-white mb-4" style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: '18px' }}>
            {content.recentSessions}
          </h3>
          <div className="space-y-3">
            {recentSessions.map((session, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900 dark:text-white">{session.mode}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{session.date} • {session.duration}</div>
                </div>
                <div className={`text-lg font-bold ${session.score >= 90 ? 'text-green-600' : session.score >= 80 ? 'text-blue-600' : 'text-orange-600'}`}>
                  {session.score}%
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Achievements */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
          <h3 className="text-gray-900 dark:text-white mb-4" style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: '18px' }}>
            {content.achievements}
          </h3>
          <div className="grid grid-cols-3 gap-3">
            {achievements.map((achievement) => (
              <div
                key={achievement.id}
                className={`text-center p-4 rounded-xl border transition-all ${
                  achievement.unlocked
                    ? 'bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 border-yellow-200 dark:border-yellow-800'
                    : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 opacity-50'
                }`}
              >
                <div className="text-3xl mb-2">{achievement.icon}</div>
                <div className="text-xs text-gray-700 dark:text-gray-300">{achievement.name}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {achievement.unlocked ? content.unlocked : content.locked}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 border border-blue-200 dark:border-purple-800 rounded-xl p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-[#4A6CF7] rounded-full flex items-center justify-center flex-shrink-0">
            <Target className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <h4 className="text-gray-900 dark:text-white mb-2 font-semibold">{content.weakAreas}</h4>
            <p className="text-gray-700 dark:text-gray-300 text-sm mb-3">{content.recommendation}</p>
            <button className="px-4 py-2 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg text-sm transition-all">
              {content.viewDetails}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
