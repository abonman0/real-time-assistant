import "reflect-metadata";
import express from "express";
import cors from "cors";
import bcrypt from "bcrypt"; // Şifreleme için
import { AppDataSource } from "./config/data-source";
import { User } from "./entities/User.entity";
import { Conversation } from "./entities/Conversation.entity";
import { Message } from "./entities/Message.entity";
// --- BURAYI EKLE ---
import { UserPerformance } from "./entities/UserPerformance.entity";
import { UserVocabulary } from "./entities/UserVocabulary.entity";
import { Notification } from "./entities/Notification.entity";
import { UserSettings } from "./entities/UserSettings.entity";
// -------------------
// 2FA Email Service
import { generateVerificationCode, send2FAEmail, send2FAEnabledEmail, send2FADisabledEmail, sendEmailVerificationCode } from "./services/email.service";

const app = express();

// Middleware'ler
app.use(express.json());
app.use(cors({
    origin: ["http://localhost:3000", "http://localhost:3001", "http://localhost:5173"], // Frontend adresleri
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
}));

// ==========================================
// AUTH ROUTE'LARI (api.ts ile uyumlu)
// ==========================================

// 1. KAYIT OL (SIGNUP)
app.post("/api/auth/signup", async (req, res) => {
    try {
        const { name, email, password, enable2FA } = req.body;

        console.log("📝 Signup request:", { name, email, enable2FA: enable2FA || false });

        const userRepository = AppDataSource.getRepository(User);

        // Kullanıcı zaten var mı?
        const existingUser = await userRepository.findOneBy({ email });
        if (existingUser) {
            return res.status(400).json({ success: false, message: "This email is already registered." });
        }

        // Şifreyi hashle (güvenlik için)
        const hashedPassword = await bcrypt.hash(password, 10);

        // Email verification kodu oluştur
        const emailVerificationCode = generateVerificationCode();
        const emailCodeExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 dakika geçerli

        // Yeni kullanıcı oluştur
        const newUser = userRepository.create({
            name,
            email,
            password: hashedPassword,
            preferredLanguage: "en", // Varsayılan
            isActive: true,
            has2FA: enable2FA === true || enable2FA === "true", // 2FA durumunu set et
            emailVerified: false, // Email henüz doğrulanmadı
            emailVerificationCode: emailVerificationCode,
            emailVerificationCodeExpires: emailCodeExpires
        });

        await userRepository.save(newUser);

        // --- BURAYI EKLE (Signup Bloğunun İçine) ---
        // Yeni kullanıcı için boş performans tablosu oluşturuyoruz
        const perfRepo = AppDataSource.getRepository(UserPerformance);
        const newPerf = perfRepo.create({
            userId: newUser.id,
            practiceTime: 0, sessionsCompleted: 0, averageScore: 0,
            pronunciationScore: 0, fluencyScore: 0, grammarScore: 0, vocabularyScore: 0
        });
        await perfRepo.save(newPerf);
        
        // Yeni kullanıcı için varsayılan ayarlar oluşturuyoruz
        const settingsRepo = AppDataSource.getRepository(UserSettings);
        const newSettings = settingsRepo.create({
            userId: newUser.id
        });
        await settingsRepo.save(newSettings);
        // -------------------------------------------

        console.log("✅ Yeni kullanıcı kayıt oldu:", email, "has2FA:", newUser.has2FA);

        // Email verification kodu gönder
        const emailSent = await sendEmailVerificationCode(newUser.email, emailVerificationCode, newUser.name);
        if (!emailSent) {
            console.error("❌ Email verification code gönderilemedi:", email);
            // Email gönderilemese bile devam et (development için)
        } else {
            console.log("📧 Email verification code gönderildi:", email);
        }

        // Eğer 2FA açıksa bilgilendirme emaili gönder (email verification'dan sonra)
        if (newUser.has2FA) {
            await send2FAEnabledEmail(newUser.email, newUser.name);
            console.log("📧 2FA enabled email sent to:", newUser.email);
        }

        // Hoş geldiniz notification'ı oluştur
        const notificationRepo = AppDataSource.getRepository(Notification);
        const welcomeNotification = notificationRepo.create({
            userId: newUser.id,
            type: "success",
            title: "Welcome to SpeakAI! 🎉",
            message: `Welcome, ${newUser.name}! Your account has been created successfully. Start your English learning journey today!`,
            read: false
        });
        await notificationRepo.save(welcomeNotification);
        console.log("📬 Welcome notification created for:", newUser.email);

        // Başarılı yanıt dön - email verification gerektiğini belirt
        return res.json({
            success: true,
            data: {
                user: {
                    id: newUser.id,
                    name: newUser.name,
                    email: newUser.email,
                    has2FA: newUser.has2FA,
                    emailVerified: false
                },
                requiresEmailVerification: true,
                message: "Verification code sent to your email. Please verify your email to continue."
            }
        });

    } catch (error) {
        console.error("Signup hatası:", error);
        return res.status(500).json({ success: false, message: "Kayıt olurken bir hata oluştu." });
    }
});

