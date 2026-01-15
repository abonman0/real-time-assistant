import "reflect-metadata";
import dotenv from "dotenv";
import path from "path";
import express from "express";
import cors from "cors";
import multer from "multer";
import FormData from "form-data";
import bcrypt from "bcrypt"; // Şifreleme için
import { AppDataSource } from "./config/data-source";

// .env dosyasını yükle
dotenv.config({ path: path.resolve(__dirname, "../.env") });
import { User } from "./entities/User.entity";
import { Conversation } from "./entities/Conversation.entity";
import { Message } from "./entities/Message.entity";
// --- BURAYI EKLE ---
import { UserPerformance } from "./entities/UserPerformance.entity";
import { UserVocabulary, VocabularyStatus } from "./entities/UserVocabulary.entity";
import { Notification } from "./entities/Notification.entity";
import { UserSettings } from "./entities/UserSettings.entity";
// -------------------
// 2FA Email Service
import { generateVerificationCode, send2FAEmail, send2FAEnabledEmail, send2FADisabledEmail, sendEmailVerificationCode } from "./services/email.service";

const app = express();

// Middleware'ler
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
    origin: ["http://localhost:3000", "http://localhost:3001", "http://localhost:5173"], // Frontend adresleri
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
}));

// Multer configuration for file uploads
const upload = multer({ storage: multer.memoryStorage() });

// Health check endpoint
app.get("/api/health", (req, res) => {
    res.json({ 
        success: true, 
        message: "Server is running",
        timestamp: new Date().toISOString()
    });
});

// ==========================================
// AUTH ROUTE'LARI (api.ts ile uyumlu)
// ==========================================

// 1. KAYIT OL (SIGNUP)
app.post("/api/auth/signup", async (req, res) => {
    try {
        const { name, email, password, enable2FA } = req.body;

        console.log("📝 Signup request:", { name, email, enable2FA: enable2FA || false });

        // MySQL bağlantısını kontrol et
        if (!AppDataSource.isInitialized) {
            return res.status(503).json({ 
                success: false, 
                message: "Veritabanı bağlantısı yok. MySQL şifresini server/.env dosyasına ekleyin: DB_PASSWORD=şifreniz" 
            });
        }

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
        const perfRepo = AppDataSource.getRepository(UserPerformance);
        const conversationRepo = AppDataSource.getRepository(Conversation);
        
        // id'si string olduğu için direkt arıyoruz
        const user = await userRepository.findOneBy({ id: userId as string });

        if (!user) {
            return res.status(404).json({ success: false, message: "Kullanıcı bulunamadı." });
        }

        // Performance stats'ı al
        const stats = await perfRepo.findOneBy({ userId: userId as string });

        // Toplam oturum sayısı
        const totalSessions = await conversationRepo.count({
            where: { userId: userId as string }
        });

        // Toplam pratik süresi (saat cinsinden)
        const allConversations = await conversationRepo.find({
            where: { userId: userId as string }
        });
        
        let totalPracticeMinutes = 0;
        allConversations.forEach(conv => {
            if (conv.endedAt && conv.startedAt) {
                const duration = new Date(conv.endedAt).getTime() - new Date(conv.startedAt).getTime();
                totalPracticeMinutes += Math.round(duration / 60000);
            }
        });

        // Şifreyi çıkartıp gönderelim (Güvenlik)
        const { password, ...userData } = user;

        return res.json({
            success: true,
            data: {
                ...userData,
                // Ekstra bilgiler
                stats: {
                    totalSessions: totalSessions,
                    totalHours: Math.round((totalPracticeMinutes / 60) * 10) / 10, // Saat cinsinden, 1 ondalık
                    averageScore: stats?.averageScore || 0
                }
            }
        });

    } catch (error) {
        console.error("Profil hatası:", error);
        return res.status(500).json({ success: false, message: "Profil alınamadı." });
    }
});

// 3.2 PROFİL GÜNCELLE (UPDATE PROFILE)
app.put("/api/user/profile", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

        const { name, currentLevel, learningPurpose, phone, location, bio } = req.body;
        const userRepo = AppDataSource.getRepository(User);

        const user = await userRepo.findOneBy({ id: userId as string });
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        // Güncelle
        if (name !== undefined) user.name = name;
        if (currentLevel !== undefined) user.currentLevel = currentLevel;
        if (learningPurpose !== undefined) user.learningPurpose = learningPurpose;
        if (phone !== undefined) user.phone = phone;
        if (location !== undefined) user.location = location;
        if (bio !== undefined) user.bio = bio;
        if (req.body.avatarUrl !== undefined) user.avatarUrl = req.body.avatarUrl;

        await userRepo.save(user);

        // Şifreyi çıkartıp gönder
        const { password, ...userData } = user;

        return res.json({
            success: true,
            data: userData,
            message: "Profile updated successfully"
        });
    } catch (error) {
        console.error("Update profile error:", error);
        return res.status(500).json({ success: false, error: "Failed to update profile" });
    }
});

