import React from 'react';
import { LucideIcon } from 'lucide-react';

interface PracticeModeCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  color: string;
  iconBg: string;
}

export function PracticeModeCard({ icon: Icon, title, description, color, iconBg }: PracticeModeCardProps) {
  return (
    <div className="bg-white/60 dark:bg-gray-700/60 backdrop-blur-sm rounded-xl p-6 border border-white/80 dark:border-gray-600/80 hover:shadow-lg hover:scale-105 transition-all duration-300 cursor-pointer">
      <div className={`w-12 h-12 ${iconBg} rounded-lg flex items-center justify-center mb-4`}>
        <Icon className={`w-6 h-6 ${color}`} />
      </div>
      <h3 className="text-gray-900 dark:text-white mb-2" style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: '18px' }}>
        {title}
      </h3>
      <p className="text-gray-600 dark:text-gray-400" style={{ fontFamily: 'Inter, sans-serif', fontSize: '14px' }}>
        {description}
      </p>
    </div>
  );
}