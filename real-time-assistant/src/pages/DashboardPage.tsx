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
  } | null>(null);

  const handleStartSession = (mode: 'daily' | 'interview' | 'academic') => {
    setActiveSession({ active: true, mode });
  };

  const handleBackToDashboard = () => {
    setActiveSession(null);
  };

  if (activeSession?.active) {
    return (
      <ConversationScreen
        language={language}
        mode={activeSession.mode}
        onBack={handleBackToDashboard}
      />
    );
  }

  return <Dashboard language={language} onStartSession={handleStartSession} />;
}