// 3.3 ACHIEVEMENTS GETİR
app.get("/api/user/achievements", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

        const userRepo = AppDataSource.getRepository(User);
        const conversationRepo = AppDataSource.getRepository(Conversation);
        const messageRepo = AppDataSource.getRepository(Message);

        const user = await userRepo.findOneBy({ id: userId as string });
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        // İstatistikleri hesapla
        const totalSessions = await conversationRepo.count({
            where: { userId: userId as string }
        });

        // Toplam pratik süresi (saat)
        const allConversations = await conversationRepo.find({
            where: { userId: userId as string }
        });
        
        let totalPracticeMinutes = 0;
        allConversations.forEach(conv => {
            if (conv.endedAt && conv.startedAt) {
                const duration = new Date(conv.endedAt).getTime() - new Date(conv.startedAt).getTime();
                totalPracticeMinutes += Math.round(duration / 60000);
            }
        });
        const totalHours = totalPracticeMinutes / 60;

        // Perfect score kontrolü (100 puan alınan oturumlar)
        let perfectScores = 0;
        for (const conv of allConversations) {
            const messages = await messageRepo.find({
                where: { conversationId: conv.id, role: "user" }
            });
            const hasPerfectScore = messages.some(m => 
                m.pronunciationScore === 100 && 
                m.fluencyScore === 100 && 
                m.grammarScore === 100
            );
            if (hasPerfectScore) perfectScores++;
        }

        // Achievements hesapla
        const achievements = [
            {
                id: 1,
                name: "7 Day Streak",
                icon: "🔥",
                unlocked: user.currentStreak >= 7
            },
            {
                id: 2,
                name: "50 Sessions",
                icon: "🎯",
                unlocked: totalSessions >= 50
            },
            {
                id: 3,
                name: "Perfect Score",
                icon: "⭐",
                unlocked: perfectScores > 0
            },
            {
                id: 4,
                name: "100 Hours",
                icon: "⏱️",
                unlocked: totalHours >= 100
            },
            {
                id: 5,
                name: "Master Speaker",
                icon: "🏆",
                unlocked: user.currentLevel === "C2"
            },
            {
                id: 6,
                name: "30 Day Streak",
                icon: "🎊",
                unlocked: user.longestStreak >= 30
            }
        ];

        return res.json({
            success: true,
            data: achievements
        });
    } catch (error) {
        console.error("Achievements error:", error);
        return res.status(500).json({ success: false, error: "Failed to fetch achievements" });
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
    })
    .catch((dbError) => {
        console.warn("⚠️ Veritabanı bağlantısı başarısız, bazı özellikler çalışmayabilir:", dbError.message);
        console.log("💡 MySQL şifresini server/.env dosyasına ekleyin: DB_PASSWORD=şifreniz");
    })
    .finally(() => {
        // Veritabanı bağlantısı olsun ya da olmasın, server'ı başlat
        // ==========================================
// KONUŞMA (CONVERSATION) ROUTE'LARI
// ==========================================

// Helper function: Get initial greeting based on mode and level
function getInitialGreeting(mode: string, level: string): string {
    const modeLower = (mode || "daily").toLowerCase();
    const levelUpper = (level || "B1").toUpperCase();
    
    const greetings: Record<string, Record<string, string>> = {
        daily: {
            A1: "Hello! How are you today? I'm here to help you practice English. What did you do today?",
            A2: "Hi there! How's your day going? I'd love to chat with you in English. Tell me about something interesting that happened to you recently.",
            B1: "Hello! Nice to meet you. I'm here to help you practice English conversation. What would you like to talk about today? Maybe your hobbies, work, or recent experiences?",
            B2: "Hi! Great to connect with you. I'm excited to have a conversation in English. What's on your mind today? Feel free to share your thoughts, experiences, or anything you'd like to discuss.",
            C1: "Hello! I'm delighted to have this opportunity to practice English with you. What topic would you like to explore today? Whether it's current events, personal interests, or deeper discussions, I'm here to engage.",
            C2: "Greetings! I'm looking forward to our conversation. What would you like to discuss? I'm open to any topic—from nuanced perspectives on current affairs to philosophical discussions or anything that interests you.",
        },
        interview: {
            A1: "Hello! Welcome to your job interview practice. I will ask you simple questions. Tell me about yourself.",
            A2: "Good morning! Thank you for coming. Let's practice a job interview. Can you tell me a little about yourself and your experience?",
            B1: "Hello! Welcome to your interview practice session. I'll be asking you some questions similar to a real job interview. To start, could you please introduce yourself and tell me about your background?",
            B2: "Good day! Thank you for taking the time to practice with me today. I'll be conducting a mock job interview to help you prepare. Let's begin: Could you walk me through your professional background and what brings you here today?",
            C1: "Good morning! I appreciate you joining me for this interview practice session. I'd like to understand your professional journey and what motivates you. Could you start by giving me an overview of your career path and key achievements?",
            C2: "Good day! I'm pleased to have this opportunity to discuss your professional profile. Let's begin with a comprehensive overview: Could you elaborate on your career trajectory, highlighting significant milestones and what drives your professional aspirations?",
        },
        academic: {
            A1: "Hello! Welcome to academic English practice. Today we will talk about simple topics. What subject do you study?",
            A2: "Hello! I'm here to help you practice academic English. Let's discuss your studies. What is your field of study?",
            B1: "Hello! Welcome to our academic English practice session. I'm here to help you improve your academic communication skills. What field of study are you pursuing, and what specific topic would you like to discuss today?",
            B2: "Greetings! I'm delighted to assist you with academic English practice. Let's engage in a scholarly discussion. Could you tell me about your research interests or the academic field you're working in? What particular aspect would you like to explore?",
            C1: "Good day! I'm pleased to facilitate this academic English practice session. Let's engage in a substantive discussion. I'd be interested to hear about your research focus, academic background, or any particular scholarly topic you'd like to explore in depth.",
            C2: "Greetings! I'm honored to engage in this academic discourse with you. Let's delve into a sophisticated academic discussion. I'd appreciate if you could share your research domain, current scholarly interests, or any complex academic concepts you'd like to examine and discuss.",
        },
    };
    
    const modeGreetings = greetings[modeLower] || greetings.daily;
    const greeting = modeGreetings[levelUpper] || modeGreetings.B1 || "Hello! How can I help you practice English today?";
    
    return greeting;
}

// 1. YENİ SOHBET BAŞLAT
app.post("/api/conversation/start", async (req, res) => {
    try {
        const userIdRaw = req.headers["x-user-id"];
        const userId = Array.isArray(userIdRaw) ? userIdRaw[0] : userIdRaw;
        const { mode, level } = req.body;

        if (!userId) return res.status(401).json({ success: false, message: "Yetkisiz işlem" });

        const conversationRepo = AppDataSource.getRepository(Conversation);
        const messageRepo = AppDataSource.getRepository(Message);
        
        // Get user level from database if not provided
        let userLevel = level || "B1";
        if (!level && userId) {
            try {
                const userRepo = AppDataSource.getRepository(User);
                const user = await userRepo.findOneBy({ id: userId as string });
                if (user && user.currentLevel) {
                    userLevel = user.currentLevel;
                }
            } catch (err) {
                console.log("⚠️ Could not fetch user level, using default B1");
            }
        }
        
        const newSession = conversationRepo.create({
            userId: userId as string,
            mode: mode || "daily",
            level: userLevel,
            status: "active"
        });

        await conversationRepo.save(newSession);

        // Generate mode and level-specific initial greeting (hardcoded, no AI service call)
        const initialMessage = getInitialGreeting(mode || "daily", userLevel);
        console.log(`✅ Başlangıç mesajı oluşturuldu (${mode || "daily"}, ${userLevel}):`, initialMessage.substring(0, 50) + "...");
        
        // Save initial AI message to database
        const aiMsg = messageRepo.create({
            conversationId: newSession.id,
            role: "ai",
            content: initialMessage
        });
        await messageRepo.save(aiMsg);

        // Add initial message to AI service session history (so AI knows it sent this message)
        try {
            const AI_API_BASE_URL = process.env.AI_API_URL || "http://127.0.0.1:7000/api";
            // Silently add to AI session history (don't wait for response, fire and forget)
            fetch(`${AI_API_BASE_URL}/chat/start`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    user_id: userId,
                    session_id: newSession.id,
                    mode: mode || "daily",
                    level: userLevel
                })
            }).catch(() => {
                // Ignore errors - this is just to sync session history
            });
        } catch (err) {
            // Ignore - session history sync is optional
        }

        return res.json({
            success: true,
            data: { 
                sessionId: newSession.id,
                initialMessage: initialMessage
            }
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
        const userId = req.headers["x-user-id"];
        
        const messageRepo = AppDataSource.getRepository(Message);

        // 1. Kullanıcının mesajını kaydet
        const userMsg = messageRepo.create({
            conversationId: sessionId,
            role: "user",
            content: message
        });
        await messageRepo.save(userMsg);

        let replyText = "";
        let analysis: any = undefined;

        try {
            const AI_API_BASE_URL = process.env.AI_API_URL || "http://127.0.0.1:8000/api";
            
            // Get user level from database
            let userLevel = "B1"; // Default fallback
            const userIdStr = Array.isArray(userId) ? userId[0] : userId;
            if (userIdStr && userIdStr !== "demo") {
                try {
                    const userRepo = AppDataSource.getRepository(User);
                    const user = await userRepo.findOneBy({ id: userIdStr });
                    if (user && user.currentLevel) {
                        userLevel = user.currentLevel;
                    }
                } catch (err) {
                    console.log("⚠️ Could not fetch user level, using default B1");
                }
            }
            
            console.log("🤖 AI servisine mesaj gönderiliyor:", {
                url: `${AI_API_BASE_URL}/chat/message`,
                userId: userId || "demo",
                sessionId: sessionId,
                level: userLevel,
                message: message.substring(0, 50) + "..."
            });

            // Timeout: 35 saniye (AI servisi 30 saniye timeout kullanıyor)
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 35000);

            const aiRes = await fetch(`${AI_API_BASE_URL}/chat/message`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    user_id: userId || "demo",
                    session_id: sessionId,
                    message: message,
                    level: userLevel
                }),
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            console.log("📡 AI servisi yanıt durumu:", aiRes.status, aiRes.statusText);

            const aiData: any = await aiRes.json().catch((err) => {
                console.error("❌ AI servisi JSON parse hatası:", err);
                return {};
            });

            if (!aiRes.ok) {
                console.error("❌ AI servisi hata:", aiData);
                throw new Error(aiData.detail || aiData.error || `AI HTTP error ${aiRes.status}`);
            }

            console.log("✅ AI servisi yanıtı alındı:", {
                reply: aiData.reply?.substring(0, 50) + "...",
                hasFeedback: !!aiData.quick_feedback
            });

            replyText = aiData.reply || "";
            analysis = aiData.quick_feedback ? {
                feedback: aiData.quick_feedback,
                scores: {
                    grammar: aiData.quick_grammar_score
                }
            } : undefined;
        } catch (aiError: any) {
            console.error("❌ AI service error:", aiError.message || aiError);
            if (aiError.name === 'AbortError') {
                console.error("❌ AI servisi timeout (35 saniye aşıldı)");
                replyText = "Üzgünüm, yanıt çok uzun sürdü. Lütfen tekrar deneyin.";
            } else {
                console.error("❌ AI service error stack:", aiError.stack);
                replyText = `Söylediğini duydum: "${message}".`;
            }
        }

        const aiMsg = messageRepo.create({
            conversationId: sessionId,
            role: "ai",
            content: replyText,
            grammarScore: analysis?.scores?.grammar,
            feedback: analysis?.feedback
        });
        await messageRepo.save(aiMsg);

        return res.json({
            success: true,
            data: {
                reply: replyText,
                analysis
            }
        });

    } catch (error) {
        console.error("Message error:", error);
        return res.status(500).json({ success: false, message: "Mesaj gönderilemedi" });
    }
});

