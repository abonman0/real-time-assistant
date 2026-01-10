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
import { conversationAPI } from "../services/api";

interface ConversationScreenProps {
  language: "en" | "tr";
  mode: "daily" | "interview" | "academic";
  level?: string;
  onBack: () => void;
  sessionId?: string | null;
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
}: ConversationScreenProps) {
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
  const [voiceSpeed, setVoiceSpeed] = useState(1.0);
  const [accent, setAccent] = useState("US");
  const [micSensitivity, setMicSensitivity] = useState(70);
  const [noiseReduction, setNoiseReduction] = useState(true);
  const [conversationMode, setConversationMode] = useState<"free" | "guided">(
    "free"
  );

  // Scores
  const [pronunciationScore, setPronunciationScore] = useState(92);
  const [fluencyScore, setFluencyScore] = useState(88);
  const [grammarScore, setGrammarScore] = useState(90);
  const [feedback, setFeedback] = useState("");

  // Voice orb animation
  const [orbScale, setOrbScale] = useState(1);
  const orbAnimationRef = useRef<number>();
  const messagesEndRef = useRef<HTMLDivElement>(null);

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
      feedback: "Feedback",
      listenFeedback: "Listen to Feedback",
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
      feedback: "Geri Bildirim",
      listenFeedback: "Geri Bildirimi Dinle",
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
          if (response.success && response.data) {
            setCurrentSessionId(response.data.sessionId);
            // Karşılama mesajı ekle
            setMessages([{
              id: "welcome",
              type: "ai",
              text: content.greeting,
              timestamp: new Date(),
            }]);
            console.log("✅ Yeni oturum açıldı:", response.data.sessionId);
          }
        }
      } catch (error) {
        console.error("❌ Oturum hatası:", error);
      }
    };

    initSession();
  }, [sessionId]); // sessionId değişirse tekrar çalışır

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

    if (!currentSessionId) {
        console.warn("⚠️ Oturum henüz hazır değil, lütfen bekleyin.");
        return; 
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      text: messageText,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInputText("");
    setIsSendingMessage(true);

    try {
      console.log("💬 Sending message:", { sessionId: currentSessionId, message: messageText });
      
      // Send message to API
      const response = await conversationAPI.sendMessage(
        currentSessionId,
        messageText,
        mode
      );

      console.log("📨 Response received:", response);

      if (response.success && response.data) {
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: "ai",
          text:
            response.data.reply ||
            "I understand. Could you tell me more about that?",
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, aiMessage]);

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
          audio: true,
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
              setTranscription(transcribedText);

              // Add user message with transcribed text
              setTimeout(() => {
                const userMessage: Message = {
                  id: Date.now().toString(),
                  type: "user",
                  text: transcribedText,
                  timestamp: new Date(),
                };
                setMessages((prev) => [...prev, userMessage]);
                setTranscription("");

                // Get AI response
                handleSendMessageFromTranscription(transcribedText);
              }, 1000);
            } else {
              // Fallback mock transcription
              setTranscription(
                "Hello, I would like to practice my English speaking skills."
              );
              setTimeout(() => {
                const userMessage: Message = {
                  id: Date.now().toString(),
                  type: "user",
                  text: "Hello, I would like to practice my English speaking skills.",
                  timestamp: new Date(),
                };
                setMessages((prev) => [...prev, userMessage]);
                setTranscription("");
                handleSendMessageFromTranscription(
                  "Hello, I would like to practice my English speaking skills."
                );
              }, 2000);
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
      const response = await conversationAPI.sendMessage(
        currentSessionId,
        text,
        mode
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
        setMessages((prev) => [...prev, aiMessage]);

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
        setMessages((prev) => [...prev, aiMessage]);
      }
    } catch (error) {
      console.error("Failed to get AI response:", error);
    }
  };

  const handleExampleClick = (example: string) => {
    setInputText(example);
  };

  const handleStartLive = () => {
    setIsLiveMode(true);
    setLiveStatus("listening");
    setShowScores(false); // Reset scores when starting new conversation

    // Simulate live conversation flow
    setTimeout(() => {
      setLiveStatus("speaking");

      setTimeout(() => {
        setLiveStatus("listening");

        // Continue the loop
        setTimeout(() => {
          setLiveStatus("speaking");
        }, 3000);
      }, 4000);
    }, 3000);
  };

  const handleEndLive = () => {
    setIsLiveMode(false);
    setLiveStatus("idle");
    setShowScores(true); // Show scores when conversation ends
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
    <div className="h-screen bg-white dark:bg-gray-900 flex">
      {/* MAIN CHAT AREA */}
      <div className="flex-1 flex flex-col w-full">
        {/* Top Bar */}
        <header className="h-14 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-6">
          <div className="flex items-center gap-3">
            {/* Hamburger Menu Button */}
            <button
              onClick={() => setShowHamburgerMenu(!showHamburgerMenu)}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-all"
            >
              <Menu className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            </button>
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
                  : conversationMode === "free"
                  ? content.freeConversation
                  : content.guidedScenario}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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
          {isLiveMode ? (
            /* Live Mode Full Screen */
            <div className="h-full flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
              <div className="text-center">
                {/* Voice Orb */}
                <div className="relative inline-block">
                  <div
                    className="absolute inset-0 bg-[#4A6CF7] rounded-full opacity-20 blur-3xl"
                    style={{
                      transform: `scale(${orbScale * 2.8})`,
                      transition: "transform 0.3s ease-out",
                    }}
                  />
                  <div
                    className="absolute inset-0 bg-[#4A6CF7] rounded-full opacity-30 blur-2xl"
                    style={{
                      transform: `scale(${orbScale * 2.2})`,
                      transition: "transform 0.2s ease-out",
                    }}
                  />
                  <div
                    className={`relative w-48 h-48 rounded-full flex items-center justify-center shadow-2xl ${
                      liveStatus === "listening"
                        ? "bg-gradient-to-br from-green-500 to-emerald-600"
                        : "bg-gradient-to-br from-[#4A6CF7] to-purple-600"
                    }`}
                    style={{
                      transform: `scale(${orbScale})`,
                      transition:
                        "transform 0.1s ease-out, background 0.5s ease",
                    }}
                  >
                    <Mic className="w-16 h-16 text-white" />
                  </div>
                </div>

                <div className="mt-12 space-y-4">
                  <h3
                    className="text-gray-900 dark:text-white text-2xl"
                    style={{ fontFamily: "Inter, sans-serif", fontWeight: 600 }}
                  >
                    {liveStatus === "listening"
                      ? content.listening
                      : content.aiSpeaking}
                  </h3>

                  <div className="flex items-center justify-center gap-2">
                    <div className="w-2 h-2 bg-[#4A6CF7] rounded-full animate-pulse"></div>
                    <div
                      className="w-2 h-2 bg-[#4A6CF7] rounded-full animate-pulse"
                      style={{ animationDelay: "0.2s" }}
                    ></div>
                    <div
                      className="w-2 h-2 bg-[#4A6CF7] rounded-full animate-pulse"
                      style={{ animationDelay: "0.4s" }}
                    ></div>
                  </div>

                  {/* Show scores only after conversation ends */}
                  {showScores && (
                    <div className="grid grid-cols-3 gap-4 mt-8 max-w-2xl mx-auto animate-in fade-in duration-500">
                      <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-lg border border-gray-200 dark:border-gray-700">
                        <div className="text-green-600 dark:text-green-400 text-2xl font-bold">
                          {pronunciationScore}%
                        </div>
                        <div className="text-gray-600 dark:text-gray-400 text-xs mt-1">
                          {content.pronunciation}
                        </div>
                      </div>
                      <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-lg border border-gray-200 dark:border-gray-700">
                        <div className="text-blue-600 dark:text-blue-400 text-2xl font-bold">
                          {fluencyScore}%
                        </div>
                        <div className="text-gray-600 dark:text-gray-400 text-xs mt-1">
                          {content.fluency}
                        </div>
                      </div>
                      <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-lg border border-gray-200 dark:border-gray-700">
                        <div className="text-purple-600 dark:text-purple-400 text-2xl font-bold">
                          {grammarScore}%
                        </div>
                        <div className="text-gray-600 dark:text-gray-400 text-xs mt-1">
                          {content.grammar}
                        </div>
                      </div>
                    </div>
                  )}

                  {!showScores && (
                    <button
                      onClick={handleEndLive}
                      className="mt-8 px-8 py-3 bg-red-500 hover:bg-red-600 text-white rounded-full transition-all shadow-lg"
                      style={{
                        fontFamily: "Inter, sans-serif",
                        fontWeight: 600,
                        fontSize: "16px",
                      }}
                    >
                      {content.endLive}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">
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
                      <div
                        className="w-8 h-8 bg-gray-300 dark:bg-gray-700 rounded-full flex-shrink-0 flex items-center justify-center text-white"
                        style={{
                          fontFamily: "Inter, sans-serif",
                          fontWeight: 600,
                        }}
                      >
                        U
                      </div>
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
          )}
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

            {/* Scores */}
            <div className="space-y-4">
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
            </div>

            {/* Feedback */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
              <h4 className="text-blue-900 dark:text-blue-300 mb-2 text-sm font-semibold">
                {content.feedback}
              </h4>
              <p className="text-blue-800 dark:text-blue-200 text-sm">
                {feedback || "Keep practicing! Your English is improving."}
              </p>
              <button className="w-full mt-3 flex items-center justify-center gap-2 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm">
                <Headphones className="w-4 h-4" />
                {content.listenFeedback}
              </button>
            </div>

            {/* Mode Toggle */}
            <div>
              <h4 className="text-gray-900 dark:text-white mb-2 text-sm font-semibold">
                {content.conversationMode}
              </h4>
              <div className="flex gap-2">
                <button
                  onClick={() => setConversationMode("free")}
                  className={`flex-1 py-2 px-3 rounded-lg text-sm transition-all ${
                    conversationMode === "free"
                      ? "bg-[#4A6CF7] text-white"
                      : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                  }`}
                >
                  {content.freeConversation}
                </button>
                <button
                  onClick={() => setConversationMode("guided")}
                  className={`flex-1 py-2 px-3 rounded-lg text-sm transition-all ${
                    conversationMode === "guided"
                      ? "bg-[#4A6CF7] text-white"
                      : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                  }`}
                >
                  {content.guidedScenario}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hamburger Menu Overlay */}
      {showHamburgerMenu && (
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
                  value={voiceSpeed}
                  onChange={(e) => setVoiceSpeed(parseFloat(e.target.value))}
                  className="flex-1"
                />
                <span className="text-xs text-gray-500">{content.fast}</span>
              </div>
              <div className="text-center text-xs text-gray-600 dark:text-gray-400 mt-1">
                {voiceSpeed.toFixed(1)}x
              </div>
            </div>

            <div>
              <label className="text-gray-700 dark:text-gray-300 text-sm mb-2 block">
                {content.accent}
              </label>
              <select
                value={accent}
                onChange={(e) => setAccent(e.target.value)}
                className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg border border-gray-200 dark:border-gray-600"
              >
                <option value="US">US English</option>
                <option value="UK">UK English</option>
                <option value="AU">Australian English</option>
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
                value={micSensitivity}
                onChange={(e) => setMicSensitivity(parseInt(e.target.value))}
                className="w-full"
              />
              <div className="text-center text-xs text-gray-600 dark:text-gray-400 mt-1">
                {micSensitivity}%
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="text-gray-700 dark:text-gray-300 text-sm">
                {content.noiseReduction}
              </label>
              <button
                onClick={() => setNoiseReduction(!noiseReduction)}
                className={`relative w-12 h-6 rounded-full transition-all ${
                  noiseReduction
                    ? "bg-[#4A6CF7]"
                    : "bg-gray-300 dark:bg-gray-600"
                }`}
              >
                <div
                  className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                    noiseReduction ? "transform translate-x-6" : ""
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
