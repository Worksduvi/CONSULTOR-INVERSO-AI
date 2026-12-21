import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Maximize2,
  Minimize2,
  X,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  GripHorizontal,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { Agent, Language, Message } from '../types';
import { sendConsultingMessage } from '../services/geminiService';
import { useVoiceConsultation } from '../hooks/useVoiceConsultation';
import BrandLogo from './BrandLogo';

interface FloatingAssistantProps {
  language: Language;
  isLight: boolean;
}

const GUIDE_AGENT: Agent = {
  id: 'meta_guide',
  category: 'Asistente',
  name: 'Consultor Inverso Guide',
  description: 'Guía flotante inteligente multilingüe',
  avatar_icon: '🧭',
  system_prompt_modifier:
    'Eres el asistente integrado moderno de la plataforma "Consultor Inverso AI" (VICO JAMKAI LIMITED). Ayudas al usuario a: 1) elegir cuál de los 55 especialistas encaja mejor con su problema, 2) realizar micro-sesiones socráticas rápidas, 3) explicar cómo subir documentos (PDF/CSV/TXT) y exportar informes ejecutivos PDF + PNG HD. Responde de forma concisa, cálida y ejecutiva en el idioma solicitado (ES, EN o ZH).',
  mermaid_template_type: 'graph TD',
  max_questions: 0,
};

const COPY = {
  es: {
    title: 'Asistente Consultor',
    greeting:
      '¡Hola! Soy tu asistente flotante de Consultor Inverso AI. Dime tu objetivo por texto o voz y te guiaré o te recomendaré el especialista ideal entre los 55 agentes.',
    placeholder: 'Pregunta o habla aquí...',
    tooltip: 'Asistente flotante',
  },
  en: {
    title: 'Consultant Assistant',
    greeting:
      'Hi! I am your floating Reverse Consultant assistant. Type or speak your goal and I will coach you or recommend the best specialist from our 55 agents.',
    placeholder: 'Ask or speak here...',
    tooltip: 'Floating assistant',
  },
  zh: {
    title: '反向顾问助手',
    greeting: '您好！我是浮动智能顾问助手。请通过文字或语音告诉我您的目标，我将为您指导或推荐最合适的专家代理。',
    placeholder: '输入或语音提问...',
    tooltip: '浮动助手',
  },
};