// 3. SES DOSYASINI TRANSCRIBE ET (AI servisine yönlendir)
app.post("/api/conversation/transcribe", upload.single("audio"), async (req, res) => {
    try {
        const userIdRaw = req.headers["x-user-id"] || "demo";
        const userId = Array.isArray(userIdRaw) ? userIdRaw[0] : userIdRaw;
        const AI_API_BASE_URL = process.env.AI_API_URL || "http://127.0.0.1:8000/api";
        
        if (!req.file) {
            return res.status(400).json({ success: false, error: "Audio file is required" });
        }

        // Get user level from database
        let userLevel = "B1"; // Default fallback
        if (userId && userId !== "demo") {
            try {
                const userRepo = AppDataSource.getRepository(User);
                const user = await userRepo.findOneBy({ id: userId as string });
                if (user && user.currentLevel) {
                    userLevel = user.currentLevel;
                }
            } catch (err) {
                console.log("⚠️ Could not fetch user level for voice, using default B1");
            }
        }

        // FormData oluştur ve AI servisine gönder
        const formData = new FormData();
        formData.append("file", req.file.buffer, {
            filename: req.file.originalname || "audio.webm",
            contentType: req.file.mimetype || "audio/webm"
        });
        formData.append("user_id", userId);
        formData.append("skip_align", "1");
        formData.append("score_mode", "1");
        formData.append("feedback_mode", "1");
        formData.append("client_transcript", req.body.client_transcript || "");
        formData.append("level", userLevel);
        // English-only voice chat with accent
        formData.append("language", "en");
        formData.append("accent", req.body.accent || "us");

        // AI servisine yönlendir
        const aiRes = await fetch(`${AI_API_BASE_URL}/realtime/voice`, {
            method: "POST",
            body: formData as any,
            headers: formData.getHeaders()
        });

        const aiData: any = await aiRes.json().catch(() => ({}));

        if (!aiRes.ok) {
            return res.status(aiRes.status).json({ 
                success: false, 
                error: aiData.detail || aiData.error || "Transcription failed" 
            });
        }

        return res.json({
            success: true,
            data: {
                text: aiData.transcript || "",
                ai_reply: aiData.ai_reply || "",
                analysis: aiData.pronunciation_scores ? {
                    pronunciation: aiData.pronunciation_scores.overall_score || 0,
                    feedback: aiData.quick_feedback || ""
                } : undefined
            }
        });

    } catch (error) {
        console.error("Transcription error:", error);
        return res.status(500).json({ success: false, error: "Transcription failed" });
    }
});

