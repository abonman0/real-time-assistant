import React, { useState } from "react";
import {
  Mic,
  Clock,
  CheckCircle,
  AlertCircle,
  Play,
  StopCircle,
  BarChart3,
} from "lucide-react";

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
  const [timeRemaining, setTimeRemaining] = useState(60);
  const [selectedLevel, setSelectedLevel] = useState("B1");

  const t = {
    en: {
      title: "Speaking Test",
      subtitle: "Evaluate your English speaking proficiency",
      selectLevel: "Select Test Level",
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
    },
    tr: {
      title: "Konuşma Testi",
      subtitle: "İngilizce konuşma yeterliliğinizi değerlendirin",
      selectLevel: "Test Seviyesi Seçin",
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
    },
  };

  const content = t[language];

  const testQuestions: TestQuestion[] = [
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

  const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];

  const handleStartTest = () => {
    setTestStatus("in-progress");
    setCurrentQuestion(0);
  };

  const handleNextQuestion = () => {
    if (currentQuestion < testQuestions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setIsRecording(false);
      setTimeRemaining(testQuestions[currentQuestion + 1].duration);
    } else {
      setTestStatus("completed");
    }
  };

  const handleRetakeTest = () => {
    setTestStatus("idle");
    setCurrentQuestion(0);
    setIsRecording(false);
  };

  const handleRecordToggle = () => {
    setIsRecording(!isRecording);
  };

  // Test completion screen
  if (testStatus === "completed") {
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
          <p
            className="text-gray-600 dark:text-gray-400"
            style={{ fontFamily: "Inter, sans-serif", fontSize: "16px" }}
          >
            {content.yourScore}
          </p>
        </div>

        {/* Score Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
            <div className="text-center">
              <div className="text-4xl font-bold text-green-600 dark:text-green-400 mb-2">
                88
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {content.pronunciation}
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-600 dark:text-blue-400 mb-2">
                85
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {content.fluency}
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
            <div className="text-center">
              <div className="text-4xl font-bold text-purple-600 dark:text-purple-400 mb-2">
                90
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {content.vocabulary}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
            <div className="text-center">
              <div className="text-4xl font-bold text-orange-600 dark:text-orange-400 mb-2">
                87
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {content.grammar}
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700">
            <div className="text-center">
              <div className="text-4xl font-bold text-pink-600 dark:text-pink-400 mb-2">
                89
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {content.coherence}
              </div>
            </div>
          </div>
        </div>

        {/* Overall Score */}
        <div className="bg-gradient-to-r from-[#4A6CF7] to-purple-600 rounded-xl p-8 text-center text-white">
          <div className="text-6xl font-bold mb-2">88</div>
          <div className="text-xl opacity-90">
            {language === "en" ? "Overall Score" : "Genel Puan"}
          </div>
          <div className="text-sm opacity-75 mt-2">
            {language === "en" ? "CEFR Level: B2" : "CEFR Seviyesi: B2"}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4">
          <button
            onClick={handleRetakeTest}
            className="flex-1 py-3 bg-white dark:bg-gray-800 border-2 border-[#4A6CF7] dark:border-[#6B8EF8] text-[#4A6CF7] dark:text-[#6B8EF8] rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 600,
              fontSize: "16px",
            }}
          >
            {content.retakeTest}
          </button>
          <button
            className="flex-1 py-3 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all shadow-lg"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 600,
              fontSize: "16px",
            }}
          >
            {content.viewDetailedReport}
          </button>
        </div>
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
                className="px-8 py-3 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-full transition-all shadow-lg"
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontWeight: 600,
                  fontSize: "16px",
                }}
              >
                <Play className="w-5 h-5 inline mr-2" />
                {content.startRecording}
              </button>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex justify-end">
          <button
            onClick={handleNextQuestion}
            className="px-8 py-3 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all shadow-lg"
            style={{
              fontFamily: "Inter, sans-serif",
              fontWeight: 600,
              fontSize: "16px",
            }}
          >
            {currentQuestion < testQuestions.length - 1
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
      <div className="text-center py-8">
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
    </div>
  );
}
