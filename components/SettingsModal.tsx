import React, { useState, useEffect, useRef } from 'react';
import { X, Play, Pause, RotateCcw, Download, Upload, Trash2, Send } from 'lucide-react';
import { AppSettings, Language, UpdateMessage, PomodoroSession, SubscriptionTier } from '../types';
import { CLICK_SOUND_B64 } from '../constants';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'general' | 'updates' | 'data' | 'pomodoro' | 'legal';
  settings: AppSettings;
  onUpdate: (newSettings: AppSettings) => void;
  subscriptionTier: SubscriptionTier;
  onOpenPricing: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'general',
  settings,
  onUpdate,
  subscriptionTier,
  onOpenPricing,
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'updates' | 'data' | 'pomodoro' | 'legal'>(initialTab);
  const [updateInput, setUpdateInput] = useState('');
  const [devClickCount, setDevClickCount] = useState(0);
  const [isDevPanelOpen, setIsDevPanelOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) setActiveTab(initialTab);
  }, [isOpen, initialTab]);

  // Pomodoro state
  const [pomoTimeLeft, setPomoTimeLeft] = useState((settings.pomodoroSettings?.workTime || 25) * 60);
  const [pomoIsActive, setPomoIsActive] = useState(false);
  const [pomoType, setPomoType] = useState<'work' | 'break'>('work');
  const pomoIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (activeTab === 'updates') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeTab, settings.updateChatHistory]);

  useEffect(() => {
    if (pomoIsActive && pomoTimeLeft > 0) {
      pomoIntervalRef.current = window.setInterval(() => {
        setPomoTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (pomoTimeLeft === 0 && pomoIsActive) {
      if (settings.soundEffects) {
        const audio = new Audio(CLICK_SOUND_B64);
        audio.play().catch(() => {});
      }
      setPomoIsActive(false);
      const newSession: PomodoroSession = {
        id: Date.now().toString(),
        startTime: new Date().toISOString(),
        durationMinutes:
          pomoType === 'work'
            ? settings.pomodoroSettings.workTime
            : settings.pomodoroSettings.breakTime,
        type: pomoType,
        completed: true,
      };
      const newHistory = [newSession, ...(settings.pomodoroHistory || [])].slice(0, 30);
      onUpdate({ ...settings, pomodoroHistory: newHistory });
    }
    return () => {
      if (pomoIntervalRef.current) clearInterval(pomoIntervalRef.current);
    };
  }, [pomoIsActive, pomoTimeLeft, pomoType, settings, onUpdate]);

  if (!isOpen) return null;

  const isLight = settings.theme === 'light';
  const isEn = settings.language === 'en';
  const isZh = settings.language === 'zh';

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleChange = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    onUpdate({ ...settings, [key]: value });
  };

  const handleExportData = () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `consultor_inverso_prefs_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImportData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(String(e.target?.result || '{}'));
        if (json && typeof json === 'object') {
          const { geminiApiKey: _a, thirdPartyApiKey: _b, apiSlots: _c, ...safeJson } = json;
          onUpdate({ ...settings, ...safeJson });
          setStatusNotice(isEn ? 'Preferences imported.' : 'Preferencias importadas correctamente.');
        }
      } catch {
        setStatusNotice(isEn ? 'Invalid JSON file.' : 'Archivo JSON inválido.');
      }
    };
    reader.readAsText(file);
  };

  const handleSendUpdateMessage = () => {
    if (!updateInput.trim()) return;
    const newUserMsg: UpdateMessage = {
      id: Date.now().toString(),
      text: updateInput.trim(),
      sender: 'user',
      timestamp: new Date(),
    };
    const nextHistory = [...(settings.updateChatHistory || []), newUserMsg];
    onUpdate({ ...settings, updateChatHistory: nextHistory });
    setUpdateInput('');
  };

  const dailyMap: Record<string, number> = {};
  (settings.tokenUsageHistory || []).forEach((r) => {
    dailyMap[r.date] = (dailyMap[r.date] || 0) + r.totalTokens;
  });
  const dailyData = Object.entries(dailyMap).sort().slice(-7);
  const maxTokens = Math.max(...dailyData.map(([, v]) => v), 100);

  const tabs: Array<{ id: typeof activeTab; label: string }> = [
    { id: 'general', label: isEn ? 'Preferences' : isZh ? '偏好' : 'General' },
    { id: 'data', label: isEn ? 'Usage & Data' : isZh ? '数据' : 'Uso y Datos' },
    { id: 'pomodoro', label: 'Pomodoro' },
    { id: 'updates', label: isEn ? 'Feedback' : isZh ? '建议' : 'Feedback' },
    { id: 'legal', label: isEn ? 'Legal & IP' : isZh ? '法律与合规' : 'Legal y Cumplimiento' },
  ];

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-fade-in">
      <div
        className={`relative w-full max-w-2xl h-[85vh] flex flex-col rounded-xl border overflow-hidden ${
          isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-slate-900 border-slate-700 text-slate-100'
        }`}
      >
        <div className={`px-6 py-4 border-b flex justify-between items-center shrink-0 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
          <h2 className="text-lg font-bold tracking-tight">
            {isEn ? 'Settings' : isZh ? '设置' : 'Ajustes'}
          </h2>
          <button onClick={onClose} className="p-1.5 opacity-70 hover:opacity-100" aria-label="Cerrar">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className={`flex border-b shrink-0 overflow-x-auto scrollbar-hide ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'border-sky-500 text-sky-500'
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* GENERAL */}
        {activeTab === 'general' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm">
            {/* Subscription summary (No BYOK API key fields!) */}
            <section className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'}`}>
              <div>
                <p className="font-semibold">
                  {isEn ? 'Managed Server AI' : 'IA gestionada en servidor'} ·{' '}
                  <span className="text-sky-500 uppercase">{subscriptionTier}</span>
                </p>
                <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  {isEn
                    ? 'No personal API keys are needed to run consultations.'
                    : 'No necesitas ingresar ni administrar claves API personales.'}
                </p>
              </div>
              <button
                onClick={() => {
                  onClose();
                  onOpenPricing();
                }}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-500 text-white whitespace-nowrap shrink-0"
              >
                {isEn ? 'Manage plan' : 'Ver planes'}
              </button>
            </section>

            {/* Language */}
            <section className="space-y-2">
              <label className="text-xs font-semibold text-slate-500">
                {isEn ? 'Language' : isZh ? '语言' : 'Idioma'}
              </label>
              <div className="flex gap-2">
                {([
                  { code: 'es', label: 'Español' },
                  { code: 'en', label: 'English' },
                  { code: 'zh', label: '中文' },
                ] as const).map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => handleChange('language', lang.code as Language)}
                    className={`flex-1 py-2 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                      settings.language === lang.code
                        ? 'bg-sky-600 border-sky-500 text-white'
                        : isLight
                          ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                          : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </section>

            {/* 8 Themes */}
            <section className="space-y-2">
              <label className="text-xs font-semibold text-slate-500">
                {isEn ? 'Visual Theme (8 modes)' : 'Tema Visual (8 modos)'}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'dark', label: 'Dark Slate' },
                  { id: 'light', label: 'Light' },
                  { id: 'midnight', label: 'Midnight' },
                  { id: 'clasico', label: 'Clásico' },
                  { id: 'emerald', label: 'Emerald' },
                  { id: 'pastel', label: 'Pastel' },
                  { id: 'sunset', label: 'Sunset' },
                  { id: 'cyberpunk', label: 'Cyberpunk' },
                ].map((th) => (
                  <button
                    key={th.id}
                    onClick={() => handleChange('theme', th.id as AppSettings['theme'])}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                      settings.theme === th.id
                        ? 'bg-sky-600 border-sky-500 text-white'
                        : isLight
                          ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                          : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {th.label}
                  </button>
                ))}
              </div>
            </section>

            {/* White-label PDF Brand */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-500">
                  {isEn ? 'White-Label PDF Letterhead (Business)' : 'Marca blanca en PDF (Plan Business)'}
                </label>
                {subscriptionTier !== 'business' && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenPricing();
                    }}
                    className="text-xs text-sky-500 hover:underline"
                  >
                    {isEn ? 'Upgrade' : 'Desbloquear'}
                  </button>
                )}
              </div>
              <input
                type="text"
                maxLength={120}
                disabled={subscriptionTier !== 'business'}
                value={settings.whiteLabelBrand || ''}
                onChange={(e) => handleChange('whiteLabelBrand', e.target.value)}
                placeholder={isEn ? 'Your Consulting Firm Name' : 'Nombre de tu firma consultora'}
                className={`w-full px-3 py-2 rounded-lg border text-sm outline-none disabled:opacity-50 ${
                  isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-950 border-slate-700'
                }`}
              />
            </section>

            {/* Toggles */}
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { key: 'autoSpeak' as const, label: isEn ? 'Auto-read replies (Voice TTS)' : 'Lectura automática de voz' },
                { key: 'blackoutMode' as const, label: isEn ? 'OLED Blackout Toggle' : 'Modo Ahorro OLED' },
                { key: 'showTimestamps' as const, label: isEn ? 'Show Timestamps' : 'Mostrar hora' },
                { key: 'soundEffects' as const, label: isEn ? 'Sound Feedback' : 'Efectos de sonido' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleChange(item.key, !settings[item.key])}
                  className={`p-3 rounded-lg border flex items-center justify-between text-xs font-medium transition-colors ${
                    isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/50 border-slate-800'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className={settings[item.key] ? 'text-emerald-500 font-semibold' : 'text-slate-500'}>
                    {settings[item.key] ? 'ON' : 'OFF'}
                  </span>
                </button>
              ))}
            </section>
          </div>
        )}

        {/* DATA & USAGE */}
        {activeTab === 'data' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm">
            {statusNotice && (
              <div className="p-3 rounded-lg border border-sky-500/40 text-xs text-sky-400">
                {statusNotice}
              </div>
            )}

            <section className="grid grid-cols-2 gap-4">
              <div className={`p-4 rounded-xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/50 border-slate-800'}`}>
                <div className="text-xs text-slate-500 mb-1">Tokens (30d)</div>
                <div className="text-2xl font-bold tabular-nums text-sky-500">
                  {(settings.tokenUsageHistory || []).reduce((acc, c) => acc + c.totalTokens, 0).toLocaleString()}
                </div>
              </div>
              <div className={`p-4 rounded-xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/50 border-slate-800'}`}>
                <div className="text-xs text-slate-500 mb-1">{isEn ? 'Output Ratio' : 'Ratio Salida'}</div>
                <div className="text-2xl font-bold tabular-nums">
                  {settings.tokenUsageHistory?.length > 0
                    ? Math.round(
                        (settings.tokenUsageHistory.reduce((a, c) => a + c.responseTokens, 0) /
                          Math.max(settings.tokenUsageHistory.reduce((a, c) => a + c.totalTokens, 0), 1)) *
                          100
                      )
                    : 0}
                  %
                </div>
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-500">
                {isEn ? 'Token Usage (Last 7 Active Days)' : 'Consumo de Tokens (Últimos 7 días)'}
              </h3>
              {dailyData.length > 0 ? (
                <div className={`h-40 rounded-xl border p-4 flex items-end gap-2 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/50 border-slate-800'}`}>
                  {dailyData.map(([date, tokens]) => (
                    <div key={date} className="flex flex-col items-center flex-1 gap-1.5 h-full justify-end">
                      <div
                        className="w-full bg-sky-500/85 rounded-t-sm transition-all"
                        style={{ height: `${Math.max((tokens / maxTokens) * 100, 6)}%` }}
                        title={`${tokens.toLocaleString()} tokens`}
                      />
                      <span className="text-[11px] text-slate-500 tabular-nums">{date.slice(5)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-700 rounded-xl">
                  {isEn ? 'No session usage recorded yet.' : 'Aún no hay consumo registrado.'}
                </div>
              )}
            </section>

            <section className="flex flex-wrap gap-3">
              <button
                onClick={handleExportData}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white"
              >
                <Download className="w-4 h-4" />
                {isEn ? 'Export Preferences' : 'Exportar Preferencias'}
              </button>
              <label className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold border cursor-pointer ${isLight ? 'border-slate-300 hover:bg-slate-100' : 'border-slate-700 hover:bg-slate-800'}`}>
                <Upload className="w-4 h-4" />
                {isEn ? 'Import JSON' : 'Importar JSON'}
                <input type="file" accept=".json" onChange={handleImportData} className="hidden" />
              </label>
              <button
                onClick={() => {
                  localStorage.removeItem('appSettings');
                  indexedDB.deleteDatabase('ConsultorInversoDB');
                  setStatusNotice(isEn ? 'Local cache cleared.' : 'Caché local limpiada correctamente.');
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold border border-red-500/40 text-red-400 hover:bg-red-950/30"
              >
                <Trash2 className="w-4 h-4" />
                {isEn ? 'Clear Local Cache' : 'Limpiar Caché Local'}
              </button>
            </section>
          </div>
        )}

        {/* POMODORO */}
        {activeTab === 'pomodoro' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6 flex flex-col items-center">
            <div className="text-6xl font-bold font-mono tabular-nums tracking-tight pt-6">
              {formatTime(pomoTimeLeft)}
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setPomoIsActive((v) => !v)}
                className={`w-14 h-14 rounded-full flex items-center justify-center text-white transition-colors ${
                  pomoIsActive ? 'bg-amber-600 hover:bg-amber-500' : 'bg-sky-600 hover:bg-sky-500'
                }`}
                aria-label={pomoIsActive ? 'Pausar' : 'Iniciar'}
              >
                {pomoIsActive ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
              </button>
              <button
                onClick={() => {
                  setPomoIsActive(false);
                  setPomoTimeLeft(
                    (pomoType === 'work'
                      ? settings.pomodoroSettings.workTime
                      : settings.pomodoroSettings.breakTime) * 60
                  );
                }}
                className={`w-14 h-14 rounded-full flex items-center justify-center border ${
                  isLight ? 'border-slate-300 text-slate-700' : 'border-slate-700 text-slate-300'
                }`}
                aria-label="Reiniciar"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
            </div>
            <div className={`flex rounded-lg p-1 ${isLight ? 'bg-slate-100' : 'bg-slate-950'}`}>
              {(['work', 'break'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => {
                    setPomoType(mode);
                    setPomoIsActive(false);
                    setPomoTimeLeft(
                      (mode === 'work'
                        ? settings.pomodoroSettings.workTime
                        : settings.pomodoroSettings.breakTime) * 60
                    );
                  }}
                  className={`px-5 py-1.5 rounded-md text-xs font-semibold ${
                    pomoType === mode
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {mode === 'work' ? (isEn ? 'Focus' : 'Enfoque') : isEn ? 'Break' : 'Descanso'}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* FEEDBACK */}
        {activeTab === 'updates' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {(!settings.updateChatHistory || settings.updateChatHistory.length === 0) && (
                <p className="text-sm text-slate-500 text-center py-8">
                  {isEn
                    ? 'Leave notes or feature requests for your next product sprint.'
                    : 'Anota mejoras, ideas de nuevos agentes o incidencias aquí.'}
                </p>
              )}
              {(settings.updateChatHistory || []).map((m) => (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-xl px-4 py-2.5 text-sm bg-sky-700 text-white">
                    {m.text}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <div className={`p-4 border-t flex gap-2 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
              <input
                type="text"
                value={updateInput}
                onChange={(e) => setUpdateInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendUpdateMessage()}
                placeholder={isEn ? 'Write a suggestion...' : 'Escribe tu sugerencia...'}
                className={`flex-1 px-3 py-2 text-sm rounded-lg border outline-none ${
                  isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-950 border-slate-700'
                }`}
              />
              <button
                onClick={handleSendUpdateMessage}
                className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white"
                aria-label="Enviar"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* LEGAL & COMPLIANCE */}
        {activeTab === 'legal' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs leading-relaxed">
            <section className={`p-5 rounded-xl border space-y-2 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'}`}>
              <h3 className="text-sm font-bold">VICO JAMKAI LIMITED</h3>
              <p>
                <strong>JAMKAI</strong> is the commercial brand of VICO JAMKAI LIMITED, registered in Hong Kong.
                Trademark coverage reference: Nice Classes 9 (software) and 42 (AI SaaS services).
              </p>
              <p className="opacity-80">
                Unit 2904-05, 29/F, Universal Trade Centre, 3 Arbuthnot Road, Central, Hong Kong ·{' '}
                <a href="mailto:contact@jamkai.com" className="underline text-sky-500">contact@jamkai.com</a>
              </p>
              <p className="opacity-80">
                <a href="https://jamkai.com/privacy-policy" target="_blank" rel="noopener noreferrer" className="underline text-sky-500">
                  Privacy Policy
                </a>
              </p>
            </section>

            <section className={`p-5 rounded-xl border space-y-2 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'}`}>
              <h4 className="text-sm font-semibold">
                {isEn ? 'Billing & App Store Compliance' : 'Facturación Web y Cumplimiento de Tiendas Móviles'}
              </h4>
              <p>
                {isEn
                  ? 'Web SaaS subscriptions are processed directly via Merchant of Record / web checkout (Lemon Squeezy, Paddle, or Stripe), handling international VAT/Sales Tax compliance. Important: If this application is distributed natively via Google Play Store or Apple App Store, digital subscriptions MUST use Google Play Billing or Apple In-App Purchases (IAP) exclusively — external web checkout links are not used inside native store binaries.'
                  : 'Las suscripciones Web SaaS se gestionan directamente mediante Merchant of Record / checkout web (Lemon Squeezy, Paddle o Stripe) para cubrir impuestos internacionales (IVA / Sales Tax). Aviso normativo: si esta aplicación se distribuye de forma nativa en Google Play Store o Apple App Store, las suscripciones digitales deben utilizar exclusivamente Google Play Billing o Apple In-App Purchases (IAP).'}
              </p>
            </section>

            <section className={`p-5 rounded-xl border space-y-2 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'}`}>
              <h4 className="text-sm font-semibold">
                {isEn ? 'Health, Legal & Financial Disclaimers' : 'Descargos Médicos, Legales y Financieros'}
              </h4>
              <p>
                {isEn
                  ? 'Specialists covering legal structuring, nutrition, ergonomics, physiotherapy, mental well-being, or personal finance are strictly informational. Mandatory consent is requested before entering those sessions. Output never replaces a licensed physician, attorney, or fiduciary advisor.'
                  : 'Los agentes sobre temas legales, nutrición, ergonomía, fisioterapia, bienestar emocional o finanzas personales tienen carácter estrictamente informativo. Se solicita aceptación explícita antes de iniciar dichas sesiones y nunca sustituyen la consulta con un profesional colegiado.'}
              </p>
            </section>

            <section className={`p-5 rounded-xl border space-y-2 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'}`}>
              <h4 className="text-sm font-semibold">
                {isEn ? 'Acceptable Use & Open-Source Attribution' : 'Uso Aceptable y Licencias Open Source'}
              </h4>
              <p>
                {isEn
                  ? 'Users may report inaccurate, unsafe, or inappropriate AI-generated responses directly via the Report button on every consultant message. Reports are stored for moderation review. Diagrams are rendered with Mermaid.js under the permissive MIT License.'
                  : 'Cualquier respuesta inexacta, insegura o inapropiada puede denunciarse mediante el botón "Denunciar" disponible en cada mensaje del consultor para revisión de moderación. Los diagramas visuales utilizan Mermaid.js bajo licencia abierta MIT (apta para uso comercial).'}
              </p>
            </section>

            <p
              onClick={() => {
                const next = devClickCount + 1;
                setDevClickCount(next);
                if (next >= 8) {
                  setIsDevPanelOpen(true);
                  setDevClickCount(0);
                }
              }}
              className="text-center opacity-50 cursor-pointer select-none pt-2"
            >
              Consultor Inverso AI · Server-Side AI Proxy · Web SaaS Billing Ready
            </p>
          </div>
        )}

        {isDevPanelOpen && (
          <div className="absolute inset-0 bg-slate-950/95 p-6 flex flex-col justify-between text-slate-200 text-xs font-mono">
            <div className="space-y-4">
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <span className="font-semibold text-sm">JAMKAI Technical Summary</span>
                <button onClick={() => setIsDevPanelOpen(false)} className="p-1"><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg border border-slate-800">
                  <div className="text-slate-400">AI Architecture</div>
                  <div className="mt-1">Server Proxy (/api/chat)</div>
                </div>
                <div className="p-3 rounded-lg border border-slate-800">
                  <div className="text-slate-400">Billing Channel</div>
                  <div className="mt-1">Web SaaS MoR (Stripe / LS)</div>
                </div>
                <div className="p-3 rounded-lg border border-slate-800">
                  <div className="text-slate-400">Persistence</div>
                  <div className="mt-1">Firebase Auth + Firestore</div>
                </div>
                <div className="p-3 rounded-lg border border-slate-800">
                  <div className="text-slate-400">Exports</div>
                  <div className="mt-1">Corporate PDF / 3x PNG / SVG</div>
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsDevPanelOpen(false)}
              className="w-full py-2 rounded-lg bg-sky-600 text-white font-semibold"
            >
              Cerrar
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsModal;
