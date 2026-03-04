import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { Agent, AppSettings } from "../types";
import { GLOBAL_SYSTEM_PROMPT } from "../constants";

let chatSession: Chat | null = null;
let currentSettings: AppSettings | null = null;

const createClient = (settings?: AppSettings) => {
    // Priority: Custom Key -> Env Variable
    const apiKey = settings?.geminiApiKey || process.env.API_KEY;
    if (!apiKey) {
        throw new Error("API Key no configurada. Por favor ve a Ajustes.");
    }
    return new GoogleGenAI({ apiKey });
};

const getLanguageInstruction = (lang: string) => {
    switch(lang) {
        case 'en': return "CRITICAL: You MUST conduct the entire interview and generate all outputs in ENGLISH.";
        case 'zh': return "CRITICAL: You MUST conduct the entire interview and generate all outputs in CHINESE (Simplified).";
        default: return "CRITICAL: You MUST conduct the entire interview and generate all outputs in SPANISH.";
    }
};

export const startChatSession = async (agent: Agent, settings: AppSettings): Promise<Chat> => {
  currentSettings = settings;
  const ai = createClient(settings);
  
  const langInstruction = getLanguageInstruction(settings.language);

  const combinedSystemPrompt = `
${GLOBAL_SYSTEM_PROMPT}

${langInstruction}

---
**INSTRUCCIONES ESPECÍFICAS PARA ESTA SESIÓN:**
NOMBRE DEL AGENTE: ${agent.name}
MODIFICADOR DE PERSONALIDAD/ROL: ${agent.system_prompt_modifier}
TIPO DE DIAGRAMA PREFERIDO: ${agent.mermaid_template_type}
LÍMITE DE PREGUNTAS: ${agent.max_questions}
CREATIVIDAD (Temperature hint): ${settings.creativityLevel}

Inicia la conversación saludando al usuario en el idioma seleccionado (${settings.language}), presentándote brevemente y haciendo LA PRIMERA pregunta de indagación.
  `;

  // Map settings to model config
  const config: any = {
      systemInstruction: combinedSystemPrompt,
      temperature: settings.creativityLevel,
  };

  chatSession = ai.chats.create({
    model: 'gemini-2.5-flash',
    config: config,
  });

  return chatSession;
};

// Updated Interface for return value
interface AgentResponse {
    text: string;
    usage?: {
        promptTokens: number;
        responseTokens: number;
    };
}

export const sendMessageToAgent = async (message: string): Promise<AgentResponse> => {
  if (!chatSession) {
    throw new Error("Chat session not initialized");
  }

  try {
    const response: GenerateContentResponse = await chatSession.sendMessage({ message });
    
    // Extract usage metadata if available (Gemini 2.5 Flash usually provides this)
    const usage = response.usageMetadata ? {
        promptTokens: response.usageMetadata.promptTokenCount || 0,
        responseTokens: response.usageMetadata.candidatesTokenCount || 0
    } : {
        // Fallback estimation if API doesn't return metadata
        promptTokens: Math.ceil(message.length / 4),
        responseTokens: Math.ceil((response.text?.length || 0) / 4)
    };

    return {
        text: response.text || "Error: Empty response",
        usage
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    let errorMsg = "Error de conexión con el consultor. Verifica tu API Key en Ajustes.";
    if (currentSettings?.language === 'en') errorMsg = "Connection error. Please try again or check your API Key.";
    if (currentSettings?.language === 'zh') errorMsg = "连接错误。请重试或检查您的 API 密钥。";
    
    return { text: errorMsg };
  }
};
