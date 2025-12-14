import React, { useState } from "react";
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
  learnedDate: string;
}

export function Vocabulary({ language }: VocabularyProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newWord, setNewWord] = useState({
    word: "",
    translation: "",
    definition: "",
    example: "",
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

  const [words, setWords] = useState<Word[]>([
    {
      id: 1,
      word: "Accomplish",
      translation: "Başarmak",
      pronunciation: "/əˈkɒm.plɪʃ/",
      definition: "To succeed in doing or completing something",
      example: "She accomplished her goal of learning English.",
      category: content.daily,
      difficulty: "B1",
      isFavorite: true,
      learnedDate: "2024-01-20",
    },
    {
      id: 2,
      word: "Collaborate",
      translation: "İşbirliği yapmak",
      pronunciation: "/kəˈlæb.ə.reɪt/",
      definition: "To work together with others on a project",
      example: "We need to collaborate to finish this project.",
      category: content.business,
      difficulty: "B2",
      isFavorite: false,
      learnedDate: "2024-01-19",
    },
    {
      id: 3,
      word: "Substantial",
      translation: "Önemli, büyük",
      pronunciation: "/səbˈstæn.ʃəl/",
      definition: "Large in size, value, or importance",
      example: "There has been substantial progress in the research.",
      category: content.academic,
      difficulty: "C1",
      isFavorite: true,
      learnedDate: "2024-01-18",
    },
    {
      id: 4,
      word: "Innovation",
      translation: "Yenilik",
      pronunciation: "/ˌɪn.əˈveɪ.ʃən/",
      definition: "A new idea, method, or invention",
      example: "This company is known for its innovation.",
      category: content.technology,
      difficulty: "B2",
      isFavorite: false,
      learnedDate: "2024-01-17",
    },
    {
      id: 5,
      word: "Destination",
      translation: "Varış yeri",
      pronunciation: "/ˌdes.tɪˈneɪ.ʃən/",
      definition: "The place where someone is going",
      example: "Paris is a popular tourist destination.",
      category: content.travel,
      difficulty: "A2",
      isFavorite: false,
      learnedDate: "2024-01-16",
    },
  ]);

  const categories = [
    content.allCategories,
    content.business,
    content.daily,
    content.academic,
    content.technology,
    content.travel,
  ];

  const filteredWords = words.filter((word) => {
    const matchesSearch =
      word.word.toLowerCase().includes(searchQuery.toLowerCase()) ||
      word.translation.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === content.allCategories ||
      word.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const toggleFavorite = (id: number) => {
    setWords(
      words.map((word) =>
        word.id === id ? { ...word, isFavorite: !word.isFavorite } : word
      )
    );
  };

  const deleteWord = (id: number) => {
    if (
      confirm(
        language === "en"
          ? "Are you sure you want to delete this word?"
          : "Bu kelimeyi silmek istediğinizden emin misiniz?"
      )
    ) {
      setWords(words.filter((word) => word.id !== id));
    }
  };

  const handleAddWord = () => {
    if (newWord.word && newWord.translation) {
      const word: Word = {
        id: Math.max(...words.map((w) => w.id)) + 1,
        word: newWord.word,
        translation: newWord.translation,
        pronunciation: "",
        definition: newWord.definition,
        example: newWord.example,
        category: content.daily,
        difficulty: "B1",
        isFavorite: false,
        learnedDate: new Date().toISOString().split("T")[0],
      };
      setWords([...words, word]);
      setNewWord({ word: "", translation: "", definition: "", example: "" });
      setShowAddModal(false);
    }
  };

  // FR13: Vocabulary builder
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

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
          <BookOpen className="w-8 h-8 text-blue-600 dark:text-blue-400 mb-3" />
          <div className="text-3xl font-bold text-blue-900 dark:text-blue-100 mb-1">
            {words.length}
          </div>
          <div className="text-sm text-blue-700 dark:text-blue-300">
            {content.totalWords}
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border border-green-200 dark:border-green-800 rounded-xl p-6">
          <Check className="w-8 h-8 text-green-600 dark:text-green-400 mb-3" />
          <div className="text-3xl font-bold text-green-900 dark:text-green-100 mb-1">
            42
          </div>
          <div className="text-sm text-green-700 dark:text-green-300">
            {content.mastered}
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-yellow-50 dark:from-orange-900/20 dark:to-yellow-900/20 border border-orange-200 dark:border-orange-800 rounded-xl p-6">
          <Edit className="w-8 h-8 text-orange-600 dark:text-orange-400 mb-3" />
          <div className="text-3xl font-bold text-orange-900 dark:text-orange-100 mb-1">
            18
          </div>
          <div className="text-sm text-orange-700 dark:text-orange-300">
            {content.learning}
          </div>
        </div>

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
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Words List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredWords.map((word) => (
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
        ))}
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
