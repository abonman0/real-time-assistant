import React, { useState } from 'react';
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
  } | null>(null);

  const handleStartSession = (mode: 'daily' | 'interview' | 'academic', level: string) => {
    console.log("Starting session with mode:", mode, "level:", level);
    setActiveSession({ active: true, mode, level });
  };

  const handleBackToDashboard = () => {
    setActiveSession(null);
  };

  if (activeSession?.active) {
    return (
      <ConversationScreen
        language={language}
        mode={activeSession.mode}
        level={activeSession.level}
        onBack={handleBackToDashboard}
      />
    );
  }

  return <Dashboard language={language} onStartSession={handleStartSession} />;
}
