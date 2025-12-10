import React, { useState, useRef, useEffect } from 'react';
import { Languages, Moon, Sun, Settings, Bell, Menu, X, CheckCircle, AlertCircle, Info, Clock } from 'lucide-react';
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

interface Notification {
  id: string;
  type: 'success' | 'info' | 'warning';
  title: string;
  message: string;
  time: string;
  read: boolean;
}

export function TopBar({ language, isDarkMode, onToggleLanguage, onToggleDarkMode, onOpenSettings, onToggleSidebar, onNavigate, onLogout }: TopBarProps) {
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);

  const t = {
    en: {
      welcome: 'Welcome back',
      notifications: 'Notifications',
      noNotifications: 'No new notifications',
      markAllRead: 'Mark all as read',
      clearAll: 'Clear all'
    },
    tr: {
      welcome: 'Tekrar hoş geldiniz',
      notifications: 'Bildirimler',
      noNotifications: 'Yeni bildirim yok',
      markAllRead: 'Tümünü okundu işaretle',
      clearAll: 'Tümünü temizle'
    }
  };

  const content = t[language];

  // Sample notifications
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: '1',
      type: 'success',
      title: language === 'en' ? 'Practice Completed' : 'Pratik Tamamlandı',
      message: language === 'en' ? 'You completed your daily speaking practice!' : 'Günlük konuşma pratiğinizi tamamladınız!',
      time: language === 'en' ? '2 minutes ago' : '2 dakika önce',
      read: false
    },
    {
      id: '2',
      type: 'info',
      title: language === 'en' ? 'New Achievement' : 'Yeni Başarı',
      message: language === 'en' ? 'You reached 7 day streak!' : '7 günlük seriye ulaştınız!',
      time: language === 'en' ? '1 hour ago' : '1 saat önce',
      read: false
    },
    {
      id: '3',
      type: 'warning',
      title: language === 'en' ? 'Reminder' : 'Hatırlatıcı',
      message: language === 'en' ? 'Don\'t forget your practice session today' : 'Bugünkü pratik oturumunuzu unutmayın',
      time: language === 'en' ? '3 hours ago' : '3 saat önce',
      read: true
    }
  ]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };

    if (isNotificationsOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isNotificationsOpen]);

  const markAsRead = (id: string) => {
    setNotifications(notifications.map(notif => 
      notif.id === id ? { ...notif, read: true } : notif
    ));
  };

  const markAllAsRead = () => {
    setNotifications(notifications.map(notif => ({ ...notif, read: true })));
  };

  const clearAll = () => {
    setNotifications([]);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className="h-16 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-4 lg:px-6 fixed top-0 right-0 left-0 z-30">
      {/* Hamburger Menu - Always visible */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
          aria-label="Toggle menu"
        >
          <Menu className="w-5 h-5 text-gray-700 dark:text-gray-300" />
        </button>

        {/* Welcome Text */}
        <div className="hidden sm:block">
          <h2 className="text-gray-900 dark:text-white" style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: '18px' }}>
            {content.welcome}, John! 👋
          </h2>
        </div>
        
        {/* Mobile Title */}
        <div className="sm:hidden">
          <h1 className="text-[#4A6CF7] dark:text-[#6B8EF8]" style={{ fontFamily: 'Inter, sans-serif', fontWeight: 700, fontSize: '20px' }}>
            SpeakAI
          </h1>
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-2 lg:gap-3">
        {/* Language Toggle - NFR6 */}
        <button
          onClick={onToggleLanguage}
          className="flex items-center gap-2 px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
          style={{ fontFamily: 'Inter, sans-serif', fontSize: '13px', fontWeight: 500 }}
        >
          <Languages className="w-5 h-5 text-[#4A6CF7] dark:text-[#6B8EF8]" />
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
            <Moon className="w-5 h-5 text-gray-700 dark:text-gray-300" />
          )}
        </button>

        {/* Notifications - Hidden on small mobile */}
        <div className="hidden sm:block relative" ref={notificationsRef}>
          <button
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            className="relative p-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
            aria-label={content.notifications}
          >
            <Bell className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-gray-800"></span>
            )}
          </button>

          {isNotificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden z-50 max-h-[500px] flex flex-col">
              {/* Header */}
              <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <h3 className="text-gray-900 dark:text-white font-semibold" style={{ fontFamily: 'Inter, sans-serif', fontSize: '16px' }}>
                  {content.notifications}
                  {unreadCount > 0 && (
                    <span className="ml-2 px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">
                      {unreadCount}
                    </span>
                  )}
                </h3>
                <div className="flex items-center gap-2">
                  {notifications.length > 0 && (
                    <>
                      <button
                        onClick={markAllAsRead}
                        className="text-xs text-[#4A6CF7] dark:text-[#6B8EF8] hover:underline"
                        style={{ fontFamily: 'Inter, sans-serif' }}
                      >
                        {content.markAllRead}
                      </button>
                      <button
                        onClick={clearAll}
                        className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                        style={{ fontFamily: 'Inter, sans-serif' }}
                      >
                        {content.clearAll}
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => setIsNotificationsOpen(false)}
                    className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                  >
                    <X className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                  </button>
                </div>
              </div>

              {/* Notifications List */}
              <div className="overflow-y-auto flex-1">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center">
                    <Bell className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-500 dark:text-gray-400" style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px' }}>
                      {content.noNotifications}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-200 dark:divide-gray-700">
                    {notifications.map((notification) => {
                      const IconComponent = 
                        notification.type === 'success' ? CheckCircle :
                        notification.type === 'warning' ? AlertCircle :
                        Info;
                      
                      const iconColor = 
                        notification.type === 'success' ? 'text-green-500' :
                        notification.type === 'warning' ? 'text-yellow-500' :
                        'text-blue-500';

                      return (
                        <div
                          key={notification.id}
                          onClick={() => markAsRead(notification.id)}
                          className={`p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all cursor-pointer ${
                            !notification.read ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div className={`mt-0.5 ${iconColor}`}>
                              <IconComponent className="w-5 h-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <h4 className={`text-sm font-medium ${
                                  !notification.read 
                                    ? 'text-gray-900 dark:text-white' 
                                    : 'text-gray-700 dark:text-gray-300'
                                }`} style={{ fontFamily: 'Inter, sans-serif' }}>
                                  {notification.title}
                                </h4>
                                {!notification.read && (
                                  <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1.5"></span>
                                )}
                              </div>
                              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1" style={{ fontFamily: 'Inter, sans-serif' }}>
                                {notification.message}
                              </p>
                              <div className="flex items-center gap-1 mt-2 text-xs text-gray-500 dark:text-gray-400">
                                <Clock className="w-3 h-3" />
                                <span>{notification.time}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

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