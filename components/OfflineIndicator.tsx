import React, { useEffect, useState } from 'react';
import { Language } from '../types';

interface OfflineIndicatorProps {
  language: Language;
}

const OFFLINE_TEXT: Record<Language, string> = {
  es: 'Modo sin conexión — Usando datos en caché.',
  en: 'Offline Mode — Cached data is being used.',
  zh: '离线模式 — 正在使用缓存数据。',
};

const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ language }) => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-500/95 backdrop-blur-md px-3.5 py-2 text-xs font-bold text-white shadow-lg border border-amber-300/30">
      <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
      <span>{OFFLINE_TEXT[language] || OFFLINE_TEXT.es}</span>
    </div>
  );
};

export default OfflineIndicator;
