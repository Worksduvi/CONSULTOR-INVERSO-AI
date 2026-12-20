import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  Search,
  Lock,
  ShieldAlert,
  Mic,
  MicOff,
  Send,
  Paperclip,
  X,
  FileDown,
  FileText,
  ArrowLeft,
  Volume2,
  VolumeX,
  Moon,
  LogOut,
  Plus,
  Loader2,
  Trash2,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Agent,
  AppSettings,
  AttachedDocument,
  ConsultationSession,
  ExecutiveReportData,
  Language,
  Message,
  SubscriptionTier,
  TokenUsageRecord,
  UserProfile,
} from './types';
import {
  AGENTS_DB,
  CATEGORIES,
  CATEGORY_TRANSLATIONS,
  CLICK_SOUND_B64,
  FREE_MONTHLY_SESSION_LIMIT,
  getAgentDisclaimerType,
  isAgentFreeTier,
} from './constants';
import {
  sendConsultingMessage,
  synthesizeExecutiveReport,
} from './services/geminiService';
import { saveToIndexedDB, loadFromIndexedDB } from './services/dbService';
import { auth, googleProvider } from './services/firebase';
import {
  adminSetSubscriptionTier,
  appendCloudMessage,
  createCloudSession,
  deleteCloudSession,
  deleteCustomAgent,
  ensureUserProfile,
  extractFirstMermaid,
  listCloudSessions,
  listCustomAgents,
  loadSessionMessages,
  saveCustomAgent,
  updateUserPreferences,
} from './services/cloudService';
import { downloadSessionMarkdown } from './services/exportService';
import { useVoiceConsultation } from './hooks/useVoiceConsultation';
import ChatBubble from './components/ChatBubble';
import NeuralBackground from './components/NeuralBackground';
import SettingsModal from './components/SettingsModal';
import PricingModal from './components/PricingModal';
import DisclaimerModal from './components/DisclaimerModal';
import ReportContentModal from './components/ReportContentModal';
import ExecutiveReportModal from './components/ExecutiveReportModal';
import CustomAgentModal from './components/CustomAgentModal';
import HistoryDrawer from './components/HistoryDrawer';
import PWAInstallButton from './components/PWAInstallButton';
import OfflineIndicator from './components/OfflineIndicator';

const CURRENT_MONTH = () => new Date().toISOString().slice(0, 7);
const ADMIN_EMAIL = 'worksduvi@gmail.com';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  language: 'es',
  creativityLevel: 0.7,
  diagramTheme: 'default',
  fontSize: 'medium',
  hapticFeedback: true,
  soundEffects: true,
  autoScroll: true,
  autoSpeak: false,
  exportFormat: 'pdf',
  showTimestamps: true,
  blackoutMode: false,
  whiteLabelBrand: '',
  updateChatHistory: [],
  tokenUsageHistory: [],
  pomodoroSettings: { workTime: 25, breakTime: 5 },
  pomodoroHistory: [],
  localMonthlySessionsUsed: 0,
  localLastSessionMonth: CURRENT_MONTH(),
};

const THEME_SHELL: Record<AppSettings['theme'], string> = {
  dark: 'bg-[#0B1121] text-slate-100',
  light: 'bg-slate-50 text-slate-900',
  clasico: 'bg-slate-900 text-slate-100',
  pastel: 'bg-[#1a2130] text-rose-50',
  midnight: 'bg-[#060814] text-cyan-50',
  cyberpunk: 'bg-black text-yellow-200',
  emerald: 'bg-[#03140e] text-emerald-50',
  sunset: 'bg-[#12041c] text-amber-50',
};

