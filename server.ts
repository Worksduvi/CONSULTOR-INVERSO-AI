import express, { Request, Response } from 'express';
import cors from 'cors';
import crypto from 'crypto';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const chatRequestSchema = z.object({
  agent: z.object({
    id: z.union([z.number(), z.string()]),
    name: z.string().min(1).max(140),
    category: z.string().max(100).optional(),
    system_prompt_modifier: z.string().max(3000),
    mermaid_template_type: z.string().max(60),
    max_questions: z.number().min(0).max(20),
  }),
  language: z.enum(['es', 'en', 'zh']).default('es'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        content: z.string().max(40000),
      })
    )
    .max(60)
    .default([]),
  message: z.string().min(1).max(20000),
  document: z
    .object({
      name: z.string().min(1).max(180),
      mimeType: z.string().max(100),
      kind: z.enum(['pdf', 'text']),
      data: z.string().max(12_000_000), // ~9MB binary PDF max as base64
    })
    .optional()
    .nullable(),
  includeDocumentBinary: z.boolean().optional(),
});

const synthesizeRequestSchema = z.object({
  agent: z.object({
    name: z.string().min(1).max(140),
    category: z.string().max(100).default('General'),
    mermaid_template_type: z.string().max(60).default('graph TD'),
  }),
  language: z.enum(['es', 'en', 'zh']).default('es'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        content: z.string().max(40000),
      })
    )
    .min(1)
    .max(60),
  documentName: z.string().max(180).optional(),
});

const checkoutSchema = z.object({
  tier: z.enum(['pro', 'business']),
  uid: z.string().min(1).max(128).optional(),
  email: z.string().email().max(254).optional(),
  provider: z.enum(['stripe', 'lemonsqueezy']).optional(),
});

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getLanguageInstruction(lang: 'es' | 'en' | 'zh'): string {
  switch (lang) {
    case 'en':
      return 'CRITICAL: Conduct the entire interview, feedback, headings, and Mermaid node labels strictly in ENGLISH.';
    case 'zh':
      return 'CRITICAL: Conduct the entire interview, feedback, headings, and Mermaid node labels strictly in SIMPLIFIED CHINESE.';
    default:
      return 'CRITICAL: Conduct the entire interview, feedback, headings, and Mermaid node labels strictly in SPANISH.';
  }
}

function buildSystemInstruction(
  agent: z.infer<typeof chatRequestSchema>['agent'],
  language: 'es' | 'en' | 'zh',
  hasDocument: boolean,
  documentName?: string
): string {
  const isFreeChat = agent.max_questions === 0;
  const modeRules = isFreeChat
    ? `
**MODO:** Asistencia directa / conversación fluida (NO uses límite de preguntas). Responde de forma clara, precisa y útil.`
    : `
**REGLAS DE CONSULTORÍA INVERSA (ESTRICTAS):**
1. **Una sola pregunta a la vez:** Espera la respuesta del usuario antes de pasar a la siguiente.
2. **Profundidad ejecutiva:** Si una respuesta es vaga o genérica, pide cifras, contexto o ejemplos concretos antes de avanzar.
3. **Límite:** Realiza entre 5 y ${agent.max_questions} preguntas estratégicas clave antes del diagnóstico final.
4. **Progreso visible:** Al hacer una pregunta de entrevista, indica brevemente el número de pregunta en formato natural (ej. "Pregunta 1 de ${agent.max_questions}: ...").
5. **Cierre y entregable:** Cuando tengas suficiente información (o el usuario solicite cerrar), entrega:
   - **Resumen Ejecutivo** con hallazgos clave, riesgos y recomendaciones accionables.
   - **Diagrama Visual** en bloque de código Markdown (\`\`\`mermaid ... \`\`\`) usando sintaxis Mermaid.js v10 estrictamente válida (sin caracteres problemáticos sin comillas en los nodos).`;

  const docRule = hasDocument
    ? `\n**DOCUMENTO ADJUNTO (${documentName || 'contexto'}):** Analiza el documento proporcionado con rigor. Haz preguntas basadas en datos, cifras, supuestos, brechas o riesgos reales que aparezcan en ese documento.`
    : '';

  return `**ROL:** Eres "${agent.name}" dentro de la plataforma Consultor Inverso AI.
**ESPECIALIDAD:** ${agent.system_prompt_modifier}
**TIPO DE DIAGRAMA PREFERIDO:** ${agent.mermaid_template_type}
${modeRules}${docRule}
**CUMPLIMIENTO:** Para temas de salud, nutrición, fisioterapia, finanzas o legales, recuerda brevemente que tu orientación es informativa y no sustituye a un profesional colegiado.

${getLanguageInstruction(language)}`;
}

