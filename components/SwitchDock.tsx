import React from 'react';
import { Mic, PlusCircle, MessageSquare, Crown, Clock } from 'lucide-react';
import { Language } from '../types';

interface SwitchDockProps {
  language: Language;
  isLight: boolean;
  onVoiceMode: () => void;
  onCreateAgent: () => void;
  onGeneralChat: () => void;
  onPlans: () => void;
  onHistory: () => void;
}

const LABELS = {
  es: {
    voice: 'Modo Conversacional',
    create: 'Crear agente',
    general: 'Chat General',
    plans: 'Planes',
    history: 'Historial',
  },
  en: {
    voice: 'Conversational Mode',
    create: 'Create agent',
    general: 'General Chat',
    plans: 'Plans',
    history: 'History',
  },
  zh: {
    voice: '语音对话模式',
    create: '创建专家',
    general: '自由对话',
    plans: '套餐',
    history: '历史记录',
  },
};

const SwitchDock: React.FC<SwitchDockProps> = ({
  language,
  isLight,
  onVoiceMode,
  onCreateAgent,
  onGeneralChat,
  onPlans,
  onHistory,
}) => {
  const l = LABELS[language];

  const sideBtn = `group relative flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-full transition-all duration-200 hover:-translate-y-1 active:scale-95 border ${
    isLight
      ? 'bg-white text-slate-700 border-slate-200 hover:border-cyan-500 hover:text-cyan-700 shadow-sm'
      : 'bg-slate-900 text-slate-200 border-slate-700/80 hover:border-cyan-400 hover:text-cyan-300 shadow-md'
  }`;

  const tooltip = `pointer-events-none absolute bottom-full mb-3 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-150 shadow-lg border ${
    isLight
      ? 'bg-slate-900 text-white border-slate-700'
      : 'bg-slate-950 text-cyan-200 border-cyan-500/40'
  }`;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-3">
      <nav
        aria-label="Quick dock"
        className={`flex items-center gap-2.5 sm:gap-4 px-3.5 sm:px-5 py-2 rounded-full border backdrop-blur-xl shadow-2xl ${
          isLight
            ? 'bg-white/90 border-slate-200/90 shadow-slate-900/10'
            : 'bg-slate-950/90 border-slate-700/70 shadow-black/50'
        }`}
      >
        {/* Left 1: Modo Conversacional */}
        <button onClick={onVoiceMode} className={sideBtn} aria-label={l.voice}>
          <Mic className="w-5 h-5" />
          <span className={tooltip}>{l.voice}</span>
        </button>

        {/* Left 2: Crear Agente */}
        <button onClick={onCreateAgent} className={sideBtn} aria-label={l.create}>
          <PlusCircle className="w-5 h-5" />
          <span className={tooltip}>{l.create}</span>
        </button>

        {/* CENTER: Larger dynamic Chat General focal button */}
        <button
          onClick={onGeneralChat}
          aria-label={l.general}
          className="group relative flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 -my-3 rounded-full bg-gradient-to-br from-cyan-400 via-sky-500 to-blue-600 text-white shadow-[0_0_24px_rgba(6,182,212,0.55)] border-2 border-cyan-200/70 transition-all duration-200 hover:scale-110 hover:shadow-[0_0_32px_rgba(34,211,238,0.85)] active:scale-95 shrink-0"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full border border-cyan-200/60 scale-100 opacity-60 transition-transform duration-500 group-hover:scale-125 group-hover:opacity-0"
          />
          <MessageSquare className="w-6 h-6 sm:w-7 sm:h-7 relative z-10" />
          <span className={tooltip}>{l.general}</span>
        </button>

        {/* Right 1: Planes */}
        <button onClick={onPlans} className={sideBtn} aria-label={l.plans}>
          <Crown className="w-5 h-5" />
          <span className={tooltip}>{l.plans}</span>
        </button>

        {/* Right 2: Historial */}
        <button onClick={onHistory} className={sideBtn} aria-label={l.history}>
          <Clock className="w-5 h-5" />
          <span className={tooltip}>{l.history}</span>
        </button>
      </nav>
    </div>
  );
};

export default SwitchDock;