const UI_COPY = {
  es: {
    brand: 'Consultor Inverso',
    navAgents: 'Agentes',
    navHistory: 'Historial',
    navPricing: 'Planes',
    navLegal: 'Legal',
    signIn: 'Iniciar sesión',
    heroTitle: 'Deja de buscar respuestas rápidas. Exige las preguntas correctas.',
    heroDesc:
      '55 consultores especializados te entrevistan paso a paso, analizan tus documentos y entregan informes ejecutivos en PDF con diagramas Mermaid.',
    searchPlaceholder: 'Buscar entre 55 consultores por especialidad, tema o diagrama...',
    all: 'Todos',
    freeOnly: 'Gratuitos',
    generalChat: 'Chat General',
    voiceMode: 'Modo Conversacional',
    newCustomAgent: 'Crear agente',
    questions: 'preguntas',
    freeChat: 'Libre',
    attachDoc: 'Adjuntar documento',
    generateReport: 'Informe PDF',
    generatingReport: 'Sintetizando...',
    composerPlaceholder: 'Escribe tu respuesta detallada o usa el micrófono...',
    connecting: 'Preparando sesión consultiva...',
    freeQuotaLabel: 'Sesiones gratuitas este mes',
    customAgentsTitle: 'Tus agentes personalizados',
    emptySearch: 'No hay agentes que coincidan con tu búsqueda.',
    clearFilters: 'Limpiar filtros',
    requiresDisclaimer: 'Aviso legal',
    proTier: 'Pro',
    docPlanNotice: 'La carga de documentos (PDF/TXT/CSV/MD) está incluida en el plan Business / Team.',
    customPlanNotice: 'El creador de agentes a medida forma parte del plan Business / Team.',
  },
  en: {
    brand: 'Reverse Consultant',
    navAgents: 'Agents',
    navHistory: 'History',
    navPricing: 'Plans',
    navLegal: 'Legal',
    signIn: 'Sign in',
    heroTitle: 'Stop chasing quick answers. Start facing the right questions.',
    heroDesc:
      '55 specialist consultants interview you step by step, inspect your uploaded documents, and deliver executive PDF reports with Mermaid diagrams.',
    searchPlaceholder: 'Search 55 consultants by specialty, topic, or diagram...',
    all: 'All',
    freeOnly: 'Free',
    generalChat: 'General Chat',
    voiceMode: 'Voice Chat',
    newCustomAgent: 'Create agent',
    questions: 'questions',
    freeChat: 'Open',
    attachDoc: 'Attach document',
    generateReport: 'PDF Report',
    generatingReport: 'Synthesizing...',
    composerPlaceholder: 'Type your detailed answer or use the microphone...',
    connecting: 'Preparing consulting session...',
    freeQuotaLabel: 'Free sessions this month',
    customAgentsTitle: 'Your custom agents',
    emptySearch: 'No consultants match your search.',
    clearFilters: 'Clear filters',
    requiresDisclaimer: 'Disclaimer',
    proTier: 'Pro',
    docPlanNotice: 'Document uploads (PDF/TXT/CSV/MD) are included in the Business / Team plan.',
    customPlanNotice: 'Custom agent builder is part of the Business / Team plan.',
  },
  zh: {
    brand: '反向顾问',
    navAgents: '专家',
    navHistory: '历史',
    navPricing: '套餐',
    navLegal: '合规',
    signIn: '登录',
    heroTitle: '不要急于获取浅层答案，先直面真正的关键问题。',
    heroDesc: '55 位行业专家逐步访谈、审阅上传文档，并生成带 Mermaid 图表的企业级 PDF 诊断报告。',
    searchPlaceholder: '搜索 55 位顾问...',
    all: '全部',
    freeOnly: '免费',
    generalChat: '自由对话',
    voiceMode: '语音对话',
    newCustomAgent: '创建专家',
    questions: '题',
    freeChat: '自由',
    attachDoc: '上传文档',
    generateReport: 'PDF 报告',
    generatingReport: '生成中...',
    composerPlaceholder: '输入详细回答或点击麦克风...',
    connecting: '正在连接专家...',
    freeQuotaLabel: '本月免费会话',
    customAgentsTitle: '我的自定义专家',
    emptySearch: '未找到匹配的专家。',
    clearFilters: '清除筛选',
    requiresDisclaimer: '免责声明',
    proTier: '专业版',
    docPlanNotice: '上传文档（PDF/TXT/CSV/MD）属于商业团队版功能。',
    customPlanNotice: '自定义专家生成器属于商业团队版功能。',
  },
};