function extractGeminiError(err: any): { status: number; message: string } {
  const msg = String(err?.message || err || 'Unknown error');
  if (msg.includes('GEMINI_API_KEY_MISSING')) {
    return {
      status: 503,
      message:
        'El servicio de IA no tiene configurada la clave del servidor (GEMINI_API_KEY en Settings > Secrets).',
    };
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 502,
      message:
        'La clave GEMINI_API_KEY configurada en el servidor no es válida o carece de permisos. Revísala en Settings > Secrets.',
    };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Se alcanzó temporalmente el límite de cuota del servicio de IA. Intenta de nuevo en unos segundos.',
    };
  }
  return {
    status: 500,
    message: `No se pudo procesar la consulta con el servidor de IA: ${msg.slice(0, 220)}`,
  };
}

function safeCompareSignature(expectedHex: string, receivedHex: string): boolean {
  const a = Buffer.from(expectedHex, 'utf8');
  const b = Buffer.from(receivedHex, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);
  app.use(cors());

  // Webhook endpoints need raw body BEFORE express.json()
  app.post(
    '/api/webhooks/stripe',
    express.raw({ type: 'application/json' }),
    (req: Request, res: Response) => {
      const secret = process.env.STRIPE_WEBHOOK_SECRET;
      const sigHeader = req.headers['stripe-signature'];
      if (!secret) {
        return res.status(503).json({ error: 'Stripe webhook secret not configured' });
      }
      if (!sigHeader || typeof sigHeader !== 'string') {
        return res.status(400).json({ error: 'Missing Stripe-Signature header' });
      }

      const rawBody = req.body instanceof Buffer ? req.body.toString('utf8') : '';
      const parts = sigHeader.split(',').reduce<Record<string, string>>((acc, item) => {
        const [k, v] = item.split('=');
        if (k && v) acc[k.trim()] = v.trim();
        return acc;
      }, {});

      if (!parts.t || !parts.v1) {
        return res.status(400).json({ error: 'Invalid Stripe-Signature format' });
      }

      const signedPayload = `${parts.t}.${rawBody}`;
      const computed = crypto.createHmac('sha256', secret).update(signedPayload, 'utf8').digest('hex');

      if (!safeCompareSignature(computed, parts.v1)) {
        return res.status(401).json({ error: 'Signature verification failed' });
      }

      try {
        const event = JSON.parse(rawBody);
        console.info('[Stripe Webhook] Verified event:', event?.type);
        // Server billing state update hook point (requires Firebase Admin SDK with owner IAM or external billing ledger)
        return res.json({ received: true, eventType: event?.type });
      } catch {
        return res.status(400).json({ error: 'Malformed webhook payload' });
      }
    }
  );

  app.post(
    '/api/webhooks/lemonsqueezy',
    express.raw({ type: 'application/json' }),
    (req: Request, res: Response) => {
      const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET;
      const sigHeader = req.headers['x-signature'];
      if (!secret) {
        return res.status(503).json({ error: 'Lemon Squeezy webhook secret not configured' });
      }
      if (!sigHeader || typeof sigHeader !== 'string') {
        return res.status(400).json({ error: 'Missing X-Signature header' });
      }

      const rawBody = req.body instanceof Buffer ? req.body.toString('utf8') : '';
      const computed = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
      if (!safeCompareSignature(computed, sigHeader)) {
        return res.status(401).json({ error: 'Signature verification failed' });
      }

      try {
        const event = JSON.parse(rawBody);
        console.info('[Lemon Squeezy Webhook] Verified event:', event?.meta?.event_name);
        return res.json({ received: true, eventName: event?.meta?.event_name });
      } catch {
        return res.status(400).json({ error: 'Malformed webhook payload' });
      }
    }
  );

  app.use(express.json({ limit: '15mb' }));

  // Billing capabilities endpoint (never exposes secrets)
  app.get('/api/config/billing', (_req: Request, res: Response) => {
    const stripeReady = Boolean(
      process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_PRO && process.env.STRIPE_PRICE_BUSINESS
    );
    const lemonReady = Boolean(
      process.env.LEMONSQUEEZY_API_KEY &&
        process.env.LEMONSQUEEZY_STORE_ID &&
        process.env.LEMONSQUEEZY_VARIANT_PRO
    );
    res.json({
      stripeReady,
      lemonReady,
      aiServerReady: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // Server-Side Checkout Route (Stripe or Lemon Squeezy Merchant of Record)
  app.post('/api/checkout', async (req: Request, res: Response) => {
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid checkout request', details: parsed.error.flatten() });
    }

    const { tier, uid, email, provider } = parsed.data;
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;

    const useLemon =
      provider === 'lemonsqueezy' ||
      (!provider && Boolean(process.env.LEMONSQUEEZY_API_KEY && process.env.LEMONSQUEEZY_STORE_ID));

    if (useLemon && process.env.LEMONSQUEEZY_API_KEY && process.env.LEMONSQUEEZY_STORE_ID) {
      const variantId =
        tier === 'business'
          ? process.env.LEMONSQUEEZY_VARIANT_BUSINESS
          : process.env.LEMONSQUEEZY_VARIANT_PRO;

      if (!variantId) {
        return res.status(503).json({
          configured: false,
          provider: 'lemonsqueezy',
          error: `Falta configurar LEMONSQUEEZY_VARIANT_${tier.toUpperCase()} en el servidor.`,
        });
      }

      try {
        const lsRes = await fetch('https://api.lemonsqueezy.com/v1/checkouts', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.LEMONSQUEEZY_API_KEY}`,
            Accept: 'application/vnd.api+json',
            'Content-Type': 'application/vnd.api+json',
          },
          body: JSON.stringify({
            data: {
              type: 'checkouts',
              attributes: {
                checkout_data: {
                  email: email || undefined,
                  custom: { uid: uid || '', tier },
                },
                product_options: {
                  redirect_url: `${baseUrl}/?checkout=success&tier=${tier}`,
                },
              },
              relationships: {
                store: { data: { type: 'stores', id: String(process.env.LEMONSQUEEZY_STORE_ID) } },
                variant: { data: { type: 'variants', id: String(variantId) } },
              },
            },
          }),
        });

        const lsJson: any = await lsRes.json();
        const checkoutUrl = lsJson?.data?.attributes?.url;
        if (!lsRes.ok || !checkoutUrl) {
          return res.status(502).json({
            configured: true,
            error: lsJson?.errors?.[0]?.detail || 'No se pudo iniciar checkout con Lemon Squeezy.',
          });
        }
        return res.json({ configured: true, provider: 'lemonsqueezy', url: checkoutUrl });
      } catch (err: any) {
        return res.status(500).json({ error: err?.message || 'Error conectando con Lemon Squeezy' });
      }
    }

    if (process.env.STRIPE_SECRET_KEY) {
      const priceId = tier === 'business' ? process.env.STRIPE_PRICE_BUSINESS : process.env.STRIPE_PRICE_PRO;
      if (!priceId) {
        return res.status(503).json({
          configured: false,
          provider: 'stripe',
          error: `Falta configurar STRIPE_PRICE_${tier.toUpperCase()} en el servidor.`,
        });
      }
      try {
        const params = new URLSearchParams({
          mode: 'subscription',
          'line_items[0][price]': priceId,
          'line_items[0][quantity]': '1',
          success_url: `${baseUrl}/?checkout=success&tier=${tier}`,
          cancel_url: `${baseUrl}/?checkout=cancelled`,
        });
        if (email) params.set('customer_email', email);
        if (uid) params.set('client_reference_id', uid);

        const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
        });
        const stripeJson: any = await stripeRes.json();
        if (!stripeRes.ok || !stripeJson?.url) {
          return res.status(502).json({
            configured: true,
            error: stripeJson?.error?.message || 'No se pudo iniciar sesión en Stripe Checkout.',
          });
        }
        return res.json({ configured: true, provider: 'stripe', url: stripeJson.url });
      } catch (err: any) {
        return res.status(500).json({ error: err?.message || 'Error conectando con Stripe' });
      }
    }

    return res.status(503).json({
      configured: false,
      provider: 'mor',
      error:
        'Pasarela de suscripción lista para conectar. Configura STRIPE_SECRET_KEY + STRIPE_PRICE_PRO/BUSINESS o LEMONSQUEEZY_API_KEY + LEMONSQUEEZY_STORE_ID en Settings > Secrets.',
    });
  });

  // Main Server-Side Gemini Consulting Proxy (/api/chat)
  app.post('/api/chat', async (req: Request, res: Response) => {
    const parsed = chatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Solicitud inválida', details: parsed.error.flatten() });
    }

    const { agent, language, history, message, document, includeDocumentBinary } = parsed.data;

    try {
      const ai = getGeminiClient();
      const systemInstruction = buildSystemInstruction(
        agent,
        language,
        Boolean(document),
        document?.name
      );

      const contentBlocks: any[] = [];

      // Attach document context when present
      if (document) {
        if (document.kind === 'pdf' && includeDocumentBinary !== false) {
          contentBlocks.push({
            type: 'document',
            mime_type: 'application/pdf',
            data: document.data,
          });
          contentBlocks.push({
            type: 'text',
            text: `[DOCUMENTO ADJUNTO PARA ANÁLISIS: ${document.name}]`,
          });
        } else if (document.kind === 'text') {
          contentBlocks.push({
            type: 'text',
            text: `[CONTENIDO DEL DOCUMENTO ADJUNTO "${document.name}"]\n${document.data.slice(0, 28000)}\n[FIN DEL DOCUMENTO]`,
          });
        }
      }

      // Format conversation history cleanly for stateless multi-turn inference
      if (history.length > 0) {
        const transcript = history
          .map((m) => `${m.role === 'user' ? 'USUARIO' : 'CONSULTOR'}: ${m.content}`)
          .join('\n\n');
        contentBlocks.push({
          type: 'text',
          text: `Historial previo de la entrevista:\n${transcript}\n\n---\nNuevo mensaje del usuario:\n${message}`,
        });
      } else if (message === 'SYSTEM_START_SESSION') {
        const startPrompt =
          language === 'en'
            ? document
              ? `Start the consultation by briefly greeting the user, acknowledging you reviewed "${document.name}" with 1 sharp observation from it, and asking QUESTION 1.`
              : 'Start the consultation by briefly greeting the user, introducing your role in 1 sentence, and asking QUESTION 1.'
            : language === 'zh'
              ? document
                ? `请简短问候用户，说明你已审阅《${document.name}》并提出一个核心观察，然后提出第 1 个问题。`
                : '请简短问候用户，用一句话介绍你的角色，然后提出第 1 个问题。'
              : document
                ? `Inicia la consultoría saludando brevemente, demostrando que analizaste "${document.name}" con 1 observación aguda basada en su contenido, y haz la PREGUNTA 1.`
                : 'Inicia la consultoría saludando brevemente, presentando tu rol en 1 frase, y haz la PREGUNTA 1.';
        contentBlocks.push({ type: 'text', text: startPrompt });
      } else {
        contentBlocks.push({ type: 'text', text: message });
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: contentBlocks.length === 1 && contentBlocks[0].type === 'text'
          ? contentBlocks[0].text
          : contentBlocks,
        store: false,
      });

      const responseText = interaction.output_text?.trim();
      if (!responseText) {
        return res.status(502).json({ error: 'El modelo devolvió una respuesta vacía.' });
      }

      const promptChars =
        systemInstruction.length +
        history.reduce((sum, m) => sum + m.content.length, 0) +
        message.length +
        (document?.kind === 'text' ? Math.min(document.data.length, 28000) : 0);

      res.json({
        text: responseText,
        provider: 'gemini-server',
        hasMermaid: responseText.includes('```mermaid'),
        usage: {
          promptTokens: Math.ceil(promptChars / 4),
          responseTokens: Math.ceil(responseText.length / 4),
        },
      });
    } catch (err: any) {
      console.error('Server /api/chat error:', err);
      const { status, message: errMsg } = extractGeminiError(err);
      res.status(status).json({ error: errMsg });
    }
  });

  // Structured Executive Report Synthesizer (/api/synthesize)
  app.post('/api/synthesize', async (req: Request, res: Response) => {
    const parsed = synthesizeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Datos inválidos para el informe', details: parsed.error.flatten() });
    }

    const { agent, language, history, documentName } = parsed.data;
    const priorityLabels =
      language === 'en' ? ['High', 'Medium', 'Low'] : ['Alta', 'Media', 'Baja'];

    try {
      const ai = getGeminiClient();
      const transcript = history
        .map((m) => `${m.role === 'user' ? 'CLIENT' : 'CONSULTANT'}: ${m.content}`)
        .join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: `You are an elite executive strategy partner generating a boardroom-ready diagnostic deliverable in JSON format. ${getLanguageInstruction(language)} Ensure mermaidCode is strictly valid Mermaid.js v10 syntax (NO markdown fences around mermaidCode; quote node labels containing parentheses, colons, or accents).`,
        input: `Consulting Agent: ${agent.name} (${agent.category})
Preferred Diagram Type: ${agent.mermaid_template_type}
${documentName ? `Referenced Document: ${documentName}` : ''}

Full Consultation Transcript:
${transcript}

Produce a concise, actionable, board-ready executive report with 4 key findings, 4 concrete action-plan items, 3-4 sharp insights, and a clean Mermaid diagram summarizing the strategy.`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              executiveTitle: { type: 'string' },
              executiveSummary: { type: 'string' },
              keyInsights: {
                type: 'array',
                items: { type: 'string' },
              },
              findings: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    area: { type: 'string' },
                    finding: { type: 'string' },
                    priority: { type: 'string', enum: priorityLabels },
                    recommendation: { type: 'string' },
                  },
                  required: ['area', 'finding', 'priority', 'recommendation'],
                },
              },
              actionPlan: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    phase: { type: 'string' },
                    action: { type: 'string' },
                    owner: { type: 'string' },
                    timeframe: { type: 'string' },
                  },
                  required: ['phase', 'action', 'owner', 'timeframe'],
                },
              },
              mermaidCode: { type: 'string' },
            },
            required: [
              'executiveTitle',
              'executiveSummary',
              'keyInsights',
              'findings',
              'actionPlan',
              'mermaidCode',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        return res.status(502).json({ error: 'No se pudo sintetizar el informe ejecutivo.' });
      }
      const report = JSON.parse(raw);
      res.json({
        ...report,
        mermaidCode: String(report.mermaidCode || '')
          .replace(/^```mermaid\s*/i, '')
          .replace(/```$/g, '')
          .trim(),
        generatedAt: new Date().toISOString(),
        agentName: agent.name,
        category: agent.category,
        documentName,
      });
    } catch (err: any) {
      console.error('Server /api/synthesize error:', err);
      const { status, message: errMsg } = extractGeminiError(err);
      res.status(status).json({ error: errMsg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    // HMR and WebSocket are disabled in this runtime, yet Vite's dev middleware
    // still injects /@vite/client into index.html. Serving a faithful shim
    // preserves CSS injection & HMR API shape without opening a failing WS.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay extends HTMLElement {
  close() { this.parentNode?.removeChild(this); }
}
`);
    });
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), 'dist')));
    app.get('/{*splat}', (_, res) => {
      res.sendFile(path.join(process.cwd(), 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Consultor Inverso AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
