import "reflect-metadata";
import express from "express";
import cors from "cors";
import bcrypt from "bcrypt"; // Şifreleme için
import * as crypto from "crypto";
import { AppDataSource } from "./config/data-source";
import { User } from "./entities/User.entity";
import { Conversation } from "./entities/Conversation.entity";
import { Message } from "./entities/Message.entity";
// --- BURAYI EKLE ---
import { UserPerformance } from "./entities/UserPerformance.entity";
import { UserVocabulary, VocabularyStatus } from "./entities/UserVocabulary.entity";
import { Notification } from "./entities/Notification.entity";
import { UserSettings } from "./entities/UserSettings.entity";
import { SpeakingTestAttempt } from "./entities/SpeakingTestAttempt.entity";
// -------------------
// 2FA Email Service
import { generateVerificationCode, send2FAEmail, send2FAEnabledEmail, send2FADisabledEmail, sendEmailVerificationCode, sendPasswordResetEmail } from "./services/email.service";

const app = express();

// Middleware'ler
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(cors({
    origin: ["http://localhost:3000", "http://localhost:3001", "http://localhost:5173"], // Frontend adresleri
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
}));

// Health check endpoint
app.get("/api/health", (req, res) => {
    res.json({ 
        success: true, 
        message: "Server is running",
        timestamp: new Date().toISOString()
    });
});

app.get("/api/speaking-test/history", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Yetkisiz" });

        const uid = Array.isArray(userId) ? userId[0] : String(userId);
        const attemptRepo = AppDataSource.getRepository(SpeakingTestAttempt);

        const attempts = await attemptRepo
            .createQueryBuilder("a")
            .select([
                "a.id",
                "a.userId",
                "a.level",
                "a.purpose",
                "a.correctCount",
                "a.incorrectCount",
                "a.createdAt",
            ])
            .where("a.userId = :userId", { userId: uid })
            .orderBy("a.createdAt", "DESC")
            .getMany();

        return res.json({
            success: true,
            data: attempts
        });
    } catch (error) {
        console.error("Speaking test history error:", error);
        return res.status(500).json({ success: false, message: "Failed to fetch history" });
    }
});

 app.delete("/api/conversation/:id", async (req, res) => {
     try {
         const userId = req.headers["x-user-id"];
         if (!userId) return res.status(401).json({ success: false, message: "Yetkisiz" });

         const uid = Array.isArray(userId) ? userId[0] : String(userId);
         const { id } = req.params;

         const conversationRepo = AppDataSource.getRepository(Conversation);
         const messageRepo = AppDataSource.getRepository(Message);

         const conv = await conversationRepo.findOne({ where: { id, userId: uid } as any });
         if (!conv) return res.status(404).json({ success: false, message: "Not found" });

         await messageRepo.delete({ conversationId: id } as any);
         await conversationRepo.remove(conv);

         return res.json({ success: true });
     } catch (error) {
         console.error("Conversation delete error:", error);
         return res.status(500).json({ success: false, message: "Failed to delete conversation" });
     }
 });

 app.put("/api/conversation/:id/title", async (req, res) => {
     try {
         const userId = req.headers["x-user-id"];
         if (!userId) return res.status(401).json({ success: false, message: "Yetkisiz" });

         const uid = Array.isArray(userId) ? userId[0] : String(userId);
         const { id } = req.params;
         const { title } = req.body || {};

         const nextTitle = typeof title === "string" ? title.trim() : "";
         if (!nextTitle) {
             return res.status(400).json({ success: false, message: "Invalid title" });
         }

         const conversationRepo = AppDataSource.getRepository(Conversation);
         const conv = await conversationRepo.findOne({ where: { id, userId: uid } as any });
         if (!conv) return res.status(404).json({ success: false, message: "Not found" });

         (conv as any).title = nextTitle;
         const saved = await conversationRepo.save(conv);

         return res.json({ success: true, data: { id: saved.id, title: (saved as any).title } });
     } catch (error) {
         console.error("Conversation title update error:", error);
         return res.status(500).json({ success: false, message: "Failed to update title" });
     }
 });

app.get("/api/speaking-test/history/:id", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Yetkisiz" });

        const uid = Array.isArray(userId) ? userId[0] : String(userId);
        const { id } = req.params;

        const attemptRepo = AppDataSource.getRepository(SpeakingTestAttempt);
        const attempt = await attemptRepo.findOne({ where: { id, userId: uid } });
        if (!attempt) return res.status(404).json({ success: false, message: "Not found" });

        let evaluation: any = null;
        if (typeof attempt.evaluation === "string" && attempt.evaluation.trim()) {
            try {
                evaluation = JSON.parse(attempt.evaluation);
            } catch {
                evaluation = null;
            }
        }

        return res.json({
            success: true,
            data: {
                id: attempt.id,
                userId: attempt.userId,
                level: attempt.level,
                purpose: attempt.purpose,
                correctCount: attempt.correctCount,
                incorrectCount: attempt.incorrectCount,
                createdAt: attempt.createdAt,
                evaluation,
            }
        });
    } catch (error) {
        console.error("Speaking test history detail error:", error);
        return res.status(500).json({ success: false, message: "Failed to fetch history detail" });
    }
});