// 2. GİRİŞ YAP (LOGIN)
app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        const userRepository = AppDataSource.getRepository(User);
        
        // Kullanıcıyı bul
        const user = await userRepository.findOneBy({ email });
        if (!user) {
            return res.status(401).json({ success: false, message: "Invalid email or password." });
        }

        console.log("👤 User found:", {
            id: user.id,
            email: user.email,
            has2FA: user.has2FA,
            name: user.name
        });

        // Şifreyi kontrol et
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ success: false, message: "Invalid email or password." });
        }

        // Email doğrulama kontrolü
        if (!user.emailVerified) {
            console.log("⚠️ Email not verified for user:", email);
            return res.status(403).json({ 
                success: false, 
                message: "Please verify your email address before logging in. Check your inbox for the verification code.",
                requiresEmailVerification: true,
                email: user.email
            });
        }

        console.log("✅ Password valid, email verified, checking 2FA status:", user.has2FA);

        // 2FA kontrolü - Eğer 2FA açıksa kod gönder
        if (user.has2FA) {
            console.log("🔐 2FA is enabled for user:", email);
            const verificationCode = generateVerificationCode();
            const codeExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 dakika geçerli

            console.log("📝 Generated verification code:", verificationCode);

            // Kodu veritabanına kaydet
            user.twoFactorCode = verificationCode;
            user.twoFactorCodeExpires = codeExpires;
            await userRepository.save(user);
            console.log("💾 Code saved to database");

            // Email gönder
            console.log("📧 Attempting to send email to:", user.email);
            const emailSent = await send2FAEmail(user.email, verificationCode, user.name);
            
            if (!emailSent) {
                console.error("❌ 2FA email gönderilemedi:", email);
                console.error("⚠️ Email gönderilemese bile 2FA modal açılacak (development mode)");
            } else {
                console.log("✅ 2FA email başarıyla gönderildi:", email);
            }

            console.log("📧 2FA response sending for:", email);

            return res.json({
                success: true,
                data: {
                    requires2FA: true,
                    email: user.email,
                    message: "Verification code sent to your email."
                }
            });
        }

        // 2FA kapalıysa direkt giriş yap
        console.log("✅ Kullanıcı giriş yaptı:", email);

        return res.json({
            success: true,
            data: {
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    has2FA: user.has2FA,
                    createdAt: user.createdAt
                },
                requires2FA: false
            }
        });

    } catch (error) {
        console.error("Login hatası:", error);
        return res.status(500).json({ success: false, message: "An error occurred during login." });
    }
});

// 2.1 2FA KODU DOĞRULA (VERIFY 2FA)
app.post("/api/auth/verify-2fa", async (req, res) => {
    try {
        const { email, code } = req.body;

        if (!email || !code) {
            return res.status(400).json({ success: false, message: "Email and code are required." });
        }

        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ email });

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        // Kod kontrolü
        if (user.twoFactorCode !== code) {
            return res.status(401).json({ success: false, message: "Invalid verification code." });
        }

        // Süre kontrolü
        if (!user.twoFactorCodeExpires || new Date() > user.twoFactorCodeExpires) {
            return res.status(401).json({ success: false, message: "Verification code has expired. Please login again." });
        }

        // Kodu temizle
        user.twoFactorCode = "";
        user.twoFactorCodeExpires = new Date(0);
        await userRepository.save(user);

        console.log("✅ 2FA doğrulandı:", email);

        return res.json({
            success: true,
            data: {
                verified: true,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    has2FA: user.has2FA,
                    createdAt: user.createdAt
                }
            }
        });

    } catch (error) {
        console.error("2FA verify hatası:", error);
        return res.status(500).json({ success: false, message: "Verification failed." });
    }
});

