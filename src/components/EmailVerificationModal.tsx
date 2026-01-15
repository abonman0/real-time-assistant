import React, { useState, useRef, useEffect } from "react";
import { X, Mail, RefreshCw, AlertCircle, CheckCircle } from "lucide-react";
import { authAPI } from "../services/api";

interface EmailVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  userName: string;
  onVerifySuccess: (user: any) => void;
  language: "en" | "tr";
}

export function EmailVerificationModal({
  isOpen,
  onClose,
  email,
  userName,
  onVerifySuccess,
  language,
}: EmailVerificationModalProps) {
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [countdown, setCountdown] = useState(0);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const t = {
    en: {
      title: "Verify Your Email",
      subtitle: "Enter the 6-digit code sent to",
      enterCode: "Enter verification code",
      verify: "Verify Email",
      verifying: "Verifying...",
      resendCode: "Resend Code",
      resending: "Sending...",
      resendIn: "Resend in",
      seconds: "s",
      didntReceive: "Didn't receive the code?",
      checkSpam: "Check your spam folder or request a new code",
      invalidCode: "Invalid verification code",
      codeExpired: "Code expired. Please request a new one.",
      codeSent: "New verification code sent!",
      verified: "Email verified successfully!",
    },
    tr: {
      title: "E-postanızı Doğrulayın",
      subtitle: "Gönderilen 6 haneli kodu girin",
      enterCode: "Doğrulama kodunu girin",
      verify: "E-postayı Doğrula",
      verifying: "Doğrulanıyor...",
      resendCode: "Kodu Tekrar Gönder",
      resending: "Gönderiliyor...",
      resendIn: "Tekrar gönder",
      seconds: "sn",
      didntReceive: "Kodu almadınız mı?",
      checkSpam: "Spam klasörünü kontrol edin veya yeni kod isteyin",
      invalidCode: "Geçersiz doğrulama kodu",
      codeExpired: "Kod süresi doldu. Lütfen yeni kod isteyin.",
      codeSent: "Yeni doğrulama kodu gönderildi!",
      verified: "E-posta başarıyla doğrulandı!",
    },
  };

  const content = t[language];

  // Focus first input on open
  useEffect(() => {
    console.log("📧 EmailVerificationModal isOpen changed:", isOpen, "email:", email);
    if (isOpen) {
      console.log("✅ EmailVerificationModal opening, resetting form");
      setCode(["", "", "", "", "", ""]);
      setError("");
      setSuccess("");
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    }
  }, [isOpen, email]);

  // Countdown timer for resend
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleInputChange = (index: number, value: string) => {
    // Only allow numbers
    if (value && !/^\d$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);
    setError("");

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all digits entered
    if (value && index === 5 && newCode.every((digit) => digit !== "")) {
      handleVerify(newCode.join(""));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pastedData.length === 6) {
      const newCode = pastedData.split("");
      setCode(newCode);
      handleVerify(pastedData);
    }
  };

  const handleVerify = async (verificationCode?: string) => {
    const codeToVerify = verificationCode || code.join("");
    if (codeToVerify.length !== 6) {
      setError(content.invalidCode);
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const response = await authAPI.verifyEmail(email, codeToVerify);

      if (response.success && response.data?.verified) {
        setSuccess(content.verified);
        setTimeout(() => {
          onVerifySuccess(response.data.user);
        }, 1000);
      } else {
        setError(response.error || content.invalidCode);
        setCode(["", "", "", "", "", ""]);
        inputRefs.current[0]?.focus();
      }
    } catch (err) {
      setError(content.invalidCode);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0) return;

    setIsResending(true);
    setError("");

    try {
      const response = await authAPI.resendEmailVerification(email);

      if (response.success) {
        setSuccess(content.codeSent);
        setCountdown(60); // 60 second cooldown
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(response.error || "Failed to resend code");
      }
    } catch (err) {
      setError("Failed to resend code");
    } finally {
      setIsResending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="relative bg-gradient-to-r from-[#4A6CF7] to-purple-600 p-6 text-white">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="p-3 bg-white/20 rounded-xl">
              <Mail className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-bold">{content.title}</h2>
              <p className="text-white/80 text-sm">{content.subtitle}</p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6">
          {/* Welcome message */}
          <div className="mb-4">
            <p className="text-gray-700 dark:text-gray-300 text-sm">
              {language === "en" 
                ? `Welcome, ${userName}! Please verify your email address to continue.`
                : `Hoş geldiniz, ${userName}! Devam etmek için e-posta adresinizi doğrulayın.`}
            </p>
          </div>

          {/* Email indicator */}
          <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-700 rounded-lg p-3 mb-6">
            <Mail className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            <span className="text-gray-700 dark:text-gray-300 text-sm font-medium truncate">
              {email}
            </span>
          </div>

          {/* Code input */}
          <div className="mb-6">
            <label className="block text-gray-700 dark:text-gray-300 text-sm font-medium mb-3">
              {content.enterCode}
            </label>
            <div className="flex gap-2 justify-center" onPaste={handlePaste}>
              {code.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => (inputRefs.current[index] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleInputChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className={`w-12 h-14 text-center text-2xl font-bold rounded-xl border-2 transition-all outline-none
                    ${error 
                      ? "border-red-500 bg-red-50 dark:bg-red-900/20" 
                      : digit 
                        ? "border-[#4A6CF7] bg-blue-50 dark:bg-blue-900/20" 
                        : "border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700"
                    }
                    text-gray-900 dark:text-white
                    focus:border-[#4A6CF7] focus:ring-2 focus:ring-[#4A6CF7]/20`}
                  disabled={isLoading}
                />
              ))}
            </div>
          </div>

          {/* Error message */}
          {error && (
            <div className="flex items-center gap-2 text-red-600 dark:text-red-400 text-sm mb-4 bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Success message */}
          {success && (
            <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-sm mb-4 bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {/* Verify button */}
          <button
            onClick={() => handleVerify()}
            disabled={isLoading || code.some((d) => !d)}
            className="w-full py-3 bg-[#4A6CF7] hover:bg-[#3A5CE7] disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                {content.verifying}
              </>
            ) : (
              content.verify
            )}
          </button>

          {/* Resend section */}
          <div className="mt-6 text-center">
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-2">
              {content.didntReceive}
            </p>
            <button
              onClick={handleResend}
              disabled={isResending || countdown > 0}
              className="text-[#4A6CF7] hover:text-[#3A5CE7] disabled:text-gray-400 font-medium text-sm flex items-center gap-2 mx-auto"
            >
              {isResending ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  {content.resending}
                </>
              ) : countdown > 0 ? (
                `${content.resendIn} ${countdown}${content.seconds}`
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  {content.resendCode}
                </>
              )}
            </button>
            <p className="text-gray-400 dark:text-gray-500 text-xs mt-2">
              {content.checkSpam}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