app.post("/api/speaking-test/history", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Yetkisiz" });

        const uid = Array.isArray(userId) ? userId[0] : String(userId);
        
        // Check if user is guest - guests cannot save quiz history
        const userRepo = AppDataSource.getRepository(User);
        const user = await userRepo.findOneBy({ id: uid });
        if (user?.isGuest) {
            // Return success but don't save to database
            return res.status(201).json({
                success: true,
                data: {
                    id: "guest-temp",
                    userId: uid,
                    level: req.body.level || "B1",
                    purpose: req.body.purpose || "general",
                    correctCount: req.body.evaluation?.summary?.correctCount || 0,
                    incorrectCount: req.body.evaluation?.summary?.incorrectCount || 0,
                    createdAt: new Date(),
                },
                message: "Guest mode: Results not saved"
            });
        }

        const { level, purpose, evaluation } = req.body || {};

        if (!evaluation || typeof evaluation !== "object") {
            return res.status(400).json({ success: false, message: "Invalid evaluation" });
        }

        const correctCount = typeof evaluation?.summary?.correctCount === "number" ? evaluation.summary.correctCount : 0;
        const incorrectCount = typeof evaluation?.summary?.incorrectCount === "number" ? evaluation.summary.incorrectCount : 0;

        const attemptRepo = AppDataSource.getRepository(SpeakingTestAttempt);
        const attempt = attemptRepo.create({
            userId: uid,
            level: typeof level === "string" ? level : "B1",
            purpose: typeof purpose === "string" ? purpose : "general",
            correctCount,
            incorrectCount,
            evaluation: JSON.stringify(evaluation)
        });

        const saved = await attemptRepo.save(attempt);

        return res.status(201).json({
            success: true,
            data: {
                id: saved.id,
                userId: saved.userId,
                level: saved.level,
                purpose: saved.purpose,
                correctCount: saved.correctCount,
                incorrectCount: saved.incorrectCount,
                createdAt: saved.createdAt,
            }
        });
    } catch (error) {
        console.error("Speaking test history save error:", error);
        return res.status(500).json({ success: false, message: "Failed to save history" });
    }
});

 app.delete("/api/speaking-test/history/:id", async (req, res) => {
     try {
         const userId = req.headers["x-user-id"];
         if (!userId) return res.status(401).json({ success: false, message: "Yetkisiz" });

         const uid = Array.isArray(userId) ? userId[0] : String(userId);
         const { id } = req.params;

         const attemptRepo = AppDataSource.getRepository(SpeakingTestAttempt);
         const attempt = await attemptRepo.findOne({ where: { id, userId: uid } });
         if (!attempt) return res.status(404).json({ success: false, message: "Not found" });

         await attemptRepo.remove(attempt);
         return res.json({ success: true });
     } catch (error) {
         console.error("Speaking test history delete error:", error);
         return res.status(500).json({ success: false, message: "Failed to delete history" });
     }
 });

 app.get("/api/reports/ai-feedback", async (req, res) => {
     try {
         const userId = req.headers["x-user-id"];
         if (!userId) return res.status(401).json({ success: false, message: "Yetkisiz" });

         const uid = Array.isArray(userId) ? userId[0] : String(userId);
         
         // Check if user is guest - guests cannot export reports
         const userRepo = AppDataSource.getRepository(User);
         const user = await userRepo.findOne({ where: { id: uid } as any });
         if (user?.isGuest) {
             return res.status(403).json({ 
                 success: false, 
                 message: "Guest users cannot export reports. Please create an account to access this feature." 
             });
         }

         const periodRaw = typeof req.query?.period === "string" ? req.query.period : "week";
         const period = periodRaw === "month" || periodRaw === "year" ? periodRaw : "week";
         const langRaw = typeof req.query?.lang === "string" ? req.query.lang : "tr";
         const lang = langRaw === "en" ? "en" : "tr";

         const now = new Date();
         const from = new Date(now);
         if (period === "week") from.setDate(from.getDate() - 7);
         else if (period === "month") from.setMonth(from.getMonth() - 1);
         else from.setFullYear(from.getFullYear() - 1);
         const userName = typeof (user as any)?.name === "string" && (user as any).name.trim()
             ? (user as any).name.trim()
             : (lang === "en" ? "Student" : "Öğrenci");
         const currentLevelRaw = (user as any)?.currentLevel ?? (user as any)?.cefrLevel;
         const currentLevel = typeof currentLevelRaw === "string" && currentLevelRaw.trim() ? currentLevelRaw.trim() : "";

         const attemptRepo = AppDataSource.getRepository(SpeakingTestAttempt);
         const conversationRepo = AppDataSource.getRepository(Conversation);
         const messageRepo = AppDataSource.getRepository(Message);

         const attempts = await attemptRepo
             .createQueryBuilder("a")
             .select([
                 "a.id",
                 "a.userId",
                 "a.level",
                 "a.purpose",
                 "a.correctCount",
                 "a.incorrectCount",
                 "a.createdAt",
                 "a.evaluation",
             ])
             .where("a.userId = :userId", { userId: uid })
             .andWhere("a.createdAt BETWEEN :from AND :to", { from, to: now })
             .orderBy("a.createdAt", "DESC")
             .limit(10)
             .getMany();

         const conversations = await conversationRepo
             .createQueryBuilder("c")
             .select([
                 "c.id",
                 "c.userId",
                 "c.title",
                 "c.mode",
                 "c.level",
                 "c.startedAt",
                 "c.endedAt",
             ])
             .where("c.userId = :userId", { userId: uid })
             .andWhere("c.startedAt BETWEEN :from AND :to", { from, to: now })
             .orderBy("c.startedAt", "DESC")
             .limit(10)
             .getMany();

         const convIds = conversations.map((c) => c.id).filter((x) => !!x);
         const messages = convIds.length
             ? await messageRepo
                 .createQueryBuilder("m")
                 .select([
                     "m.id",
                     "m.conversationId",
                     "m.role",
                     "m.content",
                     "m.feedback",
                     "m.grammarScore",
                     "m.pronunciationScore",
                     "m.fluencyScore",
                     "m.createdAt",
                 ])
                 .where("m.conversationId IN (:...ids)", { ids: convIds })
                 .orderBy("m.createdAt", "ASC")
                 .getMany()
             : [];

         const messagesByConv = new Map<string, any[]>();
         messages.forEach((m: any) => {
             const k = String(m.conversationId);
             const arr = messagesByConv.get(k) || [];
             arr.push(m);
             messagesByConv.set(k, arr);
         });

         const speakingIssueCounts = new Map<string, number>();
         const speakingAttemptsSummary = attempts.map((a: any) => {
             let evaluation: any = null;
             if (typeof a.evaluation === "string" && a.evaluation.trim()) {
                 try {
                     evaluation = JSON.parse(a.evaluation);
                 } catch {
                     evaluation = null;
                 }
             }
             const results = Array.isArray(evaluation?.results) ? evaluation.results : [];
             const issues: string[] = [];
             results.forEach((r: any) => {
                 (Array.isArray(r?.issues) ? r.issues : []).forEach((it: any) => {
                     if (typeof it === "string" && it.trim()) {
                         issues.push(it.trim());
                         speakingIssueCounts.set(it.trim(), (speakingIssueCounts.get(it.trim()) || 0) + 1);
                     }
                 });
             });
             return {
                 id: a.id,
                 createdAt: a.createdAt,
                 level: a.level,
                 purpose: a.purpose,
                 correctCount: a.correctCount,
                 incorrectCount: a.incorrectCount,
                 topIssues: issues.slice(0, 8),
             };
         });

         const chatSessionsSummary = conversations.map((c: any) => {
             const ms = messagesByConv.get(String(c.id)) || [];
             const userMsgs = ms.filter((m: any) => m.role === "user");
             const aiMsgs = ms.filter((m: any) => m.role === "ai");
             const scored = aiMsgs.filter(
                 (m: any) =>
                     typeof m.grammarScore === "number" ||
                     typeof m.pronunciationScore === "number" ||
                     typeof m.fluencyScore === "number"
             );

             const lowGrammar = scored.filter((m: any) => typeof m.grammarScore === "number" && m.grammarScore < 70);
             const lowPron = scored.filter((m: any) => typeof m.pronunciationScore === "number" && m.pronunciationScore < 70);
             const lowFlu = scored.filter((m: any) => typeof m.fluencyScore === "number" && m.fluencyScore < 70);

             const mistakeExamples: Array<{ user: string; aiFeedback: string; scores: any }> = [];
             for (let i = 0; i < ms.length && mistakeExamples.length < 2; i++) {
                 const m = ms[i];
                 if (m.role !== "ai") continue;
                 const badGrammar = typeof m.grammarScore === "number" && m.grammarScore < 70;
                 const badPron = typeof m.pronunciationScore === "number" && m.pronunciationScore < 70;
                 const badFlu = typeof m.fluencyScore === "number" && m.fluencyScore < 70;
                 if (!badGrammar && !badPron && !badFlu) continue;

                 let prevUser = "";
                 for (let j = i - 1; j >= 0; j--) {
                     if (ms[j]?.role === "user") {
                         prevUser = String(ms[j]?.content || "");
                         break;
                     }
                 }
                 mistakeExamples.push({
                     user: prevUser.slice(0, 280),
                     aiFeedback: String(m.feedback || "").slice(0, 280),
                     scores: {
                         grammar: m.grammarScore,
                         pronunciation: m.pronunciationScore,
                         fluency: m.fluencyScore,
                     },
                 });
             }

             return {
                 id: c.id,
                 title: (c as any).title || "",
                 startedAt: c.startedAt,
                 mode: c.mode,
                 level: c.level,
                 totalUserMessages: userMsgs.length,
                 scoredTurns: scored.length,
                 lowGrammarCount: lowGrammar.length,
                 lowPronunciationCount: lowPron.length,
                 lowFluencyCount: lowFlu.length,
                 examples: mistakeExamples,
             };
         });

         const topSpeakingIssues = Array.from(speakingIssueCounts.entries())
             .sort((a, b) => b[1] - a[1])
             .slice(0, 12)
             .map(([issue, count]) => ({ issue, count }));

         const totalQuizQuestions = speakingAttemptsSummary.reduce((sum: number, a: any) => {
             const c = typeof a.correctCount === "number" ? a.correctCount : 0;
             const ic = typeof a.incorrectCount === "number" ? a.incorrectCount : 0;
             return sum + c + ic;
         }, 0);
         const totalQuizCorrect = speakingAttemptsSummary.reduce(
             (sum: number, a: any) => sum + (typeof a.correctCount === "number" ? a.correctCount : 0),
             0
         );
         const overallAccuracy = totalQuizQuestions > 0 ? Math.round((totalQuizCorrect / totalQuizQuestions) * 100) : null;

         const classifyIssue = (txt: string) => {
             const s = txt.toLowerCase();
             if (/(conditional|if clause)/.test(s)) return "Conditionals";
             if (/(present perfect|past simple|tense|tenses|verb tense|past|present|future)/.test(s)) return "Tenses";
             if (/(preposition|in\s*\/\s*on\s*\/\s*at)/.test(s)) return "Prepositions";
             if (/(article|\ba\b|\ban\b|\bthe\b)/.test(s)) return "Articles";
             if (/(modal|\bcan\b|\bcould\b|\bshould\b|\bmight\b|\bmust\b)/.test(s)) return "Modals";
             if (/(phrasal verb|give up|run out|put off)/.test(s)) return "Phrasal Verbs";
             return "Other";
         };

         const categoryCounts = new Map<string, number>();
         Array.from(speakingIssueCounts.entries()).forEach(([issue, count]) => {
             const cat = classifyIssue(issue);
             categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + count);
         });

         const topicRows = ["Tenses", "Modals", "Conditionals", "Prepositions", "Articles", "Phrasal Verbs"].map((cat) => {
             const count = categoryCounts.get(cat) || 0;
             const accuracy = Math.max(40, Math.min(95, 95 - count * 7));
             const status = accuracy >= 80 ? "OK" : accuracy >= 60 ? "WARN" : "FAIL";
             return { cat, accuracy, status };
         });
         const tableLines: string[] = [];
         tableLines.push("| Topic | Accuracy | Status |");
         tableLines.push("| --- | ---: | :---: |");
         topicRows.forEach((r) => tableLines.push(`| ${r.cat} | ${r.accuracy}% | ${r.status} |`));

         const fallbackText = (() => {
             const reportTypeLabel = period === "week" ? "Weekly" : period === "month" ? "Monthly" : "Yearly";
             const reportTypeLabelTr = period === "week" ? "Haftalık" : period === "month" ? "Aylık" : "Yıllık";
             const activityPeriodText = `${from.toLocaleDateString()} - ${now.toLocaleDateString()}`;

             const lines: string[] = [];
             lines.push(lang === "en" ? `## ${reportTypeLabel} Personal Progress Report` : `## ${reportTypeLabelTr} Kişisel İlerleme Raporu`);
             lines.push(lang === "en" ? `Student: ${userName}` : `Öğrenci: ${userName}`);
             lines.push(lang === "en" ? `Date: ${now.toLocaleDateString()}` : `Tarih: ${now.toLocaleDateString()}`);
             lines.push(lang === "en" ? `Current Level: ${currentLevel || "N/A"}` : `Mevcut Seviye: ${currentLevel || "Yok"}`);
             lines.push(lang === "en" ? `Activity Period: ${activityPeriodText}` : `Aktivite Dönemi: ${activityPeriodText}`);
             lines.push("");

             lines.push(lang === "en" ? "## 1. Executive Summary" : "## 1. Genel Özet");
             const sessionsCount = chatSessionsSummary.length;
             const testsCount = speakingAttemptsSummary.length;
             const accText = overallAccuracy === null ? (lang === "en" ? "N/A" : "Yok") : `${overallAccuracy}%`;
             lines.push(
                 lang === "en"
                     ? `Over the selected period, you completed ${sessionsCount} chat sessions and took ${testsCount} speaking tests (${totalQuizQuestions} questions total). Overall accuracy: ${accText}.`
                     : `Seçilen dönemde ${sessionsCount} chat oturumu tamamladın ve ${testsCount} speaking test yaptın (toplam ${totalQuizQuestions} soru). Genel doğruluk: ${accText}.`
             );
             lines.push("");

             lines.push(lang === "en" ? "## 2. Performance Analysis" : "## 2. Performans Analizi");
             lines.push(lang === "en" ? "### Strengths (What you are doing well)" : "### Güçlü Yönler (İyi yaptıkların)" );
             if (overallAccuracy !== null && overallAccuracy >= 75) {
                 lines.push(lang === "en" ? "- Your overall accuracy is improving and is in a solid range." : "- Genel doğruluk oranı iyi seviyede ve yükseliyor." );
             }
             if (chatSessionsSummary.length >= 3) {
                 lines.push(lang === "en" ? "- Consistency: you practiced multiple times in this period." : "- İstikrar: bu dönemde birden fazla kez pratik yaptın." );
             }
             lines.push("");

             lines.push(lang === "en" ? "### Areas for Improvement (Based on error patterns)" : "### Gelişim Alanları (Hata örüntülerine göre)" );
             if (topSpeakingIssues.length === 0) {
                 lines.push(lang === "en" ? "- No repeated issue patterns were captured in saved evaluations." : "- Kayıtlı değerlendirmelerde tekrar eden net bir hata örüntüsü yakalanamadı." );
             } else {
                 topSpeakingIssues.slice(0, 5).forEach((x: any) => {
                     lines.push(`- (${x.count}) ${x.issue}`);
                 });
             }
             lines.push("");

             lines.push(lang === "en" ? "## 3. Chat Session Insights (Conversational Fluency)" : "## 3. Chat Oturum İçgörüleri (Konuşma Akıcılığı)" );
             const lastChats = chatSessionsSummary.slice(0, 5);
             if (lastChats.length === 0) {
                 lines.push(lang === "en" ? "No chat sessions found in this period." : "Bu dönemde chat oturumu bulunamadı.");
             } else {
                 lastChats.forEach((s: any) => {
                     lines.push(lang === "en" ? `### Session ${s.title || s.id}` : `### Oturum ${s.title || s.id}`);
                     lines.push(lang === "en" ? `- Date: ${new Date(s.startedAt).toLocaleString()}` : `- Tarih: ${new Date(s.startedAt).toLocaleString()}`);
                     lines.push(lang === "en" ? `- Low grammar / pronunciation / fluency: ${s.lowGrammarCount} / ${s.lowPronunciationCount} / ${s.lowFluencyCount}` : `- Düşük gramer / telaffuz / akıcılık: ${s.lowGrammarCount} / ${s.lowPronunciationCount} / ${s.lowFluencyCount}`);
                     (Array.isArray(s.examples) ? s.examples : []).forEach((ex: any) => {
                         const u = String(ex.user || "").trim();
                         const f = String(ex.aiFeedback || "").trim();
                         if (u) lines.push(lang === "en" ? `- You said: "${u}"` : `- Senin cümlen: "${u}"`);
                         if (f) lines.push(lang === "en" ? `- Coach note: "${f}"` : `- Koç notu: "${f}"`);
                     });
                     lines.push("");
                 });
             }
             lines.push("");

             lines.push(lang === "en" ? "## 4. Quiz & Grammar Statistics" : "## 4. Quiz & Gramer İstatistikleri");
             lines.push(lang === "en" ? "(Derived from speaking test evaluations and detected issue categories.)" : "(Speaking test değerlendirmeleri ve tespit edilen hata kategorilerinden türetilmiştir.)");
             lines.push(...tableLines);
             lines.push("");

             lines.push(lang === "en" ? "## 5. Tailored Action Plan & Recommendations" : "## 5. Kişiselleştirilmiş Aksiyon Planı ve Öneriler" );
             lines.push(lang === "en" ? "### Week 1: Focus on your weakest grammar topic" : "### 1. Hafta: En zayıf gramer konuna odaklan" );
             lines.push(lang === "en" ? "- Task: Pick 1 topic marked FAIL/WARN and write 10 example sentences." : "- Görev: FAIL/WARN işaretli 1 konu seç ve 10 örnek cümle yaz." );
             lines.push(lang === "en" ? "### Week 2: Chat correction loop" : "### 2. Hafta: Chat düzeltme döngüsü" );
             lines.push(lang === "en" ? "- Task: Rewrite 3 mistakes from your chat examples and reuse them in a new session." : "- Görev: Chat örneklerinden 3 hatayı düzelt ve yeni oturumda tekrar kullan." );
             lines.push(lang === "en" ? "### Week 3: Speaking test consistency" : "### 3. Hafta: Speaking test istikrarı" );
             lines.push(lang === "en" ? "- Task: Take 1 speaking test and focus on structure (answer + reason + example)." : "- Görev: 1 speaking test yap ve yapıya odaklan (cevap + gerekçe + örnek)." );
             lines.push("");

             lines.push(lang === "en" ? "## 6. Coach's Note" : "## 6. Koç Notu" );
             lines.push(lang === "en" ? `Keep up the momentum, ${userName}. Small corrections repeated consistently create big improvements.` : `${userName}, hızını koru. Küçük düzeltmeleri istikrarlı tekrar etmek büyük gelişim sağlar.`);

             return lines.join("\n");
         })();

         let feedbackText = fallbackText;
         let reportSource: "ai" | "fallback" = "fallback";
         try {
             const AI_API_BASE_URL = process.env.AI_API_URL || "http://127.0.0.1:8000/api";
             const messageLines = [
                 "You are an English coach.",
                 "Create a personal progress report using the exact structure below and the provided JSON data.",
                 "",
                 "OUTPUT RULES:",
                 "- Output plain text only.",
                 "- Use headings starting with '## ' and subheadings starting with '### '.",
                 `- Use the user's language: ${lang === "en" ? "English" : "Turkish"}.`,
                 "- Do not ask the user questions. Write a complete report.",
                 "- Use English headings when the user's language is English; use Turkish headings when the user's language is Turkish.",
                 "- Do NOT add extra top-level sections. Use the exact numbering and titles.",
                 "- Be specific: mention which speaking test attempt ID and which chat session ID had what issues.",
                 "- Include short quoted user excerpts from chatSessions[*].examples.",
                 "- Include a markdown table in section 4 with columns: Topic | Accuracy | Status.",
                 "",
                 "REQUIRED TEMPLATE:",
                 "## <Weekly/Monthly/Yearly> Personal Progress Report",
                 "Student: <name>",
                 "Date: <date>",
                 "Current Level: <level>",
                 "Activity Period: <from - to>",
                 "## 1. Executive Summary",
                 "## 2. Performance Analysis",
                 "### Strengths (What you are doing well)",
                 "### Areas for Improvement (Based on error patterns)",
                 "## 3. Chat Session Insights (Conversational Fluency)",
                 "## 4. Quiz & Grammar Statistics",
                 "## 5. Tailored Action Plan & Recommendations",
                 "## 6. Coach's Note",
                 "",
                 "DATA (JSON):",
                 JSON.stringify(
                     {
                         user: { name: userName, currentLevel },
                         period,
                         from: from.toISOString(),
                         to: now.toISOString(),
                         speakingAttempts: speakingAttemptsSummary,
                         topSpeakingIssues,
                         chatSessions: chatSessionsSummary,
                         derived: {
                             totalQuizQuestions,
                             totalQuizCorrect,
                             overallAccuracy,
                             topicTableMarkdown: tableLines,
                         }
                     },
                     null,
                     2
                 )
             ];
             const message = messageLines.join("\n");

             const aiRes = await fetch(`${AI_API_BASE_URL}/chat/message`, {
                 method: "POST",
                 headers: { "Content-Type": "application/json" },
                 body: JSON.stringify({
                     user_id: uid,
                     session_id: `reports-${uid}-${period}-${Date.now()}`,
                     message,
                     history: [],
                 })
             });

             const aiData: any = await aiRes.json().catch(() => ({}));
             if (aiRes.ok && typeof aiData.reply === "string" && aiData.reply.trim()) {
                 const candidate = aiData.reply.trim();

                 const hasAny = (text: string, options: string[]) => options.some((x) => text.includes(x));
                 const isValidReport = (text: string) => {
                     const nonEmptyLineCount = text
                         .split(/\r?\n/)
                         .map((x: string) => x.trim())
                         .filter((x: string) => x.length > 0).length;
                     const minLinesOk = nonEmptyLineCount >= 25;
                     const hasTitle = /##\s+.*(Personal Progress Report|Kişisel İlerleme Raporu)/i.test(text);

                     const hasS1 = hasAny(text, ["## 1. Executive Summary", "## 1. Genel Özet"]);
                     const hasS2 = hasAny(text, ["## 2. Performance Analysis", "## 2. Performans Analizi"]);
                     const hasS3 = hasAny(text, ["## 3. Chat Session Insights", "## 3. Chat Oturum İçgörüleri"]);
                     const hasS4 = hasAny(text, ["## 4. Quiz & Grammar Statistics", "## 4. Quiz & Gramer İstatistikleri"]);
                     const hasS5 = hasAny(text, ["## 5. Tailored Action Plan & Recommendations", "## 5. Kişiselleştirilmiş Aksiyon Planı ve Öneriler"]);
                     const hasS6 = hasAny(text, ["## 6. Coach's Note", "## 6. Koç Notu"]);

                     const hasTable = /\|\s*(Topic|Konu)\s*\|/i.test(text) && /\|\s*---\s*\|/i.test(text);

                     return minLinesOk && hasTitle && hasS1 && hasS2 && hasS3 && hasS4 && hasS5 && hasS6 && hasTable;
                 };

                 if (isValidReport(candidate)) {
                     feedbackText = candidate;
                     reportSource = "ai";
                 } else {
                     feedbackText = fallbackText;
                     reportSource = "fallback";
                 }
             }
         } catch {
             // fallback
         }

         return res.json({
             success: true,
             data: {
                 period,
                 from: from.toISOString(),
                 to: now.toISOString(),
                 generatedAt: new Date().toISOString(),
                 feedbackText,
                 source: reportSource
             }
         });
     } catch (error) {
         console.error("AI feedback report error:", error);
         return res.status(500).json({ success: false, message: "Failed to generate report" });
     }
 });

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


