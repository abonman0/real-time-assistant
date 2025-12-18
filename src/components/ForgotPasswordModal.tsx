import React, { useState } from "react";
import { X, Mail, CheckCircle, Clock, AlertCircle } from "lucide-react";
import { authAPI } from "../services/api";

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: "en" | "tr";
}

export function ForgotPasswordModal({
  isOpen,
  onClose,
  language,
}: ForgotPasswordModalProps) {
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const t = {
    en: {
      title: "Reset Your Password",
      subtitle: "Enter your email address and we'll send you a reset code",
      email: "Email Address",
      sendCode: "Send Reset Code",
      sending: "Sending...",
      successTitle: "Check Your Email",
      successMessage:
        "We've sent a password reset code to your email. The code will arrive within 3 minutes.",
      nfrNote: "Code delivery within 3 minutes (NFR2)",
      backToLogin: "Back to Login",
      close: "Close",
    },
    tr: {
      title: "Şifrenizi Sıfırlayın",
      subtitle: "E-posta adresinizi girin, size sıfırlama kodu gönderelim",
      email: "E-posta Adresi",
      sendCode: "Sıfırlama Kodu Gönder",
      sending: "Gönderiliyor...",
      successTitle: "E-postanızı Kontrol Edin",
      successMessage:
        "E-posta adresinize şifre sıfırlama kodu gönderdik. Kod 3 dakika içinde gelecektir.",
      nfrNote: "Kod teslimi 3 dakika içinde (NFR2)",
      backToLogin: "Giriş Sayfasına Dön",
      close: "Kapat",
    },
  };

  const content = t[language];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      // NFR2: Request password reset (code should arrive within 3 minutes)
      const response = await authAPI.forgotPassword(email);

      if (response.success) {
        setIsSubmitted(true);
        console.log("Password reset code sent to:", email);
      } else {
        setError(
          response.error ||
            (language === "en"
              ? "Failed to send reset code"
              : "Sıfırlama kodu gönderilemedi")
        );
      }
    } catch (err: any) {
      setError(
        err.message ||
          (language === "en"
            ? "An error occurred. Please try again."
            : "Bir hata oluştu. Lütfen tekrar deneyin.")
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setIsSubmitted(false);
    setEmail("");
    setError("");
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-8 relative animate-in fade-in zoom-in duration-200">
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        {!isSubmitted ? (
          <>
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
                  {content.email}
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-[#4A6CF7] focus:border-transparent outline-none transition-all"
                    placeholder="you@example.com"
                    required
                    disabled={isLoading}
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  />
                </div>
              </div>

              {/* NFR2 Notice */}
              <div className="flex items-center gap-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 px-3 py-2 rounded-lg">
                <Clock className="w-4 h-4" />
                <span
                  style={{ fontFamily: "Inter, sans-serif", fontSize: "12px" }}
                >
                  {content.nfrNote}
                </span>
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
                {isLoading ? content.sending : content.sendCode}
              </button>
            </form>
          </>
        ) : (
          <div className="text-center space-y-4">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-green-600 dark:text-green-400" />
              </div>
            </div>

            <h2
              className="text-gray-900 dark:text-white"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 700,
                fontSize: "24px",
              }}
            >
              {content.successTitle}
            </h2>

            <p
              className="text-gray-600 dark:text-gray-400"
              style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
            >
              {content.successMessage}
            </p>

            <button
              onClick={handleClose}
              className="w-full py-3 bg-[#4A6CF7] text-white rounded-lg hover:bg-[#3A5CE7] transition-colors shadow-lg shadow-blue-200 mt-6"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "16px",
              }}
            >
              {content.close}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
