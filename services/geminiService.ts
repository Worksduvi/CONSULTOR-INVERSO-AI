import {
  Agent,
  AttachedDocument,
  ExecutiveReportData,
  Language,
  Message,
} from '../types';

export interface AgentProxyResponse {
  text: string;
  provider: string;
  hasMermaid: boolean;
  usage: {
    promptTokens: number;
    responseTokens: number;
  };
}

export async function sendConsultingMessage(params: {
  agent: Agent;
  language: Language;
  history: Message[];
  message: string;
  document?: AttachedDocument | null;
  includeDocumentBinary?: boolean;
}): Promise<AgentProxyResponse> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      agent: {
        id: params.agent.id,
        name: params.agent.name,
        category: params.agent.category,
        system_prompt_modifier: params.agent.system_prompt_modifier,
        mermaid_template_type: params.agent.mermaid_template_type,
        max_questions: params.agent.max_questions,
      },
      language: params.language,
      history: params.history.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      message: params.message,
      document: params.document
        ? {
            name: params.document.name,
            mimeType: params.document.mimeType,
            kind: params.document.kind,
            data: params.document.data,
          }
        : undefined,
      includeDocumentBinary: params.includeDocumentBinary ?? true,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || `Error del servidor (${response.status})`);
  }

  return data as AgentProxyResponse;
}

export async function synthesizeExecutiveReport(params: {
  agent: Agent;
  language: Language;
  history: Message[];
  documentName?: string;
}): Promise<ExecutiveReportData> {
  const response = await fetch('/api/synthesize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      agent: {
        name: params.agent.name,
        category: params.agent.category,
        mermaid_template_type: params.agent.mermaid_template_type,
      },
      language: params.language,
      history: params.history.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      documentName: params.documentName,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || `Error generando el informe (${response.status})`);
  }
  return data as ExecutiveReportData;
}

export async function startBillingCheckout(params: {
  tier: 'pro' | 'business';
  uid?: string;
  email?: string;
  provider?: 'stripe' | 'lemonsqueezy';
}): Promise<{ configured: boolean; url?: string; provider?: string; error?: string }> {
  const response = await fetch('/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return response.json();
}

export async function fetchBillingCapabilities(): Promise<{
  stripeReady: boolean;
  lemonReady: boolean;
  aiServerReady: boolean;
}> {
  try {
    const res = await fetch('/api/config/billing');
    if (!res.ok) return { stripeReady: false, lemonReady: false, aiServerReady: true };
    return res.json();
  } catch {
    return { stripeReady: false, lemonReady: false, aiServerReady: true };
  }
}