// 2.2 2FA KODUNU YENİDEN GÖNDER (RESEND 2FA)
app.post("/api/auth/resend-2fa", async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ success: false, message: "Email is required." });
        }

        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ email });

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        // Yeni kod oluştur
        const verificationCode = generateVerificationCode();
        const codeExpires = new Date(Date.now() + 10 * 60 * 1000);

        user.twoFactorCode = verificationCode;
        user.twoFactorCodeExpires = codeExpires;
        await userRepository.save(user);

        // Email gönder
        await send2FAEmail(user.email, verificationCode, user.name);

        console.log("📧 2FA kodu yeniden gönderildi:", email);

        return res.json({
            success: true,
            message: "Verification code has been resent to your email."
        });

    } catch (error) {
        console.error("Resend 2FA hatası:", error);
        return res.status(500).json({ success: false, message: "Failed to resend code." });
    }
});

// 2.3 EMAIL DOĞRULAMA (VERIFY EMAIL - FOR SIGNUP)
app.post("/api/auth/verify-email", async (req, res) => {
    try {
        const { email, code } = req.body;

        if (!email || !code) {
            return res.status(400).json({ success: false, message: "Email and code are required." });
        }

        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ email });

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        // Email zaten doğrulanmış mı?
        if (user.emailVerified) {
            return res.status(400).json({ success: false, message: "Email is already verified." });
        }

        // Kod kontrolü
        if (user.emailVerificationCode !== code) {
            return res.status(401).json({ success: false, message: "Invalid verification code." });
        }

        // Süre kontrolü
        if (!user.emailVerificationCodeExpires || new Date() > user.emailVerificationCodeExpires) {
            return res.status(401).json({ success: false, message: "Verification code has expired. Please request a new one." });
        }

        // Email'i doğrula
        user.emailVerified = true;
        user.emailVerificationCode = "";
        user.emailVerificationCodeExpires = new Date(0);
        await userRepository.save(user);

        console.log("✅ Email doğrulandı:", email);

        return res.json({
            success: true,
            data: {
                verified: true,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    has2FA: user.has2FA,
                    emailVerified: true,
                    createdAt: user.createdAt
                }
            },
            message: "Email verified successfully. You can now log in."
        });

    } catch (error) {
        console.error("Email verify hatası:", error);
        return res.status(500).json({ success: false, message: "Email verification failed." });
    }
});

// 2.4 EMAIL DOĞRULAMA KODUNU YENİDEN GÖNDER (RESEND EMAIL VERIFICATION)
app.post("/api/auth/resend-email-verification", async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ success: false, message: "Email is required." });
        }

        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ email });

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        // Email zaten doğrulanmış mı?
        if (user.emailVerified) {
            return res.status(400).json({ success: false, message: "Email is already verified." });
        }

        // Yeni kod oluştur
        const verificationCode = generateVerificationCode();
        const codeExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 dakika

        user.emailVerificationCode = verificationCode;
        user.emailVerificationCodeExpires = codeExpires;
        await userRepository.save(user);

        // Email gönder
        await sendEmailVerificationCode(user.email, verificationCode, user.name);

        console.log("📧 Email verification code yeniden gönderildi:", email);

        return res.json({
            success: true,
            message: "Verification code has been resent to your email."
        });

    } catch (error) {
        console.error("Resend email verification hatası:", error);
        return res.status(500).json({ success: false, message: "Failed to resend code." });
    }
});

// ==========================================
// KULLANICI DETAY ROUTE'LARI (Eksik olanlar)
// ==========================================

// 3. PROFİL BİLGİSİNİ GETİR (GET PROFILE)
app.get("/api/user/profile", async (req, res) => {
    try {
        // Frontend, api.ts içinde 'x-user-id' başlığı ile ID gönderiyor
        const userId = req.headers["x-user-id"]; 

        if (!userId) {
            return res.status(401).json({ success: false, message: "Kullanıcı ID bulunamadı." });
        }

        const userRepository = AppDataSource.getRepository(User);
        
        // id'si string olduğu için direkt arıyoruz
        const user = await userRepository.findOneBy({ id: userId as string });

        if (!user) {
            return res.status(404).json({ success: false, message: "Kullanıcı bulunamadı." });
        }

        // Şifreyi çıkartıp gönderelim (Güvenlik)
        const { password, ...userData } = user;

        return res.json({
            success: true,
            data: userData
        });

    } catch (error) {
        console.error("Profil hatası:", error);
        return res.status(500).json({ success: false, message: "Profil alınamadı." });
    }
});

// 3.1 KULLANICI AYARLARINI GETİR
app.get("/api/user/settings", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

        const settingsRepo = AppDataSource.getRepository(UserSettings);
        let settings = await settingsRepo.findOne({ where: { userId: userId as string } });

        // Eğer ayarlar yoksa varsayılan ayarları oluştur
        if (!settings) {
            settings = settingsRepo.create({ userId: userId as string });
            await settingsRepo.save(settings);
        }

        return res.json({
            success: true,
            data: settings
        });

    } catch (error) {
        console.error("Get settings error:", error);
        return res.status(500).json({ success: false, message: "Failed to fetch settings." });
    }
});

