import React from 'react';
import { Home, MessageSquare, Mic, BarChart3, BookOpen, Settings, LogOut, X } from 'lucide-react';

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
  language: 'en' | 'tr';
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ activePage, onNavigate, language, isOpen, onClose }: SidebarProps) {
  const t = {
    en: {
      home: 'Home',
      practiceModes: 'Practice Chats',
      speakingTest: 'Speaking Test',
      reports: 'Reports',
      vocabulary: 'Vocabulary',
      settings: 'Settings',
      logout: 'Logout'
    },
    tr: {
      home: 'Ana Sayfa',
      practiceModes: 'Pratik Sohbetler',
      speakingTest: 'Konuşma Testi',
      reports: 'Raporlar',
      vocabulary: 'Kelime Deposu',
      settings: 'Ayarlar',
      logout: 'Çıkış'
    }
  };

  const content = t[language];

  const menuItems = [
    { id: 'home', label: content.home, icon: Home },
    { id: 'practice', label: content.practiceModes, icon: MessageSquare },
    { id: 'test', label: content.speakingTest, icon: Mic },
    { id: 'reports', label: content.reports, icon: BarChart3 },
    { id: 'vocabulary', label: content.vocabulary, icon: BookOpen },
    { id: 'settings', label: content.settings, icon: Settings },
  ];

  const handleNavigate = (page: string) => {
    onNavigate(page);
    onClose(); // Close sidebar on mobile after navigation
  };

  return (
    <>
      {/* Backdrop - only render when sidebar is open */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40"
          style={{ zIndex: 900 }}
          onClick={onClose}
        />
      )}
      
      {/* Sidebar - Always hidden by default, shown when isOpen is true */}
      <aside
        className={`w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col h-screen fixed left-0 top-0 z-50 transform ${isOpen ? 'translate-x-0' : '-translate-x-full'} transition-transform duration-300 ease-in-out shadow-2xl`}
        style={{ zIndex: 1000 }}
      >
        {/* Logo and Close Button */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <button
            onClick={() => handleNavigate('home')}
            className="text-left hover:opacity-80 transition-opacity cursor-pointer"
          >
            <h1 className="text-[#4A6CF7] dark:text-[#6B8EF8]" style={{ fontFamily: 'Inter, sans-serif', fontWeight: 700, fontSize: '24px' }}>
              SpeakAI
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-xs mt-1" style={{ fontFamily: 'Inter, sans-serif' }}>
              {language === 'en' ? 'AI English Learning' : 'AI İngilizce Öğrenme'}
            </p>
          </button>
          
          {/* Close button */}
          <button
            onClick={onClose}
            className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                  isActive
                    ? 'bg-[#4A6CF7] text-white shadow-lg shadow-blue-200 dark:shadow-blue-900/30'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
                style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px', fontWeight: isActive ? 600 : 500 }}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={() => {
              if (confirm(language === 'en' ? 'Are you sure you want to logout?' : 'Çıkış yapmak istediğinizden emin misiniz?')) {
                window.location.reload();
              }
            }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
            style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px', fontWeight: 500 }}
          >
            <LogOut className="w-5 h-5" />
            {content.logout}
          </button>
        </div>
      </aside>
    </>
  );
}