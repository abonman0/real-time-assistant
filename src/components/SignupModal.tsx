import React, { useState } from "react";
import { EmailVerificationModal } from "./EmailVerificationModal";
import {
  X,
  Mail,
  Lock,
  User,
  Shield,
  AlertCircle,
  CheckCircle,
} from "lucide-react";
import {
  validateEmail,
  validatePassword,
  validateName,
  validatePasswordMatch,
} from "../utils/validation";
import { authAPI } from "../services/api";

interface SignupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSwitchToLogin: () => void;
  onSignupSuccess?: () => void;
  language: "en" | "tr";
}

export function SignupModal({
  isOpen,
  onClose,
  onSwitchToLogin,
  onSignupSuccess,
  language,
}: SignupModalProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [enable2FA, setEnable2FA] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [showEmailVerification, setShowEmailVerification] = useState(false);
  const [signupUser, setSignupUser] = useState<any>(null);

  const t = {
    en: {
      title: "Create Your Account",
      subtitle: "Start practicing English with AI today",
      fullName: "Full Name",
      email: "Email Address",
      password: "Password",
      confirmPassword: "Confirm Password",
      enable2FA: "Enable two-factor authentication (2FA)",
      acceptTerms: "I accept the Terms & Conditions",
      signupButton: "Create Account",
      creatingAccount: "Creating account...",
      haveAccount: "Already have an account?",
      login: "Log In",
      secureInfo: "Your password will be securely hashed (NFR4)",
      successTitle: "Account Created Successfully!",
      successMessage: "Your account has been created. You can now log in.",
      twoFactorEnabled:
        "2FA has been enabled. Scan this QR code with your authenticator app:",
      continueButton: "Continue to Login",
    },
    tr: {
      title: "Hesap Oluştur",
      subtitle: "Bugün AI ile İngilizce pratik yapmaya başlayın",
      fullName: "Ad Soyad",
      email: "E-posta Adresi",
      password: "Şifre",
      confirmPassword: "Şifre Tekrar",
      enable2FA: "İki faktörlü kimlik doğrulamayı (2FA) etkinleştir",
      acceptTerms: "Şartlar ve Koşulları kabul ediyorum",
      signupButton: "Hesap Oluştur",
      creatingAccount: "Hesap oluşturuluyor...",
      haveAccount: "Zaten hesabınız var mı?",
      login: "Giriş Yap",
      secureInfo: "Şifreniz güvenli bir şekilde hash'lenecek (NFR4)",
      successTitle: "Hesap Başarıyla Oluşturuldu!",
      successMessage: "Hesabınız oluşturuldu. Artık giriş yapabilirsiniz.",
      twoFactorEnabled:
        "2FA etkinleştirildi. Bu QR kodunu kimlik doğrulama uygulamanızla tarayın:",
      continueButton: "Giriş Yapmaya Devam Et",
    },
  };

  const content = t[language];

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);

    // Validate all inputs
    const allErrors: string[] = [];

    const nameValidation = validateName(name);
    if (!nameValidation.isValid) allErrors.push(...nameValidation.errors);

    const emailValidation = validateEmail(email);
    if (!emailValidation.isValid) allErrors.push(...emailValidation.errors);

    const passwordValidation = validatePassword(password, language);
    if (!passwordValidation.isValid)
      allErrors.push(...passwordValidation.errors);

    const matchValidation = validatePasswordMatch(
      password,
      confirmPassword,
      language
    );
    if (!matchValidation.isValid) allErrors.push(...matchValidation.errors);

    if (!acceptTerms) {
      allErrors.push(
        language === "en"
          ? "Please accept the Terms & Conditions"
          : "Lütfen Şartlar ve Koşulları kabul edin"
      );
    }

    if (allErrors.length > 0) {
      setErrors(allErrors);
      return;
    }

    setIsLoading(true);

    try {
      // FR1: Signup with backend API
      const response = await authAPI.signup({
        name,
        email,
        password,
        enable2FA,
      });

      if (response.success && response.data) {
        console.log("Signup successful:", response.data);
        
        // Email verification gerekiyor mu?
        if (response.data.requiresEmailVerification && response.data.user) {
          console.log("📧 Email verification required, showing modal");
          setSignupUser(response.data.user);
          setShowEmailVerification(true);
          setIsLoading(false);
          return; // Modal açıldı, success state'e geçme
        }

        // Eğer email verification yoksa (eski akış)
        setSuccess(true);

        // If 2FA was enabled, show QR code
        if (response.data.qrCode) {
          setQrCode(response.data.qrCode);
        }

        // Call success callback after short delay
        setTimeout(() => {
          if (onSignupSuccess) {
            onSignupSuccess();
          }
        }, 2000);
      } else {
        setErrors([
          response.error ||
            (language === "en" ? "Signup failed" : "Kayıt başarısız"),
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

  const handleContinue = () => {
    onClose();
    onSwitchToLogin();
  };

  const handleEmailVerified = (user: any) => {
    console.log("✅ Email verified, user:", user);
    setShowEmailVerification(false);
    // Email doğrulandı, kullanıcı otomatik login olmuş durumda
    if (onSignupSuccess) {
      onSignupSuccess();
    }
    onClose();
  };

  const handleEmailVerificationClose = () => {
    // Email verification modal kapatıldığında signup modal'ı da kapat
    setShowEmailVerification(false);
    onClose();
  };

  return (
    <>
      <EmailVerificationModal
        isOpen={showEmailVerification}
        onClose={handleEmailVerificationClose}
        email={email}
        userName={name}
        onVerifySuccess={handleEmailVerified}
        language={language}
      />

      {isOpen && (
        <div className={`fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 ${showEmailVerification ? 'hidden' : ''}`}>
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-8 relative animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        {success ? (
          // Success state
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full mb-4">
              <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>

            <h2
              className="text-gray-900 dark:text-white mb-2"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 700,
                fontSize: "28px",
              }}
            >
              {content.successTitle}
            </h2>
            <p
              className="text-gray-600 dark:text-gray-400 mb-4"
              style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
            >
              {content.successMessage}
            </p>

            {qrCode && (
              <div className="mb-4">
                <p className="text-gray-700 dark:text-gray-300 mb-3 text-sm">
                  {content.twoFactorEnabled}
                </p>
                <div className="flex justify-center bg-white p-4 rounded-lg">
                  <img src={qrCode} alt="2FA QR Code" className="w-48 h-48" />
                </div>
              </div>
            )}

            <button
              onClick={handleContinue}
              className="w-full py-3 bg-[#4A6CF7] text-white rounded-lg hover:bg-[#3A5CE7] transition-colors shadow-lg shadow-blue-200 mt-4"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "16px",
              }}
            >
              {content.continueButton}
            </button>
          </div>
        ) : (
          // Signup form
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

            {/* Error messages */}
            {errors.length > 0 && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                {errors.map((error, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-2 text-red-700 dark:text-red-300 mb-1"
                  >
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontSize: "12px",
                      }}
                    >
                      {error}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleSignup} className="space-y-4">
              <div>
                <label
                  className="block text-gray-700 dark:text-gray-300 mb-2"
                  style={{
                    fontFamily: "Inter, sans-serif",
                    fontSize: "14px",
                    fontWeight: 500,
                  }}
                >
                  {content.fullName}
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={isLoading}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-[#4A6CF7] focus:border-transparent outline-none transition-all"
                    placeholder="John Doe"
                    required
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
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
                  {content.email}
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isLoading}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-[#4A6CF7] focus:border-transparent outline-none transition-all"
                    placeholder="you@example.com"
                    required
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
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
                    disabled={isLoading}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-[#4A6CF7] focus:border-transparent outline-none transition-all"
                    placeholder="••••••••"
                    required
                    minLength={8}
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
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
                    disabled={isLoading}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-[#4A6CF7] focus:border-transparent outline-none transition-all"
                    placeholder="••••••••"
                    required
                    minLength={8}
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  />
                </div>
              </div>

              {/* FR1: 2FA option */}
              <div className="space-y-3 pt-2">
                <label className="flex items-start cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enable2FA}
                    onChange={(e) => setEnable2FA(e.target.checked)}
                    disabled={isLoading}
                    className="w-4 h-4 mt-1 text-[#4A6CF7] border-gray-300 dark:border-gray-600 rounded focus:ring-[#4A6CF7]"
                  />
                  <div className="ml-2 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[#4A6CF7]" />
                    <span
                      className="text-gray-700 dark:text-gray-300"
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontSize: "14px",
                      }}
                    >
                      {content.enable2FA}
                    </span>
                  </div>
                </label>

                <label className="flex items-start cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptTerms}
                    onChange={(e) => setAcceptTerms(e.target.checked)}
                    disabled={isLoading}
                    className="w-4 h-4 mt-1 text-[#4A6CF7] border-gray-300 dark:border-gray-600 rounded focus:ring-[#4A6CF7]"
                  />
                  <span
                    className="ml-2 text-gray-700 dark:text-gray-300"
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    }}
                  >
                    {content.acceptTerms}
                  </span>
                </label>
              </div>

              {/* NFR4: Password security notice */}
              <div className="flex items-center gap-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 px-3 py-2 rounded-lg">
                <Shield className="w-4 h-4" />
                <span
                  style={{ fontFamily: "Inter, sans-serif", fontSize: "12px" }}
                >
                  {content.secureInfo}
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
                {isLoading ? content.creatingAccount : content.signupButton}
              </button>
            </form>

            <div className="mt-6 text-center">
              <span
                className="text-gray-600 dark:text-gray-400"
                style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
              >
                {content.haveAccount}{" "}
              </span>
              <button
                onClick={onSwitchToLogin}
                className="text-[#4A6CF7] hover:underline"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "14px",
                  fontWeight: 600,
                }}
              >
                {content.login}
              </button>
            </div>
          </>
        )}
        </div>
        </div>
      )}
    </>
  );
}
