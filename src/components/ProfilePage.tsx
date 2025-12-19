import React, { useState, useEffect } from "react";
import {
  User,
  Mail,
  MapPin,
  Calendar,
  Edit,
  Camera,
  Award,
  Target,
  Zap,
  BookOpen,
  Shield,
  Bell,
  Globe,
} from "lucide-react";
import { userAPI, dashboardAPI, authAPI } from "../services/api";

interface ProfilePageProps {
  language: "en" | "tr";
}

export function ProfilePage({ language }: ProfilePageProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [streakData, setStreakData] = useState({
    currentStreak: 0,
    longestStreak: 0,
  });
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    location: "",
    bio: "",
    targetLevel: "A1",
    learningGoal: "General",
  });
  const [profileStats, setProfileStats] = useState({
    totalSessions: 0,
    totalHours: 0,
    averageScore: 0,
  });
  const [currentLevel, setCurrentLevel] = useState("A1");
  const [achievements, setAchievements] = useState<any[]>([]);
  const [has2FA, setHas2FA] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  // Fetch profile data on mount
  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        setIsLoading(true);
        const [profileResponse, dashboardResponse, achievementsResponse, twoFAResponse] = await Promise.all([
          userAPI.getProfile(),
          dashboardAPI.getStats(),
          userAPI.getAchievements(),
          authAPI.get2FAStatus(),
        ]);

        if (profileResponse.success && profileResponse.data) {
          const user = profileResponse.data;
          setFormData({
            fullName: user.name || "",
            email: user.email || "",
            phone: user.phone || "",
            location: user.location || "",
            bio: user.bio || "",
            targetLevel: user.currentLevel || "A1",
            learningGoal: user.learningPurpose || "General",
          });
          setCurrentLevel(user.currentLevel || "A1");

          // Stats from profile response
          if (user.stats) {
            setProfileStats({
              totalSessions: user.stats.totalSessions || 0,
              totalHours: user.stats.totalHours || 0,
              averageScore: user.stats.averageScore || 0,
            });
          }
        }

        if (dashboardResponse.success && dashboardResponse.data) {
          const dashboard = dashboardResponse.data;
          setStreakData({
            currentStreak: dashboard.streak || 0,
            longestStreak: dashboard.longestStreak || 0,
          });

          // Stats from dashboard if not in profile
          if (!profileStats.totalSessions) {
            setProfileStats({
              totalSessions: dashboard.sessionsCompleted || 0,
              totalHours: Math.round((dashboard.practiceTime || 0) / 60 * 10) / 10,
              averageScore: dashboard.averageScore || 0,
            });
          }
        }

        if (achievementsResponse.success && achievementsResponse.data) {
          setAchievements(achievementsResponse.data);
        }

        if (twoFAResponse.success && twoFAResponse.data) {
          setHas2FA(twoFAResponse.data.enabled || false);
        }
      } catch (err: any) {
        console.error("Failed to fetch profile:", err);
        setError(
          language === "en"
            ? "Failed to load profile data"
            : "Profil verileri yüklenemedi"
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfileData();
  }, [language]);

  const t = {
    en: {
      title: "My Profile",
      subtitle: "Manage your account settings and preferences",
      personalInfo: "Personal Information",
      fullName: "Full Name",
      email: "Email Address",
      phone: "Phone Number",
      location: "Location",
      bio: "Bio",
      editProfile: "Edit Profile",
      saveChanges: "Save Changes",
      cancel: "Cancel",
      learningProfile: "Learning Profile",
      currentLevel: "Current Level",
      targetLevel: "Target Level",
      learningGoal: "Learning Goal",
      achievements: "Achievements",
      stats: "Statistics",
      totalSessions: "Total Sessions",
      totalHours: "Total Hours",
      averageScore: "Average Score",
      streakDays: "Streak Days",
      changeAvatar: "Change Avatar",
      accountSettings: "Account Settings",
      notifications: "Email Notifications",
      twoFactor: "Two-Factor Authentication",
      enabled: "Enabled",
      disabled: "Disabled",
      language: "Language Preference",
      timezone: "Timezone",
      privacy: "Privacy & Security",
      deleteAccount: "Delete Account",
      dangerZone: "Danger Zone",
    },
    tr: {
      title: "Profilim",
      subtitle: "Hesap ayarlarınızı ve tercihlerinizi yönetin",
      personalInfo: "Kişisel Bilgiler",
      fullName: "Ad Soyad",
      email: "E-posta Adresi",
      phone: "Telefon Numarası",
      location: "Konum",
      bio: "Biyografi",
      editProfile: "Profili Düzenle",
      saveChanges: "Değişiklikleri Kaydet",
      cancel: "İptal",
      learningProfile: "Öğrenme Profili",
      currentLevel: "Mevcut Seviye",
      targetLevel: "Hedef Seviye",
      learningGoal: "Öğrenme Hedefi",
      achievements: "Başarılar",
      stats: "İstatistikler",
      totalSessions: "Toplam Oturum",
      totalHours: "Toplam Saat",
      averageScore: "Ortalama Puan",
      streakDays: "Günlük Seri",
      changeAvatar: "Avatarı Değiştir",
      accountSettings: "Hesap Ayarları",
      notifications: "E-posta Bildirimleri",
      twoFactor: "İki Faktörlü Doğrulama",
      enabled: "Etkin",
      disabled: "Devre Dışı",
      language: "Dil Tercihi",
      timezone: "Saat Dilimi",
      privacy: "Gizlilik ve Güvenlik",
      deleteAccount: "Hesabı Sil",
      dangerZone: "Tehlikeli Bölge",
    },
  };

  const content = t[language];

  // Achievements are now fetched from API

  const handleSave = async () => {
    setError("");
    setSuccess("");
    setIsSaving(true);

    try {
      const response = await userAPI.updateProfile({
        name: formData.fullName,
        currentLevel: formData.targetLevel,
        learningPurpose: formData.learningGoal,
        phone: formData.phone,
        location: formData.location,
        bio: formData.bio,
        avatarUrl: avatarUrl || null,
      });

      if (response.success) {
        // Update form data with response
        if (response.data) {
          const updatedUser = response.data;
          setFormData({
            fullName: updatedUser.name || formData.fullName,
            email: updatedUser.email || formData.email,
            phone: updatedUser.phone || formData.phone,
            location: updatedUser.location || formData.location,
            bio: updatedUser.bio || formData.bio,
            targetLevel: updatedUser.currentLevel || formData.targetLevel,
            learningGoal: updatedUser.learningPurpose || formData.learningGoal,
          });
          setCurrentLevel(updatedUser.currentLevel || currentLevel);
          setAvatarUrl(updatedUser.avatarUrl || avatarUrl);
          setAvatarPreview(updatedUser.avatarUrl || avatarPreview);
        }
        setSuccess(
          language === "en"
            ? "Profile updated successfully!"
            : "Profil başarıyla güncellendi!"
        );
        setIsEditing(false);
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(
          response.error ||
            (language === "en"
              ? "Failed to update profile"
              : "Profil güncellenemedi")
        );
      }
    } catch (err: any) {
      setError(
        err.message ||
          (language === "en" ? "An error occurred" : "Bir hata oluştu")
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      language === "en"
        ? "Are you sure you want to delete your account? This action cannot be undone."
        : "Hesabınızı silmek istediğinizden emin misiniz? Bu işlem geri alınamaz."
    );

    if (!confirmed) return;

    setIsDeletingAccount(true);
    try {
      const response = await userAPI.deleteAccount();
      if (response.success) {
        alert(
          language === "en"
            ? "Account deleted successfully"
            : "Hesap başarıyla silindi"
        );
        window.location.href = "/";
      } else {
        setError(
          response.error ||
            (language === "en"
              ? "Failed to delete account"
              : "Hesap silinemedi")
        );
      }
    } catch (err: any) {
      setError(
        err.message ||
          (language === "en" ? "An error occurred" : "Bir hata oluştu")
      );
    } finally {
      setIsDeletingAccount(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600 dark:text-gray-400">
          {language === "en" ? "Loading profile..." : "Profil yükleniyor..."}
        </div>
      </div>
    );
  }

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
        {!isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all shadow-lg"
            style={{ fontFamily: "Inter, sans-serif", fontWeight: 600 }}
          >
            <Edit className="w-5 h-5" />
            {content.editProfile}
          </button>
        )}
      </div>

      {/* Success/Error Messages */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
      {success && (
        <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg text-green-700 dark:text-green-300">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Profile Card */}
        <div className="lg:col-span-1 space-y-6">
          {/* Profile Avatar Card */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 text-center">
            <div className="relative inline-block mb-4">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt={formData.fullName || "User"}
                  className="w-32 h-32 rounded-full object-cover shadow-xl border-4 border-white dark:border-gray-800"
                />
              ) : (
                <div className="w-32 h-32 bg-gradient-to-br from-[#4A6CF7] to-purple-600 rounded-full flex items-center justify-center text-white text-5xl font-bold shadow-xl">
                  {(() => {
                    const name = formData.fullName?.trim();
                    if (!name) return "U";
                    const parts = name.split(" ").filter(part => part.length > 0);
                    if (parts.length >= 2) {
                      const first = parts[0]?.[0] || "";
                      const second = parts[1]?.[0] || "";
                      return (first && second) ? (first + second).toUpperCase() : (first || "U").toUpperCase();
                    }
                    return name[0]?.toUpperCase() || "U";
                  })()}
                </div>
              )}
              {isEditing && (
                <label className="absolute bottom-0 right-0 w-10 h-10 bg-white dark:bg-gray-700 rounded-full flex items-center justify-center shadow-lg border-2 border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 transition-all cursor-pointer">
                  <Camera className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        // Check file size (max 5MB)
                        if (file.size > 5 * 1024 * 1024) {
                          setError(
                            language === "en"
                              ? "Image size must be less than 5MB"
                              : "Resim boyutu 5MB'dan küçük olmalıdır"
                          );
                          return;
                        }
                        // Check file type
                        if (!file.type.startsWith("image/")) {
                          setError(
                            language === "en"
                              ? "Please select an image file"
                              : "Lütfen bir resim dosyası seçin"
                          );
                          return;
                        }
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          const base64String = reader.result as string;
                          setAvatarPreview(base64String);
                          setAvatarUrl(base64String);
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                </label>
              )}
            </div>

            <h3
              className="text-gray-900 dark:text-white mb-1"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "20px",
              }}
            >
              {formData.fullName}
            </h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
              {formData.email}
            </p>

            <div className="flex items-center justify-center gap-2 mb-4">
              <div className="px-4 py-2 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg text-sm font-semibold">
                {content.currentLevel}: {currentLevel}
              </div>
            </div>

            <div className="flex items-center justify-center gap-2">
              <div className="px-3 py-1.5 bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 rounded-full text-sm font-semibold flex items-center gap-1">
                <span>🔥</span>
                <span>
                  {streakData.currentStreak}{" "}
                  {language === "en" ? "days" : "gün"}
                </span>
              </div>
            </div>
          </div>

          {/* Stats Card */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h3
              className="text-gray-900 dark:text-white mb-4"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "16px",
              }}
            >
              {content.stats}
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <span className="text-gray-700 dark:text-gray-300 text-sm">
                    {content.totalSessions}
                  </span>
                </div>
                <span className="text-gray-900 dark:text-white font-bold">
                  {profileStats.totalSessions}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  <span className="text-gray-700 dark:text-gray-300 text-sm">
                    {content.totalHours}
                  </span>
                </div>
                <span className="text-gray-900 dark:text-white font-bold">
                  {profileStats.totalHours.toFixed(1)}h
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-green-600 dark:text-green-400" />
                  <span className="text-gray-700 dark:text-gray-300 text-sm">
                    {content.averageScore}
                  </span>
                </div>
                <span className="text-gray-900 dark:text-white font-bold">
                  {profileStats.averageScore}%
                </span>
              </div>
            </div>
          </div>

          {/* Achievements Card */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h3
              className="text-gray-900 dark:text-white mb-4"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "16px",
              }}
            >
              {content.achievements}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {achievements.length === 0 ? (
                <div className="col-span-2 text-center py-4 text-gray-500 dark:text-gray-400 text-sm">
                  {language === "en" ? "No achievements yet" : "Henüz başarı yok"}
                </div>
              ) : (
                achievements.map((achievement) => (
                  <div
                    key={achievement.id}
                    className={`text-center p-3 rounded-xl border transition-all ${
                      achievement.unlocked
                        ? "bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 border-yellow-200 dark:border-yellow-800"
                        : "bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 opacity-50"
                    }`}
                  >
                    <div className="text-3xl mb-1">{achievement.icon}</div>
                    <div className="text-xs text-gray-700 dark:text-gray-300">
                      {achievement.name}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Personal Information */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h3
              className="text-gray-900 dark:text-white mb-4"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "18px",
              }}
            >
              {content.personalInfo}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  className="block text-gray-700 dark:text-gray-300 text-sm mb-2"
                  style={{ fontFamily: "Inter, sans-serif", fontWeight: 500 }}
                >
                  {content.fullName}
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) =>
                      setFormData({ ...formData, fullName: e.target.value })
                    }
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                  />
                ) : (
                  <div className="px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white">
                    {formData.fullName}
                  </div>
                )}
              </div>

              <div>
                <label
                  className="block text-gray-700 dark:text-gray-300 text-sm mb-2"
                  style={{ fontFamily: "Inter, sans-serif", fontWeight: 500 }}
                >
                  {content.email}
                </label>
                {isEditing ? (
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                    disabled
                  />
                ) : (
                  <div className="px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white flex items-center gap-2">
                    <Mail className="w-4 h-4 text-gray-400" />
                    {formData.email || "-"}
                  </div>
                )}
              </div>

              <div>
                <label
                  className="block text-gray-700 dark:text-gray-300 text-sm mb-2"
                  style={{ fontFamily: "Inter, sans-serif", fontWeight: 500 }}
                >
                  {content.phone}
                </label>
                {isEditing ? (
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    placeholder={language === "en" ? "e.g., +1 (555) 123-4567" : "örn., +90 (555) 123-4567"}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                  />
                ) : (
                  <div className="px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white">
                    {formData.phone || "-"}
                  </div>
                )}
              </div>

              <div>
                <label
                  className="block text-gray-700 dark:text-gray-300 text-sm mb-2"
                  style={{ fontFamily: "Inter, sans-serif", fontWeight: 500 }}
                >
                  {content.location}
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) =>
                      setFormData({ ...formData, location: e.target.value })
                    }
                    placeholder={language === "en" ? "e.g., New York, USA" : "örn., İstanbul, Türkiye"}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                  />
                ) : (
                  <div className="px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    {formData.location || "-"}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4">
              <label
                className="block text-gray-700 dark:text-gray-300 text-sm mb-2"
                style={{ fontFamily: "Inter, sans-serif", fontWeight: 500 }}
              >
                {content.bio}
              </label>
              {isEditing ? (
                <textarea
                  value={formData.bio}
                  onChange={(e) =>
                    setFormData({ ...formData, bio: e.target.value })
                  }
                  rows={3}
                  placeholder={language === "en" ? "Tell us about yourself..." : "Kendinizden bahsedin..."}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                />
              ) : (
                <div className="px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white min-h-[80px]">
                  {formData.bio || (language === "en" ? "No bio yet" : "Henüz biyografi yok")}
                </div>
              )}
            </div>

            {isEditing && (
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setError("");
                    setSuccess("");
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-all"
                  style={{ fontFamily: "Inter, sans-serif", fontWeight: 600 }}
                >
                  {content.cancel}
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex-1 px-4 py-2 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ fontFamily: "Inter, sans-serif", fontWeight: 600 }}
                >
                  {isSaving
                    ? language === "en"
                      ? "Saving..."
                      : "Kaydediliyor..."
                    : content.saveChanges}
                </button>
              </div>
            )}
          </div>

          {/* Learning Profile */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h3
              className="text-gray-900 dark:text-white mb-4"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "18px",
              }}
            >
              {content.learningProfile}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  className="block text-gray-700 dark:text-gray-300 text-sm mb-2"
                  style={{ fontFamily: "Inter, sans-serif", fontWeight: 500 }}
                >
                  {content.targetLevel}
                </label>
                {isEditing ? (
                  <select
                    value={formData.targetLevel}
                    onChange={(e) =>
                      setFormData({ ...formData, targetLevel: e.target.value })
                    }
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-[#4A6CF7] cursor-pointer"
                  >
                    <option value="A1">A1</option>
                    <option value="A2">A2</option>
                    <option value="B1">B1</option>
                    <option value="B2">B2</option>
                    <option value="C1">C1</option>
                    <option value="C2">C2</option>
                  </select>
                ) : (
                  <div className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white">
                    {formData.targetLevel}
                  </div>
                )}
              </div>

              <div>
                <label
                  className="block text-gray-700 dark:text-gray-300 text-sm mb-2"
                  style={{ fontFamily: "Inter, sans-serif", fontWeight: 500 }}
                >
                  {content.learningGoal}
                </label>
                {isEditing ? (
                  <select
                    value={formData.learningGoal}
                    onChange={(e) =>
                      setFormData({ ...formData, learningGoal: e.target.value })
                    }
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-[#4A6CF7] cursor-pointer"
                  >
                    <option value="General">General</option>
                    <option value="Business Communication">Business Communication</option>
                    <option value="Daily Conversation">Daily Conversation</option>
                    <option value="Academic English">Academic English</option>
                    <option value="Travel & Tourism">Travel & Tourism</option>
                  </select>
                ) : (
                  <div className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white">
                    {formData.learningGoal}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Account Settings */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
            <h3
              className="text-gray-900 dark:text-white mb-4"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "18px",
              }}
            >
              {content.accountSettings}
            </h3>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <div>
                    <div className="text-gray-900 dark:text-white text-sm font-medium">
                      {content.notifications}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400 text-xs">
                      {language === "en"
                        ? "Receive practice reminders"
                        : "Pratik hatırlatıcıları alın"}
                    </div>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    defaultChecked
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-[#4A6CF7]"></div>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <div>
                    <div className="text-gray-900 dark:text-white text-sm font-medium">
                      {content.twoFactor}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400 text-xs">
                      {language === "en"
                        ? "Extra security for your account"
                        : "Hesabınız için ekstra güvenlik"}
                    </div>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  has2FA
                    ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                    : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-400"
                }`}>
                  {has2FA ? content.enabled : content.disabled}
                </span>
              </div>
            </div>
          </div>

          {/* Danger Zone */}
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-6">
            <h3
              className="text-red-900 dark:text-red-300 mb-2"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "16px",
              }}
            >
              {content.dangerZone}
            </h3>
            <p className="text-red-700 dark:text-red-400 text-sm mb-4">
              {language === "en"
                ? "Once you delete your account, there is no going back. Please be certain."
                : "Hesabınızı sildiğinizde geri dönüş yoktur. Lütfen emin olun."}
            </p>
            <button
              onClick={handleDeleteAccount}
              disabled={isDeletingAccount}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isDeletingAccount
                ? language === "en"
                  ? "Deleting..."
                  : "Siliniyor..."
                : content.deleteAccount}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
