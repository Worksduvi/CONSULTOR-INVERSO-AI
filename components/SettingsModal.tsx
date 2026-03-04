import React, { useState, useEffect, useRef } from 'react';
import { AppSettings, Language, UpdateMessage, PomodoroSession } from '../types';
import { CLICK_SOUND_B64 } from '../constants';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdate: (newSettings: AppSettings) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<'general' | 'updates' | 'data' | 'pomodoro'>('general');
  const [updateInput, setUpdateInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // POMODORO STATE
  const [pomoTimeLeft, setPomoTimeLeft] = useState(settings.pomodoroSettings?.workTime * 60 || 25 * 60);
  const [pomoIsActive, setPomoIsActive] = useState(false);
  const [pomoType, setPomoType] = useState<'work' | 'break'>('work');
  const pomoIntervalRef = useRef<number | null>(null);

  useEffect(() => {
      if (activeTab === 'updates') {
          chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }
  }, [activeTab, settings.updateChatHistory]);

  // Pomodoro Logic
  useEffect(() => {
    if (pomoIsActive && pomoTimeLeft > 0) {
        pomoIntervalRef.current = window.setInterval(() => {
            setPomoTimeLeft((prev) => prev - 1);
        }, 1000);
    } else if (pomoTimeLeft === 0 && pomoIsActive) {
        // Session Finished
        if (settings.soundEffects) {
             const audio = new Audio(CLICK_SOUND_B64); // Ideally a different alarm sound
             audio.play().catch(e => console.error(e));
        }
        setPomoIsActive(false);
        const newSession: PomodoroSession = {
            id: Date.now().toString(),
            startTime: new Date().toISOString(),
            durationMinutes: pomoType === 'work' ? settings.pomodoroSettings.workTime : settings.pomodoroSettings.breakTime,
            type: pomoType,
            completed: true
        };
        const newHistory = [newSession, ...(settings.pomodoroHistory || [])].slice(0, 30); // Keep last 30
        onUpdate({ ...settings, pomodoroHistory: newHistory });

        // Auto switch type? Or wait for user? Let's wait.
    }
    return () => {
        if (pomoIntervalRef.current) clearInterval(pomoIntervalRef.current);
    }
  }, [pomoIsActive, pomoTimeLeft, pomoType, settings]);

  const toggleTimer = () => setPomoIsActive(!pomoIsActive);
  const resetTimer = () => {
      setPomoIsActive(false);
      setPomoTimeLeft((pomoType === 'work' ? settings.pomodoroSettings.workTime : settings.pomodoroSettings.breakTime) * 60);
  };
  const switchPomoMode = (type: 'work' | 'break') => {
      setPomoType(type);
      setPomoIsActive(false);
      setPomoTimeLeft((type === 'work' ? settings.pomodoroSettings.workTime : settings.pomodoroSettings.breakTime) * 60);
  };

  const formatTime = (seconds: number) => {
      const m = Math.floor(seconds / 60);
      const s = seconds % 60;
      return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };


  // DATA EXPORT / IMPORT
  const handleExportData = () => {
      const dataStr = JSON.stringify(settings, null, 2);
      const blob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `consultor_ai_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  const handleImportData = (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
          try {
              const json = JSON.parse(e.target?.result as string);
              // Basic validation check
              if (json && typeof json === 'object') {
                  onUpdate({ ...settings, ...json });
                  alert("Import Successful / Importación Exitosa");
              }
          } catch (err) {
              alert("Invalid JSON file");
          }
      };
      reader.readAsText(file);
  };

  // ANALYTICS CALCULATIONS
  const calculateDailyUsage = () => {
      const usage = settings.tokenUsageHistory || [];
      const dailyMap: Record<string, number> = {};
      usage.forEach(r => {
          dailyMap[r.date] = (dailyMap[r.date] || 0) + r.totalTokens;
      });
      // Sort last 7 entries for chart
      return Object.entries(dailyMap).sort().slice(-7);
  };
  const dailyData = calculateDailyUsage();
  const maxTokens = Math.max(...dailyData.map(([, v]) => v), 100);


  if (!isOpen) return null;

  const handleChange = (key: keyof AppSettings, value: any) => {
    onUpdate({ ...settings, [key]: value });
  };

  const handleSendUpdateMessage = () => {
      if (!updateInput.trim()) return;
      
      const newUserMsg: UpdateMessage = {
          id: Date.now().toString(),
          text: updateInput,
          sender: 'user',
          timestamp: new Date()
      };

      const newHistory = [...(settings.updateChatHistory || []), newUserMsg];
      
      setTimeout(() => {
           const devMsg: UpdateMessage = {
              id: (Date.now() + 1).toString(),
              text: `Gracias por tu sugerencia: "${newUserMsg.text}". Hemos registrado esta petición en nuestro backlog para la versión 2.1.`,
              sender: 'dev',
              timestamp: new Date()
          };
          onUpdate({ ...settings, updateChatHistory: [...newHistory, devMsg] });
      }, 1000);

      onUpdate({ ...settings, updateChatHistory: newHistory });
      setUpdateInput('');
  };

  const textLabels = {
    es: { 
        title: "Ajustes", 
        tabs: { general: "General", updates: "Roadmap", data: "Data & Tokens", pomodoro: "Pomodoro" }, 
        general: "General", api: "Configuración API", appearance: "Apariencia", advanced: "Avanzado" 
    },
    en: { 
        title: "Settings", 
        tabs: { general: "General", updates: "Roadmap", data: "Data & Tokens", pomodoro: "Pomodoro" }, 
        general: "General", api: "API Configuration", appearance: "Appearance", advanced: "Advanced" 
    },
    zh: { 
        title: "设置", 
        tabs: { general: "通用", updates: "路线图", data: "数据与代币", pomodoro: "番茄钟" }, 
        general: "一般", api: "API 配置", appearance: "外观", advanced: "高级" 
    }
  };
  
  const t = textLabels[settings.language];
  const isLight = settings.theme === 'light';
  const bgColor = isLight ? 'bg-white' : 'bg-[#0F172A]';
  const textColor = isLight ? 'text-slate-800' : 'text-white';
  const borderColor = isLight ? 'border-slate-200' : 'border-slate-700';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      
      <div className={`relative ${bgColor} border ${borderColor} w-full max-w-2xl h-[85vh] flex flex-col rounded-2xl shadow-2xl animate-fade-in-up`}>
        {/* Header */}
        <div className={`p-6 border-b ${borderColor} flex justify-between items-center flex-shrink-0`}>
          <h2 className={`text-2xl font-bold font-space flex items-center gap-2 ${textColor}`}>
            <span className="text-cyan-400">⚙️</span> {t.title}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-cyan-500 transition-colors">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Tabs */}
        <div className={`flex border-b ${borderColor} flex-shrink-0 overflow-x-auto scrollbar-hide`}>
            {Object.keys(t.tabs).map((key) => (
                <button 
                    key={key}
                    onClick={() => setActiveTab(key as any)}
                    className={`flex-1 py-3 px-4 min-w-[80px] text-xs md:text-sm font-bold uppercase tracking-wider transition-colors whitespace-nowrap
                        ${activeTab === key ? 'bg-cyan-500/10 text-cyan-500 border-b-2 border-cyan-500' : 'text-slate-500 hover:text-slate-300'}`}
                >
                    {(t.tabs as any)[key]}
                </button>
            ))}
        </div>

        {/* --- TAB: GENERAL --- */}
        {activeTab === 'general' && (
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
            
          {/* 1. Language & Theme Section */}
          <section>
             <h3 className="text-sm font-bold text-cyan-500 uppercase tracking-wider mb-4">{t.general}</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Language Switcher */}
                <div className={`p-4 rounded-xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/50 border-slate-700'}`}>
                    <label className={`block text-sm mb-3 ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>Idioma / Language</label>
                    <div className="flex gap-2">
                        <button 
                            onClick={() => handleChange('language', 'es')} 
                            className={`flex-1 py-2 rounded-lg border transition-all ${settings.language === 'es' ? 'bg-cyan-900/40 border-cyan-500 text-cyan-600 dark:text-white' : 'bg-transparent border-slate-600 text-slate-400'}`}
                        >
                            <span className="text-xl">🇪🇸</span>
                        </button>
                        <button 
                            onClick={() => handleChange('language', 'en')} 
                            className={`flex-1 py-2 rounded-lg border transition-all ${settings.language === 'en' ? 'bg-cyan-900/40 border-cyan-500 text-cyan-600 dark:text-white' : 'bg-transparent border-slate-600 text-slate-400'}`}
                        >
                            <span className="text-xl">🇺🇸</span>
                        </button>
                        <button 
                            onClick={() => handleChange('language', 'zh')} 
                            className={`flex-1 py-2 rounded-lg border transition-all ${settings.language === 'zh' ? 'bg-cyan-900/40 border-cyan-500 text-cyan-600 dark:text-white' : 'bg-transparent border-slate-600 text-slate-400'}`}
                        >
                            <span className="text-xl">🇨🇳</span>
                        </button>
                    </div>
                </div>

                {/* Theme Toggle */}
                <div className={`p-4 rounded-xl border flex items-center justify-between ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/50 border-slate-700'}`}>
                    <div>
                        <label className={`block text-sm font-medium ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>Modo Oscuro</label>
                        <p className="text-xs text-slate-500 mt-1">{settings.theme === 'dark' ? 'Activado' : 'Desactivado'}</p>
                    </div>
                    <button 
                        onClick={() => handleChange('theme', settings.theme === 'dark' ? 'light' : 'dark')}
                        className={`w-14 h-8 rounded-full p-1 transition-colors duration-300 relative ${settings.theme === 'dark' ? 'bg-cyan-600' : 'bg-slate-400'}`}
                    >
                        <div className={`w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-300 ${settings.theme === 'dark' ? 'translate-x-6' : 'translate-x-0'}`}>
                             <span className="absolute inset-0 flex items-center justify-center text-[10px]">
                                 {settings.theme === 'dark' ? '🌙' : '☀️'}
                             </span>
                        </div>
                    </button>
                </div>
             </div>
          </section>

          {/* 2. API Configuration */}
          <section>
            <h3 className="text-sm font-bold text-cyan-500 uppercase tracking-wider mb-4">{t.api}</h3>
            <div className="space-y-4">
                <div className="relative group">
                    <label className={`block text-xs mb-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Google Gemini API Key (Required)</label>
                    <input 
                        type="password" 
                        value={settings.geminiApiKey}
                        onChange={(e) => handleChange('geminiApiKey', e.target.value)}
                        placeholder="AIzaSy..."
                        className={`w-full border rounded-lg px-4 py-3 outline-none transition-all ${isLight ? 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-500' : 'bg-slate-900 border-slate-700 text-white focus:border-cyan-500'}`}
                    />
                </div>
            </div>
          </section>

          {/* 3. The 10 Extra Options */}
          <section>
            <h3 className="text-sm font-bold text-cyan-500 uppercase tracking-wider mb-4">{t.advanced}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* 1. Creativity Slider */}
                <div className={`p-3 rounded-lg border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/30 border-slate-700/50'}`}>
                    <div className="flex justify-between mb-2">
                        <span className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>Creatividad (Temp)</span>
                        <span className="text-xs text-cyan-500">{settings.creativityLevel}</span>
                    </div>
                    <input 
                        type="range" min="0" max="1" step="0.1" 
                        value={settings.creativityLevel}
                        onChange={(e) => handleChange('creativityLevel', parseFloat(e.target.value))}
                        className="w-full accent-cyan-500 h-1 bg-slate-300 rounded-lg appearance-none cursor-pointer"
                    />
                </div>

                {/* Sound Effects */}
                <div className={`p-3 rounded-lg border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/30 border-slate-700/50'} flex justify-between items-center`}>
                    <div className="flex flex-col">
                        <span className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>Efectos Sonido</span>
                        <span className="text-[9px] text-slate-500">Elegant Feedback</span>
                    </div>
                    <button 
                        onClick={() => handleChange('soundEffects', !settings.soundEffects)}
                        className={`w-8 h-4 rounded-full relative transition-colors ${settings.soundEffects ? 'bg-green-500' : 'bg-slate-400'}`}
                    >
                        <div className={`w-3 h-3 bg-white rounded-full absolute top-0.5 left-0.5 transition-transform ${settings.soundEffects ? 'translate-x-4' : 'translate-x-0'}`} />
                    </button>
                </div>
                
                 {/* Blackout Mode Toggle */}
                 <div className={`p-3 rounded-lg border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/30 border-slate-700/50'} flex justify-between items-center col-span-1 md:col-span-2`}>
                    <div className="flex flex-col">
                        <span className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>Modo Ahorro (Pantalla Negra)</span>
                        <span className="text-[9px] text-slate-500">Apaga píxeles OLED en chat (ahorro batería)</span>
                    </div>
                    <button 
                        onClick={() => handleChange('blackoutMode', !settings.blackoutMode)}
                        className={`w-8 h-4 rounded-full relative transition-colors ${settings.blackoutMode ? 'bg-purple-500' : 'bg-slate-400'}`}
                    >
                        <div className={`w-3 h-3 bg-white rounded-full absolute top-0.5 left-0.5 transition-transform ${settings.blackoutMode ? 'translate-x-4' : 'translate-x-0'}`} />
                    </button>
                </div>

                {/* Other toggles... */}
                 <div className={`p-3 rounded-lg border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/30 border-slate-700/50'} flex justify-between items-center`}>
                    <span className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>Ver Hora</span>
                    <button 
                        onClick={() => handleChange('showTimestamps', !settings.showTimestamps)}
                        className={`w-8 h-4 rounded-full relative transition-colors ${settings.showTimestamps ? 'bg-green-500' : 'bg-slate-400'}`}
                    >
                        <div className={`w-3 h-3 bg-white rounded-full absolute top-0.5 left-0.5 transition-transform ${settings.showTimestamps ? 'translate-x-4' : 'translate-x-0'}`} />
                    </button>
                </div>
                
                <div className={`p-3 rounded-lg border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/30 border-slate-700/50'} flex justify-between items-center`}>
                    <span className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>Stream Texto</span>
                    <button 
                        onClick={() => handleChange('streamResponse', !settings.streamResponse)}
                        className={`w-8 h-4 rounded-full relative transition-colors ${settings.streamResponse ? 'bg-green-500' : 'bg-slate-400'}`}
                    >
                        <div className={`w-3 h-3 bg-white rounded-full absolute top-0.5 left-0.5 transition-transform ${settings.streamResponse ? 'translate-x-4' : 'translate-x-0'}`} />
                    </button>
                </div>

            </div>
          </section>
        </div>
        )}

        {/* --- TAB: DATA & TOKENS --- */}
        {activeTab === 'data' && (
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                 {/* Backup Management */}
                 <section className={`p-4 rounded-xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/50 border-slate-700'}`}>
                    <h3 className="text-sm font-bold text-cyan-500 uppercase tracking-wider mb-4">Backup & Restore</h3>
                    <div className="flex gap-4">
                        <button onClick={handleExportData} className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white py-2 px-4 rounded-lg text-sm flex items-center justify-center gap-2 transition-all active:scale-95">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                            Export JSON
                        </button>
                        <label className="flex-1 bg-purple-600 hover:bg-purple-500 text-white py-2 px-4 rounded-lg text-sm flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                            Import JSON
                            <input type="file" accept=".json" onChange={handleImportData} className="hidden" />
                        </label>
                    </div>
                 </section>

                 {/* Charts */}
                 <section>
                    <h3 className="text-sm font-bold text-cyan-500 uppercase tracking-wider mb-4">Token Usage (Last 7 Days)</h3>
                    
                    {dailyData.length > 0 ? (
                        <div className={`h-40 rounded-xl border p-4 flex items-end justify-between gap-2 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/30 border-slate-700'}`}>
                            {dailyData.map(([date, tokens]) => (
                                <div key={date} className="flex flex-col items-center flex-1 gap-1 group relative">
                                    <div className="text-[10px] opacity-0 group-hover:opacity-100 absolute -top-6 bg-black text-white px-2 py-1 rounded transition-opacity whitespace-nowrap z-10">
                                        {tokens} tokens
                                    </div>
                                    <div 
                                        className="w-full bg-cyan-500/80 hover:bg-cyan-400 rounded-t-md transition-all duration-500"
                                        style={{ height: `${Math.max((tokens / maxTokens) * 100, 5)}%` }}
                                    ></div>
                                    <div className="text-[9px] opacity-60 rotate-0 truncate w-full text-center">{date.slice(5)}</div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 text-center text-slate-500 border rounded-xl border-dashed">No usage data yet.</div>
                    )}
                 </section>

                 {/* Token Breakdown stats */}
                 <div className="grid grid-cols-2 gap-4">
                     <div className={`p-4 rounded-xl border text-center ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/50 border-slate-700'}`}>
                        <div className="text-xs uppercase text-slate-500 mb-1">Total (30 Days)</div>
                        <div className="text-2xl font-bold text-cyan-500">
                            {settings.tokenUsageHistory?.reduce((acc, curr) => acc + curr.totalTokens, 0).toLocaleString()}
                        </div>
                        <div className="text-[10px] text-slate-400">Tokens</div>
                     </div>
                     <div className={`p-4 rounded-xl border text-center ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/50 border-slate-700'}`}>
                        <div className="text-xs uppercase text-slate-500 mb-1">Efficiency</div>
                        <div className="text-2xl font-bold text-purple-500">
                            {settings.tokenUsageHistory?.length > 0 ? (
                                Math.round(settings.tokenUsageHistory.reduce((acc, curr) => acc + curr.responseTokens, 0) / settings.tokenUsageHistory.reduce((acc, curr) => acc + curr.totalTokens, 0) * 100)
                            ) : 0}%
                        </div>
                        <div className="text-[10px] text-slate-400">Output Ratio</div>
                     </div>
                 </div>
            </div>
        )}

        {/* --- TAB: POMODORO --- */}
        {activeTab === 'pomodoro' && (
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                
                {/* Timer Display */}
                <div className="flex flex-col items-center justify-center py-6">
                    <div className={`text-6xl font-black font-mono tracking-widest mb-4 ${
                        pomoType === 'work' ? (isLight ? 'text-slate-800' : 'text-white') : 'text-green-500'
                    }`}>
                        {formatTime(pomoTimeLeft)}
                    </div>
                    
                    {/* Controls */}
                    <div className="flex gap-4 mb-8">
                         <button 
                            onClick={toggleTimer}
                            className={`w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all active:scale-95 ${pomoIsActive 
                                ? 'bg-red-500 hover:bg-red-600 text-white' 
                                : 'bg-cyan-500 hover:bg-cyan-600 text-white'}`}
                         >
                            {pomoIsActive ? (
                                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                            ) : (
                                <svg className="w-8 h-8 ml-1" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                            )}
                         </button>
                         <button 
                            onClick={resetTimer}
                            className={`w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all active:scale-95 ${isLight ? 'bg-slate-200 text-slate-600 hover:bg-slate-300' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                         >
                            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                         </button>
                    </div>

                    {/* Mode Switcher */}
                    <div className={`flex rounded-lg p-1 ${isLight ? 'bg-slate-200' : 'bg-slate-800'}`}>
                        <button 
                            onClick={() => switchPomoMode('work')}
                            className={`px-6 py-2 rounded-md text-sm font-bold transition-all ${pomoType === 'work' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            Work
                        </button>
                        <button 
                            onClick={() => switchPomoMode('break')}
                            className={`px-6 py-2 rounded-md text-sm font-bold transition-all ${pomoType === 'break' ? 'bg-green-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            Break
                        </button>
                    </div>
                </div>

                {/* Settings Input */}
                <div className="grid grid-cols-2 gap-4">
                     <div className="group">
                        <label className="block text-xs uppercase text-slate-500 mb-1">Work (min)</label>
                        <input 
                            type="number" 
                            value={settings.pomodoroSettings?.workTime || 25}
                            onChange={(e) => handleChange('pomodoroSettings', { ...settings.pomodoroSettings, workTime: parseInt(e.target.value) || 25 })}
                            className={`w-full p-2 rounded-lg border text-center font-mono ${isLight ? 'bg-white border-slate-300' : 'bg-slate-900 border-slate-700'}`}
                        />
                     </div>
                     <div className="group">
                        <label className="block text-xs uppercase text-slate-500 mb-1">Break (min)</label>
                        <input 
                            type="number" 
                            value={settings.pomodoroSettings?.breakTime || 5}
                            onChange={(e) => handleChange('pomodoroSettings', { ...settings.pomodoroSettings, breakTime: parseInt(e.target.value) || 5 })}
                            className={`w-full p-2 rounded-lg border text-center font-mono ${isLight ? 'bg-white border-slate-300' : 'bg-slate-900 border-slate-700'}`}
                        />
                     </div>
                </div>

                {/* History List */}
                <div>
                     <h3 className="text-sm font-bold text-cyan-500 uppercase tracking-wider mb-2">History (Last 30)</h3>
                     <div className={`max-h-32 overflow-y-auto rounded-lg border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/30 border-slate-700'}`}>
                         {settings.pomodoroHistory?.length > 0 ? (
                             settings.pomodoroHistory.map((session) => (
                                 <div key={session.id} className="flex justify-between items-center p-2 text-xs border-b border-slate-700/10 last:border-0">
                                     <span className="opacity-60">{new Date(session.startTime).toLocaleDateString()} {new Date(session.startTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                                     <span className={`font-bold ${session.type === 'work' ? 'text-cyan-500' : 'text-green-500'}`}>
                                         {session.type.toUpperCase()} ({session.durationMinutes}m)
                                     </span>
                                 </div>
                             ))
                         ) : (
                             <div className="p-4 text-center text-xs opacity-50">No completed sessions yet.</div>
                         )}
                     </div>
                </div>

            </div>
        )}

        {/* --- TAB: UPDATES (EXISTING) --- */}
        {activeTab === 'updates' && (
            <div className="flex-1 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {(!settings.updateChatHistory || settings.updateChatHistory.length === 0) && (
                        <div className={`text-center p-8 ${isLight ? 'text-slate-400' : 'text-slate-600'}`}>
                            <p>👋 Hola! Soy el canal directo con los desarrolladores.</p>
                            <p className="text-xs mt-2">Pide nuevas funciones, reporta bugs o solicita nuevos agentes aquí.</p>
                        </div>
                    )}
                    
                    {settings.updateChatHistory?.map((msg) => (
                        <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[80%] p-3 rounded-xl text-sm ${
                                msg.sender === 'user' 
                                ? 'bg-cyan-600 text-white rounded-br-none' 
                                : isLight ? 'bg-slate-200 text-slate-800 rounded-bl-none' : 'bg-slate-700 text-slate-200 rounded-bl-none'
                            }`}>
                                {msg.text}
                            </div>
                        </div>
                    ))}
                    <div ref={chatEndRef} />
                </div>
                
                <div className={`p-4 border-t ${borderColor} ${isLight ? 'bg-slate-50' : 'bg-slate-900/50'}`}>
                    <div className="flex gap-2">
                        <input 
                            type="text"
                            value={updateInput}
                            onChange={(e) => setUpdateInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSendUpdateMessage()}
                            placeholder="Escribe tu sugerencia..."
                            className={`flex-1 border rounded-lg px-4 py-2 text-sm outline-none focus:ring-1 focus:ring-cyan-500 ${isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-slate-950 border-slate-700 text-white'}`}
                        />
                        <button 
                            onClick={handleSendUpdateMessage}
                            className="bg-cyan-600 hover:bg-cyan-500 text-white p-2 rounded-lg"
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                        </button>
                    </div>
                </div>
            </div>
        )}

      </div>
    </div>
  );
};

export default SettingsModal;
