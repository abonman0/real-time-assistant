import React, { useState, useEffect } from "react";
import {
  Shield,
  Globe,
  Moon,
  Lock,
  Eye,
  EyeOff,
  Trash2,
  Database,
  Mail,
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
  const supportEmail = "practiceesreal@gmail.com";

  const [settings, setSettings] = useState({
    // Security
    twoFactorAuth: false,
  });

  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [isSendingPasswordReset, setIsSendingPasswordReset] = useState(false);
  const [is2FALoading, setIs2FALoading] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const twoFAResponse = await authAPI.get2FAStatus();
        if (twoFAResponse.success && twoFAResponse.data) {
          setSettings((prev) => ({ ...prev, twoFactorAuth: twoFAResponse.data!.enabled }));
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
      security: "Security and Account Management",
      languageRegion: "Language & Region",
      appearance: "Appearance",
      dataManagement: "Data Management",

      supportTitle: "Need help? We're here for you!",
      supportDesc: "Reach out anytime and we'll get back to you as soon as possible.",
      emailSupport: "Email Support",

      // Security
      twoFactor: "Two-Factor Authentication",
      twoFactorDesc: "Add an extra layer of security to your account",
      changePassword: "Change Password",
      changePasswordDesc: "Update your account password",
      sendResetLink: "Send Reset Link",
      resetLinkSent: "Password reset link sent. Please check your email.",
      oldPassword: "Current Password",
      newPassword: "New Password",
      confirmPassword: "Confirm New Password",
      updatePassword: "Update Password",
      cancel: "Cancel",

      // Language & Region
      appLanguage: "App Language",
      appLanguageDesc: "Choose your preferred language",

      // Appearance
      theme: "Theme",
      themeDesc: "Choose your preferred theme",
      lightMode: "Light Mode",
      darkMode: "Dark Mode",

      // Data Management
      deleteAccount: "Delete Account",
      deleteAccountDesc: "Permanently delete your account and all data",
      deleteBtn: "Delete Account",

      // Status
      enabled: "Enabled",
      disabled: "Disabled",
    },
    tr: {
      title: "Ayarlar",
      subtitle: "Tercihlerinizi ve yapılandırmalarınızı yönetin",

      // Sections
      security: "Güvenlik ve Hesap Yönetimi",
      languageRegion: "Dil ve Bölge",
      appearance: "Görünüm",
      dataManagement: "Veri Yönetimi",

      supportTitle: "Yardıma mı ihtiyacınız var? Buradayız!",
      supportDesc: "İstediğiniz zaman yazın, en kısa sürede dönüş yapalım.",
      emailSupport: "E-posta Gönder",

      // Security
      twoFactor: "İki Faktörlü Doğrulama",
      twoFactorDesc: "Hesabınıza ekstra güvenlik katmanı ekleyin",
      changePassword: "Şifre Değiştir",
      changePasswordDesc: "Hesap şifrenizi güncelleyin",
      sendResetLink: "Sıfırlama Linki Gönder",
      resetLinkSent: "Şifre sıfırlama bağlantısı gönderildi. Lütfen e-postanızı kontrol edin.",
      oldPassword: "Mevcut Şifre",
      newPassword: "Yeni Şifre",
      confirmPassword: "Yeni Şifreyi Onayla",
      updatePassword: "Şifreyi Güncelle",
      cancel: "İptal",

      // Language & Region
      appLanguage: "Uygulama Dili",
      appLanguageDesc: "Tercih ettiğiniz dili seçin",

      // Appearance
      theme: "Tema",
      themeDesc: "Tercih ettiğiniz temayı seçin",
      lightMode: "Açık Mod",
      darkMode: "Koyu Mod",

      // Data Management
      deleteAccount: "Hesabı Sil",
      deleteAccountDesc: "Hesabınızı ve tüm verilerinizi kalıcı olarak silin",
      deleteBtn: "Hesabı Sil",

      // Status
      enabled: "Etkin",
      disabled: "Devre Dışı",
    },
  };

  const content = t[language] || t.en;


  const handle2FAToggle = async () => {
    setIs2FALoading(true);
    try {
      if (settings.twoFactorAuth) {
        const response = await authAPI.disable2FA();
        if (response.success) {
          setSettings((prev) => ({ ...prev, twoFactorAuth: false }));
          alert(
            language === "en"
              ? "Two-factor authentication has been disabled."
              : "İki faktörlü doğrulama devre dışı bırakıldı."
          );
        } else {
          alert(response.error || (language === "en" ? "Failed to disable 2FA" : "2FA devre dışı bırakılamadı"));
        }
      } else {
        const response = await authAPI.enable2FA();
        if (response.success) {
          setSettings((prev) => ({ ...prev, twoFactorAuth: true }));
          alert(
            language === "en"
              ? "Two-factor authentication has been enabled!"
              : "İki faktörlü doğrulama etkinleştirildi!"
          );
        } else {
          alert(response.error || (language === "en" ? "Failed to enable 2FA" : "2FA etkinleştirilemedi"));
        }
      }
    } catch (error: any) {
      alert(error.message || (language === "en" ? "An error occurred" : "Bir hata oluştu"));
    } finally {
      setIs2FALoading(false);
    }
  };

  const handleRequestPasswordReset = async () => {
    setPasswordError("");
    setPasswordSuccess("");
    setIsSendingPasswordReset(true);

    try {
      const response = await authAPI.requestPasswordResetLink();
      if (response.success) {
        setPasswordSuccess(content.resetLinkSent);
      } else {
        setPasswordError(
          response.error ||
            (language === "en"
              ? "Failed to send reset link"
              : "Sıfırlama linki gönderilemedi")
        );
      }
    } catch (error: any) {
      setPasswordError(
        error.message ||
          (language === "en" ? "Failed to send reset link" : "Sıfırlama linki gönderilemedi")
      );
    } finally {
      setIsSendingPasswordReset(false);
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
        alert(language === "en" ? "Account deleted successfully" : "Hesap başarıyla silindi");
        window.location.href = "/";
      } else {
        alert(response.error || (language === "en" ? "Failed to delete account" : "Hesap silinemedi"));
      }
    } catch (error: any) {
      alert(error.message || (language === "en" ? "An error occurred" : "Bir hata oluştu"));
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const ToggleSwitch = ({ checked, onChange }: { checked: boolean; onChange: () => void }) => (
    <label className="relative inline-flex items-center cursor-pointer">
      <input type="checkbox" className="sr-only peer" checked={checked} onChange={onChange} />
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
        <Icon className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5 flex-shrink-0" />
        <div className="flex-1">
          <div className="text-gray-900 dark:text-white font-medium mb-1 text-sm">{title}</div>
          <div className="text-gray-500 dark:text-gray-400 text-xs">{description}</div>
        </div>
      </div>
      <div className="ml-4 flex-shrink-0">{children}</div>
    </div>
  );

  const SectionCard = ({ title, icon: Icon, children }: { title: string; icon: any; children: React.ReactNode }) => (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 bg-gradient-to-r from-gray-50 to-white dark:from-gray-800 dark:to-gray-750">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-[#4A6CF7]/10 rounded-lg">
            <Icon className="w-5 h-5 text-[#4A6CF7]" />
          </div>
          <h3 className="text-gray-900 dark:text-white font-semibold text-lg">{title}</h3>
        </div>
      </div>
      <div className="px-6">{children}</div>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-8">
      {/* Header */}
      <div className="text-center mb-8">
        <h2 className="text-gray-900 dark:text-white font-bold text-3xl mb-2">{content.title}</h2>
        <p className="text-gray-500 dark:text-gray-400 text-base">{content.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column */}
        <div className="space-y-6">
          {/* Security */}
          <SectionCard title={content.security} icon={Shield}>
            <div className="py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <div className="text-gray-900 dark:text-white font-medium mb-1 text-sm">{content.twoFactor}</div>
                  <div className="text-gray-500 dark:text-gray-400 text-xs mb-3">{content.twoFactorDesc}</div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                        settings.twoFactorAuth
                          ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                          : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-400"
                      }`}
                    >
                      {settings.twoFactorAuth ? content.enabled : content.disabled}
                    </span>
                    <button
                      onClick={handle2FAToggle}
                      disabled={is2FALoading}
                      className={`px-4 py-2 text-sm font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                        settings.twoFactorAuth
                          ? "bg-red-500 hover:bg-red-600 text-white"
                          : "bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white"
                      }`}
                    >
                      {is2FALoading
                        ? language === "en" ? "Processing..." : "İşleniyor..."
                        : settings.twoFactorAuth
                        ? language === "en" ? "Disable" : "Devre Dışı Bırak"
                        : language === "en" ? "Enable" : "Etkinleştir"}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="py-4">
              <div className="flex items-start gap-3">
                <Lock className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <div className="text-gray-900 dark:text-white font-medium mb-1 text-sm">{content.changePassword}</div>
                  <div className="text-gray-500 dark:text-gray-400 text-xs mb-3">{content.changePasswordDesc}</div>

                  {passwordError && (
                    <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-300 text-sm">
                      {passwordError}
                    </div>
                  )}
                  {passwordSuccess && (
                    <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl text-green-700 dark:text-green-300 text-sm">
                      {passwordSuccess}
                    </div>
                  )}

                  <button
                    onClick={handleRequestPasswordReset}
                    disabled={isSendingPasswordReset}
                    className="px-4 py-2.5 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-xl text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSendingPasswordReset
                      ? language === "en" ? "Sending..." : "Gönderiliyor..."
                      : content.sendResetLink}
                  </button>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Language & Region */}
          <SectionCard title={content.languageRegion} icon={Globe}>
            <div className="py-4">
              <div className="flex items-start gap-3">
                <Globe className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <div className="text-gray-900 dark:text-white font-medium mb-1 text-sm">{content.appLanguage}</div>
                  <div className="text-gray-500 dark:text-gray-400 text-xs mb-3">{content.appLanguageDesc}</div>
                  <div className="flex gap-3">
                    <button
                      onClick={onToggleLanguage}
                      className={`flex-1 px-4 py-2.5 rounded-xl border-2 transition-all font-semibold text-sm ${
                        currentLanguage === "en"
                          ? "bg-[#4A6CF7] text-white border-[#4A6CF7]"
                          : "bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-[#4A6CF7]"
                      }`}
                    >
                      English
                    </button>
                    <button
                      onClick={onToggleLanguage}
                      className={`flex-1 px-4 py-2.5 rounded-xl border-2 transition-all font-semibold text-sm ${
                        currentLanguage === "tr"
                          ? "bg-[#4A6CF7] text-white border-[#4A6CF7]"
                          : "bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-[#4A6CF7]"
                      }`}
                    >
                      Türkçe
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Appearance */}
          <SectionCard title={content.appearance} icon={Moon}>
            <div className="py-4">
              <div className="flex items-start gap-3">
                <Moon className="w-5 h-5 text-gray-600 dark:text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <div className="text-gray-900 dark:text-white font-medium mb-1 text-sm">{content.theme}</div>
                  <div className="text-gray-500 dark:text-gray-400 text-xs mb-3">{content.themeDesc}</div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => isDarkMode && onToggleDarkMode()}
                      className={`flex-1 px-4 py-3 rounded-xl border-2 transition-all font-semibold text-sm flex items-center justify-center gap-2 ${
                        !isDarkMode
                          ? "bg-[#4A6CF7] text-white border-[#4A6CF7]"
                          : "bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-[#4A6CF7]"
                      }`}
                    >
                      <span className="text-lg">☀️</span> {content.lightMode}
                    </button>
                    <button
                      onClick={() => !isDarkMode && onToggleDarkMode()}
                      className={`flex-1 px-4 py-3 rounded-xl border-2 transition-all font-semibold text-sm flex items-center justify-center gap-2 ${
                        isDarkMode
                          ? "bg-[#4A6CF7] text-white border-[#4A6CF7]"
                          : "bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-[#4A6CF7]"
                      }`}
                    >
                      <span className="text-lg">🌙</span> {content.darkMode}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Data Management */}
          <SectionCard title={content.dataManagement} icon={Database}>
            <div className="py-4">
              <div className="flex items-start gap-3">
                <Trash2 className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <div className="text-gray-900 dark:text-white font-medium mb-1 text-sm">{content.deleteAccount}</div>
                  <div className="text-gray-500 dark:text-gray-400 text-xs mb-3">{content.deleteAccountDesc}</div>
                  <button
                    onClick={handleDeleteAccount}
                    disabled={isDeletingAccount}
                    className="px-5 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isDeletingAccount
                      ? language === "en" ? "Deleting..." : "Siliniyor..."
                      : content.deleteBtn}
                  </button>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>

      <div className="bg-[#4A6CF7]/10 dark:bg-[#6B8EF8]/20 rounded-2xl p-5 border border-[#4A6CF7]/20 dark:border-[#6B8EF8]/30">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-white/60 dark:bg-gray-800/60 rounded-xl">
            <Mail className="w-5 h-5 text-[#4A6CF7] dark:text-[#6B8EF8]" />
          </div>
          <div className="flex-1">
            <div className="text-[#4A6CF7] dark:text-[#6B8EF8] font-semibold" style={{ fontFamily: "Inter, sans-serif" }}>
              {content.supportTitle}
            </div>
            <div className="text-gray-600 dark:text-gray-400 text-sm mt-1" style={{ fontFamily: "Inter, sans-serif" }}>
              {content.supportDesc}
            </div>
            <a
              href={`mailto:${supportEmail}`}
              className="inline-flex items-center gap-2 mt-3 text-[#4A6CF7] dark:text-[#6B8EF8] hover:underline font-semibold"
              style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
            >
              <Mail className="w-4 h-4" />
              {content.emailSupport}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
