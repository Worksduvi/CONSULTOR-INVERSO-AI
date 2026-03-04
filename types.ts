export interface Agent {
  id: number;
  category: string;
  name: string;
  description: string;
  avatar_icon: string;
  system_prompt_modifier: string;
  mermaid_template_type: string;
  max_questions: number;
}

export interface Message {
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
  hasMermaid?: boolean;
}

export type CategoryKey = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'SPECIAL';

export interface CategoryGroup {
  id: CategoryKey;
  name: string;
  agents: Agent[];
  popularity: number; // 1-100, higher is more popular
}

export type Language = 'es' | 'en' | 'zh';

export interface UpdateMessage {
    id: string;
    text: string;
    sender: 'user' | 'dev';
    timestamp: Date;
}

// --- NEW TYPES FOR ANALYTICS & POMODORO ---

export interface TokenUsageRecord {
  date: string; // ISO Date string (YYYY-MM-DD)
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

export interface AppSettings {
  geminiApiKey: string;
  thirdPartyApiKey: string;
  theme: 'dark' | 'light';
  language: Language;
  // 10 Extra Options
  creativityLevel: number; // 0-1
  thinkingBudget: number; // Token count
  diagramTheme: 'default' | 'forest' | 'dark' | 'neutral';
  fontSize: 'small' | 'medium' | 'large';
  hapticFeedback: boolean;
  soundEffects: boolean;
  autoScroll: boolean;
  exportFormat: 'pdf' | 'png' | 'md';
  showTimestamps: boolean;
  streamResponse: boolean;
  blackoutMode: boolean;
  // Internal Data
  updateChatHistory: UpdateMessage[];
  tokenUsageHistory: TokenUsageRecord[]; // History of token usage
  pomodoroSettings: {
      workTime: number; // minutes
      breakTime: number; // minutes
  };
  pomodoroHistory: PomodoroSession[]; // History of sessions
}