// 3.2 KULLANICI AYARLARINI GÜNCELLE
app.put("/api/user/settings", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

        const settingsRepo = AppDataSource.getRepository(UserSettings);
        let settings = await settingsRepo.findOne({ where: { userId: userId as string } });

        // Eğer ayarlar yoksa oluştur
        if (!settings) {
            settings = settingsRepo.create({ userId: userId as string });
        }

        // Gelen verileri güncelle
        const {
            emailNotifications,
            pushNotifications,
            practiceReminders,
            weeklyReports,
            achievementAlerts,
            messageNotifications,
            profileVisibility,
            showProgress,
            showAchievements,
            allowDataCollection,
            sessionTimeout,
            loginAlerts,
            microphoneInput,
            speakerOutput,
            autoAdjustVolume,
            noiseCancellation,
            pronunciationFeedback,
            difficultyLevel,
            autoAdvance,
            dailyGoal,
            practiceReminder
        } = req.body;

        if (emailNotifications !== undefined) settings.emailNotifications = emailNotifications;
        if (pushNotifications !== undefined) settings.pushNotifications = pushNotifications;
        if (practiceReminders !== undefined) settings.practiceReminders = practiceReminders;
        if (weeklyReports !== undefined) settings.weeklyReports = weeklyReports;
        if (achievementAlerts !== undefined) settings.achievementAlerts = achievementAlerts;
        if (messageNotifications !== undefined) settings.messageNotifications = messageNotifications;
        if (profileVisibility !== undefined) settings.profileVisibility = profileVisibility;
        if (showProgress !== undefined) settings.showProgress = showProgress;
        if (showAchievements !== undefined) settings.showAchievements = showAchievements;
        if (allowDataCollection !== undefined) settings.allowDataCollection = allowDataCollection;
        if (sessionTimeout !== undefined) settings.sessionTimeout = sessionTimeout;
        if (loginAlerts !== undefined) settings.loginAlerts = loginAlerts;
        if (microphoneInput !== undefined) settings.microphoneInput = microphoneInput;
        if (speakerOutput !== undefined) settings.speakerOutput = speakerOutput;
        if (autoAdjustVolume !== undefined) settings.autoAdjustVolume = autoAdjustVolume;
        if (noiseCancellation !== undefined) settings.noiseCancellation = noiseCancellation;
        if (pronunciationFeedback !== undefined) settings.pronunciationFeedback = pronunciationFeedback;
        if (difficultyLevel !== undefined) settings.difficultyLevel = difficultyLevel;
        if (autoAdvance !== undefined) settings.autoAdvance = autoAdvance;
        if (dailyGoal !== undefined) settings.dailyGoal = dailyGoal;
        if (practiceReminder !== undefined) settings.practiceReminder = practiceReminder;

        await settingsRepo.save(settings);

        console.log("✅ Settings updated for user:", userId);

        return res.json({
            success: true,
            data: settings,
            message: "Settings updated successfully."
        });

    } catch (error) {
        console.error("Update settings error:", error);
        return res.status(500).json({ success: false, message: "Failed to update settings." });
    }
});

// 4. STREAK BİLGİSİ (Şimdilik sahte veri dönelim, hata vermesin)
// 4. STREAK BİLGİSİ (GERÇEK VERİTABANI)
app.get("/api/user/streaks", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false });

        const userRepo = AppDataSource.getRepository(User);
        const user = await userRepo.findOneBy({ id: userId as string });

        if (!user) return res.status(404).json({ success: false });

        return res.json({
            success: true,
            data: {
                currentStreak: user.currentStreak,
                longestStreak: user.longestStreak
            }
        });
    } catch (error) {
        console.error("Streak error:", error);
        return res.status(500).json({ success: false });
    }
});

// 5. MİLESTONES (Şimdilik boş dizi dönelim)
app.get("/api/user/milestones", (req, res) => {
    return res.json({
        success: true,
        data: []
    });
});

// 6. ÇIKIŞ YAP (LOGOUT)
app.post("/api/auth/logout", (req, res) => {
    // JWT kullanmadığımız için sunucu tarafında yapacak bir şey yok
    // Sadece başarılı dönelim
    return res.json({ success: true, message: "Logged out successfully." });
});

// ==========================================
// 2FA AYARLARI (ENABLE/DISABLE)
// ==========================================

