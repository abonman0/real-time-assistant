import React, { useState } from "react";
import { X, Mail, Lock, Shield, AlertCircle } from "lucide-react";
import { validateEmail } from "../utils/validation";
import { authAPI } from "../services/api";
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
  const [tempUserId, setTempUserId] = useState<string>("");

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

      if (response.success && response.data) {
        if (response.data.requires2FA) {
          // Store user ID temporarily for 2FA verification
          setTempUserId(response.data.user.id);
          sessionStorage.setItem("temp_user_id", response.data.user.id);
          setShow2FA(true);
        } else {
          // Login successful without 2FA
          console.log("Login successful:", response.data);
          if (onLoginSuccess) {
            onLoginSuccess();
          }
          onClose();
        }
      } else {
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

  const handle2FAVerified = () => {
    setShow2FA(false);
    console.log("2FA verification successful");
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
    sessionStorage.removeItem("temp_user_id");
  };

  return (
    <>
      <TwoFactorModal
        isOpen={show2FA}
        onClose={handle2FAClose}
        onVerified={handle2FAVerified}
        email={email}
        language={language}
      />

      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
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