const App: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  // Active consulting session
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [attachedDoc, setAttachedDoc] = useState<AttachedDocument | null>(null);
  const [docSentOnce, setDocSentOnce] = useState(false);
  const [isBlackoutActive, setIsBlackoutActive] = useState(false);

  // Discovery / filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  // Modals & drawers
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<'general' | 'updates' | 'data' | 'pomodoro' | 'legal'>('general');
  const [isPricingOpen, setIsPricingOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isCustomAgentOpen, setIsCustomAgentOpen] = useState(false);
  const [pendingDisclaimerAgent, setPendingDisclaimerAgent] = useState<Agent | null>(null);
  const [reportTargetMsg, setReportTargetMsg] = useState<Message | null>(null);
  const [executiveReport, setExecutiveReport] = useState<ExecutiveReportData | null>(null);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Cloud data
  const [cloudSessions, setCloudSessions] = useState<ConsultationSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [customAgents, setCustomAgents] = useState<Agent[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const catalogRef = useRef<HTMLDivElement>(null);

  const isLight = settings.theme === 'light';
  const t = UI_COPY[settings.language];
  const currentTier: SubscriptionTier = userProfile?.subscriptionTier || 'free';
  const isAdmin = Boolean(
    userProfile?.email?.toLowerCase() === ADMIN_EMAIL && auth.currentUser?.emailVerified
  );
  const canUseAllAgents = currentTier === 'pro' || currentTier === 'business' || isAdmin;
  const canExportHdPdf = currentTier === 'pro' || currentTier === 'business' || isAdmin;
  const canUseDocuments = currentTier === 'business' || isAdmin;
  const canCreateCustomAgents = currentTier === 'business' || isAdmin;

  const monthlySessionsUsed = useMemo(() => {
    if (userProfile) {
      return userProfile.lastSessionMonth === CURRENT_MONTH()
        ? userProfile.monthlySessionsUsed
        : 0;
    }
    return settings.localLastSessionMonth === CURRENT_MONTH()
      ? settings.localMonthlySessionsUsed
      : 0;
  }, [userProfile, settings.localLastSessionMonth, settings.localMonthlySessionsUsed]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 4000);
  }, []);

  // Voice hook (Speech-to-Text + TTS)
  const appendTranscript = useCallback((chunk: string) => {
    setInputText((prev) => (prev ? `${prev} ${chunk}` : chunk));
  }, []);

  const voice = useVoiceConsultation(settings.language, appendTranscript);

  // Sync Tailwind v4 dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'light') {
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
    }
  }, [settings.theme]);

  // Load persisted local preferences
  useEffect(() => {
    loadFromIndexedDB('appSettings')
      .then((saved) => {
        const raw = saved || JSON.parse(localStorage.getItem('appSettings') || 'null');
        if (raw && typeof raw === 'object') {
          setSettings((prev) => ({
            ...prev,
            ...raw,
            localLastSessionMonth:
              raw.localLastSessionMonth === CURRENT_MONTH()
                ? raw.localLastSessionMonth
                : CURRENT_MONTH(),
            localMonthlySessionsUsed:
              raw.localLastSessionMonth === CURRENT_MONTH()
                ? Number(raw.localMonthlySessionsUsed || 0)
                : 0,
          }));
        }
      })
      .catch(() => {});
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const profile = await ensureUserProfile(firebaseUser, {
            language: settings.language,
            theme: settings.theme,
          });
          setUserProfile(profile);
          setSettings((prev) => ({
            ...prev,
            language: profile.language,
            theme: profile.theme,
            whiteLabelBrand: profile.whiteLabelBrand || prev.whiteLabelBrand,
          }));
          // Load custom agents
          const agents = await listCustomAgents(firebaseUser.uid).catch(() => []);
          setCustomAgents(agents);
        } catch (err) {
          console.error('Auth profile sync error:', err);
        }
      } else {
        setUserProfile(null);
        setCloudSessions([]);
        setCustomAgents([]);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load cloud history when History drawer opens
  useEffect(() => {
    if (!isHistoryOpen || !authReady || !userProfile) return;
    setLoadingSessions(true);
    listCloudSessions(userProfile.uid)
      .then(setCloudSessions)
      .catch((err) => showToast(err?.message || 'Error cargando historial'))
      .finally(() => setLoadingSessions(false));
  }, [isHistoryOpen, authReady, userProfile, showToast]);

  // Auto-scroll messages
  useEffect(() => {
    if (settings.autoScroll) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, settings.autoScroll]);

  const handleUpdateSettings = (next: AppSettings) => {
    setSettings(next);
    localStorage.setItem('appSettings', JSON.stringify(next));
    saveToIndexedDB('appSettings', next).catch(() => {});
    if (userProfile) {
      updateUserPreferences(userProfile.uid, {
        language: next.language,
        theme: next.theme,
        whiteLabelBrand: next.whiteLabelBrand,
      }).catch(() => {});
    }
  };

  const playClickSound = () => {
    if (settings.soundEffects) {
      const audio = new Audio(CLICK_SOUND_B64);
      audio.volume = 0.25;
      audio.play().catch(() => {});
    }
    if (settings.hapticFeedback && navigator.vibrate) {
      navigator.vibrate(5);
    }
  };

  const handleSignIn = async () => {
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast(settings.language === 'en' ? 'Signed in and cloud sync enabled.' : 'Sesión iniciada. Sincronización en la nube activa.');
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        showToast(err?.message || 'No se pudo iniciar sesión.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setSelectedAgent(null);
    setActiveSessionId(null);
    setMessages([]);
    showToast(settings.language === 'en' ? 'Signed out.' : 'Sesión cerrada.');
  };

  // Document attachment handler (PDF, TXT, MD, CSV, JSON)
  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!canUseDocuments) {
      showToast(t.docPlanNotice);
      setIsPricingOpen(true);
      return;
    }

    if (file.size > 6 * 1024 * 1024) {
      showToast(
        settings.language === 'en'
          ? 'File must be smaller than 6 MB.'
          : 'El archivo debe pesar menos de 6 MB.'
      );
      return;
    }

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const reader = new FileReader();

    reader.onload = () => {
      if (isPdf) {
        const resultStr = String(reader.result || '');
        const base64 = resultStr.includes(',') ? resultStr.split(',')[1] : resultStr;
        setAttachedDoc({
          name: file.name,
          mimeType: 'application/pdf',
          size: file.size,
          kind: 'pdf',
          data: base64,
        });
      } else {
        setAttachedDoc({
          name: file.name,
          mimeType: file.type || 'text/plain',
          size: file.size,
          kind: 'text',
          data: String(reader.result || ''),
        });
      }
      setDocSentOnce(false);
      showToast(`${file.name} listo para análisis.`);
    };

    if (isPdf) {
      reader.readAsDataURL(file);
    } else {
      reader.readAsText(file);
    }
  };

  const startAgentSession = async (agent: Agent, disclaimerAccepted: boolean) => {
    setSelectedAgent(agent);
    setMessages([]);
    setSessionError(null);
    setActiveSessionId(null);
    setDocSentOnce(false);
    setIsInitializing(true);

    let cloudSessionId: string | null = null;
    try {
      // Increment monthly session counter for quota tracking
      if (!canUseAllAgents) {
        const nextCount = monthlySessionsUsed + 1;
        if (userProfile) {
          setUserProfile({ ...userProfile, monthlySessionsUsed: nextCount, lastSessionMonth: CURRENT_MONTH() });
          updateUserPreferences(userProfile.uid, {
            monthlySessionsUsed: nextCount,
            lastSessionMonth: CURRENT_MONTH(),
          }).catch(() => {});
        } else {
          handleUpdateSettings({
            ...settings,
            localMonthlySessionsUsed: nextCount,
            localLastSessionMonth: CURRENT_MONTH(),
          });
        }
      }

      if (userProfile) {
        cloudSessionId = await createCloudSession(
          userProfile.uid,
          agent,
          settings.language,
          disclaimerAccepted,
          attachedDoc?.name
        ).catch(() => null);
        setActiveSessionId(cloudSessionId);
      }

      const response = await sendConsultingMessage({
        agent,
        language: settings.language,
        history: [],
        message: 'SYSTEM_START_SESSION',
        document: attachedDoc,
        includeDocumentBinary: true,
      });

      if (attachedDoc) setDocSentOnce(true);

      const greetingMsg: Message = {
        role: 'model',
        content: response.text,
        timestamp: new Date(),
        hasMermaid: response.hasMermaid,
        documentName: attachedDoc?.name,
      };
      setMessages([greetingMsg]);

      if (userProfile && cloudSessionId) {
        appendCloudMessage(userProfile.uid, cloudSessionId, greetingMsg, 1, {
          latestMermaid: extractFirstMermaid(response.text),
          documentName: attachedDoc?.name,
        }).catch(() => {});
      }

      recordUsage(response.usage);

      if (settings.autoSpeak) {
        voice.speakText(response.text);
      }
    } catch (err: any) {
      setSessionError(err?.message || 'Error iniciando la sesión consultiva.');
    } finally {
      setIsInitializing(false);
    }
  };

  const handleAgentSelect = (agent: Agent) => {
    playClickSound();

    // Gate Pro agents
    if (!canUseAllAgents && !isAgentFreeTier(agent)) {
      showToast(
        settings.language === 'en'
          ? 'This specialist requires Pro Pass or Business.'
          : 'Este especialista está disponible en Pro Pass o Business.'
      );
      setIsPricingOpen(true);
      return;
    }

    // Gate Free monthly session quota (only for free tier)
    if (!canUseAllAgents && monthlySessionsUsed >= FREE_MONTHLY_SESSION_LIMIT) {
      showToast(
        settings.language === 'en'
          ? 'You reached your 2 free consultations this month. Upgrade for unlimited access.'
          : 'Alcanzaste el límite de 2 consultas gratuitas este mes. Actualiza a Pro para sesiones ilimitadas.'
      );
      setIsPricingOpen(true);
      return;
    }

    // Mandatory disclaimer for Legal / Health / Financial agents
    const disclaimerType = getAgentDisclaimerType(agent);
    if (disclaimerType) {
      setPendingDisclaimerAgent(agent);
      return;
    }

    startAgentSession(agent, false);
  };

  const recordUsage = (usage?: { promptTokens: number; responseTokens: number }) => {
    if (!usage) return;
    const record: TokenUsageRecord = {
      date: new Date().toISOString().split('T')[0],
      timestamp: Date.now(),
      promptTokens: usage.promptTokens,
      responseTokens: usage.responseTokens,
      totalTokens: usage.promptTokens + usage.responseTokens,
    };
    handleUpdateSettings({
      ...settings,
      tokenUsageHistory: [...(settings.tokenUsageHistory || []), record].slice(-500),
    });
  };

  const handleSendMessage = async () => {
    if (!selectedAgent || !inputText.trim() || isLoading) return;
    playClickSound();
    voice.stopListening();

    const text = inputText.trim();
    const userMsg: Message = {
      role: 'user',
      content: text,
      timestamp: new Date(),
      documentName: attachedDoc && !docSentOnce ? attachedDoc.name : undefined,
    };

    const prevHistory = messages;
    const updatedMessages = [...prevHistory, userMsg];
    setMessages(updatedMessages);
    setInputText('');
    setIsLoading(true);
    setSessionError(null);

    try {
      if (userProfile && activeSessionId) {
        appendCloudMessage(userProfile.uid, activeSessionId, userMsg, updatedMessages.length, {
          documentName: attachedDoc?.name,
        }).catch(() => {});
      }

      const response = await sendConsultingMessage({
        agent: selectedAgent,
        language: settings.language,
        history: prevHistory,
        message: text,
        document: attachedDoc,
        includeDocumentBinary: Boolean(attachedDoc && (!docSentOnce || attachedDoc.kind === 'text')),
      });

      if (attachedDoc) setDocSentOnce(true);

      const botMsg: Message = {
        role: 'model',
        content: response.text,
        timestamp: new Date(),
        hasMermaid: response.hasMermaid,
      };
      const withReply = [...updatedMessages, botMsg];
      setMessages(withReply);

      if (userProfile && activeSessionId) {
        const mermaid = extractFirstMermaid(response.text);
        appendCloudMessage(userProfile.uid, activeSessionId, botMsg, withReply.length, {
          latestMermaid: mermaid,
          markCompleted: Boolean(mermaid && selectedAgent.max_questions > 0),
        }).catch(() => {});
      }

      recordUsage(response.usage);

      if (settings.autoSpeak) {
        voice.speakText(response.text);
      }
    } catch (err: any) {
      setSessionError(err?.message || 'Error de comunicación con el servidor.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateExecutiveReport = async () => {
    if (!selectedAgent || messages.length === 0) return;
    setIsSynthesizing(true);
    setSessionError(null);
    try {
      const report = await synthesizeExecutiveReport({
        agent: selectedAgent,
        language: settings.language,
        history: messages,
        documentName: attachedDoc?.name,
      });
      setExecutiveReport(report);
    } catch (err: any) {
      setSessionError(err?.message || 'No se pudo generar el informe ejecutivo.');
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleResumeSession = async (session: ConsultationSession) => {
    if (!userProfile) return;
    setIsHistoryOpen(false);
    const matchingAgent =
      [...customAgents, ...AGENTS_DB].find((a) => String(a.id) === session.agentId) || {
        id: session.agentId,
        name: session.agentName,
        category: session.agentCategory,
        avatar_icon: session.agentIcon,
        description: '',
        system_prompt_modifier: `Continúa la consultoría iniciada como ${session.agentName}.`,
        mermaid_template_type: session.mermaidType,
        max_questions: 6,
      };

    setSelectedAgent(matchingAgent);
    setActiveSessionId(session.id);
    setSessionError(null);
    setIsInitializing(true);
    try {
      const loaded = await loadSessionMessages(userProfile.uid, session.id);
      setMessages(loaded);
    } catch (err: any) {
      setSessionError(err?.message || 'No se pudieron cargar los mensajes.');
    } finally {
      setIsInitializing(false);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (!userProfile) return;
    try {
      await deleteCloudSession(userProfile.uid, sessionId);
      setCloudSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch (err: any) {
      showToast(err?.message || 'No se pudo eliminar la sesión.');
    }
  };

  const handleSaveCustomAgent = async (agentDraft: Omit<Agent, 'id'>) => {
    if (!userProfile) {
      handleSignIn();
      return;
    }
    const saved = await saveCustomAgent(userProfile.uid, agentDraft);
    setCustomAgents((prev) => [saved, ...prev]);
    showToast(settings.language === 'en' ? 'Custom agent saved.' : 'Agente personalizado guardado.');
  };

  const handleDeleteCustomAgent = async (agentId: string) => {
    if (!userProfile) return;
    await deleteCustomAgent(userProfile.uid, agentId);
    setCustomAgents((prev) => prev.filter((a) => String(a.id) !== agentId));
  };

  const handleAdminSwitchTier = async (tier: SubscriptionTier) => {
    if (!userProfile || !isAdmin) return;
    await adminSetSubscriptionTier(userProfile.uid, tier);
    setUserProfile({ ...userProfile, subscriptionTier: tier, isPro: tier !== 'free' });
    showToast(`Tier actualizado a ${tier.toUpperCase()}`);
  };

  const generalAgent = AGENTS_DB.find((a) => a.id === 0);
  const voiceAgent = AGENTS_DB.find((a) => a.id === 99);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CATEGORIES.filter((cat) =>
      categoryFilter === 'ALL' || categoryFilter === 'FREE' ? true : cat.id === categoryFilter
    )
      .map((cat) => ({
        ...cat,
        agents: cat.agents.filter((agent) => {
          if (categoryFilter === 'FREE' && !isAgentFreeTier(agent)) return false;
          if (!q) return true;
          return (
            agent.name.toLowerCase().includes(q) ||
            agent.description.toLowerCase().includes(q) ||
            agent.mermaid_template_type.toLowerCase().includes(q) ||
            cat.name.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((cat) => cat.agents.length > 0);
  }, [searchQuery, categoryFilter]);

  const openSettingsTab = (tab: typeof settingsInitialTab) => {
    setSettingsInitialTab(tab);
    setIsSettingsOpen(true);
  };

  return (
    <div className={`min-h-screen flex flex-col ${THEME_SHELL[settings.theme]} transition-colors duration-300`}>
      {settings.theme === 'dark' && <NeuralBackground />}
      <OfflineIndicator language={settings.language} />

      {/* Toast notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[110] max-w-sm px-4 py-3 rounded-lg border border-sky-500/40 bg-slate-900 text-slate-100 text-xs font-medium shadow-xl animate-slide-up">
          {toast}
        </div>
      )}

      {/* Blackout OLED Overlay */}
      {isBlackoutActive && (
        <button
          onClick={() => setIsBlackoutActive(false)}
          className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center text-slate-500 cursor-pointer"
        >
          <Moon className="w-8 h-8 mb-3 opacity-60" />
          <span className="text-sm">Toca para activar pantalla</span>
        </button>
      )}

      {/* TOP BAR CONTRACT: 3 clean zones on desktop */}
      {!selectedAgent && (
        <header
          className={`sticky top-0 z-40 border-b backdrop-blur-md ${
            isLight
              ? 'bg-white/90 border-slate-200'
              : 'bg-slate-950/85 border-slate-800/80'
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Single-line brand wordmark */}
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-lg font-bold tracking-tight whitespace-nowrap shrink-0"
            >
              {t.brand}
            </button>

            {/* Zone 2: 4 concise single-line nav links */}
            <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
              <button
                onClick={() => catalogRef.current?.scrollIntoView({ behavior: 'smooth' })}
                className={`hover:underline underline-offset-4 whitespace-nowrap shrink-0 ${
                  isLight ? 'text-slate-600 hover:text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.navAgents}
              </button>
              <button
                onClick={() => setIsHistoryOpen(true)}
                className={`hover:underline underline-offset-4 whitespace-nowrap shrink-0 ${
                  isLight ? 'text-slate-600 hover:text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.navHistory}
              </button>
              <button
                onClick={() => setIsPricingOpen(true)}
                className={`hover:underline underline-offset-4 whitespace-nowrap shrink-0 ${
                  isLight ? 'text-slate-600 hover:text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.navPricing}
              </button>
              <button
                onClick={() => openSettingsTab('legal')}
                className={`hover:underline underline-offset-4 whitespace-nowrap shrink-0 ${
                  isLight ? 'text-slate-600 hover:text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.navLegal}
              </button>
            </nav>

            {/* Zone 3: 1 primary action */}
            <div className="flex items-center gap-2 shrink-0">
              {userProfile ? (
                <button
                  onClick={() => openSettingsTab('general')}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 border-slate-300 dark:border-slate-700 hover:border-sky-500 transition-colors"
                >
                  <span className="max-w-[110px] truncate">{userProfile.displayName}</span>
                  <span className="text-sky-500 uppercase">{userProfile.subscriptionTier}</span>
                </button>
              ) : (
                <button
                  onClick={handleSignIn}
                  disabled={isSigningIn}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  {isSigningIn ? '...' : t.signIn}
                </button>
              )}
            </div>
          </div>
        </header>
      )}

      {/* ACTIVE CONSULTATION STUDIO */}
      {selectedAgent ? (
        <div className="flex flex-col h-screen relative z-10">
          {/* Session Header */}
          <header
            className={`px-4 md:px-6 py-3 border-b flex items-center justify-between gap-3 backdrop-blur-md shrink-0 ${
              isLight ? 'bg-white/95 border-slate-200' : 'bg-slate-950/90 border-slate-800'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => {
                  voice.stopListening();
                  voice.stopSpeaking();
                  setSelectedAgent(null);
                  setActiveSessionId(null);
                  setSessionError(null);
                  setIsBlackoutActive(false);
                }}
                className={`p-2 rounded-lg border transition-colors shrink-0 ${
                  isLight ? 'border-slate-200 hover:bg-slate-100' : 'border-slate-800 hover:bg-slate-900'
                }`}
                aria-label="Volver"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <span className="text-2xl shrink-0">{selectedAgent.avatar_icon}</span>
              <div className="min-w-0">
                <h1 className="text-sm md:text-base font-bold truncate">{selectedAgent.name}</h1>
                <p className={`text-xs truncate ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  {selectedAgent.category} · {selectedAgent.mermaid_template_type}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {settings.blackoutMode && (
                <button
                  onClick={() => setIsBlackoutActive(true)}
                  className={`p-2 rounded-lg border ${isLight ? 'border-slate-200' : 'border-slate-800'}`}
                  title="OLED Blackout"
                >
                  <Moon className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => {
                  if (voice.isSpeaking) voice.stopSpeaking();
                  handleUpdateSettings({ ...settings, autoSpeak: !settings.autoSpeak });
                }}
                className={`p-2 rounded-lg border transition-colors ${
                  settings.autoSpeak
                    ? 'border-sky-500 text-sky-500'
                    : isLight
                      ? 'border-slate-200 text-slate-600'
                      : 'border-slate-800 text-slate-400'
                }`}
                title="Lectura automática de voz"
              >
                {settings.autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                onClick={() =>
                  downloadSessionMarkdown({
                    agentName: selectedAgent.name,
                    messages,
                    report: executiveReport,
                  })
                }
                disabled={messages.length === 0}
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border disabled:opacity-40 whitespace-nowrap shrink-0 ${
                  isLight ? 'border-slate-300 hover:bg-slate-100' : 'border-slate-700 hover:bg-slate-800'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                MD
              </button>
              <button
                onClick={handleGenerateExecutiveReport}
                disabled={isSynthesizing || messages.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-500 text-white disabled:opacity-40 whitespace-nowrap shrink-0 transition-colors"
              >
                {isSynthesizing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileDown className="w-3.5 h-3.5" />
                )}
                <span>{isSynthesizing ? t.generatingReport : t.generateReport}</span>
              </button>
            </div>
          </header>

          {/* Messages Viewport */}
          <main className="flex-1 overflow-y-auto px-4 md:px-6 py-6">
            <div className="max-w-4xl mx-auto space-y-5">
              {isInitializing ? (
                <div className="py-24 text-center space-y-3">
                  <Loader2 className="w-7 h-7 animate-spin text-sky-500 mx-auto" />
                  <p className={`text-sm ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    {t.connecting}
                  </p>
                </div>
              ) : (
                <>
                  {messages.map((msg, idx) => (
                    <ChatBubble
                      key={msg.id || idx}
                      message={msg}
                      agentName={selectedAgent.name}
                      language={settings.language}
                      isLight={isLight}
                      showTimestamps={settings.showTimestamps}
                      canExportHd={canExportHdPdf}
                      onSpeak={(txt) => voice.speakText(txt)}
                      onReport={(m) => setReportTargetMsg(m)}
                      onRequirePro={() => setIsPricingOpen(true)}
                    />
                  ))}

                  {isLoading && (
                    <div className="flex justify-start">
                      <div
                        className={`px-4 py-3 rounded-xl border text-xs inline-flex items-center gap-2 ${
                          isLight ? 'bg-white border-slate-200 text-slate-600' : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500" />
                        <span>{settings.language === 'en' ? 'Analyzing...' : 'Analizando...'}</span>
                      </div>
                    </div>
                  )}
                </>
              )}

              {sessionError && (
                <div className="p-4 rounded-xl border border-red-500/40 bg-red-950/20 text-sm text-red-400">
                  {sessionError}
                </div>
              )}

              <div ref={messagesEndRef} className="h-4" />
            </div>
          </main>

          {/* Composer */}
          <footer
            className={`px-4 md:px-6 py-4 border-t shrink-0 backdrop-blur-md ${
              isLight ? 'bg-white/95 border-slate-200' : 'bg-slate-950/95 border-slate-800'
            }`}
          >
            <div className="max-w-4xl mx-auto space-y-2.5">
              {/* Attached document & voice live preview */}
              {(attachedDoc || voice.isListening || voice.voiceError) && (
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  {attachedDoc && (
                    <div className="inline-flex items-center gap-2 text-sky-500">
                      <Paperclip className="w-3.5 h-3.5" />
                      <span className="font-medium truncate max-w-[260px]">{attachedDoc.name}</span>
                      <button
                        onClick={() => {
                          setAttachedDoc(null);
                          setDocSentOnce(false);
                        }}
                        className="opacity-70 hover:opacity-100"
                        aria-label="Quitar documento"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  {voice.isListening && (
                    <span className="text-red-500 font-medium">
                      {voice.interimText || (settings.language === 'en' ? 'Listening...' : 'Escuchando...')}
                    </span>
                  )}
                  {voice.voiceError && <span className="text-amber-500">{voice.voiceError}</span>}
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,.csv,.json"
                  onChange={handleFileAttach}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!canUseDocuments) {
                      showToast(t.docPlanNotice);
                      setIsPricingOpen(true);
                      return;
                    }
                    fileInputRef.current?.click();
                  }}
                  className={`p-3 rounded-xl border transition-colors shrink-0 ${
                    attachedDoc
                      ? 'border-sky-500 text-sky-500'
                      : isLight
                        ? 'border-slate-300 text-slate-600 hover:bg-slate-100'
                        : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                  title={t.attachDoc}
                >
                  <Paperclip className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={voice.toggleListening}
                  className={`p-3 rounded-xl border transition-colors shrink-0 ${
                    voice.isListening
                      ? 'bg-red-600 border-red-500 text-white'
                      : isLight
                        ? 'border-slate-300 text-slate-600 hover:bg-slate-100'
                        : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                  title={voice.isListening ? 'Detener micrófono' : 'Hablar'}
                >
                  {voice.isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  disabled={isLoading || isInitializing}
                  placeholder={t.composerPlaceholder}
                  className={`flex-1 px-4 py-3 text-sm rounded-xl border outline-none transition-colors ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900 focus:border-sky-500'
                      : 'bg-slate-900 border-slate-700 text-white focus:border-sky-500'
                  }`}
                />

                <button
                  type="button"
                  onClick={handleSendMessage}
                  disabled={isLoading || isInitializing || !inputText.trim()}
                  className="px-4 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white transition-colors shrink-0"
                  aria-label="Enviar"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </footer>
        </div>
      ) : (
        /* HOME / CATALOG VIEW */
        <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-10 md:py-14 space-y-12">
          {/* Hero Section */}
          <section className="max-w-4xl space-y-6">
            <h1 className="text-[clamp(2rem,4vw,3.35rem)] font-extrabold leading-[1.1] tracking-tight">
              {t.heroTitle}
            </h1>
            <p className={`text-base md:text-lg leading-relaxed max-w-2xl ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
              {t.heroDesc}
            </p>

            {/* Primary Workspace Toolbar */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {generalAgent && (
                <button
                  onClick={() => handleAgentSelect(generalAgent)}
                  className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors whitespace-nowrap shrink-0"
                >
                  {t.generalChat}
                </button>
              )}
              {voiceAgent && (
                <button
                  onClick={() => handleAgentSelect(voiceAgent)}
                  className={`px-5 py-2.5 text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    isLight
                      ? 'border-slate-300 text-slate-800 hover:bg-slate-100'
                      : 'border-slate-700 text-slate-100 hover:bg-slate-800'
                  }`}
                >
                  {t.voiceMode}
                </button>
              )}
              <button
                onClick={() => {
                  if (!canCreateCustomAgents) {
                    showToast(t.customPlanNotice);
                    setIsPricingOpen(true);
                    return;
                  }
                  setIsCustomAgentOpen(true);
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  isLight
                    ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                    : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Plus className="w-4 h-4" />
                {t.newCustomAgent}
              </button>
              <button
                onClick={() => openSettingsTab('general')}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  isLight
                    ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                    : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                {settings.language === 'en' ? 'Settings' : settings.language === 'zh' ? '设置' : 'Ajustes'}
              </button>
              <PWAInstallButton language={settings.language} onClickSound={playClickSound} />
              {userProfile && (
                <button
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-slate-400 hover:text-red-400 transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {settings.language === 'en' ? 'Sign out' : 'Salir'}
                </button>
              )}
            </div>

            {/* Quiet unboxed status strip */}
            <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              <span>55 {settings.language === 'en' ? 'specialists' : 'especialistas'}</span>
              <span aria-hidden="true">·</span>
              <span>
                {canUseAllAgents
                  ? settings.language === 'en' ? `Plan ${currentTier.toUpperCase()} — Unlimited` : `Plan ${currentTier.toUpperCase()} — Ilimitado`
                  : `${t.freeQuotaLabel}: ${Math.min(monthlySessionsUsed, FREE_MONTHLY_SESSION_LIMIT)} / ${FREE_MONTHLY_SESSION_LIMIT}`}
              </span>
              <span aria-hidden="true">·</span>
              <button
                onClick={() => handleUpdateSettings({
                  ...settings,
                  language: settings.language === 'es' ? 'en' : settings.language === 'en' ? 'zh' : 'es',
                })}
                className="underline underline-offset-2 hover:text-sky-500"
              >
                {settings.language.toUpperCase()}
              </button>
              <span aria-hidden="true">·</span>
              <button
                onClick={() => setIsHistoryOpen(true)}
                className="underline underline-offset-2 hover:text-sky-500 md:hidden"
              >
                {t.navHistory}
              </button>
              <button
                onClick={() => setIsPricingOpen(true)}
                className="underline underline-offset-2 hover:text-sky-500 md:hidden"
              >
                {t.navPricing}
              </button>
            </div>
          </section>

          {/* Search & Category Filter Bar */}
          <section ref={catalogRef} className="space-y-4 scroll-mt-24">
            <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
              <div className="relative flex-1 max-w-xl">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className={`w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border outline-none transition-colors ${
                    isLight
                      ? 'bg-white border-slate-300 text-slate-900 focus:border-sky-500'
                      : 'bg-slate-900/80 border-slate-800 text-white focus:border-sky-500'
                  }`}
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-1 md:pb-0">
                {[
                  { id: 'ALL', label: t.all },
                  { id: 'FREE', label: t.freeOnly },
                  ...CATEGORIES.map((c) => ({
                    id: c.id,
                    label: CATEGORY_TRANSLATIONS[c.name]?.[settings.language]?.split(' ')[0] || c.id,
                  })),
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      categoryFilter === tab.id
                        ? 'bg-sky-600 text-white'
                        : isLight
                          ? 'text-slate-600 hover:bg-slate-200/70'
                          : 'text-slate-400 hover:bg-slate-800/80'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Custom Agents (Business / Team) */}
          {customAgents.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold tracking-tight">{t.customAgentsTitle}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {customAgents.map((agent) => (
                  <div
                    key={String(agent.id)}
                    className={`rounded-xl border p-5 flex flex-col justify-between transition-colors ${
                      isLight
                        ? 'bg-white border-slate-200 hover:border-sky-500'
                        : 'bg-slate-900/60 border-slate-800 hover:border-sky-500/70'
                    }`}
                  >
                    <button onClick={() => handleAgentSelect(agent)} className="text-left flex-1">
                      <div className="text-2xl mb-3">{agent.avatar_icon}</div>
                      <h3 className="text-sm font-bold leading-snug">{agent.name}</h3>
                      <p className={`text-xs mt-1.5 line-clamp-2 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                        {agent.description}
                      </p>
                    </button>
                    <div className={`mt-4 pt-3 border-t flex items-center justify-between text-xs ${isLight ? 'border-slate-200 text-slate-500' : 'border-slate-800 text-slate-400'}`}>
                      <span>{agent.mermaid_template_type}</span>
                      <button
                        onClick={() => handleDeleteCustomAgent(String(agent.id))}
                        className="hover:text-red-500 transition-colors"
                        aria-label="Eliminar agente"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 55 Specialist Agents Catalog */}
          {filteredCategories.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-sm text-slate-400">{t.emptySearch}</p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('ALL');
                }}
                className="text-xs font-semibold text-sky-500 hover:underline"
              >
                {t.clearFilters}
              </button>
            </div>
          ) : (
            <div className="space-y-12">
              {filteredCategories.map((cat) => (
                <section key={cat.id} className="space-y-5">
                  <div className={`flex items-baseline justify-between border-b pb-3 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                    <h2 className="text-xl font-bold tracking-tight">
                      {CATEGORY_TRANSLATIONS[cat.name]?.[settings.language] || cat.name}
                    </h2>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {cat.agents.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {cat.agents.map((agent) => {
                      const free = isAgentFreeTier(agent);
                      const locked = !canUseAllAgents && !free;
                      const needsDisclaimer = Boolean(getAgentDisclaimerType(agent));

                      return (
                        <button
                          key={agent.id}
                          onClick={() => handleAgentSelect(agent)}
                          className={`group rounded-xl border p-5 text-left flex flex-col justify-between transition-colors duration-150 ${
                            isLight
                              ? 'bg-white border-slate-200 hover:border-sky-500'
                              : 'bg-slate-900/50 border-slate-800 hover:border-sky-500/70'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2 mb-3">
                              <span className="text-2xl leading-none">{agent.avatar_icon}</span>
                              {locked && (
                                <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              )}
                              {!locked && needsDisclaimer && (
                                <ShieldAlert className="w-3.5 h-3.5 text-amber-500/80 shrink-0" />
                              )}
                            </div>

                            <h3 className={`text-sm font-bold leading-snug mb-1.5 group-hover:text-sky-500 transition-colors`}>
                              {agent.name}
                            </h3>
                            <p className={`text-xs leading-relaxed line-clamp-2 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                              {agent.description}
                            </p>
                          </div>

                          <div className={`mt-4 pt-3 border-t flex items-center justify-between gap-2 text-xs tabular-nums ${isLight ? 'border-slate-100 text-slate-500' : 'border-slate-800/80 text-slate-500'}`}>
                            <span className="truncate">
                              #{agent.id} · {agent.max_questions > 0 ? `${agent.max_questions} ${t.questions}` : t.freeChat}
                            </span>
                            <span className="font-mono truncate shrink-0">
                              {agent.mermaid_template_type}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}

          {/* Corporate Footer */}
          <footer className={`pt-8 pb-12 border-t text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${isLight ? 'border-slate-200 text-slate-500' : 'border-slate-800 text-slate-400'}`}>
            <div className="space-y-1">
              <p className="font-semibold">
                JAMKAI — VICO JAMKAI LIMITED (Hong Kong)
              </p>
              <p className="opacity-80">
                Unit 2904-05, 29/F, Universal Trade Centre, 3 Arbuthnot Road, Central, Hong Kong ·{' '}
                <a href="mailto:contact@jamkai.com" className="underline hover:text-sky-500">contact@jamkai.com</a>
              </p>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <button onClick={() => setIsPricingOpen(true)} className="hover:underline">
                {t.navPricing}
              </button>
              <button onClick={() => openSettingsTab('legal')} className="hover:underline">
                {t.navLegal}
              </button>
              <a
                href="https://jamkai.com/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                Privacy Policy
              </a>
            </div>
          </footer>
        </main>
      )}

      {/* Modals & Drawers */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        initialTab={settingsInitialTab}
        settings={settings}
        onUpdate={handleUpdateSettings}
        subscriptionTier={currentTier}
        onOpenPricing={() => setIsPricingOpen(true)}
      />

      <PricingModal
        isOpen={isPricingOpen}
        onClose={() => setIsPricingOpen(false)}
        language={settings.language}
        isLight={isLight}
        currentTier={currentTier}
        user={userProfile}
        onRequestSignIn={handleSignIn}
        isAdmin={isAdmin}
        onAdminSwitchTier={handleAdminSwitchTier}
      />

      <DisclaimerModal
        agent={pendingDisclaimerAgent}
        type={pendingDisclaimerAgent ? getAgentDisclaimerType(pendingDisclaimerAgent) : null}
        language={settings.language}
        isLight={isLight}
        onAccept={() => {
          const ag = pendingDisclaimerAgent;
          setPendingDisclaimerAgent(null);
          if (ag) startAgentSession(ag, true);
        }}
        onCancel={() => setPendingDisclaimerAgent(null)}
      />

      <ReportContentModal
        message={reportTargetMsg}
        agentName={selectedAgent?.name || 'Consultor'}
        user={userProfile}
        language={settings.language}
        isLight={isLight}
        onClose={() => setReportTargetMsg(null)}
        onRequestSignIn={handleSignIn}
      />

      <ExecutiveReportModal
        report={executiveReport}
        messages={messages}
        language={settings.language}
        isLight={isLight}
        canExportPdf={canExportHdPdf}
        clientName={userProfile?.displayName}
        brandName={currentTier === 'business' ? settings.whiteLabelBrand : undefined}
        onClose={() => setExecutiveReport(null)}
        onRequirePro={() => setIsPricingOpen(true)}
      />

      <CustomAgentModal
        isOpen={isCustomAgentOpen}
        onClose={() => setIsCustomAgentOpen(false)}
        language={settings.language}
        isLight={isLight}
        onSave={handleSaveCustomAgent}
      />

      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        sessions={cloudSessions}
        loading={loadingSessions}
        user={userProfile}
        language={settings.language}
        isLight={isLight}
        onSelectSession={handleResumeSession}
        onDeleteSession={handleDeleteSession}
        onSignIn={handleSignIn}
      />
    </div>
  );
};

export default App;
