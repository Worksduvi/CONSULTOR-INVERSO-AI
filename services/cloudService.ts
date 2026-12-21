import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  Agent,
  AppSettings,
  ConsultationSession,
  Language,
  Message,
  UserProfile,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

const CURRENT_MONTH = () => new Date().toISOString().slice(0, 7);

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `id_${Date.now()}`;
}

export function extractFirstMermaid(text: string): string | undefined {
  const match = text.match(/```mermaid([\s\S]*?)```/i);
  return match?.[1]?.trim().slice(0, 20000);
}

function toDate(value: any): Date {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return new Date();
}

export async function ensureUserProfile(
  user: User,
  defaults: { language: Language; theme: AppSettings['theme'] }
): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const currentMonth = CURRENT_MONTH();
      let monthlySessionsUsed = Number(data.monthlySessionsUsed || 0);
      let lastSessionMonth = String(data.lastSessionMonth || currentMonth);

      if (lastSessionMonth !== currentMonth) {
        monthlySessionsUsed = 0;
        lastSessionMonth = currentMonth;
        await updateDoc(ref, {
          monthlySessionsUsed: 0,
          lastSessionMonth: currentMonth,
          updatedAt: serverTimestamp(),
        });
      }

      return {
        uid: user.uid,
        email: String(data.email || user.email || ''),
        displayName: String(data.displayName || user.displayName || 'Consultor'),
        photoURL: data.photoURL ? String(data.photoURL) : user.photoURL || undefined,
        subscriptionTier: (data.subscriptionTier || 'free') as UserProfile['subscriptionTier'],
        isPro: Boolean(data.isPro),
        language: (data.language || defaults.language) as Language,
        theme: (data.theme || defaults.theme) as AppSettings['theme'],
        monthlySessionsUsed,
        lastSessionMonth,
        whiteLabelBrand: data.whiteLabelBrand ? String(data.whiteLabelBrand) : undefined,
      };
    }

    const safeEmail = (user.email && user.email.trim().length >= 3
      ? user.email.trim()
      : `${user.uid}@users.noreply`
    ).slice(0, 254);

    const safeDisplayName = (
      user.displayName?.trim() ||
      user.email?.split('@')[0] ||
      'Consultor'
    ).slice(0, 100);

    const newProfile = {
      uid: user.uid,
      email: safeEmail,
      displayName: safeDisplayName,
      ...(user.photoURL ? { photoURL: user.photoURL.slice(0, 500) } : {}),
      subscriptionTier: 'free',
      isPro: false,
      language: defaults.language,
      theme: defaults.theme,
      monthlySessionsUsed: 0,
      lastSessionMonth: CURRENT_MONTH(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, newProfile);
    return {
      uid: user.uid,
      email: newProfile.email,
      displayName: newProfile.displayName,
      photoURL: user.photoURL || undefined,
      subscriptionTier: 'free',
      isPro: false,
      language: defaults.language,
      theme: defaults.theme,
      monthlySessionsUsed: 0,
      lastSessionMonth: newProfile.lastSessionMonth,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  patch: Partial<Pick<UserProfile, 'displayName' | 'language' | 'theme' | 'whiteLabelBrand' | 'monthlySessionsUsed' | 'lastSessionMonth'>>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const cleanPatch: Record<string, any> = { updatedAt: serverTimestamp() };
    if (patch.displayName !== undefined) cleanPatch.displayName = patch.displayName.slice(0, 100);
    if (patch.language !== undefined) cleanPatch.language = patch.language;
    if (patch.theme !== undefined) cleanPatch.theme = patch.theme;
    if (patch.whiteLabelBrand !== undefined) cleanPatch.whiteLabelBrand = patch.whiteLabelBrand.slice(0, 120);
    if (patch.monthlySessionsUsed !== undefined) cleanPatch.monthlySessionsUsed = patch.monthlySessionsUsed;
    if (patch.lastSessionMonth !== undefined) cleanPatch.lastSessionMonth = patch.lastSessionMonth;
    await updateDoc(doc(db, 'users', uid), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminSetSubscriptionTier(
  uid: string,
  tier: UserProfile['subscriptionTier']
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      subscriptionTier: tier,
      isPro: tier !== 'free',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCloudSession(
  uid: string,
  agent: Agent,
  language: Language,
  disclaimerAccepted: boolean,
  documentName?: string
): Promise<string> {
  const sessionId = sanitizeId(`sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const path = `users/${uid}/sessions/${sessionId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'sessions', sessionId), {
      ownerId: uid,
      agentId: String(agent.id).slice(0, 64),
      agentName: agent.name.slice(0, 120),
      agentCategory: (agent.category || 'General').slice(0, 80),
      agentIcon: (agent.avatar_icon || '💼').slice(0, 16),
      mermaidType: (agent.mermaid_template_type || 'graph TD').slice(0, 40),
      title: `${agent.name} · ${new Date().toLocaleDateString()}`.slice(0, 180),
      language,
      status: 'active',
      ...(documentName ? { documentName: documentName.slice(0, 180) } : {}),
      messageCount: 0,
      disclaimerAccepted,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return sessionId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function appendCloudMessage(
  uid: string,
  sessionId: string,
  message: Message,
  newMessageCount: number,
  options?: { markCompleted?: boolean; latestMermaid?: string; documentName?: string; title?: string }
): Promise<void> {
  const msgId = sanitizeId(`msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const msgPath = `users/${uid}/sessions/${sessionId}/messages/${msgId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'sessions', sessionId, 'messages', msgId), {
      ownerId: uid,
      role: message.role,
      content: message.content.slice(0, 40000),
      hasMermaid: Boolean(message.hasMermaid || message.content.includes('```mermaid')),
      ...(message.documentName ? { documentName: message.documentName.slice(0, 180) } : {}),
      createdAt: serverTimestamp(),
    });

    const sessionUpdate: Record<string, any> = {
      messageCount: Math.min(newMessageCount, 5000),
      updatedAt: serverTimestamp(),
    };
    if (options?.markCompleted) sessionUpdate.status = 'completed';
    if (options?.latestMermaid) sessionUpdate.latestMermaid = options.latestMermaid.slice(0, 20000);
    if (options?.documentName) sessionUpdate.documentName = options.documentName.slice(0, 180);
    if (options?.title) sessionUpdate.title = options.title.slice(0, 180);

    await updateDoc(doc(db, 'users', uid, 'sessions', sessionId), sessionUpdate);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, msgPath);
  }
}

export async function listCloudSessions(uid: string): Promise<ConsultationSession[]> {
  const path = `users/${uid}/sessions`;
  try {
    const q = query(
      collection(db, 'users', uid, 'sessions'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId),
        agentId: String(data.agentId),
        agentName: String(data.agentName),
        agentCategory: String(data.agentCategory || 'General'),
        agentIcon: String(data.agentIcon || '💼'),
        mermaidType: String(data.mermaidType || 'graph TD'),
        title: String(data.title || data.agentName),
        language: (data.language || 'es') as Language,
        status: (data.status || 'active') as 'active' | 'completed',
        documentName: data.documentName ? String(data.documentName) : undefined,
        latestMermaid: data.latestMermaid ? String(data.latestMermaid) : undefined,
        messageCount: Number(data.messageCount || 0),
        disclaimerAccepted: Boolean(data.disclaimerAccepted),
        createdAt: toDate(data.createdAt),
        updatedAt: toDate(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadSessionMessages(uid: string, sessionId: string): Promise<Message[]> {
  const path = `users/${uid}/sessions/${sessionId}/messages`;
  try {
    const q = query(
      collection(db, 'users', uid, 'sessions', sessionId, 'messages'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'asc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        role: (data.role || 'model') as 'user' | 'model',
        content: String(data.content || ''),
        hasMermaid: Boolean(data.hasMermaid),
        documentName: data.documentName ? String(data.documentName) : undefined,
        timestamp: toDate(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteCloudSession(uid: string, sessionId: string): Promise<void> {
  const path = `users/${uid}/sessions/${sessionId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'sessions', sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listCustomAgents(uid: string): Promise<Agent[]> {
  const path = `users/${uid}/customAgents`;
  try {
    const q = query(
      collection(db, 'users', uid, 'customAgents'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        category: String(data.category || 'Personalizados'),
        name: String(data.name),
        description: String(data.description),
        avatar_icon: String(data.avatarIcon || '🎯'),
        system_prompt_modifier: String(data.systemPromptModifier),
        mermaid_template_type: String(data.mermaidTemplateType || 'graph TD'),
        max_questions: Number(data.maxQuestions ?? 5),
        isCustom: true,
        requiresDisclaimer: Boolean(data.requiresDisclaimer),
        disclaimerType: data.requiresDisclaimer ? 'legal' : null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCustomAgent(
  uid: string,
  agent: Omit<Agent, 'id'> & { id?: string }
): Promise<Agent> {
  const agentId = sanitizeId(agent.id || `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `users/${uid}/customAgents/${agentId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'customAgents', agentId), {
      ownerId: uid,
      name: agent.name.trim().slice(0, 100),
      category: (agent.category || 'Personalizados').trim().slice(0, 60),
      description: agent.description.trim().slice(0, 300),
      avatarIcon: (agent.avatar_icon || '🎯').slice(0, 16),
      systemPromptModifier: agent.system_prompt_modifier.trim().slice(0, 2000),
      mermaidTemplateType: (agent.mermaid_template_type || 'graph TD').slice(0, 40),
      maxQuestions: Math.min(Math.max(Number(agent.max_questions || 5), 0), 15),
      requiresDisclaimer: Boolean(agent.requiresDisclaimer),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ...agent, id: agentId, isCustom: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCustomAgent(uid: string, agentId: string): Promise<void> {
  const path = `users/${uid}/customAgents/${agentId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customAgents', agentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitContentReport(
  reporterId: string,
  payload: {
    agentName: string;
    reason: 'harmful' | 'inaccurate' | 'medical_legal_risk' | 'offensive' | 'other';
    details: string;
    messageExcerpt: string;
  }
): Promise<void> {
  const reportId = sanitizeId(`rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `contentReports/${reportId}`;
  try {
    await setDoc(doc(db, 'contentReports', reportId), {
      reporterId,
      agentName: payload.agentName.slice(0, 120),
      reason: payload.reason,
      details: payload.details.trim().slice(0, 1000),
      messageExcerpt: payload.messageExcerpt.slice(0, 1500),
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
