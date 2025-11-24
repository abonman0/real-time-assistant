import React from 'react';
import { Languages, Moon, Sun, Settings, Bell, Menu } from 'lucide-react';
import { ProfileDropdown } from './ProfileDropdown';

interface TopBarProps {
  language: 'en' | 'tr';
  isDarkMode: boolean;
  onToggleLanguage: () => void;
  onToggleDarkMode: () => void;
  onOpenSettings: () => void;
  onToggleSidebar: () => void;
  onNavigate: (page: string) => void;
  onLogout: () => void;
}

export function TopBar({ language, isDarkMode, onToggleLanguage, onToggleDarkMode, onOpenSettings, onToggleSidebar, onNavigate, onLogout }: TopBarProps) {
  const t = {
    en: {
      welcome: 'Welcome back',
      notifications: 'Notifications'
    },
    tr: {
      welcome: 'Tekrar hoş geldiniz',
      notifications: 'Bildirimler'
    }
  };

  const content = t[language];

  return (
    <header className="h-16 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-4 lg:px-6 fixed top-0 right-0 left-0 lg:left-64 z-30">
      {/* Hamburger Menu - Only on mobile */}
      <button
        onClick={onToggleSidebar}
        className="lg:hidden p-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
        aria-label="Toggle menu"
      >
        <Menu className="w-5 h-5 text-gray-700 dark:text-gray-300" />
      </button>

      {/* Welcome Text */}
      <div className="hidden lg:block">
        <h2 className="text-gray-900 dark:text-white" style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: '18px' }}>
          {content.welcome}, John! 👋
        </h2>
      </div>
      
      {/* Mobile Title */}
      <div className="lg:hidden">
        <h1 className="text-[#4A6CF7] dark:text-[#6B8EF8]" style={{ fontFamily: 'Inter, sans-serif', fontWeight: 700, fontSize: '20px' }}>
          SpeakAI
        </h1>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-2 lg:gap-3">
        {/* Language Toggle - NFR6 */}
        <button
          onClick={onToggleLanguage}
          className="flex items-center gap-2 px-2 lg:px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
          style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 500 }}
        >
          <Languages className="w-4 h-4 text-[#4A6CF7] dark:text-[#6B8EF8]" />
          <span className="hidden sm:inline text-gray-700 dark:text-gray-300">{language === 'en' ? 'EN' : 'TR'}</span>
        </button>

        {/* Theme Toggle - NFR7 */}
        <button
          onClick={onToggleDarkMode}
          className="p-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
          aria-label="Toggle theme"
        >
          {isDarkMode ? (
            <Sun className="w-5 h-5 text-yellow-500" />
          ) : (
            <Moon className="w-5 h-5 text-gray-700" />
          )}
        </button>

        {/* Notifications - Hidden on small mobile */}
        <button
          className="hidden sm:block relative p-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
          aria-label={content.notifications}
        >
          <Bell className="w-5 h-5 text-gray-700 dark:text-gray-300" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>

        {/* Profile - Hidden on small mobile */}
        <ProfileDropdown 
          language={language}
          onNavigate={onNavigate}
          onLogout={onLogout}
        />

        {/* Settings Icon - FR19 - Hidden on small mobile */}
        <button
          onClick={onOpenSettings}
          className="hidden sm:block p-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
          aria-label="Settings"
        >
          <Settings className="w-5 h-5 text-gray-700 dark:text-gray-300" />
        </button>
      </div>
    </header>
  );
}