// 2FA'yı AÇ (ENABLE 2FA)
app.post("/api/auth/enable-2fa", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ id: userId as string });

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        if (user.has2FA) {
            return res.status(400).json({ success: false, message: "2FA is already enabled." });
        }

        // 2FA'yı aç
        console.log("🔧 Enabling 2FA for user:", user.email, "Current has2FA:", user.has2FA);
        user.has2FA = true;
        await userRepository.save(user);
        
        // Tekrar oku ve kontrol et
        const updatedUser = await userRepository.findOneBy({ id: userId as string });
        console.log("✅ 2FA enabled, verified has2FA:", updatedUser?.has2FA);

        // Bilgilendirme emaili gönder
        await send2FAEnabledEmail(user.email, user.name);

        console.log("✅ 2FA enabled for:", user.email);

        return res.json({
            success: true,
            data: { enabled: true },
            message: "Two-factor authentication has been enabled. You will receive a verification code via email on each login."
        });

    } catch (error) {
        console.error("Enable 2FA error:", error);
        return res.status(500).json({ success: false, message: "Failed to enable 2FA." });
    }
});

// 2FA'yı KAPAT (DISABLE 2FA)
app.post("/api/auth/disable-2fa", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ id: userId as string });

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        if (!user.has2FA) {
            return res.status(400).json({ success: false, message: "2FA is already disabled." });
        }

        // 2FA'yı kapat
        user.has2FA = false;
        user.twoFactorCode = "";
        user.twoFactorCodeExpires = new Date(0);
        await userRepository.save(user);

        // Bilgilendirme emaili gönder
        await send2FADisabledEmail(user.email, user.name);

        console.log("⚠️ 2FA disabled for:", user.email);

        return res.json({
            success: true,
            data: { enabled: false },
            message: "Two-factor authentication has been disabled."
        });

    } catch (error) {
        console.error("Disable 2FA error:", error);
        return res.status(500).json({ success: false, message: "Failed to disable 2FA." });
    }
});

// 2FA DURUMUNU KONTROL ET
app.get("/api/auth/2fa-status", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ id: userId as string });

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        return res.json({
            success: true,
            data: { enabled: user.has2FA }
        });

    } catch (error) {
        console.error("2FA status error:", error);
        return res.status(500).json({ success: false, message: "Failed to get 2FA status." });
    }
});

// ==========================================
// SERVER BAŞLATMA
// ==========================================

AppDataSource.initialize()
    .then(() => {
        console.log("✅ Veritabanı bağlantısı BAŞARILI!");

        // ==========================================
// KONUŞMA (CONVERSATION) ROUTE'LARI
// ==========================================

// 1. YENİ SOHBET BAŞLAT
app.post("/api/conversation/start", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        const { mode, level } = req.body;

        if (!userId) return res.status(401).json({ success: false, message: "Yetkisiz işlem" });

        const conversationRepo = AppDataSource.getRepository(Conversation);
        
        const newSession = conversationRepo.create({
            userId: userId as string,
            mode: mode || "free",
            level: level || "A1",
            status: "active"
        });

        await conversationRepo.save(newSession);

        return res.json({
            success: true,
            data: { sessionId: newSession.id }
        });
    } catch (error) {
        console.error("Session start error:", error);
        return res.status(500).json({ success: false, message: "Sohbet başlatılamadı" });
    }
});

// 2. MESAJ GÖNDER (VE CEVAP AL)
app.post("/api/conversation/message", async (req, res) => {
    try {
        const { sessionId, message } = req.body;
        
        const messageRepo = AppDataSource.getRepository(Message);

        // 1. Kullanıcının mesajını kaydet
        const userMsg = messageRepo.create({
            conversationId: sessionId,
            role: "user",
            content: message
        });
        await messageRepo.save(userMsg);

        // 2. BURASI ÖNEMLİ: Şimdilik "Sahte" bir AI cevabı üretiyoruz.
        // İleride buraya OpenAI kodunu bağlayacağız.
        const mockReply = `Söylediğini duydum: "${message}". Ben henüz gerçek bir yapay zeka değilim, veritabanı testiyim!`;

        // 3. AI cevabını kaydet
        // ... (önceki kodlar aynı) ...

        // 4. AI cevabını kaydet (PUANLARLA BİRLİKTE)
        const aiResponseText = "Harika! Bu bir veritabanı test cevabıdır. Veri mimarisi sorunsuz çalışıyor.";
        const aiMsg = messageRepo.create({
            conversationId: sessionId,
            role: "ai",
            content: aiResponseText, // Burası arkadaşının bağlayacağı AI cevabı
            // Şimdilik veritabanı yapısını test etmek için rastgele puan atalım
            // Arkadaşın burayı gerçek AI analiziyle değiştirecek.
            grammarScore: 85, 
            fluencyScore: 90,
            pronunciationScore: 88,
            feedback: "Gayet iyi, ancak 'doing' yerine 'making' kullanmalısın." 
        });
        await messageRepo.save(aiMsg);


        console.log("✅ Veritabanı Test Cevabı Kaydedildi.");

        return res.json({
            success: true,
            data: {
                reply: aiResponseText,
                // Frontend'in beklediği analiz formatı (şimdilik sabit)
                analysis: {
                    feedback: "Cümle yapısı gayet başarılı.",
                    scores: {
                        grammar: 85,
                        fluency: 90,
                        pronunciation: 88
                    }
                }
            }
        });

        // ... (kalan kod aynı) ...
        await messageRepo.save(aiMsg);

        return res.json({
            success: true,
            data: {
                reply: mockReply
            }
        });

    } catch (error) {
        console.error("Message error:", error);
        return res.status(500).json({ success: false, message: "Mesaj gönderilemedi" });
    }
});