const FloatingAssistant: React.FC<FloatingAssistantProps> = ({ language, isLight }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', content: COPY[language].greeting, timestamp: new Date() },
  ]);

  // Draggable position (bottom-right default on first open)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const dragState = useRef<{ dragging: boolean; offsetX: number; offsetY: number }>({
    dragging: false,
    offsetX: 0,
    offsetY: 0,
  });
  const endRef = useRef<HTMLDivElement>(null);

  // Sync greeting when language changes and no user message sent yet
  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].role === 'model'
        ? [{ role: 'model', content: COPY[language].greeting, timestamp: new Date() }]
        : prev
    );
  }, [language]);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, isOpen]);

  const appendVoice = useCallback((chunk: string) => {
    setInput((prev) => (prev ? `${prev} ${chunk}` : chunk));
  }, []);

  const voice = useVoiceConsultation(language, appendVoice);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isFullscreen) return;
    if ((e.target as HTMLElement).closest('button')) return;
    const rect = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
    dragState.current = {
      dragging: true,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.dragging || isFullscreen) return;
    const w = 360;
    const h = 460;
    const maxX = Math.max(window.innerWidth - w - 12, 12);
    const maxY = Math.max(window.innerHeight - h - 12, 12);
    const nextX = Math.min(Math.max(e.clientX - dragState.current.offsetX, 12), maxX);
    const nextY = Math.min(Math.max(e.clientY - dragState.current.offsetY, 12), maxY);
    setPos({ x: nextX, y: nextY });
  };

  const handlePointerUp = () => {
    dragState.current.dragging = false;
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    voice.stopListening();
    const userMsg: Message = { role: 'user', content: input.trim(), timestamp: new Date() };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput('');
    setLoading(true);
    setError(null);
    try {
      const res = await sendConsultingMessage({
        agent: GUIDE_AGENT,
        language,
        history: messages,
        message: userMsg.content,
      });
      const reply: Message = { role: 'model', content: res.text, timestamp: new Date() };
      setMessages([...next, reply]);
      if (autoSpeak) voice.speakText(res.text);
    } catch (err: any) {
      setError(err?.message || 'Error');
    } finally {
      setLoading(false);
    }
  };

  const c = COPY[language];

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        aria-label={c.tooltip}
        title={c.tooltip}
        className="fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-50 group flex items-center gap-2 p-2.5 pr-3.5 rounded-full border border-cyan-400/50 bg-slate-950/90 text-white shadow-[0_0_24px_rgba(6,182,212,0.35)] hover:shadow-[0_0_32px_rgba(34,211,238,0.65)] transition-all duration-200 hover:-translate-y-0.5 backdrop-blur-md"
      >
        <BrandLogo size={30} />
        <span className="text-xs font-semibold tracking-tight hidden sm:inline whitespace-nowrap">
          {c.title}
        </span>
      </button>
    );
  }

  const containerStyle: React.CSSProperties = isFullscreen
    ? { inset: 16 }
    : pos
      ? { left: pos.x, top: pos.y, width: 'min(360px, calc(100vw - 24px))', height: 'min(480px, calc(100vh - 110px))' }
      : { right: 16, bottom: 90, width: 'min(360px, calc(100vw - 24px))', height: 'min(480px, calc(100vh - 110px))' };

  return (
    <div
      style={containerStyle}
      className={`fixed z-[70] flex flex-col rounded-2xl border shadow-2xl overflow-hidden animate-fade-in backdrop-blur-xl ${
        isLight
          ? 'bg-white/95 border-slate-300 text-slate-900'
          : 'bg-slate-950/95 border-cyan-500/35 text-slate-100'
      }`}
    >
      {/* Draggable Header */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`flex items-center justify-between gap-2 px-3.5 py-2.5 border-b select-none ${
          isFullscreen ? '' : 'cursor-grab active:cursor-grabbing'
        } ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/90 border-slate-800'}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {!isFullscreen && <GripHorizontal className="w-4 h-4 opacity-50 shrink-0" />}
          <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="text-xs font-bold truncate">{c.title}</span>
          <span className="text-[10px] font-mono uppercase opacity-60">{language}</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => {
              if (voice.isSpeaking) voice.stopSpeaking();
              setAutoSpeak((v) => !v);
            }}
            className={`p-1.5 rounded-md transition-colors ${
              autoSpeak ? 'text-cyan-400' : 'opacity-60 hover:opacity-100'
            }`}
            title="TTS"
          >
            {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => setIsFullscreen((v) => !v)}
            className="p-1.5 rounded-md opacity-70 hover:opacity-100 transition-colors"
            title={isFullscreen ? 'Restaurar' : 'Pantalla completa'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => {
              voice.stopListening();
              voice.stopSpeaking();
              setIsOpen(false);
            }}
            className="p-1.5 rounded-md opacity-70 hover:opacity-100 transition-colors"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs leading-relaxed">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[86%] px-3 py-2 rounded-xl whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-cyan-600 text-white rounded-br-sm'
                  : isLight
                    ? 'bg-slate-100 text-slate-800 border border-slate-200 rounded-bl-sm'
                    : 'bg-slate-900 text-slate-200 border border-slate-800 rounded-bl-sm'
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-cyan-400 px-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>...</span>
          </div>
        )}
        {error && <div className="text-red-400 px-2">{error}</div>}
        <div ref={endRef} />
      </div>

      {/* Voice preview & Composer */}
      <div className={`p-2.5 border-t space-y-1.5 ${isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-800 bg-slate-900/70'}`}>
        {voice.isListening && (
          <div className="text-[11px] text-red-400 px-1 truncate">
            {voice.interimText || (language === 'en' ? 'Listening...' : language === 'zh' ? '正在聆听...' : 'Escuchando...')}
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <button
            onClick={voice.toggleListening}
            className={`p-2 rounded-lg border shrink-0 transition-colors ${
              voice.isListening
                ? 'bg-red-600 border-red-500 text-white'
                : isLight
                  ? 'border-slate-300 text-slate-700 hover:bg-slate-200'
                  : 'border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
            aria-label="Micrófono"
          >
            {voice.isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={c.placeholder}
            className={`flex-1 px-3 py-2 rounded-lg border text-xs outline-none ${
              isLight
                ? 'bg-white border-slate-300 text-slate-900 focus:border-cyan-500'
                : 'bg-slate-950 border-slate-700 text-white focus:border-cyan-500'
            }`}
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="p-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white disabled:opacity-40 shrink-0"
            aria-label="Enviar"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default FloatingAssistant;
