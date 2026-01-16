import React, { useEffect, useState } from 'react';
import { Dashboard } from '../components/Dashboard';
import { ConversationScreen } from '../components/ConversationScreen';

interface DashboardPageProps {
  language: 'en' | 'tr';
}

export function DashboardPage({ language }: DashboardPageProps) {
  const [activeSession, setActiveSession] = useState<{
    active: boolean;
    mode: 'daily' | 'interview' | 'academic';
    level: string;
    accent: 'US' | 'UK';
  } | null>(null);

  useEffect(() => {
    if (!activeSession?.active) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [activeSession?.active]);

  const handleStartSession = (
    mode: 'daily' | 'interview' | 'academic',
    level: string,
    accent: 'US' | 'UK'
  ) => {
    console.log("Starting session with mode:", mode, "level:", level);
    setActiveSession({ active: true, mode, level, accent });
  };

  const handleBackToDashboard = () => {
    setActiveSession(null);
  };

  return (
    <>
      {!activeSession?.active && (
        <Dashboard language={language} onStartSession={handleStartSession} />
      )}

      {activeSession?.active && (
        <div className="fixed left-0 right-0 bottom-0 z-30" style={{ top: 64 }}>
          <div className="w-full h-full bg-white dark:bg-gray-900 overflow-hidden">
            <ConversationScreen
              language={language}
              mode={activeSession.mode}
              level={activeSession.level}
              initialAccent={activeSession.accent}
              onBack={handleBackToDashboard}
              embedded
              showSessionsSidebar={false}
            />
          </div>
        </div>
      )}
    </>
  );
}