// 3. GEÇMİŞ MESAJLARI GETİR
app.get("/api/conversation/history/:sessionId", async (req, res) => {
    try {
        const { sessionId } = req.params;
        const messageRepo = AppDataSource.getRepository(Message);

        const messages = await messageRepo.find({
            where: { conversationId: sessionId },
            order: { createdAt: "ASC" } // Eskiden yeniye sırala
        });

        return res.json({
            success: true,
            data: { messages }
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Geçmiş alınamadı" });
    }
});


app.get("/api/user/conversations", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Yetkisiz" });

        const conversationRepo = AppDataSource.getRepository(Conversation);

        // Kullanıcının sohbetlerini bul, en yeni en üstte olsun
        const conversations = await conversationRepo.find({
            where: { userId: userId as string },
            order: { startedAt: "DESC" }, // Yeniden eskiye
            select: {
                id: true,
                mode: true,
                startedAt: true,
                status: true
                // Mesajları çekmiyoruz, sadece başlıkları listelemek için bu yeterli
            }
        });

        // Frontend'in beklediği formata çevirelim (Title uyduralım veya modunu yazalım)
        const formattedConversations = conversations.map(conv => ({
            id: conv.id,
            title: conv.mode === "daily" ? "Günlük Sohbet" : 
                   conv.mode === "interview" ? "Mülakat Hazırlığı" : "Serbest Çalışma",
            date: conv.startedAt,
            preview: "Sohbet geçmişi..." // İstersen buraya son mesajı çekmek için ekstra sorgu atılabilir
        }));

        return res.json({
            success: true,
            data: formattedConversations
        });

    } catch (error) {
        console.error("Conversation list error:", error);
        return res.status(500).json({ success: false, message: "Liste alınamadı" });
    }
});


// ==========================================
// GEÇMİŞ MESAJLARI DETAYLI GETİRME
// ==========================================

// 9. BELİRLİ BİR SOHBETİN MESAJLARINI GETİR
app.get("/api/conversation/history/:sessionId", async (req, res) => {
    try {
        const { sessionId } = req.params;
        const userId = req.headers["x-user-id"];

        if (!userId) return res.status(401).json({ success: false, message: "Yetkisiz" });

        const messageRepo = AppDataSource.getRepository(Message);
        
        // O sohbetin mesajlarını tarihe göre (eskiden yeniye) getir
        const messages = await messageRepo.find({
            where: { conversationId: sessionId },
            order: { createdAt: "ASC" } // Eskiden yeniye sırala ki sohbet akışı doğru olsun
        });

        // Frontend'in beklediği formata çevirelim
        const formattedMessages = messages.map(msg => ({
            id: msg.id,
            type: msg.role, // 'user' veya 'ai'
            text: msg.content,
            timestamp: msg.createdAt,
            // Puanları da ekleyelim (Eğer varsa)
            scores: {
                grammar: msg.grammarScore,
                fluency: msg.fluencyScore,
                pronunciation: msg.pronunciationScore
            },
            feedback: msg.feedback
        }));

        return res.json({
            success: true,
            data: {
                messages: formattedMessages
            }
        });

    } catch (error) {
        console.error("History error:", error);
        return res.status(500).json({ success: false, message: "Mesaj geçmişi alınamadı" });
    }
});

