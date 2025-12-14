import React, { useState, useRef, useEffect } from "react";
import { X, Shield, AlertCircle, CheckCircle } from "lucide-react";
import { authAPI } from "../services/api";

interface TwoFactorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerified: () => void;
  email: string;
  language: "en" | "tr";
}

export function TwoFactorModal({
  isOpen,
  onClose,
  onVerified,
  email,
  language,
}: TwoFactorModalProps) {
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (isOpen && inputRefs.current[0]) {
      inputRefs.current[0]?.focus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const t = {
    en: {
      title: "Two-Factor Authentication",
      subtitle: "Enter the 6-digit code from your authenticator app",
      verify: "Verify",
      verifying: "Verifying...",
      cancel: "Cancel",
      invalidCode: "Invalid verification code. Please try again.",
      sentTo: "Code sent to",
    },
    tr: {
      title: "İki Faktörlü Kimlik Doğrulama",
      subtitle: "Kimlik doğrulama uygulamanızdan 6 haneli kodu girin",
      verify: "Doğrula",
      verifying: "Doğrulanıyor...",
      cancel: "İptal",
      invalidCode: "Geçersiz doğrulama kodu. Lütfen tekrar deneyin.",
      sentTo: "Kod gönderildi",
    },
  };

  const content = t[language];

  const handleChange = (index: number, value: string) => {
    if (value.length > 1) {
      value = value.slice(0, 1);
    }

    if (!/^\d*$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);
    setError("");

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all digits entered
    if (index === 5 && value && newCode.every((digit) => digit)) {
      handleVerify(newCode.join(""));
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").slice(0, 6);

    if (!/^\d+$/.test(pastedData)) return;

    const newCode = pastedData.split("").concat(Array(6).fill("")).slice(0, 6);
    setCode(newCode);

    // Focus last filled input or first empty
    const nextIndex = Math.min(pastedData.length, 5);
    inputRefs.current[nextIndex]?.focus();

    // Auto-submit if complete
    if (pastedData.length === 6) {
      handleVerify(pastedData);
    }
  };

  const handleVerify = async (codeValue?: string) => {
    const verificationCode = codeValue || code.join("");

    if (verificationCode.length !== 6) {
      setError(content.invalidCode);
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const response = await authAPI.verify2FA(email, verificationCode);

      if (response.success && response.data?.verified) {
        onVerified();
      } else {
        setError(response.error || content.invalidCode);
        setCode(["", "", "", "", "", ""]);
        inputRefs.current[0]?.focus();
      }
    } catch (err: any) {
      setError(err.message || content.invalidCode);
      setCode(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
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
          disabled={isLoading}
        >
          <X className="w-6 h-6" />
        </button>

        <div className="mb-6 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full mb-4">
            <Shield className="w-8 h-8 text-[#4A6CF7]" />
          </div>

          <h2
            className="text-gray-900 dark:text-white mb-2"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 700,
              fontSize: "24px",
            }}
          >
            {content.title}
          </h2>
          <p
            className="text-gray-600 dark:text-gray-400 mb-2"
            style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
          >
            {content.subtitle}
          </p>
          <p className="text-gray-500 dark:text-gray-500 text-sm">
            {content.sentTo}: <span className="font-medium">{email}</span>
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <div className="flex items-center gap-2 text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4" />
              <span
                style={{ fontFamily: "Inter, sans-serif", fontSize: "13px" }}
              >
                {error}
              </span>
            </div>
          </div>
        )}

        <div className="flex gap-2 justify-center mb-6">
          {code.map((digit, index) => (
            <input
              key={index}
              ref={(el) => (inputRefs.current[index] = el)}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={handlePaste}
              disabled={isLoading}
              className="w-12 h-14 text-center text-2xl font-bold border-2 border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-[#4A6CF7] focus:border-[#4A6CF7] outline-none transition-all disabled:opacity-50"
              style={{ fontFamily: "Inter, sans-serif" }}
            />
          ))}
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="flex-1 py-3 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 600,
              fontSize: "16px",
            }}
          >
            {content.cancel}
          </button>
          <button
            onClick={() => handleVerify()}
            disabled={isLoading || code.some((digit) => !digit)}
            className="flex-1 py-3 bg-[#4A6CF7] text-white rounded-lg hover:bg-[#3A5CE7] transition-colors shadow-lg shadow-blue-200 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 600,
              fontSize: "16px",
            }}
          >
            {isLoading ? content.verifying : content.verify}
          </button>
        </div>
      </div>
    </div>
  );
}
