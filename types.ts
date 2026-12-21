export type SubscriptionTier = 'free' | 'pro' | 'business';

export interface Agent {
  id: number | string;
  category: string;
  name: string;
  description: string;
  avatar_icon: string;
  system_prompt_modifier: string;
  mermaid_template_type: string;
  max_questions: number;
  isCustom?: boolean;
  requiresDisclaimer?: boolean;
  disclaimerType?: 'legal' | 'health' | 'financial' | null;
  cardTheme?: string;
}

export interface Message {
  id?: string;
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
  hasMermaid?: boolean;
  documentName?: string;
}

export interface AttachedDocument {
  name: string;
  mimeType: string;
  size: number;
  kind: 'pdf' | 'text';
  data: string; // base64 for pdf, plain UTF-8 text for txt/md/csv/json
}

export type CategoryKey = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'CUSTOM' | 'SPECIAL';

export interface CategoryGroup {
  id: CategoryKey;
  name: string;
  agents: Agent[];
  popularity: number;
}

export type Language = 'es' | 'en' | 'zh';

export interface UpdateMessage {
  id: string;
  text: string;
  sender: 'user' | 'dev';
  timestamp: Date;
}

export interface TokenUsageRecord {
  date: string;
  timestamp: number;
  promptTokens: number;
  responseTokens: number;
  totalTokens: number;
}

export interface PomodoroSession {
  id: string;
  startTime: string;
  durationMinutes: number;
  type: 'work' | 'break';
  completed: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  subscriptionTier: SubscriptionTier;
  isPro: boolean;
  language: Language;
  theme: AppSettings['theme'];
  monthlySessionsUsed: number;
  lastSessionMonth: string; // YYYY-MM
  whiteLabelBrand?: string;
}

export interface ConsultationSession {
  id: string;
  ownerId: string;
  agentId: string;
  agentName: string;
  agentCategory: string;
  agentIcon: string;
  mermaidType: string;
  title: string;
  language: Language;
  status: 'active' | 'completed';
  documentName?: string;
  latestMermaid?: string;
  messageCount: number;
  disclaimerAccepted: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ExecutiveFinding {
  area: string;
  finding: string;
  priority: 'Alta' | 'Media' | 'Baja' | 'High' | 'Medium' | 'Low';
  recommendation: string;
}

export interface ExecutiveActionItem {
  phase: string;
  action: string;
  owner: string;
  timeframe: string;
}

export interface ExecutiveReportData {
  executiveTitle: string;
  executiveSummary: string;
  keyInsights: string[];
  findings: ExecutiveFinding[];
  actionPlan: ExecutiveActionItem[];
  mermaidCode: string;
  generatedAt: string;
  agentName: string;
  category: string;
  documentName?: string;
}

export interface AppSettings {
  theme: 'dark' | 'light' | 'cyberpunk' | 'emerald' | 'sunset' | 'clasico' | 'pastel' | 'midnight';
  language: Language;
  creativityLevel: number;
  diagramTheme: 'default' | 'forest' | 'dark' | 'neutral';
  fontSize: 'small' | 'medium' | 'large';
  hapticFeedback: boolean;
  soundEffects: boolean;
  autoScroll: boolean;
  autoSpeak: boolean;
  exportFormat: 'pdf' | 'png' | 'md';
  showTimestamps: boolean;
  blackoutMode: boolean;
  whiteLabelBrand: string;
  updateChatHistory: UpdateMessage[];
  tokenUsageHistory: TokenUsageRecord[];
  pomodoroSettings: {
    workTime: number;
    breakTime: number;
  };
  pomodoroHistory: PomodoroSession[];
  // Local fallback counter when guest is not signed in
  localMonthlySessionsUsed: number;
  localLastSessionMonth: string;
  // Local visual preferences (kept out of Firestore)
  showHeaderBanner?: boolean;
  headerBannerId?: 'studio' | 'pastel' | 'midnight' | 'custom';
  customBannerUrl?: string;
  customAgentThemes?: Record<string, string>;
}
