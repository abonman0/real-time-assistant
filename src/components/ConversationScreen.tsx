import React, { useState, useRef, useEffect } from "react";
import {
  Mic,
  Send,
  Volume2,
  ChevronLeft,
  Settings as SettingsIcon,
  Zap,
  Target,
  BookOpen,
  Headphones,
  Plus,
  MessageSquare,
  MoreVertical,
  Trash2,
  StopCircle,
  Menu,
  X,
} from "lucide-react";
import { conversationAPI, dashboardAPI, getUserId, vocabularyAPI } from "../services/api";
import { useAuth } from "../contexts/AuthContext";

interface ConversationScreenProps {
  language: "en" | "tr";
  mode: "daily" | "interview" | "academic";
  level?: string;
  onBack: () => void;
  sessionId?: string | null;
  initialAccent?: "US" | "UK";
  embedded?: boolean;
  showSessionsSidebar?: boolean;
}

interface Message {
  id: string;
  type: "ai" | "user";
  text: string;
  timestamp: Date;
}

interface Session {
  id: string;
  title: string;
  timestamp: Date;
  messages: Message[];
}

export function ConversationScreen({
  language,
  mode,
  level = "B1",
  onBack,
  sessionId,
  initialAccent,
  embedded = false,
  showSessionsSidebar = true,
}: ConversationScreenProps) {
  const { user } = useAuth();
  const normalizeAccent = (v: any): "US" | "UK" => {
    return v === "UK" ? "UK" : "US";
  };

  const getInitials = (name?: string) => {
    if (!name || typeof name !== "string") return "U";
    const trimmed = name.trim();
    if (!trimmed) return "U";
    const parts = trimmed.split(" ").filter((part) => part.length > 0);
    if (parts.length >= 2) {
      const first = parts[0]?.[0] || "";
      const second = parts[1]?.[0] || "";
      return (first + second).toUpperCase() || "U";
    }
    return trimmed[0]?.toUpperCase() || "U";
  };

  const loadSettings = () => {
    try {
      const raw = window.localStorage.getItem("conversationSettings");
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed;
    } catch {
      return null;
    }
  };

  const getNoiseReductionConstraints = (enabled: boolean) => {
    if (!enabled) {
      return {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      };
    }

    return {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    };
  };

  const [sessions, setSessions] = useState<Session[]>([
    {
      id: "1",
      title: language === "en" ? "Practice Session 1" : "Pratik Oturumu 1",
      timestamp: new Date(Date.now() - 86400000),
      messages: [],
    },
  ]);
  const [currentSessionId, setCurrentSessionId] = useState(sessionId || "");
  const [messages, setMessages] = useState<Message[]>([]);
  const messagesRef = useRef<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [transcription, setTranscription] = useState("");
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHamburgerMenu, setShowHamburgerMenu] = useState(false);
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(
    null
  );
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);

  // Live conversation mode
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [liveStatus, setLiveStatus] = useState<
    "listening" | "speaking" | "idle"
  >("idle");
  const [showScores, setShowScores] = useState(false);

  // Settings
  const initialSettings = loadSettings();
  const [voiceSpeed, setVoiceSpeed] = useState<number>(
    typeof initialSettings?.voiceSpeed === "number" ? initialSettings.voiceSpeed : 1.0
  );
  const [accent, setAccent] = useState<"US" | "UK">(
    normalizeAccent(
      typeof initialAccent === "string"
        ? initialAccent
        : typeof initialSettings?.accent === "string"
        ? initialSettings.accent
        : "US"
    )
  );
  const [micSensitivity, setMicSensitivity] = useState<number>(
    typeof initialSettings?.micSensitivity === "number"
      ? initialSettings.micSensitivity
      : 70
  );
  const [noiseReduction, setNoiseReduction] = useState<boolean>(
    typeof initialSettings?.noiseReduction === "boolean"
      ? initialSettings.noiseReduction
      : true
  );

  const [draftVoiceSpeed, setDraftVoiceSpeed] = useState<number>(voiceSpeed);
  const [draftAccent, setDraftAccent] = useState<"US" | "UK">(accent);
  const [draftMicSensitivity, setDraftMicSensitivity] = useState<number>(micSensitivity);
  const [draftNoiseReduction, setDraftNoiseReduction] = useState<boolean>(noiseReduction);
  const [conversationMode, setConversationMode] = useState<"free" | "guided">(
    "free"
  );

  useEffect(() => {
    if (!initialAccent) return;
    const next = normalizeAccent(initialAccent);
    setAccent(next);
    setDraftAccent(next);
  }, [initialAccent]);

  // Scores
  const [pronunciationScore, setPronunciationScore] = useState(0);
  const [fluencyScore, setFluencyScore] = useState(0);
  const [grammarScore, setGrammarScore] = useState(0);
  const [vocabularyScore, setVocabularyScore] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [analysisSpokenFeedback, setAnalysisSpokenFeedback] = useState("");
  const [isAnalysisLoading, setIsAnalysisLoading] = useState(false);
  const [isFeedbackSpeaking, setIsFeedbackSpeaking] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);

  const getPurposeGreeting = () => {
    const lvl = (level || "B1").toString().toUpperCase();
    const simple = lvl.startsWith("A1") || lvl.startsWith("A2");

    if (mode === "interview") {
      return language === "en"
        ? (simple
            ? "Hi! I am your interviewer. What is your name?"
            : "Hi! I’ll be your interviewer today. Can you tell me about yourself?")
        : (simple
            ? "Merhaba! Ben mülakat yapan kişi olacağım. Adın ne?"
            : "Merhaba! Bugün mülakat yapan kişi olacağım. Kendinden bahseder misin?");
    }

    if (mode === "academic") {
      return language === "en"
        ? (simple
            ? "Hi! Let's practice academic English. What do you study?"
            : "Hi! Let’s practice academic English. What subject are you studying right now?")
        : (simple
            ? "Merhaba! Akademik İngilizce çalışalım. Ne okuyorsun?"
            : "Merhaba! Akademik İngilizce çalışalım. Şu an hangi konuyu çalışıyorsun?");
    }

    return language === "en"
      ? (simple
          ? "Hi! Let's practice English. How are you today?"
          : "Hello! How are you today? What would you like to talk about?")
      : (simple
          ? "Merhaba! İngilizce pratik yapalım. Bugün nasılsın?"
          : "Merhaba! Bugün nasılsın? Ne hakkında konuşmak istersin?");
  };

  // Voice orb animation
  const [orbScale, setOrbScale] = useState(1);
  const orbAnimationRef = useRef<number>();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const speechRecognitionRef = useRef<any>(null);
  const dictationBaseTextRef = useRef<string>("");
  const dictationFinalTextRef = useRef<string>("");
  const liveFinalBufferRef = useRef<string>("");
  const liveFinalDebounceRef = useRef<number | null>(null);
  const isLiveStoppedRef = useRef<boolean>(true);
  const isLiveTurnInFlightRef = useRef<boolean>(false);
  const liveStartedAtMsRef = useRef<number | null>(null);
  const analysisDebounceRef = useRef<number | null>(null);
  const isAnalysisInFlightRef = useRef<boolean>(false);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const buildVocabExtractionInstruction = (lang: "en" | "tr") => {
    const base =
      lang === "en"
        ? "At the end of your reply, append a VOCAB JSON block for saving to a vocabulary list."
        : "Cevabının en sonuna, kelime listesine kaydetmek için bir VOCAB JSON bloğu ekle.";

    return [
      base,
      "Return your normal helpful answer first.",
      "Then append exactly this format on a new line:",
      "[VOCAB]{\"word\":\"...\",\"definition\":\"...\",\"example\":\"...\"}[/VOCAB]",
      "Rules:",
      "- word: single English word or short phrase the user asked about",
      "- definition: clear English definition (1-2 sentences)",
      "- example: one short example sentence using the word",
      "- Do not include markdown/code fences.",
    ].join("\n");
  };

  const extractVocabJson = (raw: string) => {
    const start = raw.indexOf("[VOCAB]");
    const end = raw.indexOf("[/VOCAB]");
    if (start === -1 || end === -1 || end <= start) return null;
    const jsonText = raw.slice(start + "[VOCAB]".length, end).trim();
    try {
      const parsed = JSON.parse(jsonText);
      const word = typeof parsed?.word === "string" ? parsed.word.trim() : "";
      const definition = typeof parsed?.definition === "string" ? parsed.definition.trim() : "";
      const example = typeof parsed?.example === "string" ? parsed.example.trim() : "";
      if (!word || !definition) return null;
      return { word, definition, example };
    } catch {
      return null;
    }
  };

  const stripVocabBlock = (raw: string) => {
    const start = raw.indexOf("[VOCAB]");
    const end = raw.indexOf("[/VOCAB]");
    if (start === -1 || end === -1 || end <= start) return raw;
    return (raw.slice(0, start) + raw.slice(end + "[/VOCAB]".length)).trim();
  };

  const deriveDefinitionFromReply = (reply: string) => {
    const text = (reply || "").replace(/\s+/g, " ").trim();
    if (!text) return "";
    const firstSentence = text.split(/(?<=[.!?])\s+/)[0] || text;
    return firstSentence.trim().slice(0, 240);
  };

  const detectMeaningQuestion = (text: string) => {
    const t = (text || "").trim();
    if (!t) return null;

    const en1 = t.match(/\bwhat\s+does\s+(.+?)\s+mean\b/i);
    const en2 = t.match(/\bwhat\s+is\s+the\s+meaning\s+of\s+(.+?)\b\??/i);
    const en3 = t.match(/\bwhat\s+is\s+mean\s+of\s+(.+?)\b\??/i);
    const en4 = t.match(/\bmeaning\s+of\s+(.+?)\b\??/i);
    const en5 = t.match(/\bdefine\s+(.+?)\b\??/i);
    const tr1 = t.match(/\b(.+?)\s+ne\s+demek\b/i);
    const tr2 = t.match(/\b(.+?)\s+anlam[ıi]\s+ne\b/i);

    const raw = (en1?.[1] || en2?.[1] || en3?.[1] || en4?.[1] || en5?.[1] || tr1?.[1] || tr2?.[1] || "")
      .replace(/["'”“]/g, "")
      .replace(/[?!.,:;()\[\]{}]/g, " ")
      .trim();

    if (!raw) return null;
    const candidate = raw.split(/\s+/).slice(0, 4).join(" ").trim();
    return candidate || null;
  };

  const buildHistoryPayload = (items: Message[]) => {
    return (items || [])
      .filter((m: Message) => m.type === "user" || m.type === "ai")
      .slice(-200)
      .map((m: Message) => ({
        role: m.type === "ai" ? ("assistant" as const) : ("user" as const),
        content: m.text,
      }));
  };

  const t = {
    en: {
      newChat: "New Chat",
      today: "Today",
      yesterday: "Yesterday",
      previous7Days: "Previous 7 Days",
      greeting:
        "Hello! How are you today? I'm here to help you practice English.",
      exampleQuestions: "You can ask me:",
      examples: [
        "Tell me about your day",
        "What are your hobbies?",
        "Describe your favorite place",
      ],
      interviewExamples: [
        "Tell me about yourself",
        "What are your strengths?",
        "Why should we hire you?",
      ],
      academicExamples: [
        "Explain your research topic",
        "Discuss a recent study",
        "Define this concept",
      ],
      typePlaceholder: "Message SpeakAI...",
      analysis: "Analysis",
      pronunciation: "Pronunciation",
      fluency: "Fluency",
      grammar: "Grammar",
      vocabulary: "Vocabulary",
      feedback: "Feedback",
      listenFeedback: "Listen to Feedback",
      generatingAnalysis: "Generating analysis...",
      settings: "Settings",
      aiVoiceSpeed: "AI Voice Speed",
      slow: "Slow",
      fast: "Fast",
      accent: "Accent",
      micSensitivity: "Mic Sensitivity",
      noiseReduction: "Noise Reduction",
      conversationMode: "Mode",
      freeConversation: "Free",
      guidedScenario: "Guided",
      stopRecording: "Stop Recording",
      startRecording: "Start Recording",
      startLive: "Start Live",
      endLive: "End Live",
      listening: "Listening to you...",
      aiSpeaking: "AI is speaking...",
      liveConversation: "Live Conversation",
    },
    tr: {
      newChat: "Yeni Sohbet",
      today: "Bugün",
      yesterday: "Dün",
      previous7Days: "Son 7 Gün",
      greeting:
        "Merhaba! Bugün nasılsınız? İngilizce pratiği yapmanıza yardımcı olmak için buradayım.",
      exampleQuestions: "Bana sorabilirsiniz:",
      examples: [
        "Gününüzü anlatın",
        "Hobileriniz neler?",
        "En sevdiğiniz yeri tarif edin",
      ],
      interviewExamples: [
        "Kendinizden bahsedin",
        "Güçlü yönleriniz neler?",
        "Neden sizi işe almalıyız?",
      ],
      academicExamples: [
        "Araştırma konunuzu açıklayın",
        "Son çalışmayı tartışın",
        "Bu kavramı tanımlayın",
      ],
      typePlaceholder: "SpeakAI'ye mesaj...",
      analysis: "Analiz",
      pronunciation: "Telaffuz",
      fluency: "Akıcılık",
      grammar: "Gramer",
      vocabulary: "Kelime Haznesi",
      feedback: "Geri Bildirim",
      listenFeedback: "Geri Bildirimi Dinle",
      generatingAnalysis: "Analiz hazırlanıyor...",
      settings: "Ayarlar",
      aiVoiceSpeed: "AI Ses Hızı",
      slow: "Yavaş",
      fast: "Hızlı",
      accent: "Aksan",
      micSensitivity: "Mikrofon Hassasiyeti",
      noiseReduction: "Gürültü Azaltma",
      conversationMode: "Mod",
      freeConversation: "Serbest",
      guidedScenario: "Yönlendirilmiş",
      stopRecording: "Kaydı Durdur",
      startRecording: "Kayda Başla",
      startLive: "Canlı Başlat",
      endLive: "Canlı Bitir",
      listening: "Sizi dinliyorum...",
      aiSpeaking: "AI konuşuyor...",
      liveConversation: "Canlı Konuşma",
    },
  };

  const content = t[language];

  useEffect(() => {
    return () => {
      try {
        if (speechRecognitionRef.current) {
          speechRecognitionRef.current.onresult = null;
          speechRecognitionRef.current.onerror = null;
          speechRecognitionRef.current.onend = null;
          speechRecognitionRef.current.stop?.();
        }
      } catch {
        // ignore
      }

      try {
        window.speechSynthesis?.cancel?.();
      } catch {
        // ignore
      }
    };
  }, []);

  // Initialize with greeting message (FR21)
 // Initialize Session (Gerçek Backend Bağlantısı)
  // Initialize Session (Akıllı Başlangıç)
  useEffect(() => {
    const initSession = async () => {
      try {
        // DURUM A: Eğer dışarıdan bir Session ID geldiyse (Geçmiş Sohbet)
        if (sessionId) {
          console.log("🔄 Geçmiş sohbet yükleniyor:", sessionId);
          setCurrentSessionId(sessionId); // State'i güncelle
          
          // API'den mesajları çek
          const historyResponse = await conversationAPI.getHistory(sessionId);
          
          if (historyResponse.success && historyResponse.data) {
            // Mesajları state'e yükle
            setMessages(historyResponse.data.messages.map((msg: any) => ({
              id: msg.id,
              type: msg.type,
              text: msg.text,
              timestamp: new Date(msg.timestamp)
            })));
            console.log("✅ Geçmiş mesajlar yüklendi.");
          }
        } 
        // DURUM B: ID yoksa, Yeni Oturum Başlat
        else {
          console.log("🔄 Yeni sohbet oturumu başlatılıyor... Mode:", mode, "Level:", level);
          const response = await conversationAPI.startSession(mode, level);
          console.log("📥 startSession response:", response);
          
          if (response.success && response.data && response.data.sessionId) {
            console.log("✅ Oturum başarıyla başlatıldı, sessionId:", response.data.sessionId);
            setCurrentSessionId(response.data.sessionId);
            // Karşılama mesajı ekle
            setMessages([{
              id: "welcome",
              type: "ai",
              text: getPurposeGreeting(),
              timestamp: new Date(),
            }]);
            console.log("✅ Yeni oturum açıldı:", response.data.sessionId);
          } else {
            // Oturum başlatılamadı, kullanıcıya hata mesajı göster
            console.error("❌ Oturum başlatılamadı. Response:", JSON.stringify(response, null, 2));
            const errorMessage: Message = {
              id: "error-" + Date.now(),
              type: "ai",
              text: language === "en"
                ? `Sorry, I couldn't start the conversation session: ${response.error || "Unknown error"}. Please try again.`
                : `Üzgünüm, sohbet oturumu başlatılamadı: ${response.error || "Bilinmeyen hata"}. Lütfen tekrar deneyin.`,
              timestamp: new Date(),
            };
            setMessages([errorMessage]);
          }
        }
      } catch (error: any) {
        console.error("❌ Oturum hatası:", error);
        const errorMessage: Message = {
          id: "error-" + Date.now(),
          type: "ai",
          text: language === "en"
            ? `Sorry, an error occurred while starting the conversation: ${error.message || "Unknown error"}. Please check if the AI service is running on http://127.0.0.1:8000`
            : `Üzgünüm, sohbet başlatılırken bir hata oluştu: ${error.message || "Bilinmeyen hata"}. Lütfen AI servisinin http://127.0.0.1:8000 adresinde çalıştığından emin olun.`,
          timestamp: new Date(),
        };
        setMessages([errorMessage]);
      }
    };

    initSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, mode]); // Sadece sessionId ve mode değiştiğinde çalış

  useEffect(() => {
    if (!showSessionsSidebar && showHamburgerMenu) {
      setShowHamburgerMenu(false);
    }
  }, [showSessionsSidebar, showHamburgerMenu]);

  useEffect(() => {
    if (!showSettings) return;
    setDraftVoiceSpeed(voiceSpeed);
    setDraftAccent(accent);
    setDraftMicSensitivity(micSensitivity);
    setDraftNoiseReduction(noiseReduction);
  }, [showSettings, voiceSpeed, accent, micSensitivity, noiseReduction]);

  const extractJsonObject = (raw: string) => {
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start === -1 || end === -1 || end <= start) return null;
    return raw.slice(start, end + 1);
  };

  const buildLearnerTranscript = () => {
    const learner = messages
      .filter((m) => m.type === "user")
      .slice(-25)
      .map((m) => (m.text || "").trim())
      .filter(Boolean);
    return learner.map((t, i) => `Utterance ${i + 1}: ${t}`).join("\n");
  };

  const clampScore = (value: any, fallback: number) => {
    const n = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(0, Math.min(100, Math.round(n)));
  };

  const requestConversationAnalysis = async (opts?: { force?: boolean }) => {
    if (!opts?.force && isAnalysisInFlightRef.current) return;
    if (messages.filter((m) => m.type === "user").length === 0) return;

    isAnalysisInFlightRef.current = true;
    setIsAnalysisLoading(true);

    try {
      const sessionIdToUse = await ensureSessionIdForLive();
      const transcript = buildLearnerTranscript();

      const response = await conversationAPI.analyzeConversation(
        sessionIdToUse,
        transcript,
        language,
        mode,
        level
      );

      if (!response.success || !response.data) {
        setFeedback(
          response.error ||
            (language === "en" ? "Analysis failed. Please try again." : "Analiz başarısız oldu. Lütfen tekrar deneyin.")
        );
        return;
      }

      const scores = response.data.scores || {};
      setPronunciationScore((prev) => clampScore(scores.pronunciation, prev));
      setFluencyScore((prev) => clampScore(scores.fluency, prev));
      setGrammarScore((prev) => clampScore(scores.grammar, prev));
      setVocabularyScore((prev) => clampScore(scores.vocabulary, prev));

      if (typeof response.data.feedback === "string") {
        setFeedback(response.data.feedback);
      }
      if (typeof response.data.spoken_feedback === "string") {
        setAnalysisSpokenFeedback(response.data.spoken_feedback);
      }
    } catch (error) {
      console.error("Failed to generate analysis:", error);
      setFeedback(
        language === "en"
          ? "Analysis failed. Please try again."
          : "Analiz başarısız oldu. Lütfen tekrar deneyin."
      );
    } finally {
      isAnalysisInFlightRef.current = false;
      setIsAnalysisLoading(false);
    }
  };

  const handleListenFeedback = async () => {
    try {
      if (isFeedbackSpeaking) {
        try {
          window.speechSynthesis?.cancel?.();
        } catch {
          // ignore
        }
        setIsFeedbackSpeaking(false);
        setShowFeedbackModal(false);
        return;
      }

      const hadFeedback = Boolean((analysisSpokenFeedback || feedback || "").trim());

      if (!hadFeedback) {
        await requestConversationAnalysis({ force: true });
        const generated = (analysisSpokenFeedback || feedback || "").trim();
        if (!generated) {
          alert(
            language === "en"
              ? "No feedback available yet. Please try again after chatting a bit more."
              : "Henüz geri bildirim yok. Biraz daha sohbet edip tekrar deneyin."
          );
          return;
        }
      }

      setShowFeedbackModal(false);
      setIsFeedbackSpeaking(true);
      try {
        await speakAiText((analysisSpokenFeedback || feedback || "").trim());
      } finally {
        setIsFeedbackSpeaking(false);
      }
    } catch (error) {
      console.error("Failed to speak feedback:", error);
      setIsFeedbackSpeaking(false);
      setShowFeedbackModal(false);
    }
  };

  // Track previous message count for analysis triggering
  const prevMessageCountRef = useRef(0);

  useEffect(() => {
    if (!showAnalysis) return;
    
    const userMessageCount = messages.filter((m: any) => m.type === "user").length;
    const isNewMessage = userMessageCount > prevMessageCountRef.current;
    prevMessageCountRef.current = userMessageCount;

    if (analysisDebounceRef.current) {
      window.clearTimeout(analysisDebounceRef.current);
    }
    
    // Force re-analysis when new user messages arrive
    analysisDebounceRef.current = window.setTimeout(() => {
      void requestConversationAnalysis({ force: isNewMessage });
    }, isNewMessage ? 1500 : 700);

    return () => {
      if (analysisDebounceRef.current) {
        window.clearTimeout(analysisDebounceRef.current);
        analysisDebounceRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showAnalysis, messages.length]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Voice orb animation
  useEffect(() => {
    if (isRecording || isLiveMode) {
      const animate = () => {
        const time = Date.now() / 1000;
        const scale = 1 + Math.sin(time * 3) * 0.3 + Math.sin(time * 5) * 0.15;
        setOrbScale(scale);
        orbAnimationRef.current = requestAnimationFrame(animate);
      };
      animate();
    } else {
      if (orbAnimationRef.current) {
        cancelAnimationFrame(orbAnimationRef.current);
      }
      setOrbScale(1);
    }

    return () => {
      if (orbAnimationRef.current) {
        cancelAnimationFrame(orbAnimationRef.current);
      }
    };
  }, [isRecording, isLiveMode]);

  const handleSendMessage = async () => {
    const messageText = inputText.trim();
    if (!messageText) return;

    // Kullanıcının mesajını önce göster
    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      text: messageText,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInputText("");
    setIsSendingMessage(true);

    // Eğer currentSessionId yoksa, otomatik olarak oturum başlatmayı dene
    let sessionIdToUse = currentSessionId;
    if (!sessionIdToUse) {
      console.log("⚠️ Session ID yok, oturum başlatılıyor...");
      try {
        const startResponse = await conversationAPI.startSession(mode, level);
        if (startResponse.success && startResponse.data && startResponse.data.sessionId) {
          sessionIdToUse = startResponse.data.sessionId;
          setCurrentSessionId(sessionIdToUse);
          console.log("✅ Otomatik oturum başlatıldı:", sessionIdToUse);
        } else {
          // Oturum başlatılamadı, user_id kullan (AI servisi user_id'yi de kabul ediyor)
          sessionIdToUse = getUserId() || "demo";
          console.log("⚠️ Oturum başlatılamadı, user_id kullanılıyor:", sessionIdToUse);
        }
      } catch (error) {
        console.error("❌ Oturum başlatma hatası:", error);
        // Hata olsa bile user_id kullan (sessizce)
        sessionIdToUse = getUserId() || "demo";
        console.log("⚠️ Hata olsa bile user_id kullanılıyor:", sessionIdToUse);
      }
    }

    try {
      console.log("💬 Sending message:", { sessionId: sessionIdToUse, message: messageText });

      const meaningTarget = detectMeaningQuestion(messageText);
      const messageTextToSend = meaningTarget
        ? `${messageText}\n\n${buildVocabExtractionInstruction(language)}`
        : messageText;

      const history = [...messages, userMessage]
        .filter((m: Message) => m.type === "user" || m.type === "ai")
        .slice(-200)
        .map((m: Message) => ({
          role: m.type === "ai" ? ("assistant" as const) : ("user" as const),
          content: m.text,
        }));
      
      // Send message to API
      const response = await conversationAPI.sendMessage(
        sessionIdToUse,
        messageTextToSend,
        mode,
        history,
        level
      );

      console.log("📨 Response received:", response);

      if (response.success && response.data) {
        const rawReply =
          response.data.reply ||
          "I understand. Could you tell me more about that?";
        const vocab = meaningTarget ? extractVocabJson(rawReply) : null;
        const cleanedReply = meaningTarget ? stripVocabBlock(rawReply) : rawReply;

        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: "ai",
          text: cleanedReply,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, aiMessage]);

        if (meaningTarget) {
          try {
            const payload = vocab
              ? {
                  word: vocab.word,
                  definition: vocab.definition,
                  example: vocab.example || "",
                  learnedInSession: sessionIdToUse,
                }
              : {
                  word: meaningTarget,
                  definition: deriveDefinitionFromReply(cleanedReply),
                  example: "",
                  learnedInSession: sessionIdToUse,
                };

            if (!payload.definition) {
              console.warn("[vocab] auto-add skipped (missing definition)", {
                word: payload.word,
                sessionId: sessionIdToUse,
              });
            } else {
              const addRes = await vocabularyAPI.addWord(payload);
              if (!addRes.success) {
                console.warn("[vocab] auto-add failed", {
                  word: payload.word,
                  sessionId: sessionIdToUse,
                  error: addRes.error,
                });
              }
            }
          } catch {
            console.warn("[vocab] auto-add failed (exception)", {
              word: meaningTarget,
              sessionId: sessionIdToUse,
            });
          }
        }

        // Update feedback if analysis is provided
        if (response.data.analysis) {
          setFeedback(response.data.analysis.feedback || "Great job!");
          if (response.data.analysis.scores) {
            setPronunciationScore(
              response.data.analysis.scores.pronunciation || pronunciationScore
            );
            setFluencyScore(
              response.data.analysis.scores.fluency || fluencyScore
            );
            setGrammarScore(
              response.data.analysis.scores.grammar || grammarScore
            );
          }
        }
      } else {
        // API returned unsuccessful response
        console.warn("⚠️ API returned unsuccessful response:", response);
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: "ai",
          text: language === "en"
            ? `Sorry, I encountered an error: ${response.error || "Unknown error"}. Please try again.`
            : `Üzgünüm, bir hata oluştu: ${response.error || "Bilinmeyen hata"}. Lütfen tekrar deneyin.`,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, aiMessage]);
      }
    } catch (error) {
      console.error("❌ Failed to send message:", error);
      
      // Show error message to user
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "ai",
        text: language === "en" 
          ? "Sorry, I'm having trouble connecting to the AI service. Please make sure the AI server is running on http://127.0.0.1:8000"
          : "Üzgünüm, AI servisine bağlanırken sorun yaşıyorum. Lütfen AI sunucusunun http://127.0.0.1:8000 adresinde çalıştığından emin olun.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleMicToggle = async () => {
    const SpeechRecognitionCtor =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognitionCtor) {
      if (isRecording) {
        try {
          speechRecognitionRef.current?.stop?.();
        } finally {
          setIsRecording(false);
          setTranscription("");
        }
        return;
      }

      dictationBaseTextRef.current = inputText.trimEnd();
      dictationFinalTextRef.current = "";

      // Force browser to request microphone permission (if not already granted)
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: getNoiseReductionConstraints(noiseReduction),
        });
        stream.getTracks().forEach((track) => track.stop());
      } catch (error) {
        console.error("Microphone permission denied:", error);
        setIsRecording(false);
        setTranscription("");
        alert(
          language === "en"
            ? "Microphone permission is required to use voice input."
            : "Sesli giriş için mikrofon izni gereklidir."
        );
        return;
      }

      const recognition =
        speechRecognitionRef.current || new SpeechRecognitionCtor();
      speechRecognitionRef.current = recognition;

      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";
      recognition.maxAlternatives = 1;

      recognition.onresult = (event: any) => {
        let interimText = "";

        const startIndex =
          typeof event.resultIndex === "number" ? event.resultIndex : 0;

        for (let i = startIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = (result?.[0]?.transcript || "").toString();
          if (!transcript) continue;
          if (result.isFinal) {
            dictationFinalTextRef.current =
              `${dictationFinalTextRef.current} ${transcript}`.trim();
          } else {
            interimText += transcript;
          }
        }

        const finalText = dictationFinalTextRef.current.trim();
        interimText = interimText.trim();

        const combined = (interimText || finalText).trim();
        if (!combined) return;

        if (/[çğıöşüİ]/i.test(combined)) {
          setTranscription(
            language === "en"
              ? "Please speak English only."
              : "Lütfen sadece İngilizce konuşun."
          );
          return;
        }

        const base = dictationBaseTextRef.current;
        const next = [base, finalText, interimText]
          .filter(Boolean)
          .join(" ")
          .replace(/\s+/g, " ");

        setInputText(next);
        setTranscription(combined);
      };

      recognition.onerror = () => {
        setIsRecording(false);
        setTranscription("");
        alert(
          language === "en"
            ? "Speech recognition failed. Please check microphone permissions."
            : "Ses tanıma başarısız oldu. Lütfen mikrofon izinlerini kontrol edin."
        );
      };

      recognition.onend = () => {
        setIsRecording(false);
        setTranscription("");
      };

      try {
        setIsRecording(true);
        setTranscription(language === "en" ? "Listening..." : "Dinleniyor...");
        recognition.start();
        return;
      } catch (error) {
        setIsRecording(false);
        setTranscription("");
        console.error("Failed to start speech recognition:", error);
      }
    }

    if (isRecording) {
      // Stop recording
      if (mediaRecorder && mediaRecorder.state === "recording") {
        mediaRecorder.stop();
      }
      setIsRecording(false);
    } else {
      // Start recording
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: getNoiseReductionConstraints(noiseReduction),
        });
        const recorder = new MediaRecorder(stream);
        const chunks: Blob[] = [];

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            chunks.push(e.data);
          }
        };

        recorder.onstop = async () => {
          const audioBlob = new Blob(chunks, { type: "audio/webm" });
          setIsTranscribing(true);

          try {
            // Transcribe audio using API
            const response = await conversationAPI.transcribeAudio(audioBlob);

            if (response.success && response.data) {
              const transcribedText = response.data.text;

              if (/[çğıöşüİ]/i.test(transcribedText)) {
                setTranscription(
                  language === "en"
                    ? "Please speak English only."
                    : "Lütfen sadece İngilizce konuşun."
                );
              } else {
                setTranscription(transcribedText);
                setInputText((prev) => {
                  const base = prev.trimEnd();
                  const next = transcribedText.trim();
                  return base ? `${base} ${next}` : next;
                });
                setTimeout(() => setTranscription(""), 800);
              }
            } else {
              // Fallback mock transcription
              const mock =
                "Hello, I would like to practice my English speaking skills.";
              setTranscription(mock);
              setInputText((prev) => {
                const base = prev.trimEnd();
                return base ? `${base} ${mock}` : mock;
              });
              setTimeout(() => setTranscription(""), 800);
            }
          } catch (error) {
            console.error("Transcription failed:", error);
            setTranscription(
              "Sorry, I couldn't understand that. Please try again."
            );
            setTimeout(() => setTranscription(""), 3000);
          } finally {
            setIsTranscribing(false);
            // Stop all tracks
            stream.getTracks().forEach((track) => track.stop());
          }
        };

        recorder.start();
        setMediaRecorder(recorder);
        setIsRecording(true);
        setTranscription(language === "en" ? "Listening..." : "Dinleniyor...");
      } catch (error) {
        console.error("Failed to start recording:", error);
        alert(
          language === "en"
            ? "Failed to access microphone. Please check your permissions."
            : "Mikrofona erişilemedi. Lütfen izinlerinizi kontrol edin."
        );
      }
    }
  };

  const handleSendMessageFromTranscription = async (text: string) => {
    try {
      const trimmed = (text || "").trim();
      if (!trimmed) return;

      const userMessage: Message = {
        id: Date.now().toString(),
        type: "user",
        text: trimmed,
        timestamp: new Date(),
      };

      setMessages((prev) => {
        const next = [...prev, userMessage];
        messagesRef.current = next;
        return next;
      });

      const sessionIdToUse = await ensureSessionIdForLive();
      const history = buildHistoryPayload([...messagesRef.current]);

      const response = await conversationAPI.sendMessage(
        sessionIdToUse,
        trimmed,
        mode,
        history,
        level
      );

      if (response.success && response.data) {
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: "ai",
          text:
            response.data.reply ||
            "Excellent! I'm here to help you improve. What topic would you like to discuss?",
          timestamp: new Date(),
        };
        setMessages((prev) => {
          const next = [...prev, aiMessage];
          messagesRef.current = next;
          return next;
        });

        if (response.data.analysis) {
          setFeedback(response.data.analysis.feedback || "");
        }
      } else {
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: "ai",
          text: "Excellent! I'm here to help you improve. What topic would you like to discuss?",
          timestamp: new Date(),
        };
        setMessages((prev) => {
          const next = [...prev, aiMessage];
          messagesRef.current = next;
          return next;
        });
      }
    } catch (error) {
      console.error("Failed to get AI response:", error);
    }
  };

  const handleExampleClick = (example: string) => {
    setInputText(example);
  };

  const ensureSessionIdForLive = async () => {
    let sessionIdToUse = currentSessionId;
    if (sessionIdToUse) return sessionIdToUse;

    try {
      const startResponse = await conversationAPI.startSession(mode, level);
      if (startResponse.success && startResponse.data?.sessionId) {
        sessionIdToUse = startResponse.data.sessionId;
        setCurrentSessionId(sessionIdToUse);
        return sessionIdToUse;
      }
    } catch {
      // ignore
    }

    return getUserId() || "demo";
  };

  const speakAiText = (text: string) => {
    return new Promise<void>((resolve) => {
      try {
        const synth = window.speechSynthesis;
        if (!synth || typeof window.SpeechSynthesisUtterance === "undefined") {
          resolve();
          return;
        }

        synth.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = accent === "UK" ? "en-GB" : "en-US";
        utterance.rate = voiceSpeed;
        utterance.onend = () => resolve();
        utterance.onerror = () => resolve();

        const norm = (v: any) => ((v || "") as string).toLowerCase();

        const scoreVoice = (v: SpeechSynthesisVoice) => {
          const desired = norm(utterance.lang);
          const vLang = norm(v.lang);
          const vName = norm(v.name);

          let score = 0;

          if (vLang === desired) score += 100;
          if (vLang.startsWith(desired)) score += 95;
          if (desired === "en-gb") {
            if (vLang.startsWith("en-gb")) score += 60;
            if (/(\buk\b|british|england|united kingdom|gb)/.test(vName)) score += 40;
            if (/google uk english/.test(vName)) score += 30;
            if (/microsoft/.test(vName)) score += 10;
          }

          if (desired === "en-us") {
            if (vLang.startsWith("en-us")) score += 60;
            if (/(\bus\b|american|united states)/.test(vName)) score += 20;
          }

          if (vLang.startsWith("en")) score += 5;
          if ((v as any).localService) score += 2;

          return score;
        };

        const pickVoice = () => {
          const voices = synth.getVoices?.() || [];
          if (!voices.length) return;

          let best: SpeechSynthesisVoice | undefined;
          let bestScore = -1;
          for (const v of voices) {
            const s = scoreVoice(v);
            if (s > bestScore) {
              bestScore = s;
              best = v;
            }
          }
          if (best) {
            utterance.voice = best;
            try {
              console.log("🔊 TTS voice:", { name: best.name, lang: best.lang });
            } catch {
              // ignore
            }
          }
        };

        let tries = 0;
        const speakWhenReady = () => {
          const voices = synth.getVoices?.() || [];
          if (!voices.length && tries < 10) {
            tries += 1;
            window.setTimeout(speakWhenReady, 50);
            return;
          }
          pickVoice();
          synth.speak(utterance);
        };

        synth.onvoiceschanged = () => {
          try {
            pickVoice();
          } catch {
            // ignore
          }
        };

        speakWhenReady();
      } catch {
        resolve();
      }
    });
  };

  const stopLiveRecognition = () => {
    try {
      speechRecognitionRef.current?.stop?.();
    } catch {
      // ignore
    }
  };

  const startLiveRecognition = async () => {
    const SpeechRecognitionCtor =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      alert(
        language === "en"
          ? "Live mode requires a browser that supports Speech Recognition (Chrome/Edge)."
          : "Canlı mod için Speech Recognition destekleyen bir tarayıcı gerekir (Chrome/Edge)."
      );
      handleEndLive();
      return;
    }

    // Force permission prompt if needed
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: getNoiseReductionConstraints(noiseReduction),
      });
      stream.getTracks().forEach((track) => track.stop());
    } catch (error) {
      console.error("Microphone permission denied:", error);
      alert(
        language === "en"
          ? "Microphone permission is required to start Live mode."
          : "Canlı modu başlatmak için mikrofon izni gereklidir."
      );
      handleEndLive();
      return;
    }

    const recognition =
      speechRecognitionRef.current || new SpeechRecognitionCtor();
    speechRecognitionRef.current = recognition;

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = accent === "UK" ? "en-GB" : "en-US";
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: any) => {
      if (isLiveStoppedRef.current) return;
      if (isLiveTurnInFlightRef.current) return;

      let interimText = "";

      const startIndex =
        typeof event.resultIndex === "number" ? event.resultIndex : 0;

      for (let i = startIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = (result?.[0]?.transcript || "").toString();
        if (!transcript) continue;

        if (result.isFinal) {
          liveFinalBufferRef.current =
            `${liveFinalBufferRef.current} ${transcript}`.trim();
        } else {
          interimText += transcript;
        }
      }

      const combined = `${liveFinalBufferRef.current} ${interimText}`.trim();
      if (combined) {
        setTranscription(combined);
      }

      if (liveFinalDebounceRef.current) {
        window.clearTimeout(liveFinalDebounceRef.current);
      }

      const liveDebounceMs = Math.max(
        400,
        Math.min(1200, Math.round(1200 - (micSensitivity / 100) * 800))
      );

      // When user pauses briefly, treat accumulated final buffer as an utterance
      liveFinalDebounceRef.current = window.setTimeout(async () => {
        if (isLiveStoppedRef.current) return;
        if (isLiveTurnInFlightRef.current) return;

        const finalUtterance = liveFinalBufferRef.current.trim();
        liveFinalBufferRef.current = "";
        setTranscription("");

        if (!finalUtterance) return;

        if (/[çğıöşüİ]/i.test(finalUtterance)) {
          setTranscription(
            language === "en"
              ? "Please speak English only."
              : "Lütfen sadece İngilizce konuşun."
          );
          window.setTimeout(() => setTranscription(""), 1200);
          return;
        }

        isLiveTurnInFlightRef.current = true;
        setLiveStatus("speaking");

        // Stop recognition while AI speaks
        stopLiveRecognition();

        const userMessage: Message = {
          id: Date.now().toString(),
          type: "user",
          text: finalUtterance,
          timestamp: new Date(),
        };
        setMessages((prev) => {
          const next = [...prev, userMessage];
          messagesRef.current = next;
          return next;
        });

        try {
          const sessionIdToUse = await ensureSessionIdForLive();

          const history = buildHistoryPayload([...messagesRef.current]);

          const response = await conversationAPI.sendMessage(
            sessionIdToUse,
            finalUtterance,
            mode,
            history,
            level
          );

          const aiText =
            response.success && response.data?.reply
              ? response.data.reply
              : language === "en"
              ? "Sorry, I couldn't get a response. Please try again."
              : "Üzgünüm, yanıt alınamadı. Lütfen tekrar deneyin.";

          const aiMessage: Message = {
            id: (Date.now() + 1).toString(),
            type: "ai",
            text: aiText,
            timestamp: new Date(),
          };
          setMessages((prev) => {
            const next = [...prev, aiMessage];
            messagesRef.current = next;
            return next;
          });

          await speakAiText(aiText);
        } catch (error) {
          console.error("Live mode AI turn failed:", error);
        } finally {
          isLiveTurnInFlightRef.current = false;
          if (!isLiveStoppedRef.current) {
            setLiveStatus("listening");
            try {
              await startLiveRecognition();
            } catch {
              // ignore
            }
          }
        }
      }, liveDebounceMs);
    };

    recognition.onerror = (event: any) => {
      console.error("Live SpeechRecognition error:", event);
      if (!isLiveStoppedRef.current) {
        setLiveStatus("listening");
      }
    };

    recognition.onend = () => {
      if (isLiveStoppedRef.current) return;
      if (isLiveTurnInFlightRef.current) return;
      // Some browsers stop automatically after silence; restart to keep it live
      try {
        recognition.start();
      } catch {
        // ignore
      }
    };

    try {
      recognition.start();
    } catch (error) {
      console.error("Failed to start Live SpeechRecognition:", error);
      handleEndLive();
    }
  };

  const handleStartLive = () => {
    if (isLiveMode) return;
    isLiveStoppedRef.current = false;
    setIsLiveMode(true);
    setLiveStatus("listening");
    setShowScores(false); // Reset scores when starting new conversation
    liveStartedAtMsRef.current = Date.now();
    void startLiveRecognition();
  };

  const handleEndLive = () => {
    const started = liveStartedAtMsRef.current;
    liveStartedAtMsRef.current = null;
    isLiveStoppedRef.current = true;
    if (liveFinalDebounceRef.current) {
      window.clearTimeout(liveFinalDebounceRef.current);
      liveFinalDebounceRef.current = null;
    }
    liveFinalBufferRef.current = "";
    isLiveTurnInFlightRef.current = false;
    setTranscription("");
    stopLiveRecognition();
    try {
      window.speechSynthesis?.cancel?.();
    } catch {
      // ignore
    }
    setIsLiveMode(false);
    setLiveStatus("idle");
    setShowScores(true); // Show scores when conversation ends

    try {
      if (typeof started === "number" && Number.isFinite(started)) {
        const mins = Math.round((Date.now() - started) / 60000);
        if (mins > 0) {
          void dashboardAPI.addLiveMinutes(mins);
        }
      }
    } catch {
      // ignore
    }
  };

  const handleSaveSettings = () => {
    const nextAccent = normalizeAccent(draftAccent);

    setVoiceSpeed(draftVoiceSpeed);
    setAccent(nextAccent);
    setDraftAccent(nextAccent);
    setMicSensitivity(draftMicSensitivity);
    setNoiseReduction(draftNoiseReduction);

    // If live mode is active, restart recognition so the new accent is applied immediately
    if (!isLiveStoppedRef.current && isLiveMode) {
      try {
        stopLiveRecognition();
      } catch {
        // ignore
      }
      try {
        const rec = speechRecognitionRef.current;
        if (rec) {
          rec.lang = nextAccent === "UK" ? "en-GB" : "en-US";
        }
      } catch {
        // ignore
      }
      window.setTimeout(() => {
        if (!isLiveStoppedRef.current) {
          try {
            void startLiveRecognition();
          } catch {
            // ignore
          }
        }
      }, 80);
    }

    try {
      window.localStorage.setItem(
        "conversationSettings",
        JSON.stringify({
          voiceSpeed: draftVoiceSpeed,
          accent: nextAccent,
          micSensitivity: draftMicSensitivity,
          noiseReduction: draftNoiseReduction,
        })
      );
    } catch {
      // ignore
    }
    setShowSettings(false);
  };

  const handleNewChat = () => {
    const newSession: Session = {
      id: Date.now().toString(),
      title: `${language === "en" ? "New Chat" : "Yeni Sohbet"} ${
        sessions.length + 1
      }`,
      timestamp: new Date(),
      messages: [],
    };
    setSessions([newSession, ...sessions]);
    setCurrentSessionId(newSession.id);
    setMessages([
      {
        id: "1",
        type: "ai",
        text: content.greeting,
        timestamp: new Date(),
      },
    ]);
  };

  const getExamples = () => {
    switch (mode) {
      case "interview":
        return content.interviewExamples;
      case "academic":
        return content.academicExamples;
      default:
        return content.examples;
    }
  };

  return (
    <div className={`${embedded ? "h-full" : "h-screen"} bg-white dark:bg-gray-900 flex overflow-hidden`}>
      {/* MAIN CHAT AREA */}
      <div className="flex-1 flex flex-col w-full min-h-0">
        {/* Top Bar */}
        <header className="h-14 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-all"
              aria-label={language === "en" ? "Back" : "Geri"}
              title={language === "en" ? "Back" : "Geri"}
            >
              <ChevronLeft className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            </button>
            {/* Hamburger Menu Button */}
            {showSessionsSidebar && (
              <button
                onClick={() => setShowHamburgerMenu(!showHamburgerMenu)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-all"
              >
                <Menu className="w-5 h-5 text-gray-700 dark:text-gray-300" />
              </button>
            )}
            <div className="w-8 h-8 bg-gradient-to-br from-[#4A6CF7] to-purple-600 rounded-full"></div>
            <div>
              <h2
                className="text-gray-900 dark:text-white"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 600,
                  fontSize: "14px",
                }}
              >
                SpeakAI
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {isLiveMode
                  ? content.liveConversation
                  : conversationMode === "guided"
                  ? content.guidedScenario
                  : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isLiveMode && (
              <button
                onClick={handleEndLive}
                className="px-3 py-1.5 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all"
              >
                {content.endLive}
              </button>
            )}
            <button
              onClick={() => setShowAnalysis(!showAnalysis)}
              className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
            >
              {content.analysis}
            </button>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-all"
            >
              <SettingsIcon className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            </button>
          </div>
        </header>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto scrollbar-hide">
          <div className="max-w-3xl mx-auto px-6 py-6 space-y-6">
            {isLiveMode && (
              <div className="sticky top-0 z-10">
                <div className="mb-4 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white/95 dark:bg-gray-900/80 backdrop-blur px-4 py-3 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-200">
                        <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                        {language === "en" ? "Live" : "Canlı"}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {liveStatus === "listening" ? content.listening : content.aiSpeaking}
                      </span>
                    </div>
                    <button
                      onClick={handleEndLive}
                      className="px-3 py-1.5 text-xs bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all"
                    >
                      {content.endLive}
                    </button>
                  </div>

                  {liveStatus === "listening" && (transcription || "").trim() && (
                    <div className="mt-3 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm text-gray-800 dark:text-gray-200">
                      {(transcription || "").trim()}
                    </div>
                  )}
                </div>
              </div>
            )}

            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.type === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div className={`flex items-start gap-3 max-w-[80%]`}>
                  {message.type === "ai" && (
                    <div className="w-8 h-8 bg-gradient-to-br from-[#4A6CF7] to-purple-600 rounded-full flex-shrink-0"></div>
                  )}
                  <div
                    className={`rounded-2xl px-4 py-3 ${
                      message.type === "user"
                        ? "bg-[#4A6CF7] text-white"
                        : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white"
                    }`}
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontSize: "15px",
                      lineHeight: "1.6",
                    }}
                  >
                    {message.text}
                  </div>
                  {message.type === "user" && (
                    user?.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.name || "User"}
                        className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                      />
                    ) : (
                      <div
                        className="w-8 h-8 bg-gray-300 dark:bg-gray-700 rounded-full flex-shrink-0 flex items-center justify-center text-white"
                        style={{
                          fontFamily: "Inter, sans-serif",
                          fontWeight: 600,
                        }}
                      >
                        {getInitials(user?.name)}
                      </div>
                    )
                  )}
                </div>
              </div>
            ))}

              {/* Voice Orb - Center when recording */}
              {isRecording && (
                <div className="flex justify-center py-12">
                  <div className="relative">
                    {/* Outer glow rings */}
                    <div
                      className="absolute inset-0 bg-[#4A6CF7] rounded-full opacity-20 blur-3xl"
                      style={{
                        transform: `scale(${orbScale * 2.5})`,
                        transition: "transform 0.3s ease-out",
                      }}
                    />
                    <div
                      className="absolute inset-0 bg-[#4A6CF7] rounded-full opacity-30 blur-2xl"
                      style={{
                        transform: `scale(${orbScale * 2.0})`,
                        transition: "transform 0.2s ease-out",
                      }}
                    />

                    {/* Main orb */}
                    <div
                      className="relative w-32 h-32 bg-gradient-to-br from-[#4A6CF7] to-purple-600 rounded-full flex items-center justify-center shadow-2xl"
                      style={{
                        transform: `scale(${orbScale})`,
                        transition: "transform 0.1s ease-out",
                      }}
                    >
                      <Mic className="w-12 h-12 text-white" />
                    </div>

                    {/* Transcription text below orb */}
                    {transcription && (
                      <div className="absolute top-full mt-6 left-1/2 transform -translate-x-1/2 w-96">
                        <p
                          className="text-center text-gray-600 dark:text-gray-400 italic"
                          style={{
                            fontFamily: "Inter, sans-serif",
                            fontSize: "15px",
                          }}
                        >
                          "{transcription}"
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Example Questions - FR22 */}
              {messages.length <= 1 && !isRecording && (
                <div className="py-4">
                  <p
                    className="text-gray-500 dark:text-gray-400 text-sm mb-4 text-center"
                    style={{ fontFamily: "Inter, sans-serif" }}
                  >
                    {content.exampleQuestions}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {getExamples().map((example, index) => (
                      <button
                        key={index}
                        onClick={() => handleExampleClick(example)}
                        className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-full text-sm hover:bg-gray-200 dark:hover:bg-gray-700 transition-all border border-gray-200 dark:border-gray-700"
                        style={{ fontFamily: "Inter, sans-serif" }}
                      >
                        {example}
                      </button>
                    ))}
                  </div>
                </div>
              )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area - ChatGPT Style */}
        <div className="border-t border-gray-200 dark:border-gray-700 p-4">
          <div className="max-w-3xl mx-auto">
            {/* Live Mode Button */}
            {!isLiveMode && (
              <div className="mb-3 flex justify-center">
                <button
                  onClick={handleStartLive}
                  className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-[#4A6CF7] to-purple-600 hover:from-[#3A5CE7] hover:to-purple-700 text-white rounded-full transition-all shadow-lg"
                  style={{
                    fontFamily: "Inter, sans-serif",
                    fontWeight: 600,
                    fontSize: "14px",
                  }}
                >
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                  {content.startLive}
                </button>
              </div>
            )}

            <div className="relative bg-gray-100 dark:bg-gray-800 rounded-3xl border border-gray-200 dark:border-gray-700 focus-within:border-[#4A6CF7] focus-within:ring-1 focus-within:ring-[#4A6CF7] transition-all">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={content.typePlaceholder}
                rows={1}
                className="w-full px-5 py-4 bg-transparent text-gray-900 dark:text-white outline-none resize-none"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "15px",
                  maxHeight: "200px",
                }}
              />

              <div className="flex items-center justify-between px-3 pb-3">
                <button
                  onClick={handleMicToggle}
                  className={`p-2 rounded-full transition-all ${
                    isRecording
                      ? "bg-red-500 hover:bg-red-600 text-white"
                      : "hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400"
                  }`}
                  title={
                    isRecording ? content.stopRecording : content.startRecording
                  }
                >
                  {isRecording ? (
                    <StopCircle className="w-5 h-5" />
                  ) : (
                    <Mic className="w-5 h-5" />
                  )}
                </button>

                <button
                  onClick={handleSendMessage}
                  disabled={!inputText.trim()}
                  className="p-2 bg-[#4A6CF7] hover:bg-[#3A5CE7] disabled:opacity-30 disabled:cursor-not-allowed text-white rounded-full transition-all"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>

            <p
              className="text-xs text-gray-500 dark:text-gray-400 text-center mt-2"
              style={{ fontFamily: "Inter, sans-serif" }}
            >
              {language === "en"
                ? "SpeakAI can make mistakes. Check important info."
                : "SpeakAI hata yapabilir. Önemli bilgileri kontrol edin."}
            </p>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL - Analysis (Slide-in) */}
      {showAnalysis && (
        <div className="w-80 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 overflow-y-auto animate-in slide-in-from-right duration-200">
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3
                className="text-gray-900 dark:text-white"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 600,
                  fontSize: "16px",
                }}
              >
                {content.analysis}
              </h3>
              <button
                onClick={() => setShowAnalysis(false)}
                className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              >
                ✕
              </button>
            </div>

            {/* Refresh Button */}
            <button
              onClick={() => void requestConversationAnalysis({ force: true })}
              disabled={isAnalysisLoading}
              className="w-full mb-4 py-2 px-3 bg-[#4A6CF7] hover:bg-[#3A5CE7] disabled:bg-gray-400 text-white rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2"
            >
              {isAnalysisLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  {language === "en" ? "Analyzing..." : "Analiz ediliyor..."}
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  {language === "en" ? "Refresh Analysis" : "Analizi Yenile"}
                </>
              )}
            </button>

            {/* Scores */}
            <div className="space-y-4">
              {isAnalysisLoading && (
                <div className="text-xs text-gray-500 dark:text-gray-400 text-center">
                  {content.generatingAnalysis}
                </div>
              )}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {content.pronunciation}
                  </span>
                  <span className="text-green-600 dark:text-green-400 font-bold">
                    {pronunciationScore}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-green-500 h-2 rounded-full"
                    style={{ width: `${pronunciationScore}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {content.fluency}
                  </span>
                  <span className="text-blue-600 dark:text-blue-400 font-bold">
                    {fluencyScore}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full"
                    style={{ width: `${fluencyScore}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {content.grammar}
                  </span>
                  <span className="text-purple-600 dark:text-purple-400 font-bold">
                    {grammarScore}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-purple-500 h-2 rounded-full"
                    style={{ width: `${grammarScore}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {content.vocabulary}
                  </span>
                  <span className="font-bold" style={{ color: "#F59E0B" }}>
                    {vocabularyScore}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="h-2 rounded-full"
                    style={{ backgroundColor: "#F59E0B", width: `${vocabularyScore}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Feedback */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
              <h4 className="text-blue-900 dark:text-blue-300 mb-2 text-sm font-semibold">
                {content.feedback}
              </h4>
              <p className="text-blue-800 dark:text-blue-200 text-sm" style={{ whiteSpace: "pre-line" }}>
                {feedback || "Keep practicing! Your English is improving."}
              </p>
              <button
                onClick={() => void handleListenFeedback()}
                disabled={isAnalysisLoading}
                className="w-full mt-3 flex items-center justify-center gap-2 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
              >
                <Headphones
                  className={`w-4 h-4 ${
                    isFeedbackSpeaking
                      ? "text-red-500 animate-pulse"
                      : "text-white"
                  }`}
                />
                {isFeedbackSpeaking
                  ? (language === "en" ? "Stop" : "Durdur")
                  : content.listenFeedback}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hamburger Menu Overlay */}
      {showSessionsSidebar && showHamburgerMenu && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
            onClick={() => setShowHamburgerMenu(false)}
          />
          {/* Menu Panel */}
          <div className="fixed left-0 top-0 h-full w-64 bg-gray-50 dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col z-50 shadow-2xl animate-in slide-in-from-left duration-200">
            {/* Header */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h3
                className="text-gray-900 dark:text-white font-semibold"
                style={{ fontFamily: "Inter, sans-serif", fontSize: "16px" }}
              >
                {language === "en" ? "Sessions" : "Oturumlar"}
              </h3>
              <button
                onClick={() => setShowHamburgerMenu(false)}
                className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-all"
              >
                <X className="w-5 h-5 text-gray-700 dark:text-gray-300" />
              </button>
            </div>

            {/* New Chat Button */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <button
                onClick={() => {
                  handleNewChat();
                  setShowHamburgerMenu(false);
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-all"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "14px",
                  fontWeight: 500,
                }}
              >
                <Plus className="w-4 h-4" />
                {content.newChat}
              </button>
            </div>

            {/* Sessions List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              <div
                className="text-xs text-gray-500 dark:text-gray-400 px-3 py-1"
                style={{ fontFamily: "Inter, sans-serif", fontWeight: 600 }}
              >
                {content.today}
              </div>
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-all group cursor-pointer ${
                    currentSessionId === session.id
                      ? "bg-gray-200 dark:bg-gray-700"
                      : "hover:bg-gray-200 dark:hover:bg-gray-700"
                  }`}
                  onClick={() => {
                    setCurrentSessionId(session.id);
                    setShowHamburgerMenu(false);
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <MessageSquare className="w-4 h-4 text-gray-500 dark:text-gray-400 flex-shrink-0" />
                      <span
                        className="text-sm text-gray-900 dark:text-white truncate"
                        style={{ fontFamily: "Inter, sans-serif" }}
                      >
                        {session.title}
                      </span>
                    </div>
                    <div
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-300 dark:hover:bg-gray-600 rounded transition-all"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreVertical className="w-3 h-3 text-gray-500 dark:text-gray-400" />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Back Button */}
            <div className="p-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => {
                  onBack();
                  setShowHamburgerMenu(false);
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
              >
                <ChevronLeft className="w-4 h-4 text-gray-700 dark:text-gray-300" />
                <span
                  className="text-sm text-gray-700 dark:text-gray-300"
                  style={{ fontFamily: "Inter, sans-serif" }}
                >
                  {language === "en" ? "Back to Dashboard" : "Panele Dön"}
                </span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-900 dark:text-white font-semibold">
                {content.settings}
              </h3>
              <button
                onClick={() => setShowSettings(false)}
                className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="text-gray-700 dark:text-gray-300 text-sm mb-2 block">
                {content.aiVoiceSpeed}
              </label>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500">{content.slow}</span>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={draftVoiceSpeed}
                  onChange={(e) => setDraftVoiceSpeed(parseFloat(e.target.value))}
                  className="flex-1"
                />
                <span className="text-xs text-gray-500">{content.fast}</span>
              </div>
              <div className="text-center text-xs text-gray-600 dark:text-gray-400 mt-1">
                {draftVoiceSpeed.toFixed(1)}x
              </div>
            </div>

            <div>
              <label className="text-gray-700 dark:text-gray-300 text-sm mb-2 block">
                {content.accent}
              </label>
              <select
                value={draftAccent}
                onChange={(e: any) => setDraftAccent(normalizeAccent(e.target.value))}
                className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg border border-gray-200 dark:border-gray-600"
              >
                <option value="US">USA</option>
                <option value="UK">UK</option>
              </select>
            </div>

            <div>
              <label className="text-gray-700 dark:text-gray-300 text-sm mb-2 block">
                {content.micSensitivity}
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={draftMicSensitivity}
                onChange={(e) => setDraftMicSensitivity(parseInt(e.target.value))}
                className="w-full"
              />
              <div className="text-center text-xs text-gray-600 dark:text-gray-400 mt-1">
                {draftMicSensitivity}%
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="text-gray-700 dark:text-gray-300 text-sm">
                {content.noiseReduction}
              </label>
              <button
                onClick={() => setDraftNoiseReduction(!draftNoiseReduction)}
                className={`relative w-12 h-6 rounded-full transition-all ${
                  draftNoiseReduction
                    ? "bg-[#4A6CF7]"
                    : "bg-gray-300 dark:bg-gray-600"
                }`}
              >
                <div
                  className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                    draftNoiseReduction ? "transform translate-x-6" : ""
                  }`}
                />
              </button>
            </div>

            <button
              onClick={handleSaveSettings}
              className="w-full mt-2 px-4 py-2.5 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all"
              style={{ fontFamily: "Inter, sans-serif", fontWeight: 600 }}
            >
              {language === "en" ? "Save" : "Kaydet"}
            </button>
          </div>
        </div>
      )}

      {/* Feedback Speaking Modal */}
      {showFeedbackModal && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50"
          onClick={() => {
            window.speechSynthesis?.cancel?.();
            setShowFeedbackModal(false);
            setIsFeedbackSpeaking(false);
          }}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl p-8 max-w-md w-full mx-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Headphone Icon with Animation */}
            <div className="relative inline-block mb-6">
              <div
                className={`absolute inset-0 bg-[#4A6CF7] rounded-full blur-2xl opacity-30 ${
                  isFeedbackSpeaking ? "animate-pulse" : ""
                }`}
                style={{ transform: "scale(1.5)" }}
              />
              <div
                className={`relative w-24 h-24 bg-gradient-to-br from-[#4A6CF7] to-purple-600 rounded-full flex items-center justify-center shadow-xl ${
                  isFeedbackSpeaking ? "animate-pulse" : ""
                }`}
              >
                <Headphones className="w-12 h-12 text-white" />
              </div>
            </div>

            <h3
              className="text-xl text-gray-900 dark:text-white mb-2"
              style={{ fontFamily: "Inter, sans-serif", fontWeight: 600 }}
            >
              {language === "en" ? "Listening to Feedback" : "Geri Bildirim Dinleniyor"}
            </h3>

            <p className="text-gray-600 dark:text-gray-400 text-sm mb-6">
              {isFeedbackSpeaking
                ? (language === "en" ? "AI is speaking your feedback..." : "AI geri bildiriminizi okuyor...")
                : (language === "en" ? "Feedback complete!" : "Geri bildirim tamamlandı!")}
            </p>

            {/* Sound Wave Animation */}
            {isFeedbackSpeaking && (
              <div className="flex items-center justify-center gap-1 mb-6">
                {[...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className="w-1 bg-[#4A6CF7] rounded-full animate-pulse"
                    style={{
                      height: `${20 + Math.random() * 20}px`,
                      animationDelay: `${i * 0.1}s`,
                      animationDuration: "0.5s",
                    }}
                  />
                ))}
              </div>
            )}

            <button
              onClick={() => {
                window.speechSynthesis?.cancel?.();
                setShowFeedbackModal(false);
                setIsFeedbackSpeaking(false);
              }}
              className="px-6 py-2.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-xl transition-all"
              style={{ fontFamily: "Inter, sans-serif", fontWeight: 500 }}
            >
              {language === "en" ? "Close" : "Kapat"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
