import React, { useCallback, useEffect, useMemo, useState } from "react";
import { MessageSquare, Search, Clock, Trash2 } from "lucide-react";
import { conversationAPI, ConversationListItem } from "../services/api";
import { ConversationScreen } from "../components/ConversationScreen";

interface PracticeChatsPageProps {
  language: "en" | "tr";
}

export function PracticeChatsPage({ language }: PracticeChatsPageProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [chats, setChats] = useState<ConversationListItem[]>([]);
  const [activeChat, setActiveChat] = useState<{
    id: string;
    mode: "daily" | "interview" | "academic";
  } | null>(null);

  const isGuest = useMemo(() => localStorage.getItem("isGuest") === "true", []);

  const t = {
    en: {
      title: "Practice Chats",
      subtitle: "Continue your previous chat sessions",
      searchPlaceholder: "Search chats...",
      emptyTitle: "No chats yet",
      emptyDesc: "Start a chat session from the Home page to see it here.",
      failed: "Failed to load chats",
      tryAgain: "Try again",
      guestTitle: "Guest Access",
      guestDesc: "Chat history is not available for guest users. Please log in to save and view your conversations.",
    },
    tr: {
      title: "Pratik Sohbetler",
      subtitle: "Önceki sohbet oturumlarına devam edin",
      searchPlaceholder: "Sohbetlerde ara...",
      emptyTitle: "Henüz sohbet yok",
      emptyDesc: "Ana Sayfa'dan sohbet oturumu başlatınca burada görünecek.",
      failed: "Sohbetler yüklenemedi",
      tryAgain: "Tekrar dene",
      guestTitle: "Misafir Erişimi",
      guestDesc: "Misafir kullanıcılar için sohbet geçmişi görüntülenemez. Sohbetlerinizi kaydetmek ve görüntülemek için lütfen giriş yapın.",
    },
  };

  const content = t[language];

  const getPurposeLabelEn = useCallback((mode?: ConversationListItem["mode"]) => {
    if (mode === "daily") return "Daily Conversation";
    if (mode === "interview") return "Job Interview";
    if (mode === "academic") return "Academic English";
    return "Practice Chat";
  }, []);

  const getChatListTitle = useCallback(
    (chat: ConversationListItem) => {
      const purpose = getPurposeLabelEn(chat.mode);
      const level = typeof chat.level === "string" ? chat.level.trim() : "";
      return level ? `${purpose} (${level})` : purpose;
    },
    [getPurposeLabelEn]
  );

  const loadChats = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await conversationAPI.getUserConversations();
      if (res.success && res.data) {
        setChats(res.data);
      } else {
        setError(res.error || content.failed);
      }
    } catch (e: any) {
      setError(e?.message || content.failed);
    } finally {
      setIsLoading(false);
    }
  }, [content.failed]);

  const deleteChat = useCallback(
    async (id: string) => {
      const ok = window.confirm(
        language === "en"
          ? "Delete this chat session?"
          : "Bu sohbet oturumunu silmek istiyor musun?"
      );
      if (!ok) return;

      const res = await conversationAPI.deleteConversation(id);
      if (!res.success) {
        window.alert(res.error || (language === "en" ? "Delete failed" : "Silme başarısız"));
        return;
      }
      await loadChats();
    },
    [language, loadChats]
  );

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter((c: ConversationListItem) => {
      const hay = `${getChatListTitle(c)} ${c.preview ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [chats, query, getChatListTitle]);

  useEffect(() => {
    if (!activeChat) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [activeChat]);

  if (isGuest) {
    return (
      <div className="max-w-5xl mx-auto">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {content.title}
            </h1>
          </div>
        </div>
        <div className="text-center py-20">
          <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <MessageSquare className="w-7 h-7 text-blue-600 dark:text-blue-400" />
          </div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {content.guestTitle}
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-2 max-w-md mx-auto">
            {content.guestDesc}
          </p>
        </div>
      </div>
    );
  }

  if (activeChat) {
    return (
      <div className="fixed left-0 right-0 bottom-0 z-30" style={{ top: 64 }}>
        <div className="w-full h-full bg-white dark:bg-gray-900 overflow-hidden">
          <ConversationScreen
            language={language}
            mode={activeChat.mode}
            sessionId={activeChat.id}
            onBack={() => setActiveChat(null)}
            embedded
            showSessionsSidebar={false}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {content.title}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {content.subtitle}
          </p>
        </div>
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setQuery(e.target.value)
            }
            placeholder={content.searchPlaceholder}
            className="w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-[#4A6CF7]"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-16 text-gray-500 dark:text-gray-400">
          ...
        </div>
      ) : error ? (
        <div className="text-center py-16">
          <div className="text-red-600 dark:text-red-400 font-medium">
            {content.failed}
          </div>
          <div className="text-gray-600 dark:text-gray-400 mt-2">{error}</div>
          <button
            onClick={loadChats}
            className="mt-6 px-6 py-3 bg-[#4A6CF7] hover:bg-[#3A5CE7] text-white rounded-xl transition-all"
          >
            {content.tryAgain}
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <MessageSquare className="w-7 h-7 text-gray-500 dark:text-gray-400" />
          </div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {content.emptyTitle}
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            {content.emptyDesc}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((chat: ConversationListItem) => {
            const when = chat.date ? new Date(chat.date) : null;
            const dateText = when ? when.toLocaleString() : "";
            const mode = (chat.mode as any) || "daily";
            const title = getChatListTitle(chat);

            return (
              <div
                key={chat.id}
                className="text-left bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-5 hover:shadow-lg transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveChat({ id: chat.id, mode })}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div>
                      <div className="text-gray-900 dark:text-white font-semibold">
                        {title}
                      </div>
                      {chat.preview && (
                        <div className="text-gray-600 dark:text-gray-400 text-sm mt-1 line-clamp-2">
                          {chat.preview}
                        </div>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        deleteChat(chat.id);
                      }}
                      className="p-2 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20"
                      aria-label={language === "en" ? "Delete" : "Sil"}
                    >
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </button>
                    <MessageSquare className="w-5 h-5 text-[#4A6CF7] flex-shrink-0" />
                  </div>
                </div>

                {dateText && (
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mt-4">
                    <Clock className="w-4 h-4" />
                    {dateText}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
