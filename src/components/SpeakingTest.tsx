import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  Clock,
  CheckCircle,
  AlertCircle,
  Play,
  StopCircle,
  BarChart3,
  Trash2,
} from "lucide-react";
import {
  speakingTestAPI,
  SpeakingTestEvaluateResponse,
  SpeakingTestHistoryDetail,
  SpeakingTestHistoryItem,
} from "../services/api";

interface SpeakingTestProps {
  language: "en" | "tr";
}

interface TestQuestion {
  id: number;
  question: string;
  duration: number;
  type: "describe" | "opinion" | "experience" | "compare";
}

export function SpeakingTest({ language }: SpeakingTestProps) {
  const [testStatus, setTestStatus] = useState<
    "idle" | "in-progress" | "completed"
  >("idle");
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingElapsedSeconds, setRecordingElapsedSeconds] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [selectedLevel, setSelectedLevel] = useState("B1");
  const [selectedPurpose, setSelectedPurpose] = useState<
    "general" | "interview" | "academic"
  >("general");
  const [recordings, setRecordings] = useState<
    Record<
      number,
      {
        audioUrl: string;
        transcript: string;
        durationSeconds: number;
      }
    >
  >({});
  const [evaluation, setEvaluation] = useState<SpeakingTestEvaluateResponse | null>(null);
  const [evaluationError, setEvaluationError] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [historyItems, setHistoryItems] = useState<SpeakingTestHistoryItem[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [activeHistoryItem, setActiveHistoryItem] = useState<SpeakingTestHistoryDetail | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const isGuest = React.useMemo(() => localStorage.getItem("isGuest") === "true", []);

  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const currentQuestionIdRef = useRef<number | null>(null);
  const transcriptRef = useRef<string>("");
  const recognitionRef = useRef<any>(null);
  const recordingStartedAtRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }

      try {
        mediaStreamRef.current?.getTracks?.().forEach((t: MediaStreamTrack) => t.stop());
      } catch {
        // ignore
      }

      try {
        recognitionRef.current?.stop?.();
      } catch {
        // ignore
      }
    };
  }, []);

  const refreshHistory = () => {
    setIsHistoryLoading(true);
    speakingTestAPI
      .getHistory()
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setHistoryItems(res.data);
        }
      })
      .finally(() => {
        setIsHistoryLoading(false);
      });
  };

  const handleDeleteHistoryItem = async (id: string) => {
    setIsHistoryLoading(true);
    try {
      await speakingTestAPI.deleteHistoryItem(id);
      refreshHistory();
    } finally {
      setIsHistoryLoading(false);
    }
  };

  useEffect(() => {
    refreshHistory();
  }, []);

  useEffect(() => {
    if (!isRecording) return;

    const limitSeconds = 60;

    const tick = () => {
      const startedAt = recordingStartedAtRef.current;
      if (typeof startedAt !== "number") return;
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setRecordingElapsedSeconds(elapsed);
      if (elapsed >= limitSeconds) {
        stopRecording();
      }
    };

    tick();
    const id = window.setInterval(tick, 250);
    return () => {
      window.clearInterval(id);
    };
  }, [isRecording]);

  const t = {
    en: {
      title: "Speaking Test",
      subtitle: "Evaluate your English speaking proficiency",
      selectLevel: "Select Test Level",
      selectPurpose: "Select Purpose",
      testDuration: "Test Duration: 15-20 minutes",
      questionsCount: "6 Questions",
      startTest: "Start Test",
      nextQuestion: "Next Question",
      finishTest: "Finish Test",
      question: "Question",
      of: "of",
      timeRemaining: "Time Remaining",
      recording: "Recording...",
      stopRecording: "Stop Recording",
      startRecording: "Start Recording",
      testCompleted: "Test Completed!",
      yourScore: "Your Score",
      viewDetailedReport: "View Detailed Report",
      retakeTest: "Retake Test",
      testInstructions: "Test Instructions",
      instruction1: "You will be asked 6 questions",
      instruction2: "Each question has a time limit (30-90 seconds)",
      instruction3: "Speak clearly and naturally",
      instruction4: "You can only record once per question",
      ready: "Ready to begin?",
      pronunciation: "Pronunciation",
      fluency: "Fluency",
      vocabulary: "Vocabulary",
      grammar: "Grammar",
      coherence: "Coherence",
      general: "General Speaking",
      interview: "Job Interview",
      academic: "Academic English",
      guestTitle: "Guest Access",
      guestDesc: "Speaking tests are not available for guest users. Please log in to take speaking tests and track your progress.",
    },
    tr: {
      title: "Konuşma Testi",
      subtitle: "İngilizce konuşma yeterliliğinizi değerlendirin",
      selectLevel: "Test Seviyesi Seçin",
      selectPurpose: "Amaç Seçin",
      testDuration: "Test Süresi: 15-20 dakika",
      questionsCount: "6 Soru",
      startTest: "Teste Başla",
      nextQuestion: "Sonraki Soru",
      finishTest: "Testi Bitir",
      question: "Soru",
      of: "/",
      timeRemaining: "Kalan Süre",
      recording: "Kaydediliyor...",
      stopRecording: "Kaydı Durdur",
      startRecording: "Kayda Başla",
      testCompleted: "Test Tamamlandı!",
      yourScore: "Puanınız",
      viewDetailedReport: "Detaylı Raporu Görüntüle",
      retakeTest: "Testi Tekrarla",
      testInstructions: "Test Talimatları",
      instruction1: "Size 6 soru sorulacak",
      instruction2: "Her sorunun zaman sınırı var (30-90 saniye)",
      instruction3: "Net ve doğal konuşun",
      instruction4: "Her soru için sadece bir kez kayıt yapabilirsiniz",
      ready: "Başlamaya hazır mısınız?",
      pronunciation: "Telaffuz",
      fluency: "Akıcılık",
      vocabulary: "Kelime Bilgisi",
      grammar: "Gramer",
      coherence: "Tutarlılık",
      general: "Genel Konuşma",
      interview: "İş Görüşmesi",
      academic: "Akademik İngilizce",
      guestTitle: "Misafir Erişimi",
      guestDesc: "Konuşma testleri misafir kullanıcılar için kullanılamaz. Test yapmak ve gelişiminizi takip etmek için lütfen giriş yapın.",
    },
  };

  const content = t[language];

  if (isGuest) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {content.title}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            {content.subtitle}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
          <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Mic className="w-8 h-8 text-blue-600 dark:text-blue-400" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
            {content.guestTitle}
          </h2>
          <p className="text-gray-600 dark:text-gray-400 max-w-md mx-auto">
            {content.guestDesc}
          </p>
        </div>
      </div>
    );
  }

  const getTestQuestions = (
    purpose: "general" | "interview" | "academic"
  ): TestQuestion[] => {
    if (purpose === "interview") {
      return [
        {
          id: 1,
          question:
            language === "en"
              ? "Introduce yourself and summarize your professional background"
              : "Kendinizi tanıtın ve profesyonel geçmişinizi özetleyin",
          duration: 60,
          type: "describe",
        },
        {
          id: 2,
          question:
            language === "en"
              ? "What are your key strengths, and how have you demonstrated them?"
              : "En güçlü yönleriniz nelerdir ve bunları nasıl gösterdiniz?",
          duration: 90,
          type: "experience",
        },
        {
          id: 3,
          question:
            language === "en"
              ? "Tell me about a time you faced a challenge at work and how you solved it"
              : "İş yerinde yaşadığınız bir zorluğu ve nasıl çözdüğünüzü anlatın",
          duration: 90,
          type: "experience",
        },
        {
          id: 4,
          question:
            language === "en"
              ? "Why do you want this role, and what motivates you?"
              : "Bu rolü neden istiyorsunuz ve sizi ne motive ediyor?",
          duration: 75,
          type: "opinion",
        },
        {
          id: 5,
          question:
            language === "en"
              ? "Describe a project you're proud of and your specific contribution"
              : "Gurur duyduğunuz bir projeyi ve katkınızı anlatın",
          duration: 90,
          type: "describe",
        },
        {
          id: 6,
          question:
            language === "en"
              ? "Where do you see yourself in 2-3 years?"
              : "2-3 yıl sonra kendinizi nerede görüyorsunuz?",
          duration: 60,
          type: "opinion",
        },
      ];
    }

    if (purpose === "academic") {
      return [
        {
          id: 1,
          question:
            language === "en"
              ? "Introduce yourself and describe your academic interests"
              : "Kendinizi tanıtın ve akademik ilgi alanlarınızı anlatın",
          duration: 60,
          type: "describe",
        },
        {
          id: 2,
          question:
            language === "en"
              ? "Summarize an article or book you read recently and its main idea"
              : "Yakın zamanda okuduğunuz bir makale ya da kitabı ve ana fikrini özetleyin",
          duration: 90,
          type: "describe",
        },
        {
          id: 3,
          question:
            language === "en"
              ? "Explain a concept from your field in simple terms"
              : "Alanınızdan bir kavramı basitçe açıklayın",
          duration: 90,
          type: "describe",
        },
        {
          id: 4,
          question:
            language === "en"
              ? "What challenges do students face in higher education, and why?"
              : "Yükseköğretimde öğrenciler hangi zorluklarla karşılaşıyor ve neden?",
          duration: 75,
          type: "opinion",
        },
        {
          id: 5,
          question:
            language === "en"
              ? "Compare online learning with in-person learning"
              : "Online öğrenmeyi yüz yüze öğrenmeyle karşılaştırın",
          duration: 90,
          type: "compare",
        },
        {
          id: 6,
          question:
            language === "en"
              ? "How can technology support research and academic work?"
              : "Teknoloji araştırma ve akademik çalışmayı nasıl destekleyebilir?",
          duration: 60,
          type: "opinion",
        },
      ];
    }

    return [
      {
        id: 1,
        question:
          language === "en"
            ? "Introduce yourself and talk about your background"
            : "Kendinizi tanıtın ve geçmişinizden bahsedin",
        duration: 60,
        type: "describe",
      },
      {
        id: 2,
        question:
          language === "en"
            ? "Describe your favorite place and why you like it"
            : "En sevdiğiniz yeri ve neden sevdiğinizi anlatın",
        duration: 90,
        type: "describe",
      },
      {
        id: 3,
        question:
          language === "en"
            ? "What are your career goals and how do you plan to achieve them?"
            : "Kariyer hedefleriniz neler ve bunlara nasıl ulaşmayı planlıyorsunuz?",
        duration: 90,
        type: "opinion",
      },
      {
        id: 4,
        question:
          language === "en"
            ? "Tell me about a challenging situation you faced and how you handled it"
            : "Karşılaştığınız zorlu bir durumu ve nasıl üstesinden geldiğinizi anlatın",
        duration: 90,
        type: "experience",
      },
      {
        id: 5,
        question:
          language === "en"
            ? "Compare living in a city versus living in the countryside"
            : "Şehirde yaşamak ile kırsal kesimde yaşamayı karşılaştırın",
        duration: 90,
        type: "compare",
      },
      {
        id: 6,
        question:
          language === "en"
            ? "What is your opinion on the impact of technology on society?"
            : "Teknolojinin toplum üzerindeki etkisi hakkında ne düşünüyorsunuz?",
        duration: 60,
        type: "opinion",
      },
    ];
  };

  const testQuestions = getTestQuestions(selectedPurpose);
  const currentQuestionId = testQuestions[currentQuestion]?.id;
  const hasRecordedCurrent =
    typeof currentQuestionId === "number" && !!recordings[currentQuestionId];

  const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];

  const stopRecognition = () => {
    try {
      recognitionRef.current?.stop?.();
    } catch {
      // ignore
    }
  };

  const startRecognition = () => {
    try {
      const w = window as any;
      const SpeechRecognition = w.SpeechRecognition || w.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        recognitionRef.current = null;
        return;
      }

      const rec = new SpeechRecognition();
      recognitionRef.current = rec;
      transcriptRef.current = "";
      rec.lang = "en-US";
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (event: any) => {
        let fullText = "";
        for (let i = 0; i < event.results.length; i++) {
          const r = event.results[i];
          fullText += ` ${r[0]?.transcript ?? ""}`;
        }
        const next = fullText.trim();
        if (next) transcriptRef.current = next;
      };
      rec.start();
    } catch {
      recognitionRef.current = null;
    }
  };

  const stopRecording = () => {
    try {
      stopRecognition();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
    } catch {
      // ignore
    }
  };

  const startRecording = async (questionId: number) => {
    chunksRef.current = [];
    currentQuestionIdRef.current = questionId;
    transcriptRef.current = "";
    setRecordingElapsedSeconds(0);

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaStreamRef.current = stream;

    const recorder = new MediaRecorder(stream);
    mediaRecorderRef.current = recorder;
    recorder.ondataavailable = (e: BlobEvent) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
      const url = URL.createObjectURL(blob);
      const qid = currentQuestionIdRef.current;
      const transcript = transcriptRef.current;
      const durationSeconds =
        typeof recordingStartedAtRef.current === "number"
          ? Math.max(1, Math.round((Date.now() - recordingStartedAtRef.current) / 1000))
          : undefined;
      if (typeof qid === "number") {
        setRecordings((prev: typeof recordings) => ({
          ...prev,
          [qid]: {
            audioUrl: url,
            transcript,
            durationSeconds: typeof durationSeconds === "number" ? durationSeconds : 0,
          },
        }));
      }
      try {
        mediaStreamRef.current?.getTracks?.().forEach((t: MediaStreamTrack) => t.stop());
      } catch {
        // ignore
      }
      mediaStreamRef.current = null;
      mediaRecorderRef.current = null;
      chunksRef.current = [];
      currentQuestionIdRef.current = null;
      recordingStartedAtRef.current = null;
      setIsRecording(false);
      setRecordingElapsedSeconds(0);
    };

    recordingStartedAtRef.current = Date.now();
    recorder.start();
    startRecognition();
    setIsRecording(true);
  };

  const handleStartTest = () => {
    setTestStatus("in-progress");
    setCurrentQuestion(0);
    setTimeRemaining(testQuestions[0]?.duration ?? 60);
    setEvaluation(null);
    setEvaluationError(null);
    setSaveError(null);
    setActiveHistoryItem(null);
    setRecordings({});
    setIsRecording(false);
    setRecordingElapsedSeconds(0);
    setIsEvaluating(false);
  };

  const handleDontSave = () => {
    setTestStatus("idle");
    setCurrentQuestion(0);
    setIsRecording(false);
    setRecordingElapsedSeconds(0);
    setRecordings({});
    setEvaluation(null);
    setEvaluationError(null);
    setSaveError(null);
    setIsEvaluating(false);
    setActiveHistoryItem(null);
  };

  const handleSave = async () => {
    if (!evaluation) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const res = await speakingTestAPI.saveHistory({
        level: selectedLevel,
        purpose: selectedPurpose,
        evaluation,
      });
      if (!res.success) {
        setSaveError(res.error || (language === "en" ? "Failed to save" : "Kaydedilemedi"));
        return;
      }
      refreshHistory();
      handleDontSave();
    } finally {
      setIsSaving(false);
    }
  };

  const openHistoryItem = async (id: string) => {
    setIsHistoryLoading(true);
    setEvaluationError(null);
    setSaveError(null);
    try {
      const res = await speakingTestAPI.getHistoryItem(id);
      if (res.success && res.data && res.data.evaluation) {
        setActiveHistoryItem(res.data);
        setSelectedLevel(typeof res.data.level === "string" ? res.data.level : selectedLevel);
        if (res.data.purpose === "general" || res.data.purpose === "interview" || res.data.purpose === "academic") {
          setSelectedPurpose(res.data.purpose);
        }
        setEvaluation(res.data.evaluation);
        setTestStatus("completed");
      } else {
        setEvaluationError(res.error || (language === "en" ? "Failed to open saved result" : "Kayıt açılamadı"));
      }
    } finally {
      setIsHistoryLoading(false);
    }
  };

  const finalizeTest = async () => {
    setIsEvaluating(true);
    setEvaluationError(null);
    try {
      const responsesPayload = testQuestions.map((q) => ({
        questionId: q.id,
        question: q.question,
        transcript: recordings[q.id]?.transcript ?? "",
        durationSeconds: recordings[q.id]?.durationSeconds ?? 0,
      }));

      const emptyTranscriptCount = responsesPayload.filter(
        (r) => typeof r.transcript !== "string" || !r.transcript.trim()
      ).length;

      if (emptyTranscriptCount === responsesPayload.length) {
        setEvaluationError(
          language === "en"
            ? "We couldn't generate transcripts for your answers (SpeechRecognition may be unsupported or blocked). Please try Chrome and allow microphone permissions."
            : "Cevaplarınız için transcript üretilemedi (SpeechRecognition desteklenmiyor veya engellenmiş olabilir). Lütfen Chrome ile deneyin ve mikrofon izinlerini verin."
        );
      } else if (emptyTranscriptCount > 0) {
        setEvaluationError(
          language === "en"
            ? `Some answers couldn't be transcribed (${emptyTranscriptCount}/${responsesPayload.length}). Evaluation quality may be limited.`
            : `Bazı cevaplar metne dökülemedi (${emptyTranscriptCount}/${responsesPayload.length}). Değerlendirme kalitesi sınırlı olabilir.`
        );
      }

      const payload = {
        level: selectedLevel,
        purpose: selectedPurpose,
        responses: responsesPayload,
      };
      const res = await speakingTestAPI.evaluate(payload);
      if (res.success && res.data) {
        setEvaluation(res.data);
        setTestStatus("completed");
      } else {
        setEvaluationError(res.error || (language === "en" ? "Evaluation failed" : "Değerlendirme başarısız"));
        setTestStatus("completed");
      }
    } catch (e: any) {
      setEvaluationError(e?.message || (language === "en" ? "Evaluation failed" : "Değerlendirme başarısız"));
      setTestStatus("completed");
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestion < testQuestions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setIsRecording(false);
      setRecordingElapsedSeconds(0);
      setTimeRemaining(testQuestions[currentQuestion + 1].duration);
    } else {
      finalizeTest();
    }
  };

  const handleRetakeTest = () => {
    handleStartTest();
  };

  const handleRecordToggle = () => {
    if (!currentQuestionId) return;
    if (hasRecordedCurrent) return;
    if (isRecording) {
      stopRecording();
      return;
    }
    startRecording(currentQuestionId).catch(() => {
      setIsRecording(false);
    });
  };

  // Test completion screen
  if (testStatus === "completed") {
    const byId = new Map<number, any>();
    (evaluation?.results || []).forEach((r: any) => byId.set(r.questionId, r));

    const displayLevel = activeHistoryItem?.level ?? selectedLevel;
    const displayPurpose = activeHistoryItem?.purpose ?? selectedPurpose;
    const createdAtIso = activeHistoryItem?.createdAt;
    const createdAtText = createdAtIso ? new Date(createdAtIso).toLocaleDateString() : "";
    const purposeLabel =
      displayPurpose === "interview"
        ? content.interview
        : displayPurpose === "academic"
        ? content.academic
        : content.general;

    const summary = evaluation?.summary
      ? evaluation.summary
      : {
          correctCount: 0,
          incorrectCount: 0,
        };

    return (
      <div className="space-y-6">
        <div className="text-center py-12">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-green-100 dark:bg-green-900/30 rounded-full mb-6">
            <CheckCircle className="w-12 h-12 text-green-600 dark:text-green-400" />
          </div>
          <h2
            className="text-gray-900 dark:text-white mb-2"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 700,
              fontSize: "32px",
            }}
          >
            {content.testCompleted}
          </h2>
          <div className="text-sm text-gray-600 dark:text-gray-400" style={{ fontFamily: "Inter, sans-serif" }}>
            {purposeLabel} · {displayLevel}{createdAtText ? ` · ${createdAtText}` : ""}
          </div>
          <p
            className="text-gray-600 dark:text-gray-400"
            style={{ fontFamily: "Inter, sans-serif", fontSize: "16px" }}
          >
            {language === "en"
              ? `Correct: ${summary.correctCount} | Incorrect: ${summary.incorrectCount}`
              : `Doğru: ${summary.correctCount} | Yanlış: ${summary.incorrectCount}`}
          </p>
        </div>

        {evaluationError && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 text-red-700 dark:text-red-300">
            {evaluationError}
          </div>
        )}

        <div className="space-y-4">
          {testQuestions.map((q) => {
            const r = byId.get(q.id);
            const verdict = r?.verdict as "correct" | "incorrect" | undefined;
            const answerLevel = typeof r?.answerLevel === "string" ? r.answerLevel : undefined;
            const strengths = Array.isArray(r?.strengths) ? r.strengths : [];
            const issues = Array.isArray(r?.issues) ? r.issues : [];
            const suggestions = Array.isArray(r?.suggestions) ? r.suggestions : [];
            const mispronouncedWordsLikely = Array.isArray(r?.mispronouncedWordsLikely)
              ? r.mispronouncedWordsLikely
              : [];
            const improvedAnswer = typeof r?.improvedAnswer === "string" ? r.improvedAnswer : "";
            const scores = r?.scores && typeof r.scores === "object" ? r.scores : null;
            const audioUrl = activeHistoryItem ? undefined : recordings[q.id]?.audioUrl;

            return (
              <div
                key={q.id}
                className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="font-semibold text-gray-900 dark:text-white">
                    {language === "en" ? `Question ${q.id}` : `Soru ${q.id}`}
                  </div>
                  {verdict && (
                    <div
                      className={`text-sm font-semibold ${
                        verdict === "correct"
                          ? "text-green-600 dark:text-green-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {verdict === "correct"
                        ? language === "en"
                          ? "Correct"
                          : "Doğru"
                        : language === "en"
                        ? "Incorrect"
                        : "Yanlış"}
                    </div>
                  )}
                </div>

                <div className="text-gray-700 dark:text-gray-300 mt-3">{q.question}</div>

                {audioUrl && (
                  <div className="mt-4">
                    <audio controls src={audioUrl} className="w-full" />
                  </div>
                )}

                {(answerLevel || scores) && (
                  <div className="mt-4 text-sm text-gray-700 dark:text-gray-300">
                    {answerLevel && (
                      <div>
                        <span className="font-semibold">
                          {language === "en" ? "Answer level:" : "Cevap seviyesi:"}
                        </span>{" "}
                        {answerLevel}
                      </div>
                    )}
                    {scores && (
                      <div className="mt-1">
                        <span className="font-semibold">
                          {language === "en" ? "Scores:" : "Puanlar:"}
                        </span>{" "}
                        {language === "en"
                          ? `Pronunciation ${scores.pronunciation} | Fluency ${scores.fluency} | Grammar ${scores.grammar} | Vocabulary ${scores.vocabulary} | Coherence ${scores.coherence}`
                          : `Telaffuz ${scores.pronunciation} | Akıcılık ${scores.fluency} | Gramer ${scores.grammar} | Kelime ${scores.vocabulary} | Tutarlılık ${scores.coherence}`}
                      </div>
                    )}
                  </div>
                )}

                {strengths.length > 0 && (
                  <div className="mt-4">
                    <div className="text-sm font-semibold text-gray-900 dark:text-white">
                      {language === "en" ? "Strengths" : "Güçlü Yönler"}
                    </div>
                    <ul className="list-disc pl-5 mt-2 text-sm text-gray-700 dark:text-gray-300">
                      {strengths.map((it: string, idx: number) => (
                        <li key={idx}>{it}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {issues.length > 0 && (
                  <div className="mt-4">
                    <div className="text-sm font-semibold text-gray-900 dark:text-white">
                      {language === "en" ? "Issues" : "Eksikler"}
                    </div>
                    <ul className="list-disc pl-5 mt-2 text-sm text-gray-700 dark:text-gray-300">
                      {issues.map((it: string, idx: number) => (
                        <li key={idx}>{it}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {suggestions.length > 0 && (
                  <div className="mt-4">
                    <div className="text-sm font-semibold text-gray-900 dark:text-white">
                      {language === "en" ? "Suggestions" : "Öneriler"}
                    </div>
                    <ul className="list-disc pl-5 mt-2 text-sm text-gray-700 dark:text-gray-300">
                      {suggestions.map((it: string, idx: number) => (
                        <li key={idx}>{it}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {mispronouncedWordsLikely.length > 0 && (
                  <div className="mt-4">
                    <div className="text-sm font-semibold text-gray-900 dark:text-white">
                      {language === "en" ? "Likely pronunciation pitfalls" : "Olası telaffuz zor kelimeler"}
                    </div>
                    <div className="mt-2 text-sm text-gray-700 dark:text-gray-300">
                      {mispronouncedWordsLikely.join(", ")}
                    </div>
                  </div>
                )}

                {improvedAnswer.trim() && (
                  <div className="mt-4">
                    <div className="text-sm font-semibold text-gray-900 dark:text-white">
                      {language === "en" ? "Improved answer" : "Geliştirilmiş cevap"}
                    </div>
                    <div className="mt-2 text-sm text-gray-700 dark:text-gray-300 whitespace-pre-line">
                      {improvedAnswer}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {saveError && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 text-red-700 dark:text-red-300">
            {saveError}
          </div>
        )}

        {activeHistoryItem ? (
          <div className="flex gap-4">
            <button
              onClick={handleDontSave}
              className="flex-1 py-3 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all shadow-lg"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "16px",
              }}
            >
              {language === "en" ? "Back" : "Geri"}
            </button>
          </div>
        ) : (
          <div className="flex gap-4">
            <button
              onClick={handleDontSave}
              disabled={isSaving}
              className="flex-1 py-3 bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "16px",
              }}
            >
              {language === "en" ? "Don't save" : "Kaydetme"}
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving || !evaluation}
              className="flex-1 py-3 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all shadow-lg"
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "16px",
              }}
            >
              {isSaving
                ? language === "en"
                  ? "Saving..."
                  : "Kaydediliyor..."
                : language === "en"
                ? "Save"
                : "Kaydet"}
            </button>
          </div>
        )}
      </div>
    );
  }

  // Test in progress screen
  if (testStatus === "in-progress") {
    const question = testQuestions[currentQuestion];
    return (
      <div className="space-y-6">
        {/* Progress Bar */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {content.question} {currentQuestion + 1} {content.of}{" "}
              {testQuestions.length}
            </span>
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {content.timeRemaining}: {timeRemaining}s
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-[#4A6CF7] h-2 rounded-full transition-all duration-300"
              style={{
                width: `${
                  ((currentQuestion + 1) / testQuestions.length) * 100
                }%`,
              }}
            />
          </div>
        </div>

        {/* Question Card */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 border border-gray-200 dark:border-gray-700 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-[#4A6CF7]/10 dark:bg-[#6B8EF8]/20 rounded-full mb-6">
            <span className="text-2xl font-bold text-[#4A6CF7] dark:text-[#6B8EF8]">
              {currentQuestion + 1}
            </span>
          </div>

          <h3
            className="text-gray-900 dark:text-white mb-4"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 600,
              fontSize: "24px",
            }}
          >
            {question.question}
          </h3>

          <div className="flex items-center justify-center gap-2 text-gray-500 dark:text-gray-400">
            <Clock className="w-4 h-4" />
            <span className="text-sm">
              {question.duration} {language === "en" ? "seconds" : "saniye"}
            </span>
          </div>
        </div>

        {/* Recording Area */}
        <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 rounded-2xl p-12 text-center">
          {isRecording ? (
            <div className="space-y-6">
              <div className="inline-flex items-center justify-center w-32 h-32 bg-red-500 rounded-full animate-pulse">
                <Mic className="w-16 h-16 text-white" />
              </div>
              <div className="text-sm text-gray-700 dark:text-gray-200" style={{ fontFamily: "Inter, sans-serif" }}>
                {language === "en"
                  ? `${recordingElapsedSeconds}s`
                  : `${recordingElapsedSeconds}sn`}
              </div>
              <p className="text-red-600 dark:text-red-400 font-semibold">
                {content.recording}
              </p>
              <button
                onClick={handleRecordToggle}
                className="px-8 py-3 bg-red-500 hover:bg-red-600 text-white rounded-full transition-all shadow-lg"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 600,
                  fontSize: "16px",
                }}
              >
                <StopCircle className="w-5 h-5 inline mr-2" />
                {content.stopRecording}
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="inline-flex items-center justify-center w-32 h-32 bg-[#4A6CF7] rounded-full">
                <Mic className="w-16 h-16 text-white" />
              </div>
              <button
                onClick={handleRecordToggle}
                disabled={hasRecordedCurrent || isEvaluating}
                className="px-8 py-3 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-full transition-all shadow-lg"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 600,
                  fontSize: "16px",
                }}
              >
                {hasRecordedCurrent
                  ? language === "en"
                    ? "Recorded"
                    : "Kaydedildi"
                  : content.startRecording}
              </button>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex justify-end">
          <button
            onClick={handleNextQuestion}
            disabled={isRecording || isEvaluating || !hasRecordedCurrent}
            className="px-8 py-3 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all shadow-lg"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 600,
              fontSize: "16px",
            }}
          >
            {isEvaluating
              ? language === "en"
                ? "Evaluating..."
                : "Değerlendiriliyor..."
              : currentQuestion < testQuestions.length - 1
              ? content.nextQuestion
              : content.finishTest}
          </button>
        </div>
      </div>
    );
  }

  // Initial screen - FR10
  return (
    <div className="space-y-6">
      <div>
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
          style={{ fontFamily: "Inter, sans-serif", fontSize: "16px" }}
        >
          {content.subtitle}
        </p>
      </div>

      {/* Level Selection */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
        <h3
          className="text-gray-900 dark:text-white mb-4"
          style={{
            fontFamily: "Inter, sans-serif",
            fontWeight: 600,
            fontSize: "16px",
          }}
        >
          {content.selectLevel}
        </h3>
        <div className="flex gap-2">
          {levels.map((level) => (
            <button
              key={level}
              onClick={() => setSelectedLevel(level)}
              className={`flex-1 py-3 px-4 rounded-lg transition-all ${
                selectedLevel === level
                  ? "bg-[#4A6CF7] text-white shadow-lg"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "16px",
              }}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      {/* Purpose Selection */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
        <h3
          className="text-gray-900 dark:text-white mb-4"
          style={{
            fontFamily: "Inter, sans-serif",
            fontWeight: 600,
            fontSize: "16px",
          }}
        >
          {content.selectPurpose}
        </h3>
        <div className="flex gap-2">
          {(
            [
              { id: "general" as const, label: content.general },
              { id: "interview" as const, label: content.interview },
              { id: "academic" as const, label: content.academic },
            ]
          ).map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedPurpose(p.id)}
              className={`flex-1 py-3 px-4 rounded-lg transition-all ${
                selectedPurpose === p.id
                  ? "bg-[#4A6CF7] text-white shadow-lg"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "16px",
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Test Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-2">
            <Clock className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            <h4 className="text-blue-900 dark:text-blue-300 font-semibold">
              {content.testDuration}
            </h4>
          </div>
        </div>
        <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-2">
            <BarChart3 className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            <h4 className="text-purple-900 dark:text-purple-300 font-semibold">
              {content.questionsCount}
            </h4>
          </div>
        </div>
      </div>

      {/* Instructions */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
        <h3
          className="text-gray-900 dark:text-white mb-4 flex items-center gap-2"
          style={{
            fontFamily: "Inter, sans-serif",
            fontWeight: 600,
            fontSize: "18px",
          }}
        >
          <AlertCircle className="w-5 h-5 text-[#4A6CF7]" />
          {content.testInstructions}
        </h3>
        <ul className="space-y-3">
          <li className="flex items-start gap-3">
            <div className="w-6 h-6 bg-[#4A6CF7]/10 dark:bg-[#6B8EF8]/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-[#4A6CF7] dark:text-[#6B8EF8] text-xs font-bold">
                1
              </span>
            </div>
            <span className="text-gray-700 dark:text-gray-300">
              {content.instruction1}
            </span>
          </li>
          <li className="flex items-start gap-3">
            <div className="w-6 h-6 bg-[#4A6CF7]/10 dark:bg-[#6B8EF8]/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-[#4A6CF7] dark:text-[#6B8EF8] text-xs font-bold">
                2
              </span>
            </div>
            <span className="text-gray-700 dark:text-gray-300">
              {content.instruction2}
            </span>
          </li>
          <li className="flex items-start gap-3">
            <div className="w-6 h-6 bg-[#4A6CF7]/10 dark:bg-[#6B8EF8]/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-[#4A6CF7] dark:text-[#6B8EF8] text-xs font-bold">
                3
              </span>
            </div>
            <span className="text-gray-700 dark:text-gray-300">
              {content.instruction3}
            </span>
          </li>
          <li className="flex items-start gap-3">
            <div className="w-6 h-6 bg-[#4A6CF7]/10 dark:bg-[#6B8EF8]/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-[#4A6CF7] dark:text-[#6B8EF8] text-xs font-bold">
                4
              </span>
            </div>
            <span className="text-gray-700 dark:text-gray-300">
              {content.instruction4}
            </span>
          </li>
        </ul>
      </div>

      {/* Start Button */}
      <div className="text-center py-4">
        <p
          className="text-gray-600 dark:text-gray-400 mb-6"
          style={{ fontFamily: "Inter, sans-serif", fontSize: "18px" }}
        >
          {content.ready}
        </p>
        <button
          onClick={handleStartTest}
          className="px-12 py-4 bg-gradient-to-r from-[#4A6CF7] to-purple-600 hover:from-[#3A5CE7] hover:to-purple-700 text-white rounded-lg transition-all shadow-lg"
          style={{
            fontFamily: "Inter, sans-serif",
            fontWeight: 600,
            fontSize: "18px",
          }}
        >
          {content.startTest}
        </button>
      </div>

      {/* Quiz History (under Start Test) */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700">
        <h3
          className="text-gray-900 dark:text-white mb-4"
          style={{
            fontFamily: "Inter, sans-serif",
            fontWeight: 600,
            fontSize: "16px",
          }}
        >
          {language === "en" ? "Quiz History" : "Quiz Geçmişi"}
        </h3>

        {isHistoryLoading ? (
          <div className="text-sm text-gray-600 dark:text-gray-400">
            {language === "en" ? "Loading..." : "Yükleniyor..."}
          </div>
        ) : historyItems.length === 0 ? (
          <div className="text-sm text-gray-600 dark:text-gray-400">
            {language === "en" ? "No saved speaking tests yet." : "Henüz kaydedilmiş konuşma testi yok."}
          </div>
        ) : (
          <div className="space-y-2">
            {historyItems.slice(0, 10).map((it: SpeakingTestHistoryItem) => {
              const d = it.createdAt ? new Date(it.createdAt) : null;
              const dateText = d ? d.toLocaleDateString() : "";
              const purposeLabel2 =
                it.purpose === "interview"
                  ? content.interview
                  : it.purpose === "academic"
                  ? content.academic
                  : content.general;

              return (
                <div
                  key={it.id}
                  className="w-full flex items-center justify-between gap-3 rounded-lg border border-gray-200 dark:border-gray-700 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
                >
                  <button
                    type="button"
                    onClick={() => openHistoryItem(it.id)}
                    className="flex-1 min-w-0 flex items-center justify-between gap-3 text-left"
                  >
                    <div className="text-sm text-gray-900 dark:text-white font-semibold text-left">
                      {purposeLabel2} · {it.level}
                    </div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">{dateText}</div>
                  </button>

                  <button
                    type="button"
                    onClick={(e: any) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleDeleteHistoryItem(it.id);
                    }}
                    className="p-2 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20"
                    aria-label={language === "en" ? "Delete" : "Sil"}
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
