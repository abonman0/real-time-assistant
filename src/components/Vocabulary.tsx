import React, { useState, useEffect } from "react";
import {
  BookOpen,
  Plus,
  Search,
  Star,
  Volume2,
  Trash2,
  Edit,
  Check,
  X,
  Filter,
} from "lucide-react";
import { vocabularyAPI } from "../services/api"; // API servisini içe aktardık

interface VocabularyProps {
  language: "en" | "tr";
}

interface Word {
  id: number;
  word: string;
  translation: string;
  pronunciation: string;
  definition: string;
  example: string;
  category: string;
  difficulty: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
  isFavorite: boolean;
  status: "new" | "learning" | "mastered"; // Status eklendi
  learnedDate: string;
}

interface QuizQuestion {
  word: Word;
  options: string[];
  answer: string;
}

export function Vocabulary({ language }: VocabularyProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedingIds, setSeedingIds] = useState<number[]>([]);
  
  // Backend'den gelecek kelimeler için boş state
  const [words, setWords] = useState<Word[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showFlashcards, setShowFlashcards] = useState(false);
  const [flashcards, setFlashcards] = useState<Word[]>([]);
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [flashcardShowAnswer, setFlashcardShowAnswer] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizAnswer, setQuizAnswer] = useState<string | null>(null);

  const [newWord, setNewWord] = useState({
    word: "",
    translation: "",
    pronunciation: "",
    definition: "",
    example: "",
    category: "Daily Life",
    difficulty: "B1" as "A1" | "A2" | "B1" | "B2" | "C1" | "C2"
  });

  const t = {
    en: {
      title: "Vocabulary Builder",
      subtitle: "Build and practice your English vocabulary",
      search: "Search words...",
      addNewWord: "Add New Word",
      allCategories: "All Categories",
      business: "Business",
      daily: "Daily Life",
      academic: "Academic",
      technology: "Technology",
      travel: "Travel",
      totalWords: "Total Words",
      mastered: "Mastered",
      learning: "Learning",
      toReview: "To Review",
      word: "Word",
      translation: "Translation",
      pronunciation: "Pronunciation",
      definition: "Definition",
      example: "Example",
      category: "Category",
      difficulty: "Difficulty",
      addedOn: "Added on",
      playAudio: "Play Audio",
      favorite: "Favorite",
      edit: "Edit",
      delete: "Delete",
      save: "Save",
      cancel: "Cancel",
      practiceFlashcards: "Practice Flashcards",
      takeQuiz: "Take Quiz",
      exportList: "Export List",
      recentlyAdded: "Recently Added",
      myFavorites: "My Favorites",
      starterPack: "Starter Pack",
      starterPackDesc: "Quick add a ready-made set to start practicing.",
      addToList: "Add to List",
      addAll: "Add All",
      noResults: "No words match your search.",
    },
    tr: {
      title: "Kelime Deposu",
      subtitle: "İngilizce kelime dağarcığınızı oluşturun ve pratik yapın",
      search: "Kelime ara...",
      addNewWord: "Yeni Kelime Ekle",
      allCategories: "Tüm Kategoriler",
      business: "İş",
      daily: "Günlük Hayat",
      academic: "Akademik",
      technology: "Teknoloji",
      travel: "Seyahat",
      totalWords: "Toplam Kelime",
      mastered: "Öğrenildi",
      learning: "Öğreniliyor",
      toReview: "Tekrar Edilecek",
      word: "Kelime",
      translation: "Çeviri",
      pronunciation: "Telaffuz",
      definition: "Tanım",
      example: "Örnek",
      category: "Kategori",
      difficulty: "Zorluk",
      addedOn: "Eklenme tarihi",
      playAudio: "Sesi Oynat",
      favorite: "Favori",
      edit: "Düzenle",
      delete: "Sil",
      save: "Kaydet",
      cancel: "İptal",
      practiceFlashcards: "Flashcard Pratik",
      takeQuiz: "Quiz Çöz",
      exportList: "Listeyi Dışa Aktar",
      recentlyAdded: "Son Eklenenler",
      myFavorites: "Favorilerim",
      starterPack: "Hizli Baslangic",
      starterPackDesc: "Hazir setten ekleyerek hemen calismaya basla.",
      addToList: "Listeye Ekle",
      addAll: "Hepsini Ekle",
      noResults: "Aramaya uygun kelime yok.",
    },
  };

  const content = t[language];

  // --- VERİ ÇEKME İŞLEMİ (Backend) ---
  useEffect(() => {
    fetchWords();
  }, []);

  const fetchWords = async () => {
    try {
      setIsLoading(true);
      const response = await vocabularyAPI.getWords();
      
      if (response.success && response.data) {
        // Backend verisini Frontend formatına çeviriyoruz
        const formattedWords: Word[] = response.data.map((item: any) => ({
          id: item.id,
          word: item.word || "", // Backend: word -> Frontend: word
          translation: item.translation || "", // Backend: translation -> Frontend: translation
          pronunciation: item.pronunciation || "",
          definition: item.definition || "",
          example: item.example || "", // Backend: example -> Frontend: example
          category: item.category || "General",
          difficulty: item.difficulty || "B1",
          isFavorite: item.isFavorite || false,
          status: item.status || "new",
          learnedDate: item.createdAt || new Date().toISOString(),
        }));
        setWords(formattedWords);
      }
    } catch (error) {
      console.error("Failed to fetch words:", error);
    } finally {
      setIsLoading(false);
    }
  };
  // ------------------------------------

  const starterWords: Word[] = [
    {
      id: 1,
      word: "negotiate",
      translation: language === "en" ? "pazarlik yapmak" : "pazarlik yapmak",
      pronunciation: "/neh-goh-shee-ayt/",
      definition: "To discuss in order to reach an agreement.",
      example: "We need to negotiate the contract terms.",
      category: "Business",
      difficulty: "B2",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 2,
      word: "schedule",
      translation: language === "en" ? "program" : "program",
      pronunciation: "/sked-jool/",
      definition: "A plan for carrying out a process or procedure.",
      example: "The team reviewed the project schedule.",
      category: "Daily Life",
      difficulty: "B1",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 3,
      word: "optimize",
      translation: language === "en" ? "optimize etmek" : "optimize etmek",
      pronunciation: "/op-tuh-maiz/",
      definition: "To make as effective as possible.",
      example: "We will optimize the database queries.",
      category: "Technology",
      difficulty: "C1",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 4,
      word: "reliable",
      translation: language === "en" ? "guvenilir" : "guvenilir",
      pronunciation: "/ri-lai-uh-buhl/",
      definition: "Consistently good in quality or performance.",
      example: "She is a reliable teammate.",
      category: "Daily Life",
      difficulty: "A2",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 5,
      word: "hypothesis",
      translation: language === "en" ? "varsayim" : "varsayim",
      pronunciation: "/hai-poth-uh-sis/",
      definition: "A proposed explanation based on limited evidence.",
      example: "The hypothesis was tested in the lab.",
      category: "Academic",
      difficulty: "C1",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 6,
      word: "itinerary",
      translation: language === "en" ? "gezi programi" : "gezi programi",
      pronunciation: "/ai-tin-uh-rer-ee/",
      definition: "A planned route or journey.",
      example: "Our itinerary includes three cities.",
      category: "Travel",
      difficulty: "B1",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 7,
      word: "budget",
      translation: language === "en" ? "butce" : "butce",
      pronunciation: "/buh-jet/",
      definition: "An estimate of income and expenses.",
      example: "We need to stay within the budget.",
      category: "Business",
      difficulty: "A2",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 8,
      word: "stakeholder",
      translation: language === "en" ? "paydas" : "paydas",
      pronunciation: "/stake-hohl-der/",
      definition: "A person with an interest in a project or business.",
      example: "Key stakeholders approved the plan.",
      category: "Business",
      difficulty: "C1",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 9,
      word: "deadline",
      translation: language === "en" ? "son tarih" : "son tarih",
      pronunciation: "/ded-line/",
      definition: "The latest time to finish something.",
      example: "The deadline is next Friday.",
      category: "Business",
      difficulty: "B1",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 10,
      word: "brainstorm",
      translation: language === "en" ? "beyin firtinasi" : "beyin firtinasi",
      pronunciation: "/brain-storm/",
      definition: "To generate ideas quickly as a group.",
      example: "We brainstormed new campaign ideas.",
      category: "Business",
      difficulty: "B2",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 11,
      word: "contribute",
      translation: language === "en" ? "katki yapmak" : "katki yapmak",
      pronunciation: "/kuhn-trib-yoot/",
      definition: "To give or add something to a larger whole.",
      example: "Everyone should contribute to the discussion.",
      category: "Academic",
      difficulty: "B2",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 12,
      word: "illustrate",
      translation: language === "en" ? "orneklemek" : "orneklemek",
      pronunciation: "/il-uh-streyt/",
      definition: "To make something clear by using examples.",
      example: "Graphs illustrate the trend.",
      category: "Academic",
      difficulty: "B2",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 13,
      word: "summarize",
      translation: language === "en" ? "ozetlemek" : "ozetlemek",
      pronunciation: "/suhm-uh-raiz/",
      definition: "To give a brief statement of the main points.",
      example: "Please summarize the article.",
      category: "Academic",
      difficulty: "B1",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 14,
      word: "cautious",
      translation: language === "en" ? "dikkatli" : "dikkatli",
      pronunciation: "/kaw-shus/",
      definition: "Careful to avoid danger or mistakes.",
      example: "She was cautious about the offer.",
      category: "Daily Life",
      difficulty: "B1",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 15,
      word: "reimburse",
      translation: language === "en" ? "geri odemek" : "geri odemek",
      pronunciation: "/ree-im-burs/",
      definition: "To repay money spent or lost.",
      example: "The company will reimburse travel costs.",
      category: "Business",
      difficulty: "C1",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 16,
      word: "commute",
      translation: language === "en" ? "ise gidip gelmek" : "ise gidip gelmek",
      pronunciation: "/kuh-myoot/",
      definition: "To travel regularly to and from work or school.",
      example: "He commutes by train every day.",
      category: "Daily Life",
      difficulty: "A2",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 17,
      word: "recommendation",
      translation: language === "en" ? "tavsiye" : "tavsiye",
      pronunciation: "/rek-uh-men-dey-shun/",
      definition: "A suggestion that something is good or suitable.",
      example: "She wrote a recommendation letter.",
      category: "Academic",
      difficulty: "B2",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 18,
      word: "efficient",
      translation: language === "en" ? "verimli" : "verimli",
      pronunciation: "/ih-fish-uhnt/",
      definition: "Working in a well-organized way.",
      example: "The new process is more efficient.",
      category: "Technology",
      difficulty: "B1",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 19,
      word: "backup",
      translation: language === "en" ? "yedekleme" : "yedekleme",
      pronunciation: "/bak-up/",
      definition: "A copy of data used if the original is lost.",
      example: "Remember to create a backup.",
      category: "Technology",
      difficulty: "A2",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 20,
      word: "retrieve",
      translation: language === "en" ? "geri getirmek" : "geri getirmek",
      pronunciation: "/ri-treev/",
      definition: "To get something back.",
      example: "We can retrieve the file later.",
      category: "Technology",
      difficulty: "B2",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 21,
      word: "destination",
      translation: language === "en" ? "varis noktasi" : "varis noktasi",
      pronunciation: "/des-ti-ney-shun/",
      definition: "The place to which someone is going.",
      example: "Istanbul is our final destination.",
      category: "Travel",
      difficulty: "A2",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 22,
      word: "accommodation",
      translation: language === "en" ? "konaklama" : "konaklama",
      pronunciation: "/uh-kom-uh-dey-shun/",
      definition: "A place to stay, such as a hotel.",
      example: "We booked accommodation near the beach.",
      category: "Travel",
      difficulty: "B2",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 23,
      word: "resilient",
      translation: language === "en" ? "dayanikli" : "dayanikli",
      pronunciation: "/ri-zil-yent/",
      definition: "Able to recover quickly from difficulties.",
      example: "The team stayed resilient after the setback.",
      category: "Daily Life",
      difficulty: "C1",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 24,
      word: "clarify",
      translation: language === "en" ? "acikliga kavusturmak" : "acikliga kavusturmak",
      pronunciation: "/klar-uh-fai/",
      definition: "To make something clear or easier to understand.",
      example: "Can you clarify your point?",
      category: "Business",
      difficulty: "B1",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
    {
      id: 25,
      word: "analyze",
      translation: language === "en" ? "analiz etmek" : "analiz etmek",
      pronunciation: "/an-uh-laiz/",
      definition: "To examine something in detail.",
      example: "We need to analyze the results.",
      category: "Academic",
      difficulty: "B1",
      isFavorite: false,
      status: "new",
      learnedDate: new Date().toISOString(),
    },
  ];

  const handleQuickAddWord = async (word: Word) => {
    if (isSeeding) return;
    const alreadyExists = words.some(
      (existing) => existing.word.toLowerCase() === word.word.toLowerCase()
    );
    if (alreadyExists) return;

    try {
      setSeedingIds((prev) => [...prev, word.id]);
      await vocabularyAPI.addWord({
        english: word.word,
        turkish: word.translation,
        pronunciation: word.pronunciation,
        definition: word.definition,
        example_sentence: word.example,
        category: word.category,
        difficulty: word.difficulty,
      });
      await fetchWords();
    } catch (error) {
      console.error("Failed to seed word:", error);
    } finally {
      setSeedingIds((prev) => prev.filter((id) => id !== word.id));
    }
  };

  const handleQuickAddAll = async () => {
    if (isSeeding) return;
    setIsSeeding(true);
    try {
      for (const word of starterWords) {
        const alreadyExists = words.some(
          (existing) => existing.word.toLowerCase() === word.word.toLowerCase()
        );
        if (alreadyExists) continue;
        await vocabularyAPI.addWord({
          english: word.word,
          turkish: word.translation,
          pronunciation: word.pronunciation,
          definition: word.definition,
          example_sentence: word.example,
          category: word.category,
          difficulty: word.difficulty,
        });
      }
      await fetchWords();
    } catch (error) {
      console.error("Failed to seed starter pack:", error);
    } finally {
      setIsSeeding(false);
      setSeedingIds([]);
    }
  };

  const exportWords = () => {
    if (words.length === 0) return;
    (async () => {
      try {
        const mod: any = await import("jspdf");
        const JsPDF = mod?.jsPDF;
        if (!JsPDF) throw new Error("Missing jsPDF export");

        const doc = new JsPDF({ unit: "pt", format: "a4" });
        const pageWidth = doc.internal.pageSize.getWidth();
        const margin = 40;
        let y = 50;

        doc.setFontSize(16);
        doc.text(language === "en" ? "Vocabulary List" : "Kelime Listesi", margin, y);
        y += 18;
        doc.setFontSize(10);
        doc.text(
          `${language === "en" ? "Date" : "Tarih"}: ${new Date().toLocaleDateString()}`,
          margin,
          y
        );
        y += 18;

        doc.setFontSize(12);
        const maxWidth = pageWidth - margin * 2;

        const rows = [...words].slice().reverse();
        for (const w of rows) {
          const line = `${w.word}${w.translation ? ` — ${w.translation}` : ""}`;
          const lines = doc.splitTextToSize(line, maxWidth);

          if (y + lines.length * 14 > 780) {
            doc.addPage();
            y = 50;
          }

          doc.text(lines, margin, y);
          y += lines.length * 14;

          const meta: string[] = [];
          if (w.category) meta.push(String(w.category));
          if (w.difficulty) meta.push(String(w.difficulty));
          if (w.definition) meta.push(String(w.definition));
          if (w.example) meta.push(String(w.example));

          if (meta.length) {
            doc.setFontSize(10);
            const metaText = meta.join(" | ");
            const metaLines = doc.splitTextToSize(metaText, maxWidth);
            if (y + metaLines.length * 12 > 780) {
              doc.addPage();
              y = 50;
            }
            doc.text(metaLines, margin, y);
            y += metaLines.length * 12;
            doc.setFontSize(12);
          }

          y += 8;
        }

        doc.save(`vocabulary-${new Date().toISOString().split("T")[0]}.pdf`);
      } catch {
        window.alert(
          language === "en"
            ? "PDF export requires jsPDF. Please install it (npm i jspdf) and restart the dev server."
            : "PDF dışa aktarma için jsPDF gerekiyor. Lütfen kur (npm i jspdf) ve dev server'ı yeniden başlat."
        );
      }
    })();
  };

  const filteredWords = words.filter((word) => {
    const matchesSearch =
      word.word.toLowerCase().includes(searchQuery.toLowerCase()) ||
      word.translation.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const shuffleList = <T,>(list: T[]) => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const startFlashcards = (list: Word[]) => {
    if (list.length === 0) {
      alert(
        language === "en"
          ? "Add a few words before starting flashcards."
          : "Flashcard icin once kelime ekleyin."
      );
      return;
    }
    setFlashcards(shuffleList(list));
    setFlashcardIndex(0);
    setFlashcardShowAnswer(false);
    setShowFlashcards(true);
  };

  const buildQuizQuestions = (list: Word[]) => {
    const shuffled = shuffleList(list);
    return shuffled.map((word) => {
      const distractors = shuffleList(
        list
          .filter((candidate) => candidate.id !== word.id)
          .map((candidate) => candidate.translation)
      ).slice(0, 3);
      const options = shuffleList([word.translation, ...distractors]);
      return {
        word,
        options,
        answer: word.translation,
      };
    });
  };

  const startQuiz = (list: Word[]) => {
    if (list.length < 2) {
      alert(
        language === "en"
          ? "Add at least 2 words to take a quiz."
          : "Quiz icin en az 2 kelime ekleyin."
      );
      return;
    }
    setQuizQuestions(buildQuizQuestions(list));
    setQuizIndex(0);
    setQuizScore(0);
    setQuizAnswer(null);
    setShowQuiz(true);
  };

  const handleQuizAnswer = (answer: string) => {
    if (quizAnswer !== null) return;
    setQuizAnswer(answer);
    const currentQuestion = quizQuestions[quizIndex];
    if (currentQuestion && answer === currentQuestion.answer) {
      setQuizScore((prev) => prev + 1);
    }
  };

  // --- KELİME FAVORİLEME ---
  const toggleFavorite = async (id: number) => {
    try {
      // Önce UI'ı güncelle (Hızlı tepki için)
      const wordToUpdate = words.find(w => w.id === id);
      if (!wordToUpdate) return;

      const newFavoriteStatus = !wordToUpdate.isFavorite;
      
      setWords(words.map((w) => 
        w.id === id ? { ...w, isFavorite: newFavoriteStatus } : w
      ));

      // Sonra Backend'e gönder
      const response = await vocabularyAPI.updateWord(id, { 
        is_favorite: newFavoriteStatus 
      });
      
      // Hata durumunda geri al
      if (!response.success) {
        setWords(words.map((w) => 
          w.id === id ? { ...w, isFavorite: !newFavoriteStatus } : w
        ));
      }

    } catch (error) {
      console.error("Failed to update favorite:", error);
      // Hata olursa geri al
      const wordToUpdate = words.find(w => w.id === id);
      if (wordToUpdate) {
        setWords(words.map((w) => 
          w.id === id ? { ...w, isFavorite: !wordToUpdate.isFavorite } : w
        ));
      }
    }
  };

  // --- KELİME SİLME ---
  const deleteWord = async (id: number) => {
    if (confirm(language === "en" ? "Delete this word?" : "Bu kelimeyi silmek istiyor musunuz?")) {
      try {
        const response = await vocabularyAPI.deleteWord(id);
        if (response.success) {
          setWords(words.filter((word) => word.id !== id));
        } else {
          alert(language === "en" ? "Failed to delete word" : "Kelime silinemedi");
        }
      } catch (error) {
        console.error("Failed to delete word:", error);
        alert(language === "en" ? "Failed to delete word" : "Kelime silinemedi");
      }
    }
  };

  // --- KELİME EKLEME ---
  const handleAddWord = async () => {
    if (newWord.word && newWord.translation) {
      try {
        const payload = {
          english: newWord.word,
          turkish: newWord.translation,
          pronunciation: newWord.pronunciation,
          definition: newWord.definition,
          example_sentence: newWord.example,
          category: newWord.category,
          difficulty: newWord.difficulty,
        };

        const response = await vocabularyAPI.addWord(payload);

        if (response.success) {
            // Listeyi yeniden çekmek yerine direkt ekleyebiliriz veya fetchWords() çağırabiliriz
            fetchWords(); 
            setNewWord({ word: "", translation: "", pronunciation: "", definition: "", example: "", category: "Daily Life", difficulty: "B1" });
            setShowAddModal(false);
        }
      } catch (error) {
        console.error("Failed to add word:", error);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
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
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all shadow-lg"
          style={{ fontFamily: "Inter, sans-serif", fontWeight: 600 }}
        >
          <Plus className="w-5 h-5" />
          {content.addNewWord}
        </button>
      </div>

      <div className="flex gap-3">
        <button
          onClick={exportWords}
          className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
        >
          {content.exportList}
        </button>
      </div>

      {/* Search and Filter */}
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={content.search}
            className="w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-[#4A6CF7]"
            style={{ fontFamily: "Inter, sans-serif" }}
          />
        </div>
      </div>

      {/* Words List */}
      <div className="grid grid-cols-1 gap-4">
        {isLoading ? (
            <div className="text-center py-10 text-gray-500">Loading words...</div>
        ) : filteredWords.length === 0 ? (
            <div className="text-center py-10 text-gray-500">
                {language === "en" ? "No words found." : "Kelime bulunamadı."}
            </div>
        ) : (
            filteredWords.map((word) => (
            <div
                key={word.id}
                className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-all"
            >
                <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                    <h3
                        className="text-gray-900 dark:text-white"
                        style={{
                        fontFamily: "Inter, sans-serif",
                        fontWeight: 700,
                        fontSize: "24px",
                        }}
                    >
                        {word.word}
                    </h3>
                    <button className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-all">
                        <Volume2 className="w-5 h-5 text-[#4A6CF7] dark:text-[#6B8EF8]" />
                    </button>
                    <span
                        className={`px-2 py-1 rounded text-xs font-semibold ${
                        word.difficulty === "C2" || word.difficulty === "C1"
                            ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                            : word.difficulty === "B2" || word.difficulty === "B1"
                            ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                            : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                        }`}
                    >
                        {word.difficulty}
                    </span>
                    <span className="px-2 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 rounded text-xs font-semibold">
                        {word.category}
                    </span>
                    </div>
                    <p
                    className="text-gray-600 dark:text-gray-400 mb-1"
                    style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}
                    >
                    <span className="font-semibold">
                        {content.pronunciation}:
                    </span>{" "}
                    {word.pronunciation}
                    </p>
                    <p
                    className="text-gray-700 dark:text-gray-300 mb-2"
                    style={{ fontFamily: "Inter, sans-serif", fontSize: "16px" }}
                    >
                    <span className="font-semibold">{content.translation}:</span>{" "}
                    {word.translation}
                    </p>
                    <p className="text-gray-600 dark:text-gray-400 mb-2 text-sm">
                    <span className="font-semibold">{content.definition}:</span>{" "}
                    {word.definition}
                    </p>
                    <p className="text-gray-600 dark:text-gray-400 italic text-sm">
                    <span className="font-semibold">{content.example}:</span> "
                    {word.example}"
                    </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 ml-4">
                    <button
                    onClick={() => toggleFavorite(word.id)}
                    className={`p-2 rounded-lg transition-all ${
                        word.isFavorite
                        ? "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400"
                        : "hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400"
                    }`}
                    >
                    <Star
                        className={`w-5 h-5 ${
                        word.isFavorite ? "fill-current" : ""
                        }`}
                    />
                    </button>
                    <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-all text-gray-600 dark:text-gray-400">
                    <Edit className="w-5 h-5" />
                    </button>
                    <button
                    onClick={() => deleteWord(word.id)}
                    className="p-2 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-all text-red-600 dark:text-red-400"
                    >
                    <Trash2 className="w-5 h-5" />
                    </button>
                </div>
                </div>
            </div>
            ))
        )}
      </div>

      {/* Add Word Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-gray-900 dark:text-white mb-4 font-semibold text-xl">
              {content.addNewWord}
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  {content.word}
                </label>
                <input
                  type="text"
                  value={newWord.word}
                  onChange={(e) =>
                    setNewWord({ ...newWord, word: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg border border-gray-200 dark:border-gray-600 outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                  placeholder="e.g., Innovation"
                />
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  {content.translation}
                </label>
                <input
                  type="text"
                  value={newWord.translation}
                  onChange={(e) =>
                    setNewWord({ ...newWord, translation: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg border border-gray-200 dark:border-gray-600 outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                  placeholder={
                    language === "en" ? "Turkish meaning" : "Türkçe anlamı"
                  }
                />
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  {content.pronunciation}
                </label>
                <input
                  type="text"
                  value={newWord.pronunciation || ""}
                  onChange={(e) =>
                    setNewWord({ ...newWord, pronunciation: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg border border-gray-200 dark:border-gray-600 outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                  placeholder="e.g., /ɪnəˈveɪʃən/"
                />
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  {content.definition}
                </label>
                <input
                  type="text"
                  value={newWord.definition}
                  onChange={(e) =>
                    setNewWord({ ...newWord, definition: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg border border-gray-200 dark:border-gray-600 outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                  placeholder="English definition"
                />
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  {content.example}
                </label>
                <textarea
                  value={newWord.example}
                  onChange={(e) =>
                    setNewWord({ ...newWord, example: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg border border-gray-200 dark:border-gray-600 outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                  rows={2}
                  placeholder="Example sentence"
                />
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  {content.category}
                </label>
                <select
                  value={newWord.category}
                  onChange={(e) =>
                    setNewWord({ ...newWord, category: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg border border-gray-200 dark:border-gray-600 outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                >
                  <option value="Daily Life">{content.daily}</option>
                  <option value="Business">{content.business}</option>
                  <option value="Academic">{content.academic}</option>
                  <option value="Technology">{content.technology}</option>
                  <option value="Travel">{content.travel}</option>
                  <option value="General">General</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm mb-2">
                  {content.difficulty}
                </label>
                <select
                  value={newWord.difficulty}
                  onChange={(e) =>
                    setNewWord({ ...newWord, difficulty: e.target.value as "A1" | "A2" | "B1" | "B2" | "C1" | "C2" })
                  }
                  className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg border border-gray-200 dark:border-gray-600 outline-none focus:ring-2 focus:ring-[#4A6CF7]"
                >
                  <option value="A1">A1</option>
                  <option value="A2">A2</option>
                  <option value="B1">B1</option>
                  <option value="B2">B2</option>
                  <option value="C1">C1</option>
                  <option value="C2">C2</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowAddModal(false)}
                className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-all"
              >
                {content.cancel}
              </button>
              <button
                onClick={handleAddWord}
                className="flex-1 px-4 py-2 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all"
              >
                {content.save}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Flashcards Modal */}
      {showFlashcards && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowFlashcards(false)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-900 dark:text-white font-semibold text-xl">
                {content.practiceFlashcards}
              </h3>
              <button
                onClick={() => setShowFlashcards(false)}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {flashcards.length > 0 && (
              <div className="space-y-4">
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {flashcardIndex + 1} / {flashcards.length}
                </div>
                <button
                  onClick={() => setFlashcardShowAnswer((prev) => !prev)}
                  className="w-full max-w-sm mx-auto min-h-[360px] rounded-2xl border border-gray-200 dark:border-gray-700 bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 p-10 text-center shadow-sm hover:shadow-md transition-all flex flex-col justify-center"
                >
                  <div className="text-xs uppercase tracking-widest text-gray-400 mb-3">
                    {flashcardShowAnswer
                      ? language === "en"
                        ? "Translation"
                        : "Anlam"
                      : language === "en"
                      ? "Word"
                      : "Kelime"}
                  </div>
                  <div className="text-2xl font-semibold text-gray-900 dark:text-white">
                    {flashcardShowAnswer
                      ? flashcards[flashcardIndex].translation
                      : flashcards[flashcardIndex].word}
                  </div>
                  <div className="mt-4 text-xs text-gray-500">
                    {language === "en"
                      ? "Click to flip"
                      : "Cevirmek icin tiklayin"}
                  </div>
                </button>
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => {
                      setFlashcardIndex(
                        (prev) =>
                          (prev - 1 + flashcards.length) % flashcards.length
                      );
                      setFlashcardShowAnswer(false);
                    }}
                    className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
                  >
                    {language === "en" ? "Prev" : "Geri"}
                  </button>
                  <button
                    onClick={() => setFlashcardShowAnswer((prev) => !prev)}
                    className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-all"
                  >
                    {flashcardShowAnswer
                      ? language === "en"
                        ? "Show Word"
                        : "Kelimeyi Goster"
                      : language === "en"
                      ? "Show Translation"
                      : "Anlami Goster"}
                  </button>
                  <button
                    onClick={() => {
                      setFlashcardIndex(
                        (prev) => (prev + 1) % flashcards.length
                      );
                      setFlashcardShowAnswer(false);
                    }}
                    className="px-4 py-2 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all"
                  >
                    {language === "en" ? "Next" : "Ileri"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quiz Modal */}
      {showQuiz && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowQuiz(false)}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-xl w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-900 dark:text-white font-semibold text-xl">
                {content.takeQuiz}
              </h3>
              <button
                onClick={() => setShowQuiz(false)}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {quizQuestions.length === 0 ? (
              <div className="text-center py-10 text-gray-500">
                {language === "en"
                  ? "No quiz questions available."
                  : "Quiz sorusu hazir degil."}
              </div>
            ) : quizIndex >= quizQuestions.length ? (
              <div className="text-center space-y-4 py-6">
                <div className="text-3xl font-semibold text-gray-900 dark:text-white">
                  {quizScore} / {quizQuestions.length}
                </div>
                <div className="text-gray-600 dark:text-gray-300">
                  {language === "en"
                    ? "Quiz complete!"
                    : "Quiz tamamlandi!"}
                </div>
                <div className="flex items-center justify-center gap-3">
                  <button
                    onClick={() => startQuiz(filteredWords)}
                    className="px-4 py-2 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all"
                  >
                    {language === "en" ? "Retry" : "Tekrar"}
                  </button>
                  <button
                    onClick={() => setShowQuiz(false)}
                    className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
                  >
                    {language === "en" ? "Close" : "Kapat"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {quizIndex + 1} / {quizQuestions.length}
                </div>
                <div className="text-lg font-semibold text-gray-900 dark:text-white">
                  {language === "en"
                    ? `What is the translation of "${quizQuestions[quizIndex].word.word}"?`
                    : `"${quizQuestions[quizIndex].word.word}" kelimesinin anlami nedir?`}
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {quizQuestions[quizIndex].options.map((option) => {
                    const isSelected = quizAnswer === option;
                    const isCorrect =
                      quizAnswer !== null &&
                      option === quizQuestions[quizIndex].answer;
                    const isWrong =
                      quizAnswer !== null &&
                      isSelected &&
                      option !== quizQuestions[quizIndex].answer;
                    return (
                      <button
                        key={option}
                        onClick={() => handleQuizAnswer(option)}
                        className={`px-4 py-3 rounded-lg border transition-all text-left ${
                          isCorrect
                            ? "border-green-500 bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300"
                            : isWrong
                            ? "border-red-500 bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300"
                            : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {language === "en" ? "Score" : "Skor"}: {quizScore}
                  </div>
                  <button
                    onClick={() => {
                      setQuizIndex((prev) => prev + 1);
                      setQuizAnswer(null);
                    }}
                    disabled={quizAnswer === null}
                    className="px-4 py-2 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {language === "en" ? "Next" : "Ileri"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
