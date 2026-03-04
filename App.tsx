import React, { useState, useRef, useEffect } from 'react';
import { Agent, CategoryGroup, Message, AppSettings, Language, UpdateMessage, TokenUsageRecord } from './types';
import { AGENTS_DB, CATEGORIES, CATEGORY_TRANSLATIONS, CLICK_SOUND_B64 } from './constants';
import { startChatSession, sendMessageToAgent } from './services/geminiService';
import ChatBubble from './components/ChatBubble';
import NeuralBackground from './components/NeuralBackground';
import SettingsModal from './components/SettingsModal';
import QuickAccessNav from './components/QuickAccessNav';
import ScrollToTop from './components/ScrollToTop';

// Initial Settings - Changed default to English
const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey: '',
  thirdPartyApiKey: '',
  theme: 'dark',
  language: 'en', // DEFAULT: ENGLISH
  creativityLevel: 0.7,
  thinkingBudget: 0,
  diagramTheme: 'default',
  fontSize: 'medium',
  hapticFeedback: true,
  soundEffects: true,
  autoScroll: true,
  exportFormat: 'md',
  showTimestamps: true,
  streamResponse: true,
  blackoutMode: false,
  updateChatHistory: [],
  tokenUsageHistory: [],
  pomodoroSettings: { workTime: 25, breakTime: 5 },
  pomodoroHistory: []
};

// Translation Dictionary for Static UI
const TRANSLATIONS = {
  es: {
    subtitle: "Consultoría Inteligente v2.0",
    title_1: "CONSULTOR",
    title_2: "INVERSO AI",
    desc: "No busques respuestas rápidas. Busca las preguntas correctas.",
    desc_sub: "55 Agentes Expertos listos para entrevistarte.",
    search_placeholder: "Escribe tu respuesta detallada aquí...",
    connecting: "Conectando con el experto...",
    loading_modules: "Cargando módulos...",
    secure_session: "Sesión Segura Iniciada",
    back: "Volver",
    status: "Estado: Conectado",
    settings: "Ajustes",
    questions: "Preguntas"
  },
  en: {
    subtitle: "Intelligent Consulting v2.0",
    title_1: "REVERSE",
    title_2: "CONSULTANT AI",
    desc: "Don't seek quick answers. Seek the right questions.",
    desc_sub: "55 Expert Agents ready to interview you.",
    search_placeholder: "Type your detailed answer here...",
    connecting: "Connecting with expert...",
    loading_modules: "Loading modules...",
    secure_session: "Secure Session Started",
    back: "Back",
    status: "Status: Connected",
    settings: "Settings",
    questions: "Questions"
  },
  zh: {
    subtitle: "智能咨询 v2.0",
    title_1: "反向",
    title_2: "顾问 AI",
    desc: "不要寻求快速的答案。寻找正确的问题。",
    desc_sub: "55 位专家代理准备面试您。",
    search_placeholder: "在这里输入您的详细答案...",
    connecting: "正在连接专家...",
    loading_modules: "正在加载模块...",
    secure_session: "安全会话已启动",
    back: "返回",
    status: "状态：已连接",
    settings: "设置",
    questions: "问题"
  }
};