// 4. VOICE AI ENDPOINT (AI servisine yönlendir)
app.post("/api/conversation/voice", upload.single("file"), async (req, res) => {
    try {
        const userIdRaw = req.headers["x-user-id"] || req.body.user_id || "demo";
        const userId = Array.isArray(userIdRaw) ? userIdRaw[0] : userIdRaw;
        const AI_API_BASE_URL = process.env.AI_API_URL || "http://127.0.0.1:8000/api";
        
        if (!req.file) {
            return res.status(400).json({ success: false, error: "Audio file is required" });
        }

        // Get user level from database
        let userLevel = "B1"; // Default fallback
        if (userId && userId !== "demo") {
            try {
                const userRepo = AppDataSource.getRepository(User);
                const user = await userRepo.findOneBy({ id: userId as string });
                if (user && user.currentLevel) {
                    userLevel = user.currentLevel;
                }
            } catch (err) {
                console.log("⚠️ Could not fetch user level for voice, using default B1");
            }
        }

        // FormData oluştur ve AI servisine gönder
        const formData = new FormData();
        formData.append("file", req.file.buffer, {
            filename: req.file.originalname || "audio.webm",
            contentType: req.file.mimetype || "audio/webm"
        });
        formData.append("user_id", userId);
        formData.append("skip_align", req.body.skip_align || "1");
        formData.append("score_mode", req.body.score_mode || "1");
        formData.append("feedback_mode", req.body.feedback_mode || "1");
        formData.append("client_transcript", req.body.client_transcript || "");
        formData.append("level", userLevel);
        // English-only voice chat with accent
        formData.append("language", "en");
        formData.append("accent", req.body.accent || "us");

        // AI servisine yönlendir
        const aiRes = await fetch(`${AI_API_BASE_URL}/realtime/voice`, {
            method: "POST",
            body: formData as any,
            headers: formData.getHeaders()
        });

        const aiData: any = await aiRes.json().catch(() => ({}));

        if (!aiRes.ok) {
            return res.status(aiRes.status).json({ 
                success: false, 
                error: aiData.detail || aiData.error || "Voice processing failed" 
            });
        }

        return res.json({
            success: true,
            data: {
                transcript: aiData.transcript || "",
                ai_reply: aiData.ai_reply || "",
                corrected_user: aiData.corrected_user || "",
                quick_feedback: aiData.quick_feedback || "",
                quick_grammar_score: aiData.quick_grammar_score || 0,
                pronunciation_scores: aiData.pronunciation_scores || {},
                tts_audio: aiData.tts_audio || "",
                tts_segments: aiData.tts_segments || []
            }
        });

    } catch (error) {
        console.error("Voice processing error:", error);
        return res.status(500).json({ success: false, error: "Voice processing failed" });
    }
});

