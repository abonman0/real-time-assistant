import React, { useMemo, useState } from "react";
import { X, Lock, AlertCircle, CheckCircle } from "lucide-react";
import { authAPI } from "../services/api";

interface ResetPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string;
  language: "en" | "tr";
  onResetSuccess: () => void;
}

export function ResetPasswordModal({
  isOpen,
  onClose,
  token,
  language,
  onResetSuccess,
}: ResetPasswordModalProps) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const t = useMemo(
    () => ({
      en: {
        title: "Set a New Password",
        subtitle: "Please create a new password that matches our security rules.",
        newPassword: "New Password",
        confirmPassword: "Confirm New Password",
        save: "Save Password",
        saving: "Saving...",
        rulesTitle: "Password rules",
        rule1: "At least 8 characters",
        rule2: "Contains uppercase & lowercase letter",
        rule3: "Contains a number",
        invalidToken: "Reset link is invalid or missing.",
        mismatch: "Passwords do not match",
        weak: "Password does not meet the requirements",
        done: "Password updated successfully. Please log in again.",
        close: "Close",
      },
      tr: {
        title: "Yeni Şifre Belirleyin",
        subtitle: "Lütfen güvenlik kurallarımıza uygun yeni bir şifre oluşturun.",
        newPassword: "Yeni Şifre",
        confirmPassword: "Yeni Şifreyi Onayla",
        save: "Şifreyi Kaydet",
        saving: "Kaydediliyor...",
        rulesTitle: "Şifre kuralları",
        rule1: "En az 8 karakter",
        rule2: "Büyük & küçük harf içerir",
        rule3: "Bir sayı içerir",
        invalidToken: "Sıfırlama linki geçersiz veya eksik.",
        mismatch: "Şifreler eşleşmiyor",
        weak: "Şifre kurallara uygun değil",
        done: "Şifre güncellendi. Lütfen tekrar giriş yapın.",
        close: "Kapat",
      },
    }),
    []
  );

  const content = t[language];

  if (!isOpen) return null;

  const isValidPassword = (pw: string) => {
    if (pw.length < 8) return false;
    const rule = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;
    return rule.test(pw);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!token || !token.trim()) {
      setError(content.invalidToken);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(content.mismatch);
      return;
    }

    if (!isValidPassword(newPassword)) {
      setError(content.weak);
      return;
    }

    setIsLoading(true);
    try {
      const res = await authAPI.resetPasswordWithToken(token, newPassword);
      if (res.success) {
        setSuccess(content.done);
        setTimeout(() => {
          onResetSuccess();
        }, 700);
      } else {
        setError(res.error || (language === "en" ? "Failed to reset password" : "Şifre sıfırlanamadı"));
      }
    } catch (err: any) {
      setError(
        err.message ||
          (language === "en" ? "Failed to reset password" : "Şifre sıfırlanamadı")
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-8 relative animate-in fade-in zoom-in duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          aria-label={content.close}
        >
          <X className="w-6 h-6" />
        </button>

        <div className="mb-6">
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
            style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
          >
            {content.subtitle}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <div className="flex items-center gap-2 text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4" />
              <span
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "13px",
                }}
              >
                {error}
              </span>
            </div>
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <div className="flex items-center gap-2 text-green-700 dark:text-green-300">
              <CheckCircle className="w-4 h-4" />
              <span
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "13px",
                }}
              >
                {success}
              </span>
            </div>
          </div>
        )}

        <div className="mb-4 p-3 bg-white dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 rounded-lg">
          <div className="text-gray-900 dark:text-gray-100 font-semibold text-sm mb-2">
            {content.rulesTitle}
          </div>
          <div className="text-gray-800 dark:text-gray-200 text-xs space-y-1">
            <div>- {content.rule1}</div>
            <div>- {content.rule2}</div>
            <div>- {content.rule3}</div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              className="block text-gray-700 dark:text-gray-300 mb-2"
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "14px",
                fontWeight: 500,
              }}
            >
              {content.newPassword}
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-[#4A6CF7] focus:border-transparent outline-none transition-all"
                required
                disabled={isLoading}
                style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
              />
            </div>
          </div>

          <div>
            <label
              className="block text-gray-700 dark:text-gray-300 mb-2"
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "14px",
                fontWeight: 500,
              }}
            >
              {content.confirmPassword}
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-[#4A6CF7] focus:border-transparent outline-none transition-all"
                required
                disabled={isLoading}
                style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-[#4A6CF7] text-white rounded-lg hover:bg-[#3A5CE7] transition-colors shadow-lg shadow-blue-200 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 600,
              fontSize: "16px",
            }}
          >
            {isLoading ? content.saving : content.save}
          </button>
        </form>
      </div>
    </div>
  );
}