app.post("/api/speaking-test/evaluate", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Yetkisiz" });

        const uid = Array.isArray(userId) ? userId[0] : String(userId);
        
        // Check if user is guest - guests can take tests but results won't be saved
        const userRepo = AppDataSource.getRepository(User);
        const user = await userRepo.findOneBy({ id: uid });
        const isGuest = user?.isGuest || false;
        if (isGuest) {
            return res.status(403).json({ success: false, message: "Guest users cannot use Speaking Test." });
        }

        const { level, purpose, responses } = req.body || {};

        if (!Array.isArray(responses)) {
            return res.status(400).json({ success: false, message: "Invalid responses" });
        }

        const normalizedResponses = responses
            .filter((r: any) => r && typeof r.questionId === "number")
            .map((r: any) => ({
                questionId: r.questionId,
                question: typeof r.question === "string" ? r.question : "",
                transcript: typeof r.transcript === "string" ? r.transcript : "",
                durationSeconds: typeof r.durationSeconds === "number" ? r.durationSeconds : undefined
            }));

        const STOP_WORDS = new Set([
            "a", "an", "the", "and", "or", "but", "if", "then", "so", "because", "as", "at", "by", "for", "from", "in", "into", "on", "to", "with",
            "i", "me", "my", "mine", "we", "us", "our", "you", "your", "yours", "he", "him", "his", "she", "her", "they", "them", "their",
            "is", "am", "are", "was", "were", "be", "been", "being", "do", "does", "did", "done", "have", "has", "had",
            "it", "this", "that", "these", "those", "there", "here", "very", "really", "just", "like", "also"
        ]);

        const extractKeywords = (text: string): string[] => {
            const words = (text || "")
                .toLowerCase()
                .match(/[a-z']+/g)
                ?.filter((w) => w.length >= 4 && !STOP_WORDS.has(w))
                || [];
            const freq = new Map<string, number>();
            for (const w of words) freq.set(w, (freq.get(w) || 0) + 1);
            return Array.from(freq.entries())
                .sort((a, b) => b[1] - a[1])
                .map(([w]) => w)
                .slice(0, 4);
        };

        const extractPronunciationPitfalls = (text: string): string[] => {
            const words = (text || "")
                .match(/[A-Za-z']+/g)
                ?.map((w) => w.replace(/[^A-Za-z']/g, ""))
                .filter((w) => w.length >= 7)
                || [];
            const uniq = new Set<string>();
            for (const w of words) {
                const lw = w.toLowerCase();
                if (lw.includes("th") || lw.includes("r") || lw.includes("l") || lw.includes("v") || lw.includes("w")) {
                    uniq.add(w);
                }
                if (uniq.size >= 6) break;
            }
            return Array.from(uniq).slice(0, 6);
        };

        const fallbackResults = normalizedResponses.map((r: any) => {
            const transcript = (r.transcript || "").trim();
            const duration = typeof r.durationSeconds === "number" && r.durationSeconds > 0 ? r.durationSeconds : undefined;
            const recordedButNotTranscribed = !transcript && typeof duration === "number" && duration >= 3;
            const ok = transcript.length >= 12;
            const keywords = extractKeywords(transcript);
            const wordCount = transcript ? (transcript.match(/[A-Za-z']+/g) || []).length : 0;
            const wpm = duration ? Math.round((wordCount / duration) * 60) : undefined;
            const pitfalls = extractPronunciationPitfalls(transcript);

            const topicHint = keywords.length > 0 ? ` (keywords: ${keywords.join(", ")})` : "";
            const paceHint = typeof wpm === "number" ? ` Your speaking pace is about ${wpm} WPM.` : "";

            const strengths = ok
                ? [
                    `You answered the question and stayed generally on-topic.${topicHint}`,
                    keywords[0] ? `Good attempt to use topic vocabulary like "${keywords[0]}".` : "Your message is understandable.",
                    paceHint.trim() ? paceHint.trim() : ""
                ].filter(Boolean)
                : [];

            const issues: string[] = ok
                ? [
                    wordCount < 18 ? "Your answer is a bit short; add one concrete example." : "Add one more specific detail to strengthen your point.",
                    keywords[0] ? `You mentioned "${keywords[0]}"—explain why it matters (give a reason).` : "Use more specific nouns/verbs instead of general words.",
                    typeof wpm === "number" && wpm < 90 ? "Your pace seems slow; try speaking a bit more smoothly and continuously." : "Improve coherence by using linking words (however, therefore, for example)."
                ]
                : (recordedButNotTranscribed
                    ? [
                        `Audio was recorded (~${duration}s) but speech-to-text returned an empty transcript.`,
                        "This usually happens when the browser SpeechRecognition is unsupported, blocked, or the language model couldn't detect speech.",
                        "Without a transcript, content/grammar/vocabulary evaluation is limited."
                    ]
                    : [
                        "No sufficient answer was recorded.",
                        "The answer is too short to evaluate content and language.",
                        "Try to answer directly in 2-4 full sentences."
                    ]);

            const suggestions: string[] = ok
                ? [
                    keywords[0] ? `Add an example using "${keywords[0]}" (e.g., a real situation or a simple scenario).` : "Add an example to support your answer.",
                    "Use a clear structure: direct answer + reason + example + short conclusion.",
                    wordCount < 25 ? "Try to speak for 20-40 words for this type of question." : "Upgrade vocabulary by replacing basic words with 1-2 stronger alternatives."
                ]
                : (recordedButNotTranscribed
                    ? [
                        "Try using Chrome (SpeechRecognition support is best there) and allow microphone permissions.",
                        "Speak a bit slower and keep a steady volume; avoid stopping too quickly.",
                        "If this persists, we need server-side transcription (Whisper/Azure) to analyze your audio reliably."
                    ]
                    : [
                        "Record a clearer, longer answer that directly addresses the question.",
                        "Try to speak in full sentences (subject + verb + object).",
                        "Use simple connectors: because, so, but, for example."
                    ]);

            const improvedAnswer = ok
                ? `A stronger answer could be: ${keywords[0] ? `I think ${keywords[0]} is important because it helps me achieve better results. ` : "I think this is important because it helps me achieve better results. "}For example, in my experience, it made a clear difference. Overall, I would choose this option again.`
                : "";

            return {
                questionId: r.questionId,
                verdict: ok ? "correct" : "incorrect",
                answerLevel: ok ? (typeof level === "string" ? level : "B1") : (recordedButNotTranscribed ? "A1" : "A1"),
                scores: {
                    pronunciation: ok ? 68 : 40,
                    fluency: ok ? (typeof wpm === "number" ? Math.max(45, Math.min(85, 55 + Math.round((wpm - 90) / 5))) : 60) : 35,
                    grammar: ok ? 62 : 35,
                    vocabulary: ok ? (keywords.length >= 2 ? 66 : 58) : 35,
                    coherence: ok ? (wordCount >= 25 ? 66 : 58) : 35
                },
                strengths,
                issues,
                suggestions,
                mispronouncedWordsLikely: pitfalls.length > 0 ? pitfalls : ([] as string[]),
                improvedAnswer
            };
        });

        let results = fallbackResults;

        try {
            const AI_API_BASE_URL = process.env.AI_API_URL || "http://127.0.0.1:8000/api";
            const message = `You are an English speaking test examiner and coach. The user answered open-ended speaking questions.\n\nTask (do this for EVERY answer, even if it is correct):\n- Decide verdict: 'correct' or 'incorrect'.\n- Mark 'correct' if the answer is on-topic and addresses the question in English with a reasonable attempt.\n- Mark 'incorrect' if it is empty, off-topic, not understandable, or does not answer the question.\n- Provide detailed coaching feedback for BOTH correct and incorrect answers.\n- IMPORTANT: You do NOT have audio. Do NOT claim certainty about intonation or exact mispronunciations. Instead, provide 'likely pronunciation pitfalls' for words that appear in the answer, and general pronunciation coaching.\n\nCRITICAL ANTI-TEMPLATE RULES:\n- Each question's feedback MUST be different and MUST reference that answer.\n- In strengths/issues/suggestions, include at least 2 direct references to the user's exact words by quoting them in double-quotes, e.g. \"...\".\n- Do NOT reuse the same bullet sentences across questions.\n\nReturn ONLY valid JSON with this exact shape (no markdown):\n{\n  \"summary\": { \"correctCount\": number, \"incorrectCount\": number },\n  \"results\": [\n    {\n      \"questionId\": number,\n      \"verdict\": \"correct\"|\"incorrect\",\n      \"answerLevel\": \"A1\"|\"A2\"|\"B1\"|\"B2\"|\"C1\"|\"C2\",\n      \"scores\": {\n        \"pronunciation\": number,\n        \"fluency\": number,\n        \"grammar\": number,\n        \"vocabulary\": number,\n        \"coherence\": number\n      },\n      \"strengths\": string[],\n      \"issues\": string[],\n      \"suggestions\": string[],\n      \"mispronouncedWordsLikely\": string[],\n      \"improvedAnswer\": string\n    }\n  ]\n}\n\nRules:\n- scores are 0-100\n- strengths: 2-4 items\n- issues: 3-6 items (be specific, actionable)\n- suggestions: 3-6 items (give better wording, structure, vocabulary upgrades)\n- mispronouncedWordsLikely: 0-6 words from the answer that learners commonly mispronounce (only if applicable)\n- improvedAnswer: rewrite the user's answer to be stronger at the user's level, in 2-4 sentences\n\nUser target level (CEFR): ${typeof level === "string" ? level : ""}\nPurpose: ${typeof purpose === "string" ? purpose : "general"}\n\nAnswers:\n${normalizedResponses
                .map((r: any) => {
                    const t = typeof r.transcript === "string" ? r.transcript : "";
                    const ds = typeof r.durationSeconds === "number" ? r.durationSeconds : undefined;
                    return `Q${r.questionId}: ${r.question}\nA: ${t}${ds ? `\nTimeSeconds: ${ds}` : ""}`;
                })
                .join("\n\n")}`;

            const aiRes = await fetch(`${AI_API_BASE_URL}/chat/message`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    user_id: userId || "demo",
                    session_id: `speaking-test-${Date.now()}`,
                    message,
                    history: [],
                    level: typeof level === "string" ? level : undefined,
                    mode: typeof purpose === "string" ? purpose : undefined
                })
            });

            const aiData: any = await aiRes.json().catch(() => ({}));
            if (aiRes.ok && typeof aiData.reply === "string" && aiData.reply.trim()) {
                const parsed = JSON.parse(aiData.reply);
                if (parsed && Array.isArray(parsed.results)) {
                    const parsedById = new Map<number, any>();
                    parsed.results.forEach((r: any) => {
                        if (r && typeof r.questionId === "number") parsedById.set(r.questionId, r);
                    });

                    const fallbackById = new Map<number, any>();
                    fallbackResults.forEach((r: any) => {
                        if (r && typeof r.questionId === "number") fallbackById.set(r.questionId, r);
                    });

                    const sanitizedResults = normalizedResponses.map((nr: any) => {
                        const fromAi = parsedById.get(nr.questionId) || {};
                        const fromFallback = fallbackById.get(nr.questionId) || {};

                        const verdict = fromAi.verdict === "incorrect" ? "incorrect" : "correct";

                        const fallbackIssues: string[] = Array.isArray(fromFallback.issues)
                            ? fromFallback.issues.filter((x: any) => typeof x === "string" && x.trim())
                            : [];
                        const issues: string[] = Array.isArray(fromAi.issues) && fromAi.issues.length > 0
                            ? fromAi.issues.filter((x: any) => typeof x === "string" && x.trim())
                            : fallbackIssues;

                        const fallbackSuggestions: string[] = Array.isArray(fromFallback.suggestions)
                            ? fromFallback.suggestions.filter((x: any) => typeof x === "string" && x.trim())
                            : [];
                        const suggestions: string[] = Array.isArray(fromAi.suggestions) && fromAi.suggestions.length > 0
                            ? fromAi.suggestions.filter((x: any) => typeof x === "string" && x.trim())
                            : fallbackSuggestions;

                        const fallbackStrengths: string[] = Array.isArray(fromFallback.strengths)
                            ? fromFallback.strengths.filter((x: any) => typeof x === "string" && x.trim())
                            : [];
                        const strengths: string[] = Array.isArray(fromAi.strengths) && fromAi.strengths.length > 0
                            ? fromAi.strengths.filter((x: any) => typeof x === "string" && x.trim())
                            : (fallbackStrengths.length > 0
                                ? fallbackStrengths
                                : (verdict === "correct" ? ["Your answer is on-topic and understandable."] : []));

                        const answerLevel: string = typeof fromAi.answerLevel === "string"
                            ? fromAi.answerLevel
                            : (typeof fromFallback.answerLevel === "string" ? fromFallback.answerLevel : (typeof level === "string" ? level : "B1"));

                        const scoresRaw: any = (fromAi.scores && typeof fromAi.scores === "object")
                            ? fromAi.scores
                            : ((fromFallback.scores && typeof fromFallback.scores === "object") ? fromFallback.scores : {});
                        const scores = {
                            pronunciation: typeof scoresRaw.pronunciation === "number" ? scoresRaw.pronunciation : 60,
                            fluency: typeof scoresRaw.fluency === "number" ? scoresRaw.fluency : 60,
                            grammar: typeof scoresRaw.grammar === "number" ? scoresRaw.grammar : 60,
                            vocabulary: typeof scoresRaw.vocabulary === "number" ? scoresRaw.vocabulary : 60,
                            coherence: typeof scoresRaw.coherence === "number" ? scoresRaw.coherence : 60
                        };

                        const mispronouncedWordsLikely: string[] = Array.isArray(fromAi.mispronouncedWordsLikely)
                            ? fromAi.mispronouncedWordsLikely.filter((x: any) => typeof x === "string" && x.trim()).slice(0, 6)
                            : [];

                        const improvedAnswer: string = typeof fromAi.improvedAnswer === "string"
                            ? (fromAi.improvedAnswer as string)
                            : "";

                        const finalIssues = issues.length > 0
                            ? issues
                            : (verdict === "correct"
                                ? ["Add one concrete example and use linking words to improve coherence."]
                                : ["The answer is too short or unclear to evaluate."]);

                        const finalSuggestions = suggestions.length > 0
                            ? suggestions
                            : (verdict === "correct"
                                ? ["Use a clear structure: answer + reason + example + short conclusion."]
                                : ["Record a longer answer in full sentences and stay on-topic."]);

                        return {
                            questionId: nr.questionId,
                            verdict,
                            answerLevel,
                            scores,
                            strengths,
                            issues: finalIssues,
                            suggestions: finalSuggestions,
                            mispronouncedWordsLikely,
                            improvedAnswer
                        };
                    });

                    results = sanitizedResults;
                    const correctCount = results.filter((r: any) => r.verdict === "correct").length;
                    const incorrectCount = results.length - correctCount;

                    return res.json({
                        success: true,
                        data: {
                            summary: { correctCount, incorrectCount },
                            results
                        }
                    });
                }
            }
        } catch (e) {
            // ignore
        }

        const correctCount = results.filter((r: any) => r.verdict === "correct").length;
        const incorrectCount = results.length - correctCount;

        return res.json({
            success: true,
            data: {
                summary: { correctCount, incorrectCount },
                results
            }
        });
    } catch (error) {
        console.error("Speaking test evaluate error:", error);
        return res.status(500).json({ success: false, message: "Evaluation failed" });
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

app.post("/api/auth/request-password-reset", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        const { email } = req.body || {};

        const userRepository = AppDataSource.getRepository(User);

        let user: User | null = null;

        if (userId) {
            user = await userRepository.findOneBy({ id: userId as string });
        } else if (typeof email === "string" && email.trim()) {
            user = await userRepository.findOneBy({ email: email.trim() });
        } else {
            return res.status(400).json({ success: false, message: "Email is required." });
        }

        if (!user) {
            return res.json({
                success: true,
                message: "If an account exists, a password reset link will be sent shortly."
            });
        }

        const token = crypto.randomBytes(32).toString("hex");
        const expires = new Date(Date.now() + 30 * 60 * 1000);

        user.passwordResetToken = token;
        user.passwordResetTokenExpires = expires;
        await userRepository.save(user);

        const deriveFrontendBaseUrl = () => {
            const envUrl = process.env.FRONTEND_URL;
            const origin = req.headers.origin;
            const referer = req.headers.referer;
            const candidates = [origin, referer, envUrl, "http://localhost:5173"].filter(
                (v): v is string => typeof v === "string" && v.trim().length > 0
            );

            for (const c of candidates) {
                try {
                    const url = new URL(c);
                    return url.origin;
                } catch {
                    // ignore
                }
            }
            return "http://localhost:5173";
        };

        const FRONTEND_BASE_URL = deriveFrontendBaseUrl();
        const resetLink = `${FRONTEND_BASE_URL}/?resetToken=${encodeURIComponent(token)}`;

        const ok = await sendPasswordResetEmail(user.email, resetLink, user.name);
        if (!ok) {
            return res.status(500).json({ success: false, message: "Failed to send reset email." });
        }

        return res.json({
            success: true,
            message: "Password reset link sent. Please check your email."
        });
    } catch (error) {
        console.error("Request password reset error:", error);
        return res.status(500).json({ success: false, message: "Failed to request password reset." });
    }
});

app.post("/api/auth/reset-password-link", async (req, res) => {
    try {
        const { token, newPassword } = req.body || {};

        if (typeof token !== "string" || !token.trim()) {
            return res.status(400).json({ success: false, message: "Reset token is required." });
        }
        if (typeof newPassword !== "string" || !newPassword.trim()) {
            return res.status(400).json({ success: false, message: "New password is required." });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({ success: false, message: "Password must be at least 8 characters." });
        }

        const passwordRule = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;
        if (!passwordRule.test(newPassword)) {
            return res.status(400).json({ success: false, message: "Password must contain uppercase, lowercase, and number." });
        }

        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ passwordResetToken: token.trim() } as any);
        if (!user) {
            return res.status(400).json({ success: false, message: "Invalid or expired reset link." });
        }

        if (!user.passwordResetTokenExpires || new Date() > user.passwordResetTokenExpires) {
            return res.status(400).json({ success: false, message: "Reset link has expired." });
        }

        const hashedNewPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedNewPassword;
        user.passwordResetToken = "" as any;
        user.passwordResetTokenExpires = new Date(0) as any;
        await userRepository.save(user);

        return res.json({ success: true, message: "Password reset successfully. Please log in again." });
    } catch (error) {
        console.error("Reset password (link) error:", error);
        return res.status(500).json({ success: false, message: "Failed to reset password." });
    }
});

// 2.5 ŞİFRE DEĞİŞTİR (CHANGE PASSWORD)
app.post("/api/auth/change-password", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ success: false, message: "Current password and new password are required." });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({ success: false, message: "New password must be at least 8 characters." });
        }

        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOneBy({ id: userId as string });

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        // Mevcut şifreyi kontrol et
        const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ success: false, message: "Current password is incorrect." });
        }

        // Yeni şifreyi hashle ve kaydet
        const hashedNewPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedNewPassword;
        await userRepository.save(user);

        console.log("✅ Şifre değiştirildi:", user.email);

        return res.json({
            success: true,
            message: "Password changed successfully."
        });

    } catch (error) {
        console.error("Change password hatası:", error);
        return res.status(500).json({ success: false, message: "Failed to change password." });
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

// 3.3 HESABI SİL (DELETE ACCOUNT)
app.delete("/api/user/account", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

        const userRepo = AppDataSource.getRepository(User);
        const conversationRepo = AppDataSource.getRepository(Conversation);
        const messageRepo = AppDataSource.getRepository(Message);
        const notificationRepo = AppDataSource.getRepository(Notification);
        const perfRepo = AppDataSource.getRepository(UserPerformance);
        const settingsRepo = AppDataSource.getRepository(UserSettings);

        const user = await userRepo.findOneBy({ id: userId as string });
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        // Kullanıcıya ait tüm verileri sil
        // 1. Önce mesajları sil (conversation'lara bağlı)
        const conversations = await conversationRepo.find({ where: { userId: userId as string } });
        for (const conv of conversations) {
            await messageRepo.delete({ conversationId: conv.id });
        }

        // 2. Conversation'ları sil
        await conversationRepo.delete({ userId: userId as string });

        // 3. Notification'ları sil
        await notificationRepo.delete({ userId: userId as string });

        // 4. Performance verilerini sil
        await perfRepo.delete({ userId: userId as string });

        // 5. Settings'i sil
        await settingsRepo.delete({ userId: userId as string });

        // 6. Son olarak kullanıcıyı sil
        await userRepo.delete({ id: userId as string });

        console.log("✅ Hesap silindi:", user.email);

        return res.json({
            success: true,
            message: "Account deleted successfully"
        });
    } catch (error) {
        console.error("Delete account error:", error);
        return res.status(500).json({ success: false, message: "Failed to delete account" });
    }
});