const App: React.FC = () => {
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Blackout State
  const [isBlackoutActive, setIsBlackoutActive] = useState(false);

  // Settings State
  const [settings, setSettings] = useState<AppSettings>(() => {
      const saved = localStorage.getItem('appSettings');
      let parsed = saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
      // Merge with default to ensure new fields (pomodoro, tokens) exist if loading old version
      return { ...DEFAULT_SETTINGS, ...parsed };
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Save settings on change
  const handleUpdateSettings = (newSettings: AppSettings) => {
      setSettings(newSettings);
      localStorage.setItem('appSettings', JSON.stringify(newSettings));
  };

  // 30-Day Pruning Logic for History (Runs on Mount)
  useEffect(() => {
    const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
    
    const prunedTokens = settings.tokenUsageHistory.filter(r => r.timestamp > thirtyDaysAgo);
    const prunedPomodoro = settings.pomodoroHistory.filter(r => new Date(r.startTime).getTime() > thirtyDaysAgo);

    if (prunedTokens.length !== settings.tokenUsageHistory.length || prunedPomodoro.length !== settings.pomodoroHistory.length) {
        handleUpdateSettings({
            ...settings,
            tokenUsageHistory: prunedTokens,
            pomodoroHistory: prunedPomodoro
        });
    }
  }, []);

  // Sound Effect Helper
  const playClickSound = () => {
      if (settings.soundEffects) {
          const audio = new Audio(CLICK_SOUND_B64);
          audio.volume = 0.3;
          audio.play().catch(e => console.log("Audio prevent default", e));
      }
      if (settings.hapticFeedback && navigator.vibrate) {
          navigator.vibrate(5);
      }
  };

  // Get current translation
  const t = TRANSLATIONS[settings.language];

  // Helper for Category Translation
  const getCategoryName = (catName: string) => {
      return CATEGORY_TRANSLATIONS[catName]?.[settings.language] || catName;
  };

  // Auto scroll
  const scrollToBottom = () => {
    if (settings.autoScroll) {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Activate Blackout if in chat and settings enabled
  useEffect(() => {
     if (selectedAgent && settings.blackoutMode) {
         // Optionally trigger automatic blackout after timeout? 
         // For now, we render the toggle/overlay button inside the chat view
     } else {
         setIsBlackoutActive(false);
     }
  }, [selectedAgent, settings.blackoutMode]);


  // Start Session
  const handleAgentSelect = async (agent: Agent) => {
    if (!settings.geminiApiKey && !process.env.API_KEY) {
        setIsSettingsOpen(true);
        alert(settings.language === 'zh' ? "请输入 API Key" : settings.language === 'en' ? "Please enter your Gemini API Key in Settings" : "Por favor ingresa tu Gemini API Key en Ajustes");
        return;
    }
    
    setSelectedAgent(agent);
    setMessages([]);
    setIsInitializing(true);
    
    try {
      await startChatSession(agent, settings);
      
      const initialGreetingResponse = await sendMessageToAgent("SYSTEM_START_SESSION");
      
      setMessages([{
        role: 'model',
        content: initialGreetingResponse.text,
        timestamp: new Date()
      }]);
      
      // Track initial tokens
      if (initialGreetingResponse.usage) {
          const record: TokenUsageRecord = {
              date: new Date().toISOString().split('T')[0],
              timestamp: Date.now(),
              promptTokens: initialGreetingResponse.usage.promptTokens,
              responseTokens: initialGreetingResponse.usage.responseTokens,
              totalTokens: initialGreetingResponse.usage.promptTokens + initialGreetingResponse.usage.responseTokens
          };
          handleUpdateSettings({
              ...settings,
              tokenUsageHistory: [...settings.tokenUsageHistory, record]
          });
      }

    } catch (e) {
      console.error(e);
      alert("Error initiating session.");
      setSelectedAgent(null);
    } finally {
      setIsInitializing(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputText.trim() || isLoading) return;
    
    playClickSound();

    const userMsg: Message = {
      role: 'user',
      content: inputText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    try {
      const response = await sendMessageToAgent(userMsg.content);
      
      const botMsg: Message = {
        role: 'model',
        content: response.text,
        timestamp: new Date(),
        hasMermaid: response.text.includes('```mermaid')
      };
      
      setMessages(prev => [...prev, botMsg]);

      // Track usage
      if (response.usage) {
          const record: TokenUsageRecord = {
              date: new Date().toISOString().split('T')[0],
              timestamp: Date.now(),
              promptTokens: response.usage.promptTokens,
              responseTokens: response.usage.responseTokens,
              totalTokens: response.usage.promptTokens + response.usage.responseTokens
          };
          // Update setting state with new history
          // Note: using function update form of setSettings inside handleUpdateSettings is safer but for now direct is ok as single thread
          const newHistory = [...settings.tokenUsageHistory, record];
          handleUpdateSettings({
              ...settings,
              tokenUsageHistory: newHistory
          });
      }

    } catch (e) {
        console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToHome = () => {
    playClickSound();
    setSelectedAgent(null);
    setMessages([]);
    setIsBlackoutActive(false);
  };

  const handleHeaderLanguageChange = (lang: Language) => {
      playClickSound();
      handleUpdateSettings({...settings, language: lang});
  };
  
  const handleHeaderThemeChange = () => {
      playClickSound();
      handleUpdateSettings({...settings, theme: settings.theme === 'dark' ? 'light' : 'dark'});
  };

  // Theme Wrapper Class
  const themeClass = settings.theme === 'light' ? 'bg-slate-100 text-slate-800' : 'bg-[#0B1121] text-white';
  const headerClass = settings.theme === 'light' ? 'bg-white/80 border-slate-200 shadow-sm' : 'bg-slate-900/80 border-slate-800 shadow-2xl';

  return (
    <div className={`flex flex-col h-screen ${themeClass} font-sans selection:bg-cyan-500/30 transition-colors duration-500`}>
      {/* Background decoration (Dark only) */}
      {settings.theme === 'dark' && <NeuralBackground />}
      
      {/* Blackout Overlay */}
      {isBlackoutActive && (
          <div 
            onClick={() => setIsBlackoutActive(false)}
            className="fixed inset-0 z-[100] bg-black cursor-pointer flex items-center justify-center text-slate-600 animate-fade-in"
          >
              <div className="text-center">
                  <span className="block text-4xl mb-4">🌑</span>
                  <p className="text-sm">Tap to wake screen</p>
                  <p className="text-xs opacity-50 mt-2">Audio/Chat running in background</p>
              </div>
          </div>
      )}

      {/* FIXED HAMBURGER MENU (Top Left) */}
      <div className="fixed top-4 left-4 z-50 flex items-center gap-2">
            <button 
                onClick={() => { playClickSound(); setIsSettingsOpen(true); }}
                className={`p-3 backdrop-blur border rounded-full transition-all shadow-lg group ${settings.theme === 'light' ? 'bg-white/80 border-slate-300 text-slate-700 hover:bg-slate-100' : 'bg-slate-900/80 border-slate-700 text-white hover:bg-cyan-900/40 hover:border-cyan-500'}`}
                title={t.settings}
            >
               <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
               </svg>
            </button>
      </div>

      <SettingsModal 
            isOpen={isSettingsOpen} 
            onClose={() => setIsSettingsOpen(false)} 
            settings={settings} 
            onUpdate={handleUpdateSettings} 
      />
      
      <ScrollToTop />

      {/* RENDER: HOME SCREEN HEADER or CHAT HEADER */}
      {/* If Chat Active: Simple Header */}
      {selectedAgent ? (
        <>
            <header className={`relative z-20 backdrop-blur-md border-b p-4 flex items-center justify-between ${headerClass}`}>
                <div className="flex items-center gap-4 pl-16"> {/* Added padding-left to clear Hamburger */}
                <button 
                    onClick={handleBackToHome}
                    className={`group p-2 rounded-xl transition-all border border-transparent ${settings.theme === 'light' ? 'hover:bg-slate-200 text-slate-600' : 'hover:bg-slate-800 hover:border-slate-700 text-slate-400 hover:text-white'}`}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                    </svg>
                </button>
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <span className="text-3xl drop-shadow-lg">{selectedAgent.avatar_icon}</span>
                    </div>
                    <div>
                    <h1 className={`font-bold text-lg leading-tight tracking-tight ${settings.theme === 'light' ? 'text-slate-900' : 'text-white'}`}>{selectedAgent.name}</h1>
                    </div>
                </div>
                </div>
                <div className="flex items-center gap-3">
                    {/* Blackout Toggle Button (Visible if setting enabled) */}
                    {settings.blackoutMode && (
                         <button 
                            onClick={() => { playClickSound(); setIsBlackoutActive(true); }}
                            className="p-2 rounded-full hover:bg-slate-700/20 text-slate-500"
                            title="Screen Blackout (Battery Saver)"
                        >
                            🌑
                        </button>
                    )}

                    <div className="hidden md:flex flex-col items-end">
                        <span className="text-[10px] uppercase tracking-wider text-slate-500 font-mono mb-1">Visual</span>
                        <span className="text-xs text-cyan-500 bg-cyan-950/10 px-2 py-1 rounded border border-cyan-900/20 font-mono">
                            {selectedAgent.mermaid_template_type}
                        </span>
                    </div>
                </div>
            </header>

             {/* Messages Area */}
            <div className="flex-1 relative z-10 overflow-y-auto p-4 md:p-6 scroll-smooth">
                <div className="max-w-4xl mx-auto">
                {isInitializing ? (
                    <div className={`flex flex-col items-center justify-center h-[60vh] ${settings.theme === 'light' ? 'text-slate-400' : 'text-slate-500'}`}>
                        <div className="relative mb-6">
                            <div className="text-6xl animate-bounce">{selectedAgent.avatar_icon}</div>
                        </div>
                        <h3 className={`text-xl font-medium mb-2 ${settings.theme === 'light' ? 'text-slate-700' : 'text-white'}`}>{t.connecting}</h3>
                        <p className="text-sm text-slate-400 animate-pulse">{t.loading_modules}</p>
                    </div>
                ) : (
                    <>
                        <div className="flex justify-center mb-8">
                            <div className={`backdrop-blur border px-4 py-1.5 rounded-full text-[10px] font-mono uppercase tracking-widest ${settings.theme === 'light' ? 'bg-slate-200 border-slate-300 text-slate-600' : 'bg-slate-900/60 border-slate-800 text-slate-500'}`}>
                                {t.secure_session}
                            </div>
                        </div>
                        
                        <div className={`space-y-6 text-${settings.fontSize === 'small' ? 'sm' : settings.fontSize === 'large' ? 'lg' : 'base'}`}>
                            {messages.map((msg, idx) => (
                                <ChatBubble key={idx} message={msg} />
                            ))}
                            
                            {isLoading && (
                                <div className="flex justify-start animate-fade-in">
                                    <div className={`backdrop-blur-sm border p-4 rounded-2xl rounded-bl-none shadow-lg ${settings.theme === 'light' ? 'bg-white border-slate-200' : 'bg-slate-800/80 border-slate-700'}`}>
                                        <div className="flex gap-1.5">
                                            <span className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                                            <span className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                                            <span className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div ref={messagesEndRef} className="h-4" />
                    </>
                )}
                </div>
            </div>

            {/* Input Area */}
            <div className={`relative z-20 backdrop-blur-xl border-t p-4 md:p-6 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.1)] ${settings.theme === 'light' ? 'bg-white/90 border-slate-200' : 'bg-slate-900/90 border-slate-800'}`}>
                <div className="max-w-4xl mx-auto">
                    <div className="flex gap-3 relative">
                    <div className="relative flex-1 group">
                        <input
                            type="text"
                            className={`relative w-full border rounded-xl px-5 py-4 focus:outline-none focus:ring-1 transition-all shadow-inner
                                ${settings.theme === 'light' 
                                    ? 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-500 focus:ring-cyan-500/50 placeholder-slate-400' 
                                    : 'bg-slate-950 border-slate-700 text-white focus:border-cyan-500 focus:ring-cyan-500/50 placeholder-slate-600'
                                }`}
                            placeholder={t.search_placeholder}
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                            disabled={isLoading || isInitializing}
                        />
                    </div>
                    <button
                        onClick={handleSendMessage}
                        disabled={isLoading || isInitializing || !inputText.trim()}
                        className="bg-gradient-to-br from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-500 text-white rounded-xl px-6 py-3 font-bold shadow-lg shadow-cyan-900/20 transition-all transform active:scale-95 flex items-center justify-center min-w-[60px]"
                    >
                        {isLoading ? (
                            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                        ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                            <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                            </svg>
                        )}
                    </button>
                    </div>
                    <div className="text-center mt-3 flex justify-between items-center text-[10px] text-slate-500 font-mono uppercase tracking-wider">
                        <span>{t.status}</span>
                        <span>v2.0</span>
                    </div>
                </div>
            </div>
        </>
      ) : (
        /* HOME SCREEN */
        <div className="relative z-10 p-4 md:p-8 pt-16">
            {/* Direct Language / Theme Toggles for Accessibility in Header */}
            <div className="fixed top-4 right-4 z-50 flex items-center gap-2">
                <button 
                    onClick={() => handleHeaderLanguageChange('en')} 
                    className={`text-lg p-2 rounded-full border transition-all ${settings.language === 'en' ? 'bg-cyan-600 border-cyan-400 scale-110 shadow-lg' : 'bg-slate-800/50 border-slate-600 grayscale opacity-70 hover:grayscale-0 hover:opacity-100'}`}
                    title="English"
                >
                    🇺🇸
                </button>
                <button 
                    onClick={() => handleHeaderLanguageChange('es')} 
                    className={`text-lg p-2 rounded-full border transition-all ${settings.language === 'es' ? 'bg-cyan-600 border-cyan-400 scale-110 shadow-lg' : 'bg-slate-800/50 border-slate-600 grayscale opacity-70 hover:grayscale-0 hover:opacity-100'}`}
                    title="Español"
                >
                    🇪🇸
                </button>
                <button 
                    onClick={() => handleHeaderLanguageChange('zh')} 
                    className={`text-lg p-2 rounded-full border transition-all ${settings.language === 'zh' ? 'bg-cyan-600 border-cyan-400 scale-110 shadow-lg' : 'bg-slate-800/50 border-slate-600 grayscale opacity-70 hover:grayscale-0 hover:opacity-100'}`}
                    title="中文"
                >
                    🇨🇳
                </button>
                <div className="w-px h-6 bg-slate-600 mx-1"></div>
                 <button 
                        onClick={handleHeaderThemeChange}
                        className={`text-lg p-2 rounded-full border transition-all ${settings.theme === 'dark' ? 'bg-slate-800 border-slate-600 text-yellow-400' : 'bg-white border-slate-300 text-orange-500'}`}
                    >
                        {settings.theme === 'dark' ? '🌙' : '☀️'}
                </button>
            </div>

            <header className="mb-8 text-center animate-fade-in-down mt-8">
            <div className="inline-block mb-3 px-3 py-1 rounded-full bg-cyan-900/30 border border-cyan-500/30 text-cyan-400 text-xs font-mono uppercase tracking-widest">
                {t.subtitle}
            </div>
            <h1 className={`text-4xl md:text-6xl font-black mb-4 tracking-tight ${settings.theme === 'light' ? 'text-slate-800' : 'text-white'}`}>
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-cyan-600 to-blue-600">
                {t.title_1}
                </span>
                <span className={`ml-2 ${settings.theme === 'light' ? 'text-slate-700' : 'bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-slate-400'}`}>
                {t.title_2}
                </span>
            </h1>
            
            {/* Quick Access Navigation */}
            <div className="max-w-6xl mx-auto mt-8 mb-4">
                    <QuickAccessNav 
                    categories={CATEGORIES} 
                    onAgentSelect={handleAgentSelect}
                    settings={settings}
                    playClickSound={playClickSound}
                    />
            </div>

            <p className={`text-sm md:text-lg max-w-2xl mx-auto font-light leading-relaxed mt-8 ${settings.theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
                {t.desc}
                <br/>
                <strong className={settings.theme === 'light' ? 'text-slate-900' : 'text-slate-200'}>
                    {t.desc_sub}
                </strong>
            </p>
            </header>

            <div className="max-w-7xl mx-auto space-y-12 pb-12">
            {CATEGORIES.map((cat: CategoryGroup, index) => (
                <div id={`category-${cat.id}`} key={cat.id} className="animate-fade-in-up scroll-mt-20" style={{ animationDelay: `${index * 100}ms` }}>
                <div className="flex items-center gap-4 mb-6">
                    <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 font-bold text-cyan-400 shadow-lg shadow-cyan-900/10">
                        {cat.id}
                    </span>
                    <h2 className={`text-2xl font-bold tracking-tight ${settings.theme === 'light' ? 'text-slate-800' : 'text-slate-200'}`}>
                    {getCategoryName(cat.name)}
                    </h2>
                    <div className="h-px bg-gradient-to-r from-slate-700 to-transparent flex-1"></div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {cat.agents.map((agent) => (
                    <button
                        key={agent.id}
                        onClick={() => handleAgentSelect(agent)}
                        className={`group relative backdrop-blur-md border transition-all duration-300 p-5 rounded-2xl text-left overflow-hidden hover:shadow-xl hover:-translate-y-1
                        ${settings.theme === 'light' 
                            ? 'bg-white/60 border-slate-200 hover:border-cyan-500 hover:shadow-cyan-500/10' 
                            : 'bg-slate-900/40 hover:bg-slate-800/60 border-slate-800 hover:border-cyan-500/50 hover:shadow-cyan-900/20'
                        }`}
                    >
                        <div className="relative z-10">
                        <div className="flex justify-between items-start mb-3">
                            <div className={`text-3xl p-2.5 rounded-xl border transition-colors ${settings.theme === 'light' ? 'bg-slate-100 border-slate-200' : 'bg-slate-950/50 border-slate-800 group-hover:border-slate-700'}`}>
                            {agent.avatar_icon}
                            </div>
                            <span className={`text-[10px] font-mono px-2 py-1 rounded border ${settings.theme === 'light' ? 'bg-slate-100 text-slate-500' : 'bg-slate-950/50 text-slate-500 border-slate-800'}`}>
                            #{agent.id}
                            </span>
                        </div>
                        
                        <h3 className={`font-bold text-base transition-colors mb-2 leading-tight ${settings.theme === 'light' ? 'text-slate-800 group-hover:text-cyan-600' : 'text-slate-200 group-hover:text-cyan-400'}`}>
                            {agent.name}
                        </h3>
                        <p className={`text-xs leading-relaxed line-clamp-2 h-8 ${settings.theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>
                            {agent.description}
                        </p>
                        
                        <div className="mt-4 pt-3 border-t border-slate-700/20 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                            <div className="flex items-center gap-1">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>
                            {agent.max_questions > 0 ? `${agent.max_questions} ${t.questions}` : '∞'}
                            </div>
                            <span className={`${settings.theme === 'light' ? 'bg-slate-200 text-slate-600' : 'bg-slate-800/50 text-cyan-200/50 group-hover:text-cyan-200'} px-1.5 py-0.5 rounded`}>
                                {agent.mermaid_template_type}
                            </span>
                        </div>
                        </div>
                    </button>
                    ))}
                </div>
                </div>
            ))}
            </div>
        </div>
      )}
    </div>
  );
};

export default App;