// 5. GEÇMİŞ MESAJLARI GETİR
app.get("/api/conversation/history/:sessionId", async (req, res) => {
    try {
        const { sessionId } = req.params;
        const messageRepo = AppDataSource.getRepository(Message);

        const messages = await messageRepo.find({
            where: { conversationId: sessionId },
            order: { createdAt: "ASC" } // Eskiden yeniye sırala
        });

        const formattedMessages = messages.map(msg => ({
            id: msg.id,
            type: msg.role,
            text: msg.content,
            timestamp: msg.createdAt,
            scores: {
                grammar: msg.grammarScore,
                fluency: msg.fluencyScore,
                pronunciation: msg.pronunciationScore
            },
            feedback: msg.feedback
        }));

        return res.json({
            success: true,
            data: { messages: formattedMessages }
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
            mode: conv.mode,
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
                firstName: user.name ? user.name.split(" ")[0] : "User",
                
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
        const words = await vocabRepo.find({ 
            where: { userId: userId as string },
            order: { createdAt: "DESC" }
        });

        return res.json({
            success: true,
            data: words
        });
    } catch (error) {
        console.error("Vocab Error:", error);
        return res.status(500).json({ success: false, error: "Failed to fetch vocabulary" });
    }
});

// 3. Yeni Kelime Ekle
app.post("/api/vocabulary", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, error: "Unauthorized" });

        const { english, turkish, pronunciation, definition, example_sentence, category, difficulty } = req.body;

        if (!english || !turkish) {
            return res.status(400).json({ success: false, error: "English word and Turkish translation are required" });
        }

        const vocabRepo = AppDataSource.getRepository(UserVocabulary);

        // Aynı kelime zaten var mı kontrol et
        const existingWord = await vocabRepo.findOne({
            where: { 
                userId: userId as string,
                word: english.toLowerCase()
            }
        });

        if (existingWord) {
            return res.status(400).json({ success: false, error: "This word is already in your vocabulary" });
        }

        // Yeni kelime oluştur
        const newWord = new UserVocabulary();
        newWord.userId = userId as string;
        newWord.word = english;
        newWord.translation = turkish || "";
        newWord.pronunciation = pronunciation || "";
        newWord.definition = definition || "";
        newWord.example = example_sentence || "";
        newWord.category = category || "General";
        newWord.difficulty = (difficulty || "B1") as "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
        newWord.status = VocabularyStatus.NEW;
        newWord.isFavorite = false;

        await vocabRepo.save(newWord);

        return res.status(201).json({
            success: true,
            data: newWord,
            message: "Word added successfully"
        });
    } catch (error) {
        console.error("Add word error:", error);
        return res.status(500).json({ success: false, error: "Failed to add word" });
    }
});