// 7. KULLANICI AYARLARINI GÜNCELLE (PREFERENCES)
app.put("/api/user/preferences", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        // Frontend'den gelen ayarlar (dil, tema vs.)
        const { language, theme, ...otherPreferences } = req.body; 

        if (!userId) return res.status(401).json({ success: false, message: "Yetkisiz işlem" });

        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ id: userId as string });

        if (!user) return res.status(404).json({ success: false, message: "Kullanıcı bulunamadı" });

        // Eğer dil geldiyse güncelle
        if (language) user.preferredLanguage = language;
        
        // Diğer ayarları da (varsa) veritabanına kaydedebiliriz
        // Şimdilik sadece dili güncelleyip kaydedelim
        await userRepository.save(user);

        return res.json({
            success: true,
            data: user
        });

    } catch (error) {
        console.error("Preferences error:", error);
        return res.status(500).json({ success: false, message: "Ayarlar güncellenemedi" });
    }
});

// 8. SEVİYE VE AMAÇ GÜNCELLE (LEVEL & PURPOSE)
app.put("/api/user/level", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        const { level, purpose } = req.body;

        if (!userId) return res.status(401).json({ success: false, message: "Yetkisiz işlem" });

        // Geçerli CEFR seviyeleri
        const validLevels = ["A1", "A2", "B1", "B2", "C1", "C2"];
        if (level && !validLevels.includes(level)) {
            return res.status(400).json({ success: false, message: "Geçersiz seviye. A1-C2 arası olmalı." });
        }

        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ id: userId as string });

        if (!user) return res.status(404).json({ success: false, message: "Kullanıcı bulunamadı" });

        // Seviye ve amacı güncelle
        if (level) user.currentLevel = level;
        if (purpose) user.learningPurpose = purpose;

        await userRepository.save(user);

        console.log(`✅ Kullanıcı ${user.email} seviyesini ${level || user.currentLevel} olarak güncelledi`);

        return res.json({
            success: true,
            data: {
                level: user.currentLevel,
                purpose: user.learningPurpose
            },
            message: "Seviye başarıyla güncellendi"
        });

    } catch (error) {
        console.error("Level update error:", error);
        return res.status(500).json({ success: false, message: "Seviye güncellenemedi" });
    }
});
        

// ==========================================
// YENİ EKLENEN DASHBOARD VE KELİME ROUTE'LARI
// ==========================================

// 1. Dashboard (Ana Sayfa) Verilerini Getir
app.get("/api/dashboard/stats", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "User ID gerekli" });

        const perfRepo = AppDataSource.getRepository(UserPerformance);
        const userRepo = AppDataSource.getRepository(User);
        const conversationRepo = AppDataSource.getRepository(Conversation);

        // Kullanıcı ve İstatistiklerini çekiyoruz
        const user = await userRepo.findOneBy({ id: userId as string });
        const stats = await perfRepo.findOneBy({ userId: userId as string });

        if (!user) return res.status(404).json({ success: false });

        // Son oturumun puanlarını al (en son tamamlanan konuşma)
        const lastConversation = await conversationRepo.findOne({
            where: { userId: userId as string, status: "completed" },
            order: { startedAt: "DESC" }
        });

        // Son oturumun mesajlarından puanları al
        let lastSessionScores = {
            pronunciation: 0,
            fluency: 0,
            grammar: 0
        };

        if (lastConversation) {
            const messageRepo = AppDataSource.getRepository(Message);
            const lastMessages = await messageRepo.find({
                where: { conversationId: lastConversation.id, role: "ai" },
                order: { createdAt: "DESC" },
                take: 5
            });

            // Son mesajların ortalama puanlarını hesapla
            if (lastMessages.length > 0) {
                const validMessages = lastMessages.filter(m => m.pronunciationScore !== null);
                if (validMessages.length > 0) {
                    lastSessionScores = {
                        pronunciation: Math.round(validMessages.reduce((sum, m) => sum + (m.pronunciationScore || 0), 0) / validMessages.length),
                        fluency: Math.round(validMessages.reduce((sum, m) => sum + (m.fluencyScore || 0), 0) / validMessages.length),
                        grammar: Math.round(validMessages.reduce((sum, m) => sum + (m.grammarScore || 0), 0) / validMessages.length)
                    };
                }
            }
        }

        // Toplam pratik süresini hesapla (dakika cinsinden)
        const allConversations = await conversationRepo.find({
            where: { userId: userId as string }
        });
        
        let totalPracticeMinutes = 0;
        allConversations.forEach(conv => {
            if (conv.endedAt && conv.startedAt) {
                const duration = new Date(conv.endedAt).getTime() - new Date(conv.startedAt).getTime();
                totalPracticeMinutes += Math.round(duration / 60000); // milisaniye -> dakika
            }
        });

        return res.json({
            success: true,
            data: {
                // Kullanıcı Bilgileri
                firstName: user.name.split(" ")[0],
                
                // Streak Bilgileri
                streak: user.currentStreak,
                longestStreak: user.longestStreak,
                
                // Seviye ve Amaç
                level: user.currentLevel || "A1",
                purpose: user.learningPurpose || "General",
                
                // İstatistikler
                practiceTime: totalPracticeMinutes || stats?.practiceTime || 0,
                sessionsCompleted: allConversations.length || stats?.sessionsCompleted || 0,
                averageScore: stats?.averageScore || 0,
                improvementRate: stats?.improvementRate || 0,
                
                // Son Oturum Puanları
                lastSessionScores: lastSessionScores,
                
                // Genel Yetenek Puanları (Tüm zamanların ortalaması)
                skills: {
                    pronunciation: stats?.pronunciationScore || 0,
                    fluency: stats?.fluencyScore || 0,
                    grammar: stats?.grammarScore || 0,
                    vocabulary: stats?.vocabularyScore || 0
                }
            }
        });
    } catch (error) {
        console.error("Dashboard Stats Error:", error);
        return res.status(500).json({ success: false });
    }
});

