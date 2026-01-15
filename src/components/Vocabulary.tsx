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

export function Vocabulary({ language }: VocabularyProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showAddModal, setShowAddModal] = useState(false);
  
  // Backend'den gelecek kelimeler için boş state
  const [words, setWords] = useState<Word[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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

  const categoryOptions = [
    { value: "all", label: content.allCategories },
    { value: "Business", label: content.business },
    { value: "Daily Life", label: content.daily },
    { value: "Academic", label: content.academic },
    { value: "Technology", label: content.technology },
    { value: "Travel", label: content.travel },
  ];

  const filteredWords = words.filter((word) => {
    const matchesSearch =
      word.word.toLowerCase().includes(searchQuery.toLowerCase()) ||
      word.translation.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "all" ||
      word.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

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

      {/* Stats Cards (DİNAMİK) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Total Words */}
        <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
          <BookOpen className="w-8 h-8 text-blue-600 dark:text-blue-400 mb-3" />
          <div className="text-3xl font-bold text-blue-900 dark:text-blue-100 mb-1">
            {words.length}
          </div>
          <div className="text-sm text-blue-700 dark:text-blue-300">
            {content.totalWords}
          </div>
        </div>

        {/* Mastered */}
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border border-green-200 dark:border-green-800 rounded-xl p-6">
          <Check className="w-8 h-8 text-green-600 dark:text-green-400 mb-3" />
          <div className="text-3xl font-bold text-green-900 dark:text-green-100 mb-1">
            {words.filter(w => w.status === 'mastered').length}
          </div>
          <div className="text-sm text-green-700 dark:text-green-300">
            {content.mastered}
          </div>
        </div>

        {/* Learning */}
        <div className="bg-gradient-to-br from-orange-50 to-yellow-50 dark:from-orange-900/20 dark:to-yellow-900/20 border border-orange-200 dark:border-orange-800 rounded-xl p-6">
          <Edit className="w-8 h-8 text-orange-600 dark:text-orange-400 mb-3" />
          <div className="text-3xl font-bold text-orange-900 dark:text-orange-100 mb-1">
            {words.filter(w => w.status === 'learning').length}
          </div>
          <div className="text-sm text-orange-700 dark:text-orange-300">
            {content.learning}
          </div>
        </div>

        {/* Favorites */}
        <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border border-purple-200 dark:border-purple-800 rounded-xl p-6">
          <Star className="w-8 h-8 text-purple-600 dark:text-purple-400 mb-3" />
          <div className="text-3xl font-bold text-purple-900 dark:text-purple-100 mb-1">
            {words.filter((w) => w.isFavorite).length}
          </div>
          <div className="text-sm text-purple-700 dark:text-purple-300">
            {content.myFavorites}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <button className="px-4 py-2 bg-gradient-to-r from-[#4A6CF7] to-purple-600 hover:from-[#3A5CE7] hover:to-purple-700 text-white rounded-lg transition-all shadow-lg">
          {content.practiceFlashcards}
        </button>
        <button className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all">
          {content.takeQuiz}
        </button>
        <button className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all">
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
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-4 py-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-[#4A6CF7]"
          style={{ fontFamily: "Inter, sans-serif" }}
        >
          {categoryOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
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
    </div>
  );
}