// 4. Kelime Güncelle
app.put("/api/vocabulary/:id", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, error: "Unauthorized" });

        const { id } = req.params;
        const vocabRepo = AppDataSource.getRepository(UserVocabulary);

        const word = await vocabRepo.findOne({
            where: { id: parseInt(id), userId: userId as string }
        });

        if (!word) {
            return res.status(404).json({ success: false, error: "Word not found" });
        }

        // Güncellenecek alanları kontrol et ve güncelle
        if (req.body.english !== undefined) word.word = req.body.english;
        if (req.body.turkish !== undefined) word.translation = req.body.turkish;
        if (req.body.pronunciation !== undefined) word.pronunciation = req.body.pronunciation;
        if (req.body.definition !== undefined) word.definition = req.body.definition;
        if (req.body.example_sentence !== undefined) word.example = req.body.example_sentence;
        if (req.body.category !== undefined) word.category = req.body.category;
        if (req.body.difficulty !== undefined) word.difficulty = req.body.difficulty;
        if (req.body.status !== undefined) word.status = req.body.status;
        if (req.body.is_favorite !== undefined) word.isFavorite = req.body.is_favorite;

        await vocabRepo.save(word);

        return res.json({
            success: true,
            data: word,
            message: "Word updated successfully"
        });
    } catch (error) {
        console.error("Update word error:", error);
        return res.status(500).json({ success: false, error: "Failed to update word" });
    }
});

