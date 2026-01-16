import React, { useState, useEffect } from "react";
import { X, Mail, Lock, Shield, AlertCircle, UserPlus } from "lucide-react";
import { validateEmail } from "../utils/validation";
import { authAPI, guestAPI } from "../services/api";
import { TwoFactorModal } from "./TwoFactorModal";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSwitchToSignup: () => void;
  onForgotPassword: () => void;
  onLoginSuccess?: () => void;
  language: "en" | "tr";
}

export function LoginModal({
  isOpen,
  onClose,
  onSwitchToSignup,
  onForgotPassword,
  onLoginSuccess,
  language,
}: LoginModalProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [show2FA, setShow2FA] = useState(false);

  // Debug: show2FA state değişikliklerini logla
  useEffect(() => {
    console.log("🔐 LoginModal show2FA state changed:", show2FA);
  }, [show2FA]);

  if (!isOpen) return null;

  const t = {
    en: {
      title: "Welcome Back",
      subtitle: "Log in to continue your English learning journey",
      email: "Email Address",
      password: "Password",
      rememberMe: "Remember me",
      forgotPassword: "Forgot password?",
      loginButton: "Log In",
      loggingIn: "Logging in...",
      noAccount: "Don't have an account?",
      signUp: "Sign Up",
      secureLogin: "Secure login with 2FA available",
      tryAsGuest: "Try as Guest",
      guestLoading: "Creating guest session...",
      orDivider: "or",
    },
    tr: {
      title: "Tekrar Hoş Geldiniz",
      subtitle: "İngilizce öğrenme yolculuğunuza devam etmek için giriş yapın",
      email: "E-posta Adresi",
      password: "Şifre",
      rememberMe: "Beni hatırla",
      forgotPassword: "Şifrenizi mi unuttunuz?",
      loginButton: "Giriş Yap",
      loggingIn: "Giriş yapılıyor...",
      noAccount: "Hesabınız yok mu?",
      signUp: "Kayıt Ol",
      secureLogin: "2FA ile güvenli giriş mevcut",
      tryAsGuest: "Misafir Olarak Dene",
      guestLoading: "Misafir oturumu oluşturuluyor...",
      orDivider: "veya",
    },
  };

  const content = t[language];

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);

    // Validate inputs
    const emailValidation = validateEmail(email);
    if (!emailValidation.isValid) {
      setErrors(emailValidation.errors);
      return;
    }

    if (!password) {
      setErrors([
        language === "en" ? "Password is required" : "Şifre gereklidir",
      ]);
      return;
    }

    setIsLoading(true);

    try {
      // FR1: Login with backend API
      const response = await authAPI.login({ email, password, rememberMe });

      console.log("🔍 Login response:", JSON.stringify(response, null, 2));

      if (response.success) {
        if (response.data) {
          console.log("✅ Login successful, response.data:", response.data);
          console.log("🔐 requires2FA value:", response.data.requires2FA, "type:", typeof response.data.requires2FA);
          
          // 2FA kontrolü - requires2FA true ise modal aç
          if (response.data.requires2FA === true || response.data.requires2FA === "true") {
            console.log("🔐 2FA REQUIRED - Opening modal for email:", response.data.email || email);
            console.log("🔐 Setting show2FA to true...");
            setShow2FA(true);
            console.log("🔐 show2FA set to true, setting isLoading to false");
            setIsLoading(false);
            console.log("🔐 Returning from login handler");
            return; // Modal açıldı, formu kapatma
          } 
          
          // 2FA yoksa normal login
          if (response.data.user) {
            console.log("✅ Login successful without 2FA:", response.data.user);
            if (onLoginSuccess) {
              onLoginSuccess();
            }
            onClose();
            return;
          }
        }
        
        // Response başarılı ama beklenmeyen format
        console.warn("⚠️ Unexpected response format:", response);
        setErrors([
          language === "en" ? "Unexpected response from server" : "Sunucudan beklenmeyen yanıt",
        ]);
      } else {
        console.error("❌ Login failed:", response.error);
        setErrors([
          response.error ||
            (language === "en" ? "Login failed" : "Giriş başarısız"),
        ]);
      }
    } catch (error: any) {
      setErrors([
        error.message ||
          (language === "en"
            ? "An error occurred. Please try again."
            : "Bir hata oluştu. Lütfen tekrar deneyin."),
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handle2FAVerified = (user: any) => {
    setShow2FA(false);
    console.log("2FA verification successful:", user);
    if (onLoginSuccess) {
      onLoginSuccess();
    }
    onClose();
    // Reset form
    setEmail("");
    setPassword("");
    setRememberMe(false);
  };

  const handle2FAClose = () => {
    setShow2FA(false);
  };

  const handleGuestLogin = async () => {
    setErrors([]);
    setIsLoading(true);

    try {
      const response = await guestAPI.startGuestSession();

      if (response.success && response.data?.user) {
        console.log("✅ Guest session created:", response.data.user);
        localStorage.setItem("userId", response.data.user.id);
        localStorage.setItem("isGuest", "true");
        if (onLoginSuccess) {
          onLoginSuccess();
        }
        onClose();
      } else {
        setErrors([
          response.error ||
            (language === "en" ? "Failed to create guest session" : "Misafir oturumu oluşturulamadı"),
        ]);
      }
    } catch (error: any) {
      setErrors([
        error.message ||
          (language === "en"
            ? "An error occurred. Please try again."
            : "Bir hata oluştu. Lütfen tekrar deneyin."),
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <TwoFactorModal
        isOpen={show2FA}
        onClose={handle2FAClose}
        onVerifySuccess={handle2FAVerified}
        email={email}
        language={language}
      />

      <div className={`fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 ${show2FA ? 'hidden' : ''}`}>
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-8 relative animate-in fade-in zoom-in duration-200">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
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

          {/* Error messages */}
          {errors.length > 0 && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              {errors.map((error, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 text-red-700 dark:text-red-300"
                >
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
              ))}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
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
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-[#4A6CF7] focus:border-transparent outline-none transition-all"
                  placeholder="you@example.com"
                  required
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
                {content.password}
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-[#4A6CF7] focus:border-transparent outline-none transition-all"
                  placeholder="••••••••"
                  required
                  style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-[#4A6CF7] border-gray-300 dark:border-gray-700 rounded focus:ring-[#4A6CF7]"
                />
                <span
                  className="ml-2 text-gray-700 dark:text-gray-300"
                  style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
                >
                  {content.rememberMe}
                </span>
              </label>
              <button
                type="button"
                onClick={onForgotPassword}
                className="text-[#4A6CF7] hover:underline"
                style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
              >
                {content.forgotPassword}
              </button>
            </div>

            {/* FR1: 2FA indicator */}
            <div className="flex items-center gap-2 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 px-3 py-2 rounded-lg">
              <Shield className="w-4 h-4" />
              <span
                style={{ fontFamily: "Inter, sans-serif", fontSize: "12px" }}
              >
                {content.secureLogin}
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
              {isLoading ? content.loggingIn : content.loginButton}
            </button>
          </form>

          <div className="mt-4 flex items-center gap-3">
            <div className="flex-1 h-px bg-gray-300 dark:bg-gray-700"></div>
            <span className="text-gray-500 dark:text-gray-400 text-sm" style={{ fontFamily: "Inter, sans-serif" }}>
              {content.orDivider}
            </span>
            <div className="flex-1 h-px bg-gray-300 dark:bg-gray-700"></div>
          </div>

          <button
            onClick={handleGuestLogin}
            disabled={isLoading}
            className="w-full mt-4 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors border border-gray-300 dark:border-gray-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 600,
              fontSize: "16px",
            }}
          >
            <UserPlus className="w-5 h-5" />
            {isLoading ? content.guestLoading : content.tryAsGuest}
          </button>

          <div className="mt-6 text-center">
            <span
              className="text-gray-600 dark:text-gray-400"
              style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
            >
              {content.noAccount}{" "}
            </span>
            <button
              onClick={onSwitchToSignup}
              className="text-[#4A6CF7] hover:underline"
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "14px",
                fontWeight: 600,
              }}
            >
              {content.signUp}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