// 3.4 GUEST SESSION - Create temporary guest account
app.post("/api/guest/session", async (req, res) => {
    try {
        const userRepository = AppDataSource.getRepository(User);
        
        // Create unique guest email with timestamp
        const guestEmail = `guest_${Date.now()}@temporary.local`;
        const guestPassword = Math.random().toString(36).substring(2, 15);
        
        // Hash password
        const hashedPassword = await bcrypt.hash(guestPassword, 10);
        
        // Create guest user
        const guestUser = userRepository.create({
            name: "guest",
            email: guestEmail,
            password: hashedPassword,
            emailVerified: true,
            has2FA: false,
            isGuest: true,
            currentLevel: "A1",
            learningPurpose: "General",
            isActive: true
        });
        
        await userRepository.save(guestUser);
        
        console.log("✅ Guest user created:", guestEmail);
        
        return res.json({
            success: true,
            data: {
                user: {
                    id: guestUser.id,
                    name: guestUser.name,
                    email: guestUser.email,
                    isGuest: true,
                    has2FA: false,
                    createdAt: guestUser.createdAt
                },
                requires2FA: false
            }
        });
        
    } catch (error) {
        console.error("Guest session creation error:", error);
        return res.status(500).json({ success: false, message: "Failed to create guest session." });
    }
});