// 5. Kelime Sil
app.delete("/api/vocabulary/:id", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, error: "Unauthorized" });

        const { id } = req.params;
        const vocabRepo = AppDataSource.getRepository(UserVocabulary);

        const word = await vocabRepo.findOne({
            where: { id: parseInt(id), userId: userId as string }
        });

        if (!word) {
            return res.status(404).json({ success: false, error: "Word not found" });
        }

        await vocabRepo.remove(word);

        return res.json({
            success: true,
            message: "Word deleted successfully"
        });
    } catch (error) {
        console.error("Delete word error:", error);
        return res.status(500).json({ success: false, error: "Failed to delete word" });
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

// ==========================================
// PERFORMANCE REPORTS ROUTE'LARI
// ==========================================

// 1. PERFORMANCE HISTORY GETİR (Week, Month, Year)
app.get("/api/reports/performance", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

        const { period } = req.query; // "week", "month", "year"
        const periodType = (period as string) || "week";

        const conversationRepo = AppDataSource.getRepository(Conversation);
        const messageRepo = AppDataSource.getRepository(Message);

        // Tarih aralığını belirle
        const now = new Date();
        let startDate = new Date();
        
        if (periodType === "week") {
            startDate.setDate(now.getDate() - 7);
        } else if (periodType === "month") {
            startDate.setMonth(now.getMonth() - 1);
        } else if (periodType === "year") {
            startDate.setFullYear(now.getFullYear() - 1);
        }

        // Tamamlanmış konuşmaları getir
        const conversations = await conversationRepo.find({
            where: {
                userId: userId as string,
                status: "completed"
            },
            order: { startedAt: "DESC" }
        });

        // Tarih aralığındaki konuşmaları filtrele
        const filteredConversations = conversations.filter(conv => {
            const convDate = new Date(conv.startedAt);
            return convDate >= startDate && convDate <= now;
        });

        // Her konuşma için mesajları ve puanları al
        const performanceHistory = await Promise.all(
            filteredConversations.map(async (conv) => {
                const messages = await messageRepo.find({
                    where: { conversationId: conv.id },
                    order: { createdAt: "ASC" }
                });

                // Kullanıcı mesajlarından puanları topla
                const userMessages = messages.filter(m => m.role === "user");
                let totalPronunciation = 0;
                let totalFluency = 0;
                let totalGrammar = 0;
                let scoredMessages = 0;

                userMessages.forEach(msg => {
                    if (msg.pronunciationScore && msg.fluencyScore && msg.grammarScore) {
                        totalPronunciation += msg.pronunciationScore;
                        totalFluency += msg.fluencyScore;
                        totalGrammar += msg.grammarScore;
                        scoredMessages++;
                    }
                });

                // Ortalama puanları hesapla
                const avgPronunciation = scoredMessages > 0 ? Math.round(totalPronunciation / scoredMessages) : 0;
                const avgFluency = scoredMessages > 0 ? Math.round(totalFluency / scoredMessages) : 0;
                const avgGrammar = scoredMessages > 0 ? Math.round(totalGrammar / scoredMessages) : 0;
                const overallScore = scoredMessages > 0 
                    ? Math.round((avgPronunciation + avgFluency + avgGrammar) / 3)
                    : 0;

                // Süreyi hesapla (dakika cinsinden)
                const duration = conv.endedAt && conv.startedAt
                    ? Math.round((new Date(conv.endedAt).getTime() - new Date(conv.startedAt).getTime()) / 60000)
                    : 0;

                return {
                    id: conv.id,
                    date: conv.startedAt.toISOString().split("T")[0],
                    timestamp: new Date(conv.startedAt).getTime(),
                    mode: conv.mode || "Daily Conversation",
                    duration: duration,
                    overallScore: overallScore,
                    pronunciation: avgPronunciation,
                    fluency: avgFluency,
                    grammar: avgGrammar,
                    vocabulary: 0 // Vocabulary score şu an mesajlarda yok, eklenebilir
                };
            })
        );

        return res.json({
            success: true,
            data: performanceHistory
        });
    } catch (error) {
        console.error("Performance history error:", error);
        return res.status(500).json({ success: false, error: "Failed to fetch performance history" });
    }
});

