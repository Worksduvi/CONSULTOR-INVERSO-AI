import React, { useState, useEffect, useRef } from 'react';
import { X, Play, Pause, RotateCcw, Download, Upload, Trash2 } from 'lucide-react';
import { AppSettings, Language, PomodoroSession, SubscriptionTier } from '../types';
import { CLICK_SOUND_B64 } from '../constants';
// DEV_MODE_START (eliminar antes de monetizar)
import { DEV_MODE_TAPS_REQUIRED } from '../utils/devMode';
// DEV_MODE_END

export type SettingsTab = 'general' | 'data' | 'pomodoro' | 'legal';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: SettingsTab;
  settings: AppSettings;
  onUpdate: (newSettings: AppSettings) => void;
  subscriptionTier: SubscriptionTier;
  onOpenPricing: () => void;
  onResetLocalCache?: () => void;
  // DEV_MODE_START (eliminar antes de monetizar)
  devMode?: boolean;
  onToggleDevMode?: (enabled: boolean) => void;
  // DEV_MODE_END
}

const FOCUS_PRESETS = [15, 25, 45, 50];
const BREAK_PRESETS = [5, 10, 15];

const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'general',
  settings,
  onUpdate,
  subscriptionTier,
  onOpenPricing,
  onResetLocalCache,
  // DEV_MODE_START (eliminar antes de monetizar)
  devMode = false,
  onToggleDevMode,
  // DEV_MODE_END
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // DEV_MODE_START (eliminar antes de monetizar)
  const [devTaps, setDevTaps] = useState(0);
  // DEV_MODE_END

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setStatusNotice(null);
    }
  }, [isOpen, initialTab]);

  // Pomodoro state (fully wired with configurable durations)
  const workMinutes = settings.pomodoroSettings?.workTime || 25;
  const breakMinutes = settings.pomodoroSettings?.breakTime || 5;
  const [pomoTimeLeft, setPomoTimeLeft] = useState(workMinutes * 60);
  const [pomoIsActive, setPomoIsActive] = useState(false);
  const [pomoType, setPomoType] = useState<'work' | 'break'>('work');
  const pomoIntervalRef = useRef<number | null>(null);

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
        durationMinutes: pomoType === 'work' ? workMinutes : breakMinutes,
        type: pomoType,
        completed: true,
      };
      const newHistory = [newSession, ...(settings.pomodoroHistory || [])].slice(0, 30);
      onUpdate({ ...settings, pomodoroHistory: newHistory });
      setStatusNotice(
        settings.language === 'en'
          ? 'Timer completed and logged.'
          : settings.language === 'zh'
            ? '专注计时已完成并记录。'
            : 'Temporizador completado y registrado.'
      );
    }
    return () => {
      if (pomoIntervalRef.current) clearInterval(pomoIntervalRef.current);
    };
  }, [pomoIsActive, pomoTimeLeft, pomoType, workMinutes, breakMinutes, settings, onUpdate]);

  if (!isOpen) return null;

  const isLight = settings.theme === 'light';
  const isEn = settings.language === 'en';
  const isZh = settings.language === 'zh';
  const isBusinessUnlocked = subscriptionTier === 'business';

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleChange = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    onUpdate({ ...settings, [key]: value });
  };

  const handleExportData = () => {
    const { customBannerUrl: _omitBanner, ...exportable } = settings;
    const blob = new Blob([JSON.stringify(exportable, null, 2)], { type: 'application/json' });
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
    event.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(String(e.target?.result || '{}'));
        if (json && typeof json === 'object') {
          const { geminiApiKey: _a, thirdPartyApiKey: _b, apiSlots: _c, ...safeJson } = json;
          onUpdate({ ...settings, ...safeJson });
          setStatusNotice(
            isEn
              ? 'Preferences imported.'
              : isZh
                ? '偏好设置已导入。'
                : 'Preferencias importadas correctamente.'
          );
        }
      } catch {
        setStatusNotice(isEn ? 'Invalid JSON file.' : isZh ? 'JSON 文件无效。' : 'Archivo JSON inválido.');
      }
    };
    reader.readAsText(file);
  };

  const handleSetPomodoroDuration = (kind: 'work' | 'break', minutes: number) => {
    const nextPomo = {
      workTime: kind === 'work' ? minutes : workMinutes,
      breakTime: kind === 'break' ? minutes : breakMinutes,
    };
    handleChange('pomodoroSettings', nextPomo);
    if (pomoType === kind) {
      setPomoIsActive(false);
      setPomoTimeLeft(minutes * 60);
    }
  };

  // DEV_MODE_START (eliminar antes de monetizar)
  const handleDevTriggerClick = () => {
    if (!onToggleDevMode) return;
    const next = devTaps + 1;
    if (next >= DEV_MODE_TAPS_REQUIRED) {
      const nextState = !devMode;
      onToggleDevMode(nextState);
      setDevTaps(0);
      setStatusNotice(
        nextState
          ? isEn
            ? 'Developer mode enabled (Business sandbox).'
            : isZh
              ? '开发者模式已开启（商业版测试）。'
              : 'Modo desarrollador activado (plan Business para pruebas).'
          : isEn
            ? 'Developer mode disabled.'
            : isZh
              ? '开发者模式已关闭。'
              : 'Modo desarrollador desactivado.'
      );
    } else {
      setDevTaps(next);
    }
  };
  // DEV_MODE_END

  const dailyMap: Record<string, number> = {};
  (settings.tokenUsageHistory || []).forEach((r) => {
    dailyMap[r.date] = (dailyMap[r.date] || 0) + r.totalTokens;
  });
  const dailyData = Object.entries(dailyMap).sort().slice(-7);
  const maxTokens = Math.max(...dailyData.map(([, v]) => v), 100);

  const tabs: Array<{ id: SettingsTab; label: string }> = [
    { id: 'general', label: isEn ? 'Preferences' : isZh ? '偏好' : 'General' },
    { id: 'data', label: isEn ? 'Usage & Data' : isZh ? '数据' : 'Uso y Datos' },
    { id: 'pomodoro', label: 'Pomodoro' },
    { id: 'legal', label: isEn ? 'Legal & IP' : isZh ? '法律与合规' : 'Legal y Cumplimiento' },
  ];

  const toggles: Array<{
    key: 'autoSpeak' | 'blackoutMode' | 'showTimestamps' | 'soundEffects' | 'autoScroll' | 'hapticFeedback';
    label: string;
  }> = [
    { key: 'autoSpeak', label: isEn ? 'Auto-read replies (Voice TTS)' : isZh ? '自动语音朗读回复' : 'Lectura automática de voz' },
    { key: 'autoScroll', label: isEn ? 'Auto-scroll chat' : isZh ? '对话自动滚动' : 'Auto-desplazar chat' },
    { key: 'showTimestamps', label: isEn ? 'Show timestamps' : isZh ? '显示时间' : 'Mostrar hora en mensajes' },
    { key: 'blackoutMode', label: isEn ? 'OLED blackout button' : isZh ? 'OLED 省电按钮' : 'Modo ahorro OLED' },
    { key: 'soundEffects', label: isEn ? 'Sound effects' : isZh ? '提示音效' : 'Efectos de sonido' },
    { key: 'hapticFeedback', label: isEn ? 'Haptic feedback (mobile)' : isZh ? '触觉震动反馈' : 'Vibración háptica (móvil)' },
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

        {statusNotice && (
          <div className="mx-6 mt-4 p-3 rounded-lg border border-sky-500/40 bg-sky-500/10 text-xs text-sky-500 flex items-center justify-between gap-2 shrink-0">
            <span>{statusNotice}</span>
            <button onClick={() => setStatusNotice(null)} className="opacity-70 hover:opacity-100" aria-label="Cerrar aviso">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* GENERAL */}
        {activeTab === 'general' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm">
            {/* DEV_MODE_START (eliminar antes de monetizar) */}
            {devMode && (
              <section className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-500/10 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-amber-500">
                    {isEn ? 'Developer Mode Active' : isZh ? '开发者模式已开启' : 'Modo desarrollador activo'}
                  </p>
                  <p className={isLight ? 'text-slate-600' : 'text-slate-300'}>
                    {isEn
                      ? 'Local Business sandbox enabled for testing all features.'
                      : isZh
                        ? '已启用本地商业版权限用于测试。'
                        : 'Acceso local tipo Business activo para probar todas las funciones y crear agentes.'}
                  </p>
                </div>
                {onToggleDevMode && (
                  <button
                    type="button"
                    onClick={() => onToggleDevMode(false)}
                    className="px-3 py-1.5 rounded-lg border border-amber-500/50 text-amber-500 font-semibold whitespace-nowrap shrink-0 hover:bg-amber-500/15"
                  >
                    {isEn ? 'Disable' : isZh ? '关闭' : 'Desactivar'}
                  </button>
                )}
              </section>
            )}
            {/* DEV_MODE_END */}

            {/* Subscription summary */}
            <section className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'}`}>
              <div>
                <p className="font-semibold">
                  {isEn ? 'Managed Server AI' : isZh ? '服务器托管 AI' : 'IA gestionada en servidor'} ·{' '}
                  <span className="text-sky-500 uppercase">{subscriptionTier}</span>
                </p>
                <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  {isEn
                    ? 'No personal API keys are needed to run consultations.'
                    : isZh
                      ? '无需配置个人 API 密钥即可开始咨询。'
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
                {isEn ? 'Manage plan' : isZh ? '查看套餐' : 'Ver planes'}
              </button>
            </section>

            {/* Language */}
            <section className="space-y-2">
              <label className="text-xs font-semibold text-slate-500">
                {isEn ? 'Language' : isZh ? '语言' : 'Idioma'}
              </label>
              <div className="flex gap-2">
                {([
                  { code: 'es', label: '🇪🇸 Español' },
                  { code: 'en', label: '🇺🇸 English' },
                  { code: 'zh', label: '🇨🇳 中文' },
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
                {isEn ? 'Visual Theme (8 modes)' : isZh ? '视觉主题（8 种）' : 'Tema Visual (8 modos)'}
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
                  {isEn ? 'White-Label PDF Letterhead (Business)' : isZh ? 'PDF 白标抬头（商业版）' : 'Marca blanca en PDF (Plan Business)'}
                </label>
                {!isBusinessUnlocked && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenPricing();
                    }}
                    className="text-xs text-sky-500 hover:underline"
                  >
                    {isEn ? 'Upgrade' : isZh ? '升级解锁' : 'Desbloquear'}
                  </button>
                )}
              </div>
              <input
                type="text"
                maxLength={120}
                disabled={!isBusinessUnlocked}
                value={settings.whiteLabelBrand || ''}
                onChange={(e) => handleChange('whiteLabelBrand', e.target.value)}
                placeholder={isEn ? 'Your Consulting Firm Name' : isZh ? '您的咨询公司名称' : 'Nombre de tu firma consultora'}
                className={`w-full px-3 py-2 rounded-lg border text-sm outline-none disabled:opacity-50 ${
                  isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-950 border-slate-700'
                }`}
              />
            </section>

            {/* Functional toggles */}
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {toggles.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleChange(item.key, !settings[item.key])}
                  className={`p-3 rounded-lg border flex items-center justify-between text-xs font-medium transition-colors ${
                    isLight ? 'bg-slate-50 border-slate-200 hover:border-slate-300' : 'bg-slate-950/50 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className={settings[item.key] ? 'text-emerald-500 font-semibold' : 'text-slate-500'}>
                    {settings[item.key] ? 'ON' : 'OFF'}
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleChange('showHeaderBanner', settings.showHeaderBanner === false)}
                className={`p-3 rounded-lg border flex items-center justify-between text-xs font-medium transition-colors ${
                  isLight ? 'bg-slate-50 border-slate-200 hover:border-slate-300' : 'bg-slate-950/50 border-slate-800 hover:border-slate-700'
                }`}
              >
                <span>{isEn ? 'Show header banner' : isZh ? '显示顶部横幅' : 'Mostrar portada superior'}</span>
                <span className={settings.showHeaderBanner !== false ? 'text-emerald-500 font-semibold' : 'text-slate-500'}>
                  {settings.showHeaderBanner !== false ? 'ON' : 'OFF'}
                </span>
              </button>
            </section>
          </div>
        )}

        {/* DATA & USAGE */}
        {activeTab === 'data' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm">
            <section className="grid grid-cols-2 gap-4">
              <div className={`p-4 rounded-xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/50 border-slate-800'}`}>
                <div className="text-xs text-slate-500 mb-1">Tokens</div>
                <div className="text-2xl font-bold tabular-nums text-sky-500">
                  {(settings.tokenUsageHistory || []).reduce((acc, c) => acc + c.totalTokens, 0).toLocaleString()}
                </div>
              </div>
              <div className={`p-4 rounded-xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/50 border-slate-800'}`}>
                <div className="text-xs text-slate-500 mb-1">{isEn ? 'Output Ratio' : isZh ? '输出占比' : 'Ratio Salida'}</div>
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
                {isEn ? 'Token Usage (Last 7 Active Days)' : isZh ? 'Token 使用（最近 7 个活跃日）' : 'Consumo de Tokens (Últimos 7 días activos)'}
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
                  {isEn ? 'No session usage recorded yet.' : isZh ? '暂无会话记录。' : 'Aún no hay consumo registrado.'}
                </div>
              )}
            </section>

            <section className="flex flex-wrap gap-3">
              <button
                onClick={handleExportData}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white"
              >
                <Download className="w-4 h-4" />
                {isEn ? 'Export Preferences' : isZh ? '导出偏好' : 'Exportar Preferencias'}
              </button>
              <label className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold border cursor-pointer ${isLight ? 'border-slate-300 hover:bg-slate-100' : 'border-slate-700 hover:bg-slate-800'}`}>
                <Upload className="w-4 h-4" />
                {isEn ? 'Import JSON' : isZh ? '导入 JSON' : 'Importar JSON'}
                <input type="file" accept=".json" onChange={handleImportData} className="hidden" />
              </label>
              <button
                onClick={() => {
                  try {
                    localStorage.removeItem('appSettings');
                    indexedDB.deleteDatabase('ConsultorInversoDB');
                  } catch {
                    // Ignore restricted storage errors
                  }
                  onResetLocalCache?.();
                  setStatusNotice(
                    isEn ? 'Local cache cleared.' : isZh ? '本地缓存已清理。' : 'Caché local limpiada correctamente.'
                  );
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold border border-red-500/40 text-red-400 hover:bg-red-950/30"
              >
                <Trash2 className="w-4 h-4" />
                {isEn ? 'Clear Local Cache' : isZh ? '清理本地缓存' : 'Limpiar Caché Local'}
              </button>
            </section>
          </div>
        )}

        {/* POMODORO */}
        {activeTab === 'pomodoro' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6 flex flex-col items-center">
            <div className="text-6xl font-bold font-mono tabular-nums tracking-tight pt-4">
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
                  setPomoTimeLeft((pomoType === 'work' ? workMinutes : breakMinutes) * 60);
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
                    setPomoTimeLeft((mode === 'work' ? workMinutes : breakMinutes) * 60);
                  }}
                  className={`px-5 py-1.5 rounded-md text-xs font-semibold ${
                    pomoType === mode
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {mode === 'work'
                    ? isEn ? 'Focus' : isZh ? '专注' : 'Enfoque'
                    : isEn ? 'Break' : isZh ? '休息' : 'Descanso'}
                </button>
              ))}
            </div>

            <div className="w-full max-w-sm grid grid-cols-2 gap-4 pt-2 text-xs">
              <div className="space-y-1.5">
                <span className="text-slate-500 font-semibold">{isEn ? 'Focus (min)' : isZh ? '专注（分钟）' : 'Enfoque (min)'}</span>
                <div className="flex gap-1.5">
                  {FOCUS_PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleSetPomodoroDuration('work', m)}
                      className={`flex-1 py-1.5 rounded-md border font-mono ${
                        workMinutes === m
                          ? 'bg-sky-600 border-sky-500 text-white'
                          : isLight
                            ? 'border-slate-300 text-slate-700'
                            : 'border-slate-700 text-slate-300'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <span className="text-slate-500 font-semibold">{isEn ? 'Break (min)' : isZh ? '休息（分钟）' : 'Descanso (min)'}</span>
                <div className="flex gap-1.5">
                  {BREAK_PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleSetPomodoroDuration('break', m)}
                      className={`flex-1 py-1.5 rounded-md border font-mono ${
                        breakMinutes === m
                          ? 'bg-sky-600 border-sky-500 text-white'
                          : isLight
                            ? 'border-slate-300 text-slate-700'
                            : 'border-slate-700 text-slate-300'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {(settings.pomodoroHistory || []).length > 0 && (
              <div className="w-full max-w-sm text-xs text-slate-500 text-center pt-1 tabular-nums">
                {isEn
                  ? `${settings.pomodoroHistory.length} completed sessions saved`
                  : isZh
                    ? `已完成 ${settings.pomodoroHistory.length} 次专注`
                    : `${settings.pomodoroHistory.length} sesiones completadas guardadas`}
              </div>
            )}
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
          </div>
        )}

        {/* DEV_MODE_START — Botón discreto gris (10 pulsaciones para activar/desactivar). Eliminar antes de monetizar. */}
        <div
          className={`px-6 py-2 border-t flex items-center justify-end shrink-0 ${
            isLight ? 'border-slate-100 bg-white' : 'border-slate-800/60 bg-slate-900'
          }`}
        >
          <button
            type="button"
            onClick={handleDevTriggerClick}
            aria-label="v1"
            className={`w-3 h-3 rounded-full transition-opacity focus:outline-none ${
              devMode
                ? 'bg-slate-400 opacity-70'
                : 'bg-slate-500 opacity-20 hover:opacity-35'
            }`}
          />
        </div>
        {/* DEV_MODE_END */}
      </div>
    </div>
  );
};

export default SettingsModal;
