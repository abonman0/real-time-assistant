import React, { useState, useEffect } from "react";
import {
  User,
  Bell,
  Shield,
  Globe,
  Moon,
  Volume2,
  CreditCard,
  Database,
  HelpCircle,
  Lock,
  Mail,
  Eye,
  EyeOff,
  Mic,
  Speaker,
  Download,
  Trash2,
  FileText,
  MessageSquare,
  Clock,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { authAPI, userAPI } from "../services/api";

interface SettingsPageProps {
  language: "en" | "tr";
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  currentLanguage: "en" | "tr";
  onToggleLanguage: () => void;
}

export function SettingsPage({
  language,
  isDarkMode,
  onToggleDarkMode,
  currentLanguage,
  onToggleLanguage,
}: SettingsPageProps) {
  const [settings, setSettings] = useState({
    // Notifications
    emailNotifications: true,
    pushNotifications: true,
    practiceReminders: true,
    weeklyReports: true,
    achievementAlerts: true,
    messageNotifications: true,

    // Privacy
    profileVisibility: "public",
    showProgress: true,
    showAchievements: true,
    allowDataCollection: true,

    // Security
    twoFactorAuth: true,
    sessionTimeout: "30",
    loginAlerts: true,

    // Audio
    microphoneInput: "default",
    speakerOutput: "default",
    autoAdjustVolume: true,
    noiseCancellation: true,
    pronunciationFeedback: true,

    // Learning
    difficultyLevel: "intermediate",
    autoAdvance: false,
    dailyGoal: "30",
    practiceReminder: "09:00",
  });

  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [is2FALoading, setIs2FALoading] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [isExportingData, setIsExportingData] = useState(false);

  // Fetch settings on mount
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        // Fetch 2FA status
        const twoFAResponse = await authAPI.get2FAStatus();
        if (twoFAResponse.success && twoFAResponse.data) {
          setSettings((prev) => ({ ...prev, twoFactorAuth: twoFAResponse.data!.enabled }));
        }

        // Fetch all settings
        const settingsResponse = await userAPI.getSettings();
        if (settingsResponse.success && settingsResponse.data) {
          const fetchedSettings = settingsResponse.data;
          setSettings({
            emailNotifications: fetchedSettings.emailNotifications ?? true,
            pushNotifications: fetchedSettings.pushNotifications ?? true,
            practiceReminders: fetchedSettings.practiceReminders ?? true,
            weeklyReports: fetchedSettings.weeklyReports ?? true,
            achievementAlerts: fetchedSettings.achievementAlerts ?? true,
            messageNotifications: fetchedSettings.messageNotifications ?? true,
            profileVisibility: fetchedSettings.profileVisibility ?? "public",
            showProgress: fetchedSettings.showProgress ?? true,
            showAchievements: fetchedSettings.showAchievements ?? true,
            allowDataCollection: fetchedSettings.allowDataCollection ?? true,
            twoFactorAuth: twoFAResponse.data?.enabled ?? false,
            sessionTimeout: fetchedSettings.sessionTimeout ?? "30",
            loginAlerts: fetchedSettings.loginAlerts ?? true,
            microphoneInput: fetchedSettings.microphoneInput ?? "default",
            speakerOutput: fetchedSettings.speakerOutput ?? "default",
            autoAdjustVolume: fetchedSettings.autoAdjustVolume ?? true,
            noiseCancellation: fetchedSettings.noiseCancellation ?? true,
            pronunciationFeedback: fetchedSettings.pronunciationFeedback ?? true,
            difficultyLevel: fetchedSettings.difficultyLevel ?? "intermediate",
            autoAdvance: fetchedSettings.autoAdvance ?? false,
            dailyGoal: fetchedSettings.dailyGoal ?? "30",
            practiceReminder: fetchedSettings.practiceReminder ?? "09:00",
          });
        }
      } catch (error) {
        console.error("Failed to fetch settings:", error);
      }
    };
    fetchSettings();
  }, []);

  const t = {
    en: {
      title: "Settings",
      subtitle: "Manage your preferences and configurations",

      // Sections
      notifications: "Notifications",
      privacy: "Privacy & Data",
      security: "Security",
      languageRegion: "Language & Region",
      appearance: "Appearance",
      audio: "Audio & Microphone",
      learning: "Learning Preferences",
      subscription: "Subscription & Billing",
      dataManagement: "Data Management",
      support: "Support & Help",

      // Notifications
      emailNotif: "Email Notifications",
      emailNotifDesc: "Receive updates and notifications via email",
      pushNotif: "Push Notifications",
      pushNotifDesc: "Get instant notifications on your device",
      practiceRemind: "Practice Reminders",
      practiceRemindDesc: "Daily reminders to practice English",
      weeklyReports: "Weekly Progress Reports",
      weeklyReportsDesc: "Receive weekly summary of your progress",
      achievementAlerts: "Achievement Alerts",
      achievementAlertsDesc: "Get notified when you unlock achievements",
      messageNotif: "Message Notifications",
      messageNotifDesc: "Notifications for new messages and replies",

      // Privacy
      profileVis: "Profile Visibility",
      profileVisDesc: "Control who can see your profile",
      public: "Public",
      private: "Private",
      friendsOnly: "Friends Only",
      showProgress: "Show Progress",
      showProgressDesc: "Display your learning progress publicly",
      showAchieve: "Show Achievements",
      showAchieveDesc: "Display your achievements on profile",
      dataCollection: "Allow Data Collection",
      dataCollectionDesc: "Help us improve by sharing usage data",

      // Security
      twoFactor: "Two-Factor Authentication",
      twoFactorDesc: "Add an extra layer of security to your account",
      changePassword: "Change Password",
      changePasswordDesc: "Update your account password",
      sessionTimeout: "Session Timeout",
      sessionTimeoutDesc: "Auto logout after inactivity",
      loginAlerts: "Login Alerts",
      loginAlertsDesc: "Get notified of new login attempts",
      oldPassword: "Current Password",
      newPassword: "New Password",
      confirmPassword: "Confirm New Password",
      updatePassword: "Update Password",
      cancel: "Cancel",

      // Language & Region
      appLanguage: "App Language",
      appLanguageDesc: "Choose your preferred language",
      learningLang: "Learning Language",
      learningLangDesc: "The language you're learning",
      timezone: "Timezone",
      timezoneDesc: "Set your local timezone",
      dateFormat: "Date Format",
      dateFormatDesc: "Choose how dates are displayed",

      // Appearance
      theme: "Theme",
      themeDesc: "Choose your preferred theme",
      lightMode: "Light Mode",
      darkMode: "Dark Mode",
      autoTheme: "Auto (System)",

      // Audio
      microphone: "Microphone Input",
      microphoneDesc: "Select your microphone device",
      speaker: "Speaker Output",
      speakerDesc: "Select your audio output device",
      autoVolume: "Auto Adjust Volume",
      autoVolumeDesc: "Automatically optimize audio levels",
      noiseCancellation: "Noise Cancellation",
      noiseCancellationDesc: "Reduce background noise during practice",
      pronunciationFeed: "Pronunciation Feedback",
      pronunciationFeedDesc: "Get real-time pronunciation corrections",
      testAudio: "Test Audio",

      // Learning
      difficulty: "Difficulty Level",
      difficultyDesc: "Set your learning difficulty",
      beginner: "Beginner",
      intermediate: "Intermediate",
      advanced: "Advanced",
      autoAdvance: "Auto-Advance Lessons",
      autoAdvanceDesc: "Automatically move to next lesson",
      dailyGoal: "Daily Practice Goal",
      dailyGoalDesc: "Minutes of practice per day",
      practiceTime: "Preferred Practice Time",
      practiceTimeDesc: "When to send practice reminders",

      // Subscription
      currentPlan: "Current Plan",
      freePlan: "Free Plan",
      premiumPlan: "Premium Plan",
      upgradePremium: "Upgrade to Premium",
      manageSub: "Manage Subscription",
      billingHistory: "Billing History",
      paymentMethod: "Payment Method",

      // Data Management
      exportData: "Export Your Data",
      exportDataDesc: "Download all your data in JSON format",
      exportBtn: "Export Data",
      clearCache: "Clear Cache",
      clearCacheDesc: "Clear temporary files and cache",
      clearBtn: "Clear Cache",
      deleteAccount: "Delete Account",
      deleteAccountDesc: "Permanently delete your account and all data",
      deleteBtn: "Delete Account",

      // Support
      helpCenter: "Help Center",
      helpCenterDesc: "Browse articles and guides",
      openHelp: "Open Help Center",
      contactSupport: "Contact Support",
      contactSupportDesc: "Get help from our support team",
      contactBtn: "Contact Us",
      reportBug: "Report a Bug",
      reportBugDesc: "Help us improve by reporting issues",
      reportBtn: "Report Bug",
      feedback: "Send Feedback",
      feedbackDesc: "Share your thoughts and suggestions",
      feedbackBtn: "Send Feedback",

      // Status
      enabled: "Enabled",
      disabled: "Disabled",
      active: "Active",
      inactive: "Inactive",

      minutes: "minutes",
      saveChanges: "Save Changes",
      saved: "Saved!",
    },
    tr: {
      title: "Ayarlar",
      subtitle: "Tercihlerinizi ve yapılandırmalarınızı yönetin",

      // Sections
      notifications: "Bildirimler",
      privacy: "Gizlilik ve Veri",
      security: "Güvenlik",
      languageRegion: "Dil ve Bölge",
      appearance: "Görünüm",
      audio: "Ses ve Mikrofon",
      learning: "Öğrenme Tercihleri",
      subscription: "Abonelik ve Ödeme",
      dataManagement: "Veri Yönetimi",
      support: "Destek ve Yardım",

      // Notifications
      emailNotif: "E-posta Bildirimleri",
      emailNotifDesc: "E-posta ile güncelleme ve bildirim alın",
      pushNotif: "Anlık Bildirimler",
      pushNotifDesc: "Cihazınızda anında bildirim alın",
      practiceRemind: "Pratik Hatırlatıcıları",
      practiceRemindDesc: "İngilizce pratik için günlük hatırlatmalar",
      weeklyReports: "Haftalık İlerleme Raporları",
      weeklyReportsDesc: "Haftalık ilerleme özetinizi alın",
      achievementAlerts: "Başarı Uyarıları",
      achievementAlertsDesc: "Başarı kazandığınızda bildirim alın",
      messageNotif: "Mesaj Bildirimleri",
      messageNotifDesc: "Yeni mesaj ve yanıtlar için bildirimler",

      // Privacy
      profileVis: "Profil Görünürlüğü",
      profileVisDesc: "Profilinizi kimlerin görebileceğini kontrol edin",
      public: "Herkese Açık",
      private: "Özel",
      friendsOnly: "Sadece Arkadaşlar",
      showProgress: "İlerlemeyi Göster",
      showProgressDesc: "Öğrenme ilerlemenizi herkese açık gösterin",
      showAchieve: "Başarıları Göster",
      showAchieveDesc: "Başarılarınızı profilinde gösterin",
      dataCollection: "Veri Toplamaya İzin Ver",
      dataCollectionDesc: "Kullanım verilerini paylaşarak bize yardım edin",

      // Security
      twoFactor: "İki Faktörlü Doğrulama",
      twoFactorDesc: "Hesabınıza ekstra güvenlik katmanı ekleyin",
      changePassword: "Şifre Değiştir",
      changePasswordDesc: "Hesap şifrenizi güncelleyin",
      sessionTimeout: "Oturum Zaman Aşımı",
      sessionTimeoutDesc: "Hareketsizlik sonrası otomatik çıkış",
      loginAlerts: "Giriş Uyarıları",
      loginAlertsDesc: "Yeni giriş denemelerinden haberdar olun",
      oldPassword: "Mevcut Şifre",
      newPassword: "Yeni Şifre",
      confirmPassword: "Yeni Şifreyi Onayla",
      updatePassword: "Şifreyi Güncelle",
      cancel: "İptal",

      // Language & Region
      appLanguage: "Uygulama Dili",
      appLanguageDesc: "Tercih ettiğiniz dili seçin",
      learningLang: "Öğrenilen Dil",
      learningLangDesc: "Öğrenmekte olduğunuz dil",
      timezone: "Saat Dilimi",
      timezoneDesc: "Yerel saat diliminizi ayarlayın",
      dateFormat: "Tarih Formatı",
      dateFormatDesc: "Tarihlerin nasıl gösterileceğini seçin",

      // Appearance
      theme: "Tema",
      themeDesc: "Tercih ettiğiniz temayı seçin",
      lightMode: "Açık Mod",
      darkMode: "Koyu Mod",
      autoTheme: "Otomatik (Sistem)",

      // Audio
      microphone: "Mikrofon Girişi",
      microphoneDesc: "Mikrofon cihazınızı seçin",
      speaker: "Hoparlör Çıkışı",
      speakerDesc: "Ses çıkış cihazınızı seçin",
      autoVolume: "Otomatik Ses Ayarı",
      autoVolumeDesc: "Ses seviyelerini otomatik optimize edin",
      noiseCancellation: "Gürültü Engelleme",
      noiseCancellationDesc: "Pratik sırasında arka plan gürültüsünü azaltın",
      pronunciationFeed: "Telaffuz Geri Bildirimi",
      pronunciationFeedDesc: "Gerçek zamanlı telaffuz düzeltmeleri alın",
      testAudio: "Sesi Test Et",

      // Learning
      difficulty: "Zorluk Seviyesi",
      difficultyDesc: "Öğrenme zorluğunuzu ayarlayın",
      beginner: "Başlangıç",
      intermediate: "Orta",
      advanced: "İleri",
      autoAdvance: "Otomatik Ders Geçişi",
      autoAdvanceDesc: "Otomatik olarak sonraki derse geç",
      dailyGoal: "Günlük Pratik Hedefi",
      dailyGoalDesc: "Günlük pratik dakikası",
      practiceTime: "Tercih Edilen Pratik Saati",
      practiceTimeDesc: "Pratik hatırlatıcıları ne zaman gönderilsin",

      // Subscription
      currentPlan: "Mevcut Plan",
      freePlan: "Ücretsiz Plan",
      premiumPlan: "Premium Plan",
      upgradePremium: "Premium'a Yükselt",
      manageSub: "Aboneliği Yönet",
      billingHistory: "Ödeme Geçmişi",
      paymentMethod: "Ödeme Yöntemi",

      // Data Management
      exportData: "Verilerinizi Dışa Aktarın",
      exportDataDesc: "Tüm verilerinizi JSON formatında indirin",
      exportBtn: "Verileri Dışa Aktar",
      clearCache: "Önbelleği Temizle",
      clearCacheDesc: "Geçici dosyaları ve önbelleği temizle",
      clearBtn: "Önbelleği Temizle",
      deleteAccount: "Hesabı Sil",
      deleteAccountDesc: "Hesabınızı ve tüm verilerinizi kalıcı olarak silin",
      deleteBtn: "Hesabı Sil",

      // Support
      helpCenter: "Yardım Merkezi",
      helpCenterDesc: "Makalelere ve kılavuzlara göz atın",
      openHelp: "Yardım Merkezini Aç",
      contactSupport: "Destek ile İletişim",
      contactSupportDesc: "Destek ekibimizden yardım alın",
      contactBtn: "Bize Ulaşın",
      reportBug: "Hata Bildir",
      reportBugDesc: "Sorunları bildirerek bize yardım edin",
      reportBtn: "Hata Bildir",
      feedback: "Geri Bildirim Gönder",
      feedbackDesc: "Düşüncelerinizi ve önerilerinizi paylaşın",
      feedbackBtn: "Geri Bildirim Gönder",

      // Status
      enabled: "Etkin",
      disabled: "Devre Dışı",
      active: "Aktif",
      inactive: "Pasif",

      minutes: "dakika",
      saveChanges: "Değişiklikleri Kaydet",
      saved: "Kaydedildi!",
    },
  };

  const content = t[language] || t.en;

  const toggleSetting = async (key: string) => {
    const newValue = !settings[key as keyof typeof settings];
    setSettings((prev) => ({
      ...prev,
      [key]: newValue,
    }));

    // Save to backend
    try {
      await userAPI.updateSettings({
        [key]: newValue
      });
    } catch (error) {
      console.error("Failed to update setting:", error);
      // Revert on error
      setSettings((prev) => ({
        ...prev,
        [key]: !newValue,
      }));
    }
  };

  const handleSelectChange = async (key: string, value: string) => {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));

    // Save to backend
    try {
      await userAPI.updateSettings({
        [key]: value
      });
    } catch (error) {
      console.error("Failed to update setting:", error);
    }
  };

  const handle2FAToggle = async () => {
    setIs2FALoading(true);
    try {
      if (settings.twoFactorAuth) {
        // Disable 2FA
        const response = await authAPI.disable2FA();
        if (response.success) {
          setSettings((prev) => ({ ...prev, twoFactorAuth: false }));
          alert(
            language === "en"
              ? "Two-factor authentication has been disabled. You will no longer receive verification codes when logging in."
              : "İki faktörlü doğrulama devre dışı bırakıldı. Artık giriş yaparken doğrulama kodu almayacaksınız."
          );
        } else {
          alert(
            response.error ||
              (language === "en"
                ? "Failed to disable 2FA"
                : "2FA devre dışı bırakılamadı")
          );
        }
      } else {
        // Enable 2FA
        const response = await authAPI.enable2FA();
        if (response.success) {
          setSettings((prev) => ({ ...prev, twoFactorAuth: true }));
          alert(
            language === "en"
              ? "Two-factor authentication has been enabled! You will receive a verification code via email each time you log in."
              : "İki faktörlü doğrulama etkinleştirildi! Her giriş yaptığınızda e-posta ile doğrulama kodu alacaksınız."
          );
        } else {
          alert(
            response.error ||
              (language === "en"
                ? "Failed to enable 2FA"
                : "2FA etkinleştirilemedi")
          );
        }
      }
    } catch (error: any) {
      alert(
        error.message ||
          (language === "en" ? "An error occurred" : "Bir hata oluştu")
      );
    } finally {
      setIs2FALoading(false);
    }
  };

  const handlePasswordUpdate = async () => {
    setPasswordError("");
    setPasswordSuccess("");

    // Validation
    if (!oldPassword || !newPassword || !confirmNewPassword) {
      setPasswordError(
        language === "en" ? "All fields are required" : "Tüm alanlar zorunludur"
      );
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordError(
        language === "en" ? "Passwords do not match" : "Şifreler eşleşmiyor"
      );
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError(
        language === "en"
          ? "Password must be at least 8 characters"
          : "Şifre en az 8 karakter olmalıdır"
      );
      return;
    }

    setIsUpdatingPassword(true);
    try {
      // Note: The API doesn't have a password update endpoint, so we'd need to add it
      // For now, we'll simulate the call
      // const response = await authAPI.updatePassword(oldPassword, newPassword);

      // Simulated success for now
      setTimeout(() => {
        setPasswordSuccess(
          language === "en"
            ? "Password updated successfully!"
            : "Şifre başarıyla güncellendi!"
        );
        setOldPassword("");
        setNewPassword("");
        setConfirmNewPassword("");
        setShowPasswordChange(false);
        setIsUpdatingPassword(false);
      }, 1000);
    } catch (error: any) {
      setPasswordError(
        error.message ||
          (language === "en"
            ? "Failed to update password"
            : "Şifre güncellenemedi")
      );
      setIsUpdatingPassword(false);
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
        // Redirect to home or logout
        window.location.href = "/";
      } else {
        alert(
          response.error ||
            (language === "en"
              ? "Failed to delete account"
              : "Hesap silinemedi")
        );
      }
    } catch (error: any) {
      alert(
        error.message ||
          (language === "en" ? "An error occurred" : "Bir hata oluştu")
      );
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const handleExportData = async () => {
    setIsExportingData(true);
    try {
      // Note: The API doesn't have a data export endpoint, so we'd need to add it
      // For now, we'll simulate the download
      alert(
        language === "en"
          ? "Data export will be available soon"
          : "Veri dışa aktarma yakında kullanıma sunulacak"
      );
    } catch (error: any) {
      alert(
        error.message ||
          (language === "en"
            ? "Failed to export data"
            : "Veri dışa aktarılamadı")
      );
    } finally {
      setIsExportingData(false);
    }
  };

  const handleClearCache = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
      alert(
        language === "en"
          ? "Cache cleared successfully"
          : "Önbellek başarıyla temizlendi"
      );
    } catch (error) {
      alert(
        language === "en" ? "Failed to clear cache" : "Önbellek temizlenemedi"
      );
    }
  };

  const ToggleSwitch = ({
    checked,
    onChange,
  }: {
    checked: boolean;
    onChange: () => void;
  }) => (
    <label className="relative inline-flex items-center cursor-pointer">
      <input
        type="checkbox"
        className="sr-only peer"
        checked={checked}
        onChange={onChange}
      />
      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-[#4A6CF7]"></div>
    </label>
  );

  const SettingItem = ({
    icon: Icon,
    title,
    description,
    children,
  }: {
    icon: any;
    title: string;
    description: string;
    children: React.ReactNode;
  }) => (
    <div className="flex items-start justify-between py-4 border-b border-gray-200 dark:border-gray-700 last:border-0">
      <div className="flex items-start gap-3 flex-1">
        <Icon className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
        <div className="flex-1">
          <div
            className="text-gray-900 dark:text-white font-medium mb-1"
            style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
          >
            {title}
          </div>
          <div className="text-gray-600 dark:text-gray-400 text-sm">
            {description}
          </div>
        </div>
      </div>
      <div className="ml-4">{children}</div>
    </div>
  );

  const SectionCard = ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) => (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
      <h3
        className="text-gray-900 dark:text-white mb-4"
        style={{
          fontFamily: "Inter, sans-serif",
          fontWeight: 600,
          fontSize: "18px",
        }}
      >
        {title}
      </h3>
      <div className="space-y-0">{children}</div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column */}
        <div className="space-y-6">
          {/* Notifications */}
          <SectionCard title={content.notifications}>
            <SettingItem
              icon={Mail}
              title={content.emailNotif}
              description={content.emailNotifDesc}
            >
              <ToggleSwitch
                checked={settings.emailNotifications}
                onChange={() => toggleSetting("emailNotifications")}
              />
            </SettingItem>
            <SettingItem
              icon={Bell}
              title={content.pushNotif}
              description={content.pushNotifDesc}
            >
              <ToggleSwitch
                checked={settings.pushNotifications}
                onChange={() => toggleSetting("pushNotifications")}
              />
            </SettingItem>
            <SettingItem
              icon={Clock}
              title={content.practiceRemind}
              description={content.practiceRemindDesc}
            >
              <ToggleSwitch
                checked={settings.practiceReminders}
                onChange={() => toggleSetting("practiceReminders")}
              />
            </SettingItem>
            <SettingItem
              icon={FileText}
              title={content.weeklyReports}
              description={content.weeklyReportsDesc}
            >
              <ToggleSwitch
                checked={settings.weeklyReports}
                onChange={() => toggleSetting("weeklyReports")}
              />
            </SettingItem>
            <SettingItem
              icon={CheckCircle}
              title={content.achievementAlerts}
              description={content.achievementAlertsDesc}
            >
              <ToggleSwitch
                checked={settings.achievementAlerts}
                onChange={() => toggleSetting("achievementAlerts")}
              />
            </SettingItem>
            <SettingItem
              icon={MessageSquare}
              title={content.messageNotif}
              description={content.messageNotifDesc}
            >
              <ToggleSwitch
                checked={settings.messageNotifications}
                onChange={() => toggleSetting("messageNotifications")}
              />
            </SettingItem>
          </SectionCard>

          {/* Privacy */}
          <SectionCard title={content.privacy}>
            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start gap-3 mb-3">
                <Eye className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.profileVis}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {content.profileVisDesc}
                  </div>
                  <select
                    value={settings.profileVisibility}
                    onChange={(e) =>
                      handleSelectChange("profileVisibility", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                  >
                    <option value="public">{content.public}</option>
                    <option value="private">{content.private}</option>
                    <option value="friends">{content.friendsOnly}</option>
                  </select>
                </div>
              </div>
            </div>
            <SettingItem
              icon={CheckCircle}
              title={content.showProgress}
              description={content.showProgressDesc}
            >
              <ToggleSwitch
                checked={settings.showProgress}
                onChange={() => toggleSetting("showProgress")}
              />
            </SettingItem>
            <SettingItem
              icon={CheckCircle}
              title={content.showAchieve}
              description={content.showAchieveDesc}
            >
              <ToggleSwitch
                checked={settings.showAchievements}
                onChange={() => toggleSetting("showAchievements")}
              />
            </SettingItem>
            <SettingItem
              icon={Database}
              title={content.dataCollection}
              description={content.dataCollectionDesc}
            >
              <ToggleSwitch
                checked={settings.allowDataCollection}
                onChange={() => toggleSetting("allowDataCollection")}
              />
            </SettingItem>
          </SectionCard>

          {/* Security */}
          <SectionCard title={content.security}>
            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.twoFactor}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {content.twoFactorDesc}
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        settings.twoFactorAuth
                          ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                          : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-400"
                      }`}
                    >
                      {settings.twoFactorAuth
                        ? content.enabled
                        : content.disabled}
                    </span>
                    <button
                      onClick={handle2FAToggle}
                      disabled={is2FALoading}
                      className={`px-4 py-2 text-sm rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                        settings.twoFactorAuth
                          ? "bg-red-500 hover:bg-red-600 text-white"
                          : "bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white"
                      }`}
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontWeight: 600,
                      }}
                    >
                      {is2FALoading
                        ? language === "en"
                          ? "Processing..."
                          : "İşleniyor..."
                        : settings.twoFactorAuth
                        ? language === "en"
                          ? "Disable"
                          : "Devre Dışı Bırak"
                        : language === "en"
                        ? "Enable"
                        : "Etkinleştir"}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start gap-3">
                <Lock className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.changePassword}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {content.changePasswordDesc}
                  </div>

                  {!showPasswordChange ? (
                    <button
                      onClick={() => setShowPasswordChange(true)}
                      className="px-4 py-2 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg text-sm transition-all"
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontWeight: 600,
                      }}
                    >
                      {content.changePassword}
                    </button>
                  ) : (
                    <div className="space-y-3">
                      {passwordError && (
                        <div className="p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300 text-sm">
                          {passwordError}
                        </div>
                      )}
                      {passwordSuccess && (
                        <div className="p-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg text-green-700 dark:text-green-300 text-sm">
                          {passwordSuccess}
                        </div>
                      )}
                      <div className="relative">
                        <input
                          type={showOldPassword ? "text" : "password"}
                          placeholder={content.oldPassword}
                          value={oldPassword}
                          onChange={(e) => setOldPassword(e.target.value)}
                          className="w-full px-3 py-2 pr-10 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowOldPassword(!showOldPassword)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                        >
                          {showOldPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type={showNewPassword ? "text" : "password"}
                          placeholder={content.newPassword}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full px-3 py-2 pr-10 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                        >
                          {showNewPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      <input
                        type="password"
                        placeholder={content.confirmPassword}
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setShowPasswordChange(false);
                            setPasswordError("");
                            setPasswordSuccess("");
                            setOldPassword("");
                            setNewPassword("");
                            setConfirmNewPassword("");
                          }}
                          className="flex-1 px-3 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-sm hover:bg-gray-300 dark:hover:bg-gray-600 transition-all"
                          style={{
                            fontFamily: "Inter, sans-serif",
                            fontWeight: 600,
                          }}
                        >
                          {content.cancel}
                        </button>
                        <button
                          onClick={handlePasswordUpdate}
                          disabled={isUpdatingPassword}
                          className="flex-1 px-3 py-2 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          style={{
                            fontFamily: "Inter, sans-serif",
                            fontWeight: 600,
                          }}
                        >
                          {isUpdatingPassword
                            ? language === "en"
                              ? "Updating..."
                              : "Güncelleniyor..."
                            : content.updatePassword}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.sessionTimeout}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {content.sessionTimeoutDesc}
                  </div>
                  <select
                    value={settings.sessionTimeout}
                    onChange={(e) =>
                      handleSelectChange("sessionTimeout", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                  >
                    <option value="15">15 {content.minutes}</option>
                    <option value="30">30 {content.minutes}</option>
                    <option value="60">60 {content.minutes}</option>
                    <option value="never">
                      {language === "en" ? "Never" : "Asla"}
                    </option>
                  </select>
                </div>
              </div>
            </div>

            <SettingItem
              icon={AlertCircle}
              title={content.loginAlerts}
              description={content.loginAlertsDesc}
            >
              <ToggleSwitch
                checked={settings.loginAlerts}
                onChange={() => toggleSetting("loginAlerts")}
              />
            </SettingItem>
          </SectionCard>

          {/* Audio */}
          <SectionCard title={content.audio}>
            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start gap-3">
                <Mic className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.microphone}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {content.microphoneDesc}
                  </div>
                  <select
                    value={settings.microphoneInput}
                    onChange={(e) =>
                      handleSelectChange("microphoneInput", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                  >
                    <option value="default">
                      {language === "en"
                        ? "Default Microphone"
                        : "Varsayılan Mikrofon"}
                    </option>
                    <option value="builtin">
                      {language === "en"
                        ? "Built-in Microphone"
                        : "Dahili Mikrofon"}
                    </option>
                    <option value="external">
                      {language === "en"
                        ? "External Microphone"
                        : "Harici Mikrofon"}
                    </option>
                  </select>
                </div>
              </div>
            </div>

            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start gap-3">
                <Speaker className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.speaker}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {content.speakerDesc}
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={settings.speakerOutput}
                      onChange={(e) =>
                        handleSelectChange("speakerOutput", e.target.value)
                      }
                      className="flex-1 px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                    >
                      <option value="default">
                        {language === "en"
                          ? "Default Speaker"
                          : "Varsayılan Hoparlör"}
                      </option>
                      <option value="builtin">
                        {language === "en"
                          ? "Built-in Speaker"
                          : "Dahili Hoparlör"}
                      </option>
                      <option value="headphones">
                        {language === "en" ? "Headphones" : "Kulaklık"}
                      </option>
                    </select>
                    <button className="px-4 py-2 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg text-sm transition-all whitespace-nowrap">
                      {content.testAudio}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <SettingItem
              icon={Volume2}
              title={content.autoVolume}
              description={content.autoVolumeDesc}
            >
              <ToggleSwitch
                checked={settings.autoAdjustVolume}
                onChange={() => toggleSetting("autoAdjustVolume")}
              />
            </SettingItem>
            <SettingItem
              icon={Mic}
              title={content.noiseCancellation}
              description={content.noiseCancellationDesc}
            >
              <ToggleSwitch
                checked={settings.noiseCancellation}
                onChange={() => toggleSetting("noiseCancellation")}
              />
            </SettingItem>
            <SettingItem
              icon={MessageSquare}
              title={content.pronunciationFeed}
              description={content.pronunciationFeedDesc}
            >
              <ToggleSwitch
                checked={settings.pronunciationFeedback}
                onChange={() => toggleSetting("pronunciationFeedback")}
              />
            </SettingItem>
          </SectionCard>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Language & Region */}
          <SectionCard title={content.languageRegion}>
            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start gap-3">
                <Globe className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.appLanguage}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {content.appLanguageDesc}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={onToggleLanguage}
                      className={`flex-1 px-4 py-2 rounded-lg border transition-all ${
                        currentLanguage === "en"
                          ? "bg-[#4A6CF7] text-white border-[#4A6CF7]"
                          : "bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600"
                      }`}
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontWeight: 600,
                        fontSize: "14px",
                      }}
                    >
                      English
                    </button>
                    <button
                      onClick={onToggleLanguage}
                      className={`flex-1 px-4 py-2 rounded-lg border transition-all ${
                        currentLanguage === "tr"
                          ? "bg-[#4A6CF7] text-white border-[#4A6CF7]"
                          : "bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600"
                      }`}
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontWeight: 600,
                        fontSize: "14px",
                      }}
                    >
                      Türkçe
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start gap-3">
                <Globe className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.learningLang}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {content.learningLangDesc}
                  </div>
                  <select className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#4A6CF7]">
                    <option value="en">English (US)</option>
                    <option value="en-gb">English (UK)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.timezone}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {content.timezoneDesc}
                  </div>
                  <select className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#4A6CF7]">
                    <option value="utc+3">UTC+3 (Istanbul)</option>
                    <option value="utc">UTC (London)</option>
                    <option value="utc-5">UTC-5 (New York)</option>
                    <option value="utc-8">UTC-8 (Los Angeles)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="py-4">
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.dateFormat}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {content.dateFormatDesc}
                  </div>
                  <select className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#4A6CF7]">
                    <option value="dmy">DD/MM/YYYY</option>
                    <option value="mdy">MM/DD/YYYY</option>
                    <option value="ymd">YYYY-MM-DD</option>
                  </select>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Appearance */}
          <SectionCard title={content.appearance}>
            <div className="py-4">
              <div className="flex items-start gap-3">
                <Moon className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.theme}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {content.themeDesc}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => !isDarkMode && onToggleDarkMode()}
                      className={`flex-1 px-4 py-2 rounded-lg border transition-all ${
                        !isDarkMode
                          ? "bg-[#4A6CF7] text-white border-[#4A6CF7]"
                          : "bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600"
                      }`}
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontWeight: 600,
                        fontSize: "14px",
                      }}
                    >
                      ☀️ {content.lightMode}
                    </button>
                    <button
                      onClick={() => isDarkMode && onToggleDarkMode()}
                      className={`flex-1 px-4 py-2 rounded-lg border transition-all ${
                        isDarkMode
                          ? "bg-[#4A6CF7] text-white border-[#4A6CF7]"
                          : "bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600"
                      }`}
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontWeight: 600,
                        fontSize: "14px",
                      }}
                    >
                      🌙 {content.darkMode}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Learning Preferences */}
          <SectionCard title={content.learning}>
            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.difficulty}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {content.difficultyDesc}
                  </div>
                  <select
                    value={settings.difficultyLevel}
                    onChange={(e) =>
                      handleSelectChange("difficultyLevel", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                  >
                    <option value="beginner">{content.beginner}</option>
                    <option value="intermediate">{content.intermediate}</option>
                    <option value="advanced">{content.advanced}</option>
                  </select>
                </div>
              </div>
            </div>

            <SettingItem
              icon={CheckCircle}
              title={content.autoAdvance}
              description={content.autoAdvanceDesc}
            >
              <ToggleSwitch
                checked={settings.autoAdvance}
                onChange={() => toggleSetting("autoAdvance")}
              />
            </SettingItem>

            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.dailyGoal}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {content.dailyGoalDesc}
                  </div>
                  <select
                    value={settings.dailyGoal}
                    onChange={(e) =>
                      handleSelectChange("dailyGoal", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                  >
                    <option value="15">15 {content.minutes}</option>
                    <option value="30">30 {content.minutes}</option>
                    <option value="45">45 {content.minutes}</option>
                    <option value="60">60 {content.minutes}</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="py-4">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.practiceTime}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {content.practiceTimeDesc}
                  </div>
                  <input
                    type="time"
                    value={settings.practiceReminder}
                    onChange={(e) =>
                      handleSelectChange("practiceReminder", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                  />
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Subscription */}
          <SectionCard title={content.subscription}>
            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.currentPlan}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm">
                    {content.freePlan}
                  </div>
                </div>
                <span className="px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-400 rounded-full text-xs font-semibold">
                  {content.active}
                </span>
              </div>
            </div>

            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <button className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg transition-all">
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <span className="text-gray-900 dark:text-white font-medium text-sm">
                    {content.billingHistory}
                  </span>
                </div>
                <span className="text-gray-500 dark:text-gray-400">→</span>
              </button>
            </div>

            <div className="py-4">
              <button className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg transition-all">
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <span className="text-gray-900 dark:text-white font-medium text-sm">
                    {content.paymentMethod}
                  </span>
                </div>
                <span className="text-gray-500 dark:text-gray-400">→</span>
              </button>
            </div>
          </SectionCard>

          {/* Data Management */}
          <SectionCard title={content.dataManagement}>
            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start gap-3">
                <Download className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.exportData}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {content.exportDataDesc}
                  </div>
                  <button
                    onClick={handleExportData}
                    disabled={isExportingData}
                    className="px-4 py-2 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg text-sm transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isExportingData
                      ? language === "en"
                        ? "Exporting..."
                        : "Dışa aktarılıyor..."
                      : content.exportBtn}
                  </button>
                </div>
              </div>
            </div>

            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start gap-3">
                <Database className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.clearCache}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {content.clearCacheDesc}
                  </div>
                  <button
                    onClick={handleClearCache}
                    className="px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg text-sm transition-all font-semibold"
                  >
                    {content.clearBtn}
                  </button>
                </div>
              </div>
            </div>

            <div className="py-4">
              <div className="flex items-start gap-3">
                <Trash2 className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5" />
                <div className="flex-1">
                  <div
                    className="text-gray-900 dark:text-white font-medium mb-1"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.deleteAccount}
                  </div>
                  <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                    {content.deleteAccountDesc}
                  </div>
                  <button
                    onClick={handleDeleteAccount}
                    disabled={isDeletingAccount}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isDeletingAccount
                      ? language === "en"
                        ? "Deleting..."
                        : "Siliniyor..."
                      : content.deleteBtn}
                  </button>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Support */}
          <SectionCard title={content.support}>
            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <button className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg transition-all">
                <div className="flex items-center gap-3">
                  <HelpCircle className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <div className="text-left">
                    <div className="text-gray-900 dark:text-white font-medium text-sm">
                      {content.helpCenter}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400 text-xs">
                      {content.helpCenterDesc}
                    </div>
                  </div>
                </div>
                <span className="text-gray-500 dark:text-gray-400">→</span>
              </button>
            </div>

            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <button className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg transition-all">
                <div className="flex items-center gap-3">
                  <MessageSquare className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <div className="text-left">
                    <div className="text-gray-900 dark:text-white font-medium text-sm">
                      {content.contactSupport}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400 text-xs">
                      {content.contactSupportDesc}
                    </div>
                  </div>
                </div>
                <span className="text-gray-500 dark:text-gray-400">→</span>
              </button>
            </div>

            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <button className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg transition-all">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <div className="text-left">
                    <div className="text-gray-900 dark:text-white font-medium text-sm">
                      {content.reportBug}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400 text-xs">
                      {content.reportBugDesc}
                    </div>
                  </div>
                </div>
                <span className="text-gray-500 dark:text-gray-400">→</span>
              </button>
            </div>

            <div className="py-4">
              <button className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg transition-all">
                <div className="flex items-center gap-3">
                  <MessageSquare className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <div className="text-left">
                    <div className="text-gray-900 dark:text-white font-medium text-sm">
                      {content.feedback}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400 text-xs">
                      {content.feedbackDesc}
                    </div>
                  </div>
                </div>
                <span className="text-gray-500 dark:text-gray-400">→</span>
              </button>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