// 2. PERFORMANCE STATS GETİR (Özet istatistikler)
app.get("/api/reports/stats", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

        const { period } = req.query;
        const periodType = (period as string) || "week";

        const conversationRepo = AppDataSource.getRepository(Conversation);
        const messageRepo = AppDataSource.getRepository(Message);
        const perfRepo = AppDataSource.getRepository(UserPerformance);

        // Tarih aralığını belirle
        const now = new Date();
        let startDate = new Date();
        
        if (periodType === "week") {
            startDate.setDate(now.getDate() - 7);
        } else if (periodType === "month") {
            startDate.setMonth(now.getMonth() - 1);
        } else if (periodType === "year") {
            startDate.setFullYear(now.getFullYear() - 1);
        }

        // Konuşmaları getir
        const conversations = await conversationRepo.find({
            where: {
                userId: userId as string,
                status: "completed"
            }
        });

        const filteredConversations = conversations.filter(conv => {
            const convDate = new Date(conv.startedAt);
            return convDate >= startDate && convDate <= now;
        });

        // Tüm mesajlardan puanları topla
        let totalPronunciation = 0;
        let totalFluency = 0;
        let totalGrammar = 0;
        let totalVocabulary = 0;
        let scoredCount = 0;
        let totalDuration = 0;

        for (const conv of filteredConversations) {
            const messages = await messageRepo.find({
                where: { conversationId: conv.id }
            });

            const userMessages = messages.filter(m => m.role === "user");
            userMessages.forEach(msg => {
                if (msg.pronunciationScore && msg.fluencyScore && msg.grammarScore) {
                    totalPronunciation += msg.pronunciationScore;
                    totalFluency += msg.fluencyScore;
                    totalGrammar += msg.grammarScore;
                    scoredCount++;
                }
            });

            if (conv.endedAt && conv.startedAt) {
                totalDuration += Math.round((new Date(conv.endedAt).getTime() - new Date(conv.startedAt).getTime()) / 60000);
            }
        }

        // Ortalamaları hesapla
        const avgPronunciation = scoredCount > 0 ? Math.round(totalPronunciation / scoredCount) : 0;
        const avgFluency = scoredCount > 0 ? Math.round(totalFluency / scoredCount) : 0;
        const avgGrammar = scoredCount > 0 ? Math.round(totalGrammar / scoredCount) : 0;
        const avgVocabulary = scoredCount > 0 ? Math.round(totalVocabulary / scoredCount) : 0;
        const averageScore = scoredCount > 0 
            ? Math.round((avgPronunciation + avgFluency + avgGrammar) / 3)
            : 0;

        // Önceki dönemle karşılaştır (improvement rate)
        const prevStartDate = new Date(startDate);
        const periodLength = now.getTime() - startDate.getTime();
        prevStartDate.setTime(startDate.getTime() - periodLength);

        const prevConversations = conversations.filter(conv => {
            const convDate = new Date(conv.startedAt);
            return convDate >= prevStartDate && convDate < startDate;
        });

        let prevTotalScore = 0;
        let prevScoredCount = 0;

        for (const conv of prevConversations) {
            const messages = await messageRepo.find({
                where: { conversationId: conv.id }
            });
            const userMessages = messages.filter(m => m.role === "user");
            userMessages.forEach(msg => {
                if (msg.pronunciationScore && msg.fluencyScore && msg.grammarScore) {
                    prevTotalScore += (msg.pronunciationScore + msg.fluencyScore + msg.grammarScore) / 3;
                    prevScoredCount++;
                }
            });
        }

        const prevAverageScore = prevScoredCount > 0 ? prevTotalScore / prevScoredCount : 0;
        const improvementRate = prevAverageScore > 0 
            ? Math.round(((averageScore - prevAverageScore) / prevAverageScore) * 100)
            : 0;

        return res.json({
            success: true,
            data: {
                practiceTime: Math.round(totalDuration / 60), // Saat cinsinden
                sessionsCompleted: filteredConversations.length,
                averageScore: averageScore,
                improvementRate: improvementRate,
                skills: {
                    pronunciation: avgPronunciation,
                    fluency: avgFluency,
                    grammar: avgGrammar,
                    vocabulary: avgVocabulary
                }
            }
        });
    } catch (error) {
        console.error("Performance stats error:", error);
        return res.status(500).json({ success: false, error: "Failed to fetch performance stats" });
    }
});

        app.listen(5000, () => {
            console.log("🚀 Server http://localhost:5000 adresinde çalışıyor");
            console.log("📍 API URL: http://localhost:5000/api");
            console.log("🏥 Health check: http://localhost:5000/api/health");
        });
    });