// 2. Kelime (Vocabulary) Verilerini Getir
app.get("/api/vocabulary", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false });

        const vocabRepo = AppDataSource.getRepository(UserVocabulary);
        
        // Kullanıcının kelimelerini çek
        const words = await vocabRepo.find({ where: { userId: userId as string } });

        // İstatistikleri Hesapla (Total, Mastered, Learning...)
        const total = words.length;
        const mastered = words.filter(w => w.status === "mastered").length;
        const learning = words.filter(w => w.status === "learning").length;
        const favorites = words.filter(w => w.isFavorite).length;

        return res.json({
            success: true,
            data: {
                stats: { total, mastered, learning, favorites },
                words: words // Kelime listesi
            }
        });
    } catch (error) {
        console.error("Vocab Error:", error);
        return res.status(500).json({ success: false });
    }
});

// ==========================================
// NOTIFICATION ROUTE'LARI
// ==========================================

// 1. KULLANICININ NOTIFICATION'LARINI GETİR
app.get("/api/notifications", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

        const notificationRepo = AppDataSource.getRepository(Notification);
        const notifications = await notificationRepo.find({
            where: { userId: userId as string },
            order: { createdAt: "DESC" },
            take: 50 // Son 50 notification
        });

        return res.json({
            success: true,
            data: notifications
        });
    } catch (error) {
        console.error("Get notifications error:", error);
        return res.status(500).json({ success: false, message: "Failed to fetch notifications." });
    }
});

// 2. NOTIFICATION'I OKUNDU İŞARETLE
app.post("/api/notifications/:id/read", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

        const { id } = req.params;
        const notificationRepo = AppDataSource.getRepository(Notification);
        
        const notification = await notificationRepo.findOne({
            where: { id, userId: userId as string }
        });

        if (!notification) {
            return res.status(404).json({ success: false, message: "Notification not found." });
        }

        notification.read = true;
        await notificationRepo.save(notification);

        return res.json({
            success: true,
            data: notification
        });
    } catch (error) {
        console.error("Mark notification as read error:", error);
        return res.status(500).json({ success: false, message: "Failed to mark notification as read." });
    }
});

// 3. TÜM NOTIFICATION'LARI OKUNDU İŞARETLE
app.post("/api/notifications/read-all", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

        const notificationRepo = AppDataSource.getRepository(Notification);
        await notificationRepo.update(
            { userId: userId as string, read: false },
            { read: true }
        );

        return res.json({
            success: true,
            message: "All notifications marked as read."
        });
    } catch (error) {
        console.error("Mark all as read error:", error);
        return res.status(500).json({ success: false, message: "Failed to mark all as read." });
    }
});

// 4. TÜM NOTIFICATION'LARI SİL
app.delete("/api/notifications", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

        const notificationRepo = AppDataSource.getRepository(Notification);
        await notificationRepo.delete({ userId: userId as string });

        return res.json({
            success: true,
            message: "All notifications deleted."
        });
    } catch (error) {
        console.error("Delete all notifications error:", error);
        return res.status(500).json({ success: false, message: "Failed to delete notifications." });
    }
});

        app.listen(5000, () => {
            console.log("🚀 Server http://localhost:5000 adresinde çalışıyor");
        });
    })
    .catch((error) => {
        console.error("❌ Veritabanı bağlantı hatası:", error);
    });