// 3.5 ACHIEVEMENTS GETİR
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
        const { sessionId, message, history: clientHistory, level: clientLevel, mode: clientMode } = req.body;
        const userId = req.headers["x-user-id"];
        
        const messageRepo = AppDataSource.getRepository(Message);
        const conversationRepo = AppDataSource.getRepository(Conversation);

        // Fetch recent history BEFORE saving the current user message, so we don't duplicate it in context
        const previousMessages = await messageRepo.find({
            where: { conversationId: sessionId },
            order: { createdAt: "ASC" }
        });

        let history = previousMessages
            .slice(-200)
            .map(m => ({
                role: m.role === "ai" ? "assistant" : "user",
                content: m.content
            }));

        if (Array.isArray(clientHistory)) {
            const normalized = clientHistory
                .slice(-200)
                .filter((m: any) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
                .map((m: any) => ({ role: m.role, content: m.content }));
            if (normalized.length) {
                history = normalized;
            }
        }

        let effectiveLevel: string | undefined = undefined;
        if (typeof clientLevel === "string" && clientLevel.trim()) {
            effectiveLevel = clientLevel.trim();
        } else {
            try {
                const conv = await conversationRepo.findOne({ where: { id: sessionId } });
                if (conv && typeof (conv as any).level === "string" && (conv as any).level.trim()) {
                    effectiveLevel = (conv as any).level.trim();
                }
            } catch {
                // ignore
            }
        }

        let effectiveMode: string | undefined = undefined;
        if (typeof clientMode === "string" && clientMode.trim()) {
            effectiveMode = clientMode.trim();
        } else {
            try {
                const conv = await conversationRepo.findOne({ where: { id: sessionId } });
                if (conv && typeof (conv as any).mode === "string" && (conv as any).mode.trim()) {
                    effectiveMode = (conv as any).mode.trim();
                }
            } catch {
                // ignore
            }
        }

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

            console.log("🧠 AI context history length:", history.length);

            const aiRes = await fetch(`${AI_API_BASE_URL}/chat/message`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    user_id: userId || "demo",
                    session_id: sessionId,
                    message: message,
                    history,
                    level: effectiveLevel,
                    mode: effectiveMode
                })
            });

            const aiData: any = await aiRes.json().catch(() => ({}));

            if (!aiRes.ok) {
                throw new Error(aiData.detail || aiData.error || `AI HTTP error ${aiRes.status}`);
            }

            replyText = aiData.reply || "";
            analysis = aiData.quick_feedback ? {
                feedback: aiData.quick_feedback,
                scores: {
                    grammar: aiData.quick_grammar_score
                }
            } : undefined;
        } catch (aiError) {
            console.error("AI service error:", aiError);
            replyText = `Söylediğini duydum: "${message}".`;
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

app.post("/api/conversation/analyze", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        const { sessionId, transcript, level: clientLevel, mode: clientMode, language: clientLanguage } = req.body;

        if (!userId) return res.status(401).json({ success: false, message: "Yetkisiz işlem" });
        if (!sessionId || typeof sessionId !== "string") {
            return res.status(400).json({ success: false, message: "sessionId is required" });
        }

        const conversationRepo = AppDataSource.getRepository(Conversation);
        const conv = await conversationRepo.findOne({ where: { id: sessionId } });
        if (!conv) return res.status(404).json({ success: false, message: "Session not found" });
        if (String((conv as any).userId) !== String(userId)) {
            return res.status(403).json({ success: false, message: "Forbidden" });
        }

        const t = typeof transcript === "string" ? transcript.trim() : "";
        if (!t) {
            return res.status(400).json({ success: false, message: "Transcript is required" });
        }

        const effectiveLevel = typeof clientLevel === "string" && clientLevel.trim()
            ? clientLevel.trim()
            : (typeof (conv as any).level === "string" && (conv as any).level.trim() ? (conv as any).level.trim() : undefined);

        const effectiveMode = typeof clientMode === "string" && clientMode.trim()
            ? clientMode.trim()
            : (typeof (conv as any).mode === "string" && (conv as any).mode.trim() ? (conv as any).mode.trim() : undefined);

        // NOTE: AI service /api/chat/message is designed to return a chat reply JSON (reply/corrected_user/etc).
        // For skill analysis, use the dedicated /api/analyze-skills endpoint.
        const userMessages = t
            .split(/\r?\n/)
            .map((line) => line.replace(/^Utterance\s+\d+\s*:\s*/i, "").trim())
            .filter((line) => line.length > 0);

        const AI_API_BASE_URL = process.env.AI_API_URL || "http://127.0.0.1:8000/api";
        const requestId = `${sessionId}-${Date.now()}`;

        // Try AI per-conversation analysis first (varies per request)
        let aiAnalysis: any = null;
        try {
            const ac = new AbortController();
            const timeoutMs = 9000;
            const timer = setTimeout(() => ac.abort(), timeoutMs);
            try {
                const aiRes = await fetch(`${AI_API_BASE_URL}/conversation-analysis`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        user_messages: userMessages,
                        language: clientLanguage,
                        level: effectiveLevel,
                        mode: effectiveMode,
                        request_id: requestId,
                    }),
                    signal: ac.signal,
                });

                const aiData: any = await aiRes.json().catch(() => ({}));
                if (aiRes.ok && aiData?.ok && aiData?.analysis) {
                    aiAnalysis = aiData.analysis;
                } else {
                    aiAnalysis = null;
                }
            } finally {
                clearTimeout(timer);
            }
        } catch {
            aiAnalysis = null;
        }

        const rawScores: any =
            aiAnalysis?.scores && typeof aiAnalysis.scores === "object"
                ? aiAnalysis.scores
                : {};

        const pickScore = (keys: string[]): number | null => {
            for (const k of keys) {
                const v = rawScores?.[k];
                const n = typeof v === "number" ? v : Number(v);
                if (Number.isFinite(n)) return n;
            }
            return null;
        };

        const clamp01 = (n: number): number => {
            const x = Math.round(n);
            return Math.max(0, Math.min(100, x));
        };

        const normalizedScores = {
            pronunciation: clamp01(
                pickScore(["pronunciation", "Pronunciation", "pronunciation_score", "pronunciationScore"]) ?? 0
            ),
            fluency: clamp01(pickScore(["fluency", "Fluency", "fluency_score", "fluencyScore"]) ?? 0),
            grammar: clamp01(pickScore(["grammar", "Grammar", "grammar_score", "grammarScore"]) ?? 0),
            vocabulary: clamp01(
                pickScore(["vocabulary", "Vocabulary", "vocab", "vocab_score", "vocabulary_score", "vocabularyScore"]) ?? 0
            ),
        };

        const aiComment =
            typeof aiAnalysis?.feedback === "string"
                ? aiAnalysis.feedback
                : (typeof aiAnalysis?.comment === "string" ? aiAnalysis.comment : "");
        const lang = clientLanguage === "tr" ? "tr" : "en";
        const isFlat50 =
            normalizedScores.pronunciation === 50 &&
            normalizedScores.fluency === 50 &&
            normalizedScores.grammar === 50 &&
            normalizedScores.vocabulary === 50 &&
            !aiComment.trim();

        const heuristic = (msgs: string[]) => {
            const text = (Array.isArray(msgs) ? msgs : []).filter(Boolean).join(" ").trim();
            if (!text) {
                return {
                    scores: { pronunciation: 0, fluency: 0, grammar: 0, vocabulary: 0 },
                    comment: "",
                };
            }

            const words = (text.toLowerCase().match(/[a-z']+/g) || []).filter(Boolean);
            const total = words.length;
            const uniq = new Set(words).size;
            const diversity = total ? uniq / total : 0;
            const avgWordLen = total ? words.reduce((s, w) => s + w.length, 0) / total : 0;

            const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
            const sentCount = Math.max(1, sentences.length);
            const avgSentLen = total ? total / sentCount : 0;

            const connectorSet = new Set([
                "because",
                "so",
                "but",
                "and",
                "or",
                "however",
                "although",
                "though",
                "therefore",
                "then",
                "also",
                "moreover",
                "instead",
                "for",
                "example",
            ]);
            const connectorCount = words.reduce((c, w) => c + (connectorSet.has(w) ? 1 : 0), 0);
            const connectorRatio = connectorCount / Math.max(1, total);
            const longWordRatio = words.filter((w) => w.length >= 7).length / Math.max(1, total);

            const commonMisspellings = new Set([
                "definately",
                "definetely",
                "teh",
                "becouse",
                "wich",
                "recieve",
                "seperately",
                "occured",
                "alot",
            ]);
            const misspellCount = words.reduce((c, w) => c + (commonMisspellings.has(w) ? 1 : 0), 0);
            const repeated = /\b(\w+)\s+\1\b/i.test(text);

            let pron = 60 + (avgWordLen - 4.5) * 6 - misspellCount * 10;
            let flu = 45 + Math.min(28, avgSentLen * 1.6) + Math.min(12, connectorRatio * 200);
            let gram = 50 + Math.min(18, sentCount * 2.5);
            let vocab = 40 + Math.min(35, diversity * 70) + Math.min(15, longWordRatio * 200);

            if (sentCount <= 1 && total >= 25) {
                flu -= 8;
                gram -= 8;
            }
            if (repeated) {
                flu -= 6;
                gram -= 6;
            }
            if (total <= 6) {
                flu -= 10;
                vocab -= 10;
            }

            const scores = {
                pronunciation: clamp01(pron),
                fluency: clamp01(flu),
                grammar: clamp01(gram),
                vocabulary: clamp01(vocab),
            };

            const comment =
                scores.fluency < 55 || scores.grammar < 55
                    ? "Try writing complete sentences and add connectors like 'because' or 'so'."
                    : "Good clarity. To improve further, use more connectors and varied vocabulary.";

            return { scores, comment };
        };

        const computeStats = (msgs: string[]) => {
            const list = (Array.isArray(msgs) ? msgs : []).filter((x) => typeof x === "string" && x.trim());
            const text = list.join(" ").trim();

            const words = (text.toLowerCase().match(/[a-z']+/g) || []).filter(Boolean);
            const totalWords = words.length;
            const uniqueWords = new Set(words).size;
            const diversity = totalWords ? uniqueWords / totalWords : 0;
            const avgWordLen = totalWords ? words.reduce((s, w) => s + w.length, 0) / totalWords : 0;

            const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
            const sentenceCount = Math.max(1, sentences.length);
            const avgSentenceLen = totalWords ? totalWords / sentenceCount : 0;

            const connectorSet = new Set([
                "because",
                "so",
                "but",
                "and",
                "or",
                "however",
                "although",
                "though",
                "therefore",
                "then",
                "also",
                "moreover",
                "instead",
                "for",
                "example",
            ]);
            const connectorCount = words.reduce((c, w) => c + (connectorSet.has(w) ? 1 : 0), 0);
            const connectorRatio = connectorCount / Math.max(1, totalWords);

            const longWordRatio = words.filter((w) => w.length >= 7).length / Math.max(1, totalWords);

            const hasNonEnglishChars = /[çğıöşüİ]/i.test(text);
            const repeatedWord = /\b(\w+)\s+\1\b/i.test(text);

            const countRe = (re: RegExp) => {
                const m = text.toLowerCase().match(re);
                return m ? m.length : 0;
            };

            // Very common learner errors (pattern based, not exhaustive)
            const errorSignals = {
                iAmAgree: countRe(/\bi\s+am\s+agree\b/g),
                iAmGo: countRe(/\bi\s+am\s+go\b/g),
                heSheGo: countRe(/\b(he|she|it)\s+go\b/g),
                noVerb: countRe(/\bi\s+no\b/g),
                haveYears: countRe(/\bi\s+have\s+\d+\s+years\b/g),
                wrongPrepWeekend: countRe(/\bin\s+the\s+weekend\b/g),
                wrongPrepMarried: countRe(/\bmarried\s+with\b/g),
                accordingToMe: countRe(/\baccording\s+to\s+me\b/g),
            };
            const errorCount = Object.values(errorSignals).reduce((a, b) => a + b, 0);

            return {
                messageCount: list.length,
                text,
                totalWords,
                uniqueWords,
                diversity,
                avgWordLen,
                sentenceCount,
                avgSentenceLen,
                connectorCount,
                connectorRatio,
                longWordRatio,
                hasNonEnglishChars,
                repeatedWord,
                errorSignals,
                errorCount,
            };
        };

        const stats = computeStats(userMessages);

        const heuristicV2 = (s: ReturnType<typeof computeStats>) => {
            if (!s.text) {
                return {
                    scores: { pronunciation: 0, fluency: 0, grammar: 0, vocabulary: 0 },
                    summary: "",
                };
            }

            // Data sufficiency penalties
            const lowData = s.messageCount < 3 || s.totalWords < 35;
            const veryLowData = s.messageCount < 2 || s.totalWords < 18;

            // Base scores from text features
            let pronunciation = 62 + (s.avgWordLen - 4.5) * 5;
            let fluency = 35 + Math.min(35, s.avgSentenceLen * 1.8) + Math.min(15, s.connectorRatio * 220);
            let grammar = 55 + Math.min(15, s.sentenceCount * 2.0) - s.errorCount * 6;
            let vocabulary = 40 + Math.min(35, s.diversity * 80) + Math.min(15, s.longWordRatio * 220);

            // Very short / telegraphic answers usually indicate weak grammar/fluency.
            if (s.avgSentenceLen > 0 && s.avgSentenceLen < 5) {
                fluency -= 10;
                grammar -= 12;
                vocabulary -= 6;
            }

            // Low lexical diversity on sufficiently long text often indicates repetition.
            if (s.totalWords >= 22 && s.diversity > 0 && s.diversity < 0.42) {
                vocabulary -= 10;
                fluency -= 6;
            }

            if (s.repeatedWord) {
                fluency -= 8;
                vocabulary -= 6;
            }

            if (s.hasNonEnglishChars) {
                // user is likely speaking Turkish; penalize because task is English practice
                grammar -= 10;
                fluency -= 10;
            }

            if (veryLowData) {
                fluency -= 18;
                vocabulary -= 18;
                grammar -= 12;
                pronunciation -= 8;
            } else if (lowData) {
                fluency -= 10;
                vocabulary -= 10;
                grammar -= 6;
                pronunciation -= 4;
            }

            const clamp = (n: number) => clamp01(n);
            const scores = {
                pronunciation: clamp(pronunciation),
                fluency: clamp(fluency),
                grammar: clamp(grammar),
                vocabulary: clamp(vocabulary),
            };

            const summary = (() => {
                if (veryLowData) {
                    return lang === "tr"
                        ? "Henüz çok az konuşma var. Daha net analiz için 3-5 kısa cümle daha söyle." 
                        : "There is very little speech so far. For a reliable analysis, say 3–5 more short sentences.";
                }
                if (lowData) {
                    return lang === "tr"
                        ? "Konuşma miktarı az; analiz sınırlı olabilir. Biraz daha uzun cevaplar ver." 
                        : "Not much speech yet; the analysis may be limited. Try giving slightly longer answers.";
                }
                if (s.errorCount >= 3) {
                    return lang === "tr"
                        ? "Bazı tekrar eden dilbilgisi kalıpları var; hedefli çalışırsan hızlı düzelir." 
                        : "There are repeated grammar patterns; with targeted practice you can fix them quickly.";
                }
                const avg = Math.round((scores.pronunciation + scores.fluency + scores.grammar + scores.vocabulary) / 4);
                if (avg >= 80) {
                    return lang === "tr"
                        ? "Genel olarak güçlü bir performans; akıcılık ve kelime çeşitliliği iyi." 
                        : "Overall strong performance; your fluency and vocabulary range are good.";
                }
                return lang === "tr"
                    ? "Genel performans orta seviyede; en zayıf 1-2 alana odaklanarak hızlı geliştirebiliriz." 
                    : "Overall performance is intermediate; you can improve fast by focusing on your weakest 1–2 areas.";
            })();

            return { scores, summary };
        };

        const heur2 = heuristicV2(stats);

        const blend = (aiScore: number, hScore: number) => {
            const ai = Number.isFinite(aiScore) ? aiScore : 0;
            const h = Number.isFinite(hScore) ? hScore : 0;
            // Heuristic should drive dynamics; AI can slightly influence when it is non-flat.
            return clamp01(h * 0.75 + ai * 0.25);
        };

        const hasAiScores =
            aiAnalysis &&
            rawScores &&
            (Number.isFinite(Number(rawScores?.pronunciation)) ||
                Number.isFinite(Number(rawScores?.fluency)) ||
                Number.isFinite(Number(rawScores?.grammar)) ||
                Number.isFinite(Number(rawScores?.vocabulary)));

        const capAiToHeuristic = (aiScore: number, hScore: number) => {
            const ai = Number.isFinite(aiScore) ? aiScore : hScore;
            const h = Number.isFinite(hScore) ? hScore : 0;
            const lowData = stats.messageCount < 3 || stats.totalWords < 35;
            const maxBoost = lowData ? 6 : 12;
            // Prevent overly optimistic AI scores from masking poor conversation quality.
            return clamp01(Math.min(ai, h + maxBoost));
        };

        // If AI returned a flat 50 response (common when the AI service falls back), ignore it.
        // Otherwise, blend AI with heuristic so results are dynamic but stable.
        const finalScores = (!hasAiScores || isFlat50)
            ? heur2.scores
            : {
                pronunciation: blend(
                    capAiToHeuristic(normalizedScores.pronunciation, heur2.scores.pronunciation),
                    heur2.scores.pronunciation
                ),
                fluency: blend(
                    capAiToHeuristic(normalizedScores.fluency, heur2.scores.fluency),
                    heur2.scores.fluency
                ),
                grammar: blend(
                    capAiToHeuristic(normalizedScores.grammar, heur2.scores.grammar),
                    heur2.scores.grammar
                ),
                vocabulary: blend(
                    capAiToHeuristic(normalizedScores.vocabulary, heur2.scores.vocabulary),
                    heur2.scores.vocabulary
                ),
            };

        const baseComment = (heur2.summary || aiComment || "").trim();

        const buildDetailedFeedback = (scores: any, summary: string, s0: any) => {
            const s = scores || {};
            const p = typeof s.pronunciation === "number" ? s.pronunciation : 0;
            const f = typeof s.fluency === "number" ? s.fluency : 0;
            const g = typeof s.grammar === "number" ? s.grammar : 0;
            const v = typeof s.vocabulary === "number" ? s.vocabulary : 0;

            const st = (s0 && typeof s0 === "object") ? s0 : {};
            const msgCount = typeof st.messageCount === "number" ? st.messageCount : 0;
            const totalWords = typeof st.totalWords === "number" ? st.totalWords : 0;
            const errSignals = (st.errorSignals && typeof st.errorSignals === "object") ? st.errorSignals : {};
            const errCount = typeof st.errorCount === "number" ? st.errorCount : 0;
            const veryLowData = msgCount < 2 || totalWords < 18;
            const lowData = msgCount < 3 || totalWords < 35;

            const items = [
                { k: "pronunciation", labelEn: "Pronunciation", labelTr: "Telaffuz", score: p },
                { k: "fluency", labelEn: "Fluency", labelTr: "Akıcılık", score: f },
                { k: "grammar", labelEn: "Grammar", labelTr: "Dilbilgisi", score: g },
                { k: "vocabulary", labelEn: "Vocabulary", labelTr: "Kelime Haznesi", score: v },
            ];

            const strengths = items.filter((x) => x.score >= 75);
            const needsWork = items.filter((x) => x.score < 65).sort((a, b) => a.score - b.score);
            const topNeeds = needsWork.slice(0, 2);

            const label = (x: any) => (lang === "tr" ? x.labelTr : x.labelEn);

            const mk = {
                title: lang === "tr" ? "Detaylı Geri Bildirim" : "Detailed Feedback",
                summary: lang === "tr" ? "Özet" : "Summary",
                strengths: lang === "tr" ? "Güçlü Yönler" : "Strengths",
                improve: lang === "tr" ? "Gelişim Alanları" : "Areas to Improve",
                exercises: lang === "tr" ? "Önerilen Egzersizler" : "Suggested Exercises",
                praiseStrong: lang === "tr" ? "Genel olarak çok iyi gidiyorsun — bu seviyeyi koru!" : "Overall you’re doing very well — keep it up!",
                praise: lang === "tr" ? "İyi gidiyorsun — düzenli tekrar ile hızlı gelişirsin." : "You’re doing well — with consistent practice you’ll improve quickly.",
            };

            const summaryLine = summary
                ? summary
                : (lang === "tr"
                    ? "Genel performansın orta seviyede. Şimdi en zayıf alanlarına odaklanarak hızlı geliştirebiliriz."
                    : "Your overall performance is at an intermediate level. We can improve fastest by targeting your weakest areas.");

            const specificFixes: string[] = [];
            const pushFix = (k: keyof typeof errSignals, tr: string, en: string) => {
                const n = typeof (errSignals as any)?.[k] === "number" ? (errSignals as any)[k] : 0;
                if (n > 0) specificFixes.push(lang === "tr" ? `- ${tr}` : `- ${en}`);
            };

            pushFix(
                "iAmAgree" as any,
                "Hata: 'I am agree' yerine 'I agree' kullan.",
                "Fix: Use 'I agree' (not 'I am agree')."
            );
            pushFix(
                "iAmGo" as any,
                "Hata: 'I am go' yerine 'I am going' veya 'I go' kullan.",
                "Fix: Use 'I am going' or 'I go' (not 'I am go')."
            );
            pushFix(
                "heSheGo" as any,
                "Hata: 'He/She go' yerine 'He/She goes' kullan.",
                "Fix: Use 'He/She goes' (not 'He/She go')."
            );
            pushFix(
                "haveYears" as any,
                "Hata: 'I have 20 years' yerine 'I am 20 years old' kullan.",
                "Fix: Use 'I am 20 years old' (not 'I have 20 years')."
            );
            pushFix(
                "wrongPrepMarried" as any,
                "Hata: 'married with' yerine 'married to' kullan.",
                "Fix: Use 'married to' (not 'married with')."
            );
            pushFix(
                "accordingToMe" as any,
                "İpucu: 'According to me' yerine 'In my opinion' daha doğal.",
                "Tip: 'In my opinion' is more natural than 'According to me'."
            );

            const strengthLines = strengths.length
                ? strengths.map((x) => `- ${label(x)}: ${x.score}%`)
                : [lang === "tr" ? "- Güçlü yönlerin var; daha uzun ve çeşitli cümlelerle daha net ortaya çıkacak." : "- You have strengths; they’ll show more clearly with longer and more varied sentences."];

            const improveLines = (topNeeds.length ? topNeeds : items.sort((a, b) => a.score - b.score).slice(0, 2)).map(
                (x) => `- ${label(x)}: ${x.score}%`
            );

            const ex: string[] = [];

            const addPron = () => {
                if (lang === "tr") {
                    ex.push("- (Telaffuz) Shadowing: 30 saniyelik bir ses kaydını dinle, aynı hızda tekrar et ve kendini kaydet.");
                    ex.push("- (Telaffuz) Minimal pairs: benzer sesleri (örn. ship/sheep) 10 tekrar çalış.");
                } else {
                    ex.push("- (Pronunciation) Shadowing: listen to a 30s clip, repeat at the same pace, record yourself.");
                    ex.push("- (Pronunciation) Minimal pairs: practice similar sounds (e.g., ship/sheep) for 10 repetitions.");
                }
            };

            const addFlu = () => {
                if (lang === "tr") {
                    ex.push("- (Akıcılık) 4-3-2 tekniği: aynı konuyu 4 dk, 3 dk, 2 dk anlat (her turda daha akıcı olursun).");
                    ex.push("- (Akıcılık) Cümle kalıpları: 'I think...', 'In my opinion...', 'Because...' ile 10 cümle kur.");
                } else {
                    ex.push("- (Fluency) 4-3-2 drill: speak on the same topic for 4min, then 3min, then 2min.");
                    ex.push("- (Fluency) Sentence starters: make 10 sentences using 'I think...', 'In my opinion...', 'Because...'.");
                }
            };

            const addGram = () => {
                if (lang === "tr") {
                    ex.push("- (Dilbilgisi) Zaman çalışması: 5 cümleyi Present → Past → Future çevir.");
                    ex.push("- (Dilbilgisi) Hata düzeltme: Son 5 mesajından 3 cümleyi yeniden yaz ve daha doğru hale getir.");
                } else {
                    ex.push("- (Grammar) Tense drill: rewrite 5 sentences from Present → Past → Future.");
                    ex.push("- (Grammar) Fix-and-repeat: rewrite 3 sentences from your last 5 messages more correctly.");
                }
            };

            const addVocab = () => {
                if (lang === "tr") {
                    ex.push("- (Kelime) Konu bazlı liste: Bugünkü konu için 10 kelime/kolokasyon çıkar ve 5 cümlede kullan.");
                    ex.push("- (Kelime) Tekrarı azalt: Her mesajında 1 cümleyi eş anlamlıyla yeniden yaz.");
                } else {
                    ex.push("- (Vocabulary) Topic list: pick today’s topic, collect 10 words/collocations and use them in 5 sentences.");
                    ex.push("- (Vocabulary) Reduce repetition: rewrite 1 sentence per message using synonyms.");
                }
            };

            if (veryLowData) {
                if (lang === "tr") {
                    ex.push("- (Konuşma) Analiz için önce 3-5 kısa cümle daha söyle (her biri 6-12 kelime).");
                    ex.push("- (Konuşma) 1 dakika: Bugün ne yaptığını 5 cümleyle anlat.");
                } else {
                    ex.push("- (Speaking) First, say 3–5 more short sentences (6–12 words each) so we have enough data.");
                    ex.push("- (Speaking) 1-minute task: describe your day in 5 sentences.");
                }
            } else {
                const targets = new Set((topNeeds.length ? topNeeds : items.sort((a, b) => a.score - b.score).slice(0, 2)).map((x) => x.k));
                if (targets.has("pronunciation")) addPron();
                if (targets.has("fluency")) addFlu();
                if (targets.has("grammar")) addGram();
                if (targets.has("vocabulary")) addVocab();
            }

            if (!ex.length) {
                addFlu();
                addVocab();
            }

            const praiseLine =
                strengths.length >= 3
                    ? mk.praiseStrong
                    : (lowData
                        ? (lang === "tr" ? "İpucu: Daha doğru sonuç için biraz daha konuşalım." : "Tip: Let’s talk a bit more for a more accurate result.")
                        : mk.praise);

            const full = [
                `${mk.title}`,
                `${mk.summary}: ${summaryLine}`,
                "",
                `${mk.strengths}:`,
                ...strengthLines,
                ...(specificFixes.length
                    ? ["", (lang === "tr" ? "Tespit Edilen Spesifik Düzeltmeler:" : "Specific Fixes Detected:"), ...specificFixes]
                    : []),
                "",
                `${mk.improve}:`,
                ...improveLines,
                "",
                `${mk.exercises}:`,
                ...ex,
                "",
                praiseLine,
            ].join("\n");

            const spokenFocus = topNeeds.length ? topNeeds : items.sort((a, b) => a.score - b.score).slice(0, 2);
            const spoken = lang === "tr"
                ? (veryLowData
                    ? "Şu an veri az, bu yüzden önce 3-5 kısa cümle daha söyle. Sonra en zayıf alanlarına göre hedefli egzersiz önereceğim."
                    : `Özetle, ${spokenFocus.map((x) => label(x)).join(" ve ")} alanlarına odaklanırsan hızlı gelişirsin. Bugün 10 dakika shadowing ve 4-3-2 tekniğini dene.`)
                : (veryLowData
                    ? "There isn’t enough data yet. Say 3–5 more short sentences first, then I’ll give targeted exercises based on your weakest areas."
                    : `In short, you’ll improve fastest by focusing on ${spokenFocus.map((x) => label(x)).join(" and ")}. Today, try 10 minutes of shadowing and the 4-3-2 fluency drill.`);

            return { full, spoken };
        };

        // If AI provided full feedback, use it; otherwise use our deterministic detailed fallback.
        const detailed =
            aiAnalysis && (typeof aiAnalysis?.feedback === "string" || typeof aiAnalysis?.spoken_feedback === "string")
                ? {
                    full: typeof aiAnalysis.feedback === "string" ? aiAnalysis.feedback : "",
                    spoken: typeof aiAnalysis.spoken_feedback === "string" ? aiAnalysis.spoken_feedback : "",
                }
                : buildDetailedFeedback(finalScores, baseComment, stats);

        // Store comprehensive analysis in the messages table
        try {
            const messageRepo = AppDataSource.getRepository(Message);
            const conversationMessages = await messageRepo.find({
                where: { conversationId: sessionId },
                order: { createdAt: "DESC" }
            });

            // Store analysis in the most recent AI message
            const latestAiMessage = conversationMessages.find(m => m.role === "ai");
            if (latestAiMessage) {
                const analysisData = {
                    scores: {
                        pronunciation: finalScores.pronunciation,
                        fluency: finalScores.fluency,
                        grammar: finalScores.grammar,
                        vocabulary: finalScores.vocabulary,
                        coherence: Math.round((finalScores.fluency + finalScores.grammar) / 2),
                        accuracy: Math.round((finalScores.grammar + finalScores.pronunciation) / 2),
                    },
                    strengths: aiAnalysis?.strengths || [],
                    weaknesses: aiAnalysis?.weaknesses || [],
                    suggestions: aiAnalysis?.suggestions || [],
                    detailedFeedback: detailed.full,
                    timestamp: new Date().toISOString(),
                };

                latestAiMessage.analysis = analysisData;
                await messageRepo.save(latestAiMessage);
            }
        } catch (dbError) {
            console.error("Failed to save analysis to DB:", dbError);
        }

        // Persist latest skill scores for Reports graph (per-user)
        // This makes Refresh Analysis immediately reflect on Reports and remain after reload.
        try {
            const userRepo = AppDataSource.getRepository(User);
            const perfRepo = AppDataSource.getRepository(UserPerformance);

            const u = await userRepo.findOneBy({ id: userId as string } as any);
            const isGuest = (u as any)?.isGuest || false;
            if (!isGuest) {
                let perf = await perfRepo.findOneBy({ userId: userId as string } as any);
                if (!perf) {
                    perf = perfRepo.create({ userId: userId as string } as any) as any;
                }
                (perf as any).pronunciationScore = finalScores.pronunciation;
                (perf as any).fluencyScore = finalScores.fluency;
                (perf as any).grammarScore = finalScores.grammar;
                (perf as any).vocabularyScore = finalScores.vocabulary;
                await perfRepo.save(perf as any);
            }
        } catch (perfError) {
            console.error("Failed to persist latest analysis scores:", perfError);
        }

        return res.json({
            success: true,
            data: {
                scores: finalScores,
                feedback: detailed.full,
                spoken_feedback: detailed.spoken,
            },
        });
    } catch (error) {
        console.error("Conversation analysis error:", error);
        return res.status(500).json({ success: false, message: "Failed to generate analysis" });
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

        // Check if user is guest - guests cannot access chat history
        const userRepo = AppDataSource.getRepository(User);
        const user = await userRepo.findOneBy({ id: userId as string });
        if (user?.isGuest) {
            return res.json({
                success: true,
                data: [] // Return empty array for guest users
            });
        }

        const conversationRepo = AppDataSource.getRepository(Conversation);

        // Kullanıcının sohbetlerini bul, en yeni en üstte olsun
        const conversations = await conversationRepo.find({
            where: { userId: userId as string },
            order: { startedAt: "DESC" }, // Yeniden eskiye
            select: {
                id: true,
                mode: true,
                title: true,
                level: true,
                startedAt: true,
                status: true
                // Mesajları çekmiyoruz, sadece başlıkları listelemek için bu yeterli
            }
        });

        // Frontend'in beklediği formata çevirelim (Title uyduralım veya modunu yazalım)
        const formattedConversations = conversations.map(conv => ({
            id: conv.id,
            mode: conv.mode,
            level: (conv as any).level,
            title: (conv as any).title && String((conv as any).title).trim()
                ? String((conv as any).title).trim()
                : (conv.mode === "daily" ? "Daily Conversation" : 
                   conv.mode === "interview" ? "Job Interview" : 
                   conv.mode === "academic" ? "Academic English" : "Practice Chat"),
            date: conv.startedAt,
            preview: "Chat history..." // İstersen buraya son mesajı çekmek için ekstra sorgu atılabilir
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

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayKey = today.toISOString().split("T")[0];
        const liveMinutesDateKey = stats?.liveMinutesDate ? new Date(stats.liveMinutesDate).toISOString().split("T")[0] : "";
        const todayLiveMinutes = liveMinutesDateKey === todayKey ? (stats?.liveMinutesToday || 0) : 0;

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

                todayLiveMinutes,
                liveStreak: stats?.liveCurrentStreak || 0,
                liveLongestStreak: stats?.liveLongestStreak || 0,
                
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

// MEVCUT KODDAKİ "/api/dashboard/live-minutes" ENDPOINT'İNİ BUL VE BUNUNLA DEĞİŞTİR:

app.post("/api/dashboard/live-minutes", async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        if (!userId) return res.status(401).json({ success: false, message: "User ID gerekli" });

        const minutesRaw = (req.body as any)?.minutes;
        const minutes = typeof minutesRaw === "number" ? minutesRaw : Number(minutesRaw);
        const add = Number.isFinite(minutes) ? Math.max(0, Math.round(minutes)) : 0;
        
        if (add <= 0) {
            return res.json({ success: true, data: { added: 0 } });
        }

        const perfRepo = AppDataSource.getRepository(UserPerformance);
        
        // Veriyi çekiyoruz
        let perf = await perfRepo.findOneBy({ userId: userId as string } as any);
        
        // Eğer veri yoksa oluşturuyoruz (Buraya 'as UserPerformance' ekledik)
        if (!perf) {
            // 'as unknown' ekleyerek TypeScript kontrolünü aşıyoruz
perf = perfRepo.create({ userId: userId as string } as any) as unknown as UserPerformance;
        }

        // TypeScript'in "Object possibly null" hatasını önlemek için her şeyi if (perf) içine alıyoruz
        if (perf) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const todayKey = today.toISOString().split("T")[0];
            
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayKey = yesterday.toISOString().split("T")[0];

            const liveMinutesDateKey = perf.liveMinutesDate ? new Date(perf.liveMinutesDate).toISOString().split("T")[0] : "";
            
            if (liveMinutesDateKey !== todayKey) {
                perf.liveMinutesToday = 0;
                perf.liveMinutesDate = today;
            }
            
            // Güvenli toplama işlemi
            perf.liveMinutesToday = (typeof perf.liveMinutesToday === "number" ? perf.liveMinutesToday : 0) + add;

            const lastActiveKey = perf.liveLastActiveDate ? new Date(perf.liveLastActiveDate).toISOString().split("T")[0] : "";
            
            if (lastActiveKey === todayKey) {
                // Bugün zaten aktif olmuş, streak değişmez
            } else if (lastActiveKey === yesterdayKey) {
                // Dün aktifti, bugün de girdi -> streak artar
                perf.liveCurrentStreak = (typeof perf.liveCurrentStreak === "number" ? perf.liveCurrentStreak : 0) + 1;
            } else {
                // Zincir kırılmış veya ilk gün
                perf.liveCurrentStreak = 1;
            }
            
            perf.liveLastActiveDate = today;
            
            perf.liveLongestStreak = Math.max(
                typeof perf.liveLongestStreak === "number" ? perf.liveLongestStreak : 0,
                typeof perf.liveCurrentStreak === "number" ? perf.liveCurrentStreak : 0
            );

            await perfRepo.save(perf);

            return res.json({
                success: true,
                data: {
                    todayLiveMinutes: perf.liveMinutesToday || 0,
                    liveStreak: perf.liveCurrentStreak || 0,
                    liveLongestStreak: perf.liveLongestStreak || 0,
                }
            });
        } else {
            // Teorik olarak buraya düşmemesi lazım ama TypeScript için return ekliyoruz
            return res.status(500).json({ success: false, message: "Performance record could not be created" });
        }

    } catch (error) {
        console.error("Dashboard live-minutes error:", error);
        return res.status(500).json({ success: false, message: "Failed to save live minutes" });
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
        // Not: status her zaman "completed" olmayabiliyor ("ended" / "active" vs.).
        // Reports için gerçek bitmiş oturumları endedAt üzerinden filtreliyoruz.
        const conversations = await conversationRepo.find({
            where: {
                userId: userId as string,
            }
        });

        const filteredConversations = conversations.filter(conv => {
            if (!conv.endedAt) return false;
            const convDate = new Date(conv.startedAt);
            return convDate >= startDate && convDate <= now;
        });

        // Tüm konuşmalardan süreyi ve kayıtlı skorları topla
        // Not: Skorlar DB'de genelde AI mesajlarında tutuluyor (Message.role === 'ai').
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

            const aiMessages = messages.filter((m: any) => m.role === "ai");
            aiMessages.forEach((msg: any) => {
                const p = typeof msg.pronunciationScore === "number" ? msg.pronunciationScore : null;
                const f = typeof msg.fluencyScore === "number" ? msg.fluencyScore : null;
                const g = typeof msg.grammarScore === "number" ? msg.grammarScore : null;
                if (p === null || f === null || g === null) return;
                totalPronunciation += p;
                totalFluency += f;
                totalGrammar += g;
                scoredCount++;
            });

            if (conv.endedAt && conv.startedAt) {
                totalDuration += Math.round((new Date(conv.endedAt).getTime() - new Date(conv.startedAt).getTime()) / 60000);
            }
        }

        // Kullanıcı mesajlarını (metin) ve mevcut skorları topla
        const allUserMessages: string[] = [];
        const allPronunciationScores: number[] = [];
        const allFluencyScores: number[] = [];
        const allGrammarScores: number[] = [];
        const allVocabularyScores: number[] = [];
        const allCoherenceScores: number[] = [];
        const allAccuracyScores: number[] = [];

        for (const conv of filteredConversations) {
            const messages = await messageRepo.find({
                where: { conversationId: conv.id }
            });

            const userMessages = messages.filter((m: any) => m.role === "user");
            userMessages.forEach((msg: any) => {
                if (msg.content) allUserMessages.push(msg.content);
            });

            const aiMessages = messages.filter((m: any) => m.role === "ai");
            aiMessages.forEach((msg: any) => {
                // Read from analysis JSON column if available
                if (msg.analysis && typeof msg.analysis === "object" && msg.analysis.scores) {
                    const scores = msg.analysis.scores;
                    if (typeof scores.pronunciation === "number") allPronunciationScores.push(scores.pronunciation);
                    if (typeof scores.fluency === "number") allFluencyScores.push(scores.fluency);
                    if (typeof scores.grammar === "number") allGrammarScores.push(scores.grammar);
                    if (typeof scores.vocabulary === "number") allVocabularyScores.push(scores.vocabulary);
                    if (typeof scores.coherence === "number") allCoherenceScores.push(scores.coherence);
                    if (typeof scores.accuracy === "number") allAccuracyScores.push(scores.accuracy);
                } else {
                    // Fallback to old columns
                    if (typeof msg.pronunciationScore === "number") allPronunciationScores.push(msg.pronunciationScore);
                    if (typeof msg.fluencyScore === "number") allFluencyScores.push(msg.fluencyScore);
                    if (typeof msg.grammarScore === "number") allGrammarScores.push(msg.grammarScore);
                }
            });
        }

        // AI ile skills analizi yap
        let aiSkills = {
            pronunciation: 0,
            fluency: 0,
            grammar: 0,
            vocabulary: 0,
        };
        let aiComment = "";

        // Prefer latest persisted scores (set by Practice Chat -> Refresh Analysis)
        try {
            let perf = await perfRepo.findOneBy({ userId: userId as string } as any);
            if (!perf) {
                perf = await perfRepo.findOneBy({ userId: String(userId) } as any);
            }
            const p = typeof (perf as any)?.pronunciationScore === "number" ? (perf as any).pronunciationScore : 0;
            const f = typeof (perf as any)?.fluencyScore === "number" ? (perf as any).fluencyScore : 0;
            const g = typeof (perf as any)?.grammarScore === "number" ? (perf as any).grammarScore : 0;
            const v = typeof (perf as any)?.vocabularyScore === "number" ? (perf as any).vocabularyScore : 0;
            const sum = p + f + g + v;
            if (sum > 0) {
                aiSkills = {
                    pronunciation: Math.round(p),
                    fluency: Math.round(f),
                    grammar: Math.round(g),
                    vocabulary: Math.round(v),
                };
            }
        } catch (perfReadError) {
            console.error("Failed to read persisted performance scores:", perfReadError);
        }

        const heuristicFromText = (msgs: string[]) => {
            const text = (Array.isArray(msgs) ? msgs : []).filter(Boolean).join(" ").trim();
            if (!text) return { pronunciation: 0, fluency: 0, grammar: 0, vocabulary: 0 };

            const words = (text.toLowerCase().match(/[a-z']+/g) || []).filter(Boolean);
            const total = words.length;
            const uniq = new Set(words).size;
            const diversity = total ? uniq / total : 0;
            const avgWordLen = total ? words.reduce((s, w) => s + w.length, 0) / total : 0;
            const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
            const sentCount = Math.max(1, sentences.length);
            const avgSentLen = total ? total / sentCount : 0;

            const connectorSet = new Set(["because", "so", "but", "and", "or", "however", "although", "therefore", "then", "also", "for", "example"]);
            const connectorCount = words.reduce((c, w) => c + (connectorSet.has(w) ? 1 : 0), 0);
            const connectorRatio = connectorCount / Math.max(1, total);
            const longWordRatio = words.filter((w) => w.length >= 7).length / Math.max(1, total);

            let pronunciation = 58 + (avgWordLen - 4.5) * 6;
            let fluency = 35 + Math.min(35, avgSentLen * 1.8) + Math.min(15, connectorRatio * 220);
            let grammar = 52 + Math.min(14, sentCount * 2.0);
            let vocabulary = 40 + Math.min(35, diversity * 80) + Math.min(15, longWordRatio * 220);

            if (avgSentLen > 0 && avgSentLen < 5) {
                fluency -= 10;
                grammar -= 12;
                vocabulary -= 6;
            }

            const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
            return {
                pronunciation: clamp(pronunciation),
                fluency: clamp(fluency),
                grammar: clamp(grammar),
                vocabulary: clamp(vocabulary),
            };
        };

        if (allUserMessages.length > 0 &&
            ((Number(aiSkills.pronunciation) || 0) +
                (Number(aiSkills.fluency) || 0) +
                (Number(aiSkills.grammar) || 0) +
                (Number(aiSkills.vocabulary) || 0)) <= 0) {
            try {
                const AI_API_BASE_URL = process.env.AI_API_URL || "http://127.0.0.1:8000/api";
                const aiResponse = await fetch(`${AI_API_BASE_URL}/analyze-skills`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        user_messages: allUserMessages.slice(0, 40),
                        pronunciation_scores: allPronunciationScores,
                        fluency_scores: allFluencyScores,
                        grammar_scores: allGrammarScores,
                    }),
                });

                if (aiResponse.ok) {
                    const aiData = await aiResponse.json() as {
                        ok?: boolean;
                        skills?: { pronunciation: number; fluency: number; grammar: number; vocabulary: number };
                        comment?: string;
                    };
                    if (aiData.ok && aiData.skills) {
                        aiSkills = aiData.skills;
                        aiComment = aiData.comment || "";
                    }
                }
            } catch (aiError) {
                console.error("AI skills analysis error:", aiError);
                // Fallback: metinden hızlı heuristic üret
                aiSkills = heuristicFromText(allUserMessages);
            }
        }

        // Calculate averages from stored analysis data
        const avgCoherence = allCoherenceScores.length > 0
            ? Math.round(allCoherenceScores.reduce((a, b) => a + b, 0) / allCoherenceScores.length)
            : 0;
        const avgAccuracy = allAccuracyScores.length > 0
            ? Math.round(allAccuracyScores.reduce((a, b) => a + b, 0) / allAccuracyScores.length)
            : 0;

        // If we have stored vocabulary scores from analysis, use them
        if (allVocabularyScores.length > 0) {
            aiSkills.vocabulary = Math.round(allVocabularyScores.reduce((a, b) => a + b, 0) / allVocabularyScores.length);
        }

        // If AI returned unusable zeros, use heuristic fallback to avoid empty charts
        const sumSkills =
            (Number(aiSkills.pronunciation) || 0) +
            (Number(aiSkills.fluency) || 0) +
            (Number(aiSkills.grammar) || 0) +
            (Number(aiSkills.vocabulary) || 0);
        if (allUserMessages.length > 0 && (!sumSkills || sumSkills <= 0)) {
            aiSkills = heuristicFromText(allUserMessages);
        }

        const averageScore = Math.round(
            (aiSkills.pronunciation + aiSkills.fluency + aiSkills.grammar + aiSkills.vocabulary) / 4
        );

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
                practiceTime: Math.round(totalDuration / 60),
                sessionsCompleted: filteredConversations.length,
                averageScore: averageScore,
                improvementRate: improvementRate,
                skills: {
                    ...aiSkills,
                    coherence: avgCoherence,
                    accuracy: avgAccuracy,
                },
                comment: aiComment
            }
        });
    } catch (error) {
        console.error("Performance stats error:", error);
        return res.status(500).json({ success: false, error: "Failed to fetch performance stats" });
    }
});

        app.listen(5000, () => {
            console.log("🚀 Server http://localhost:5000 adresinde çalışıyor");
        });
    })
    .catch((error) => {
        console.error("❌ Veritabanı bağlantı hatası:", error);
    });