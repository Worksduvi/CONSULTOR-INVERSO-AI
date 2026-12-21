// ============================================================================
// DEV_MODE_MODULE — MODO DESARROLLADOR (SOLO PRUEBAS INTERNAS)
//
// Para eliminar completamente el modo desarrollador antes de monetizar:
//   1. Elimina este archivo: /utils/devMode.ts
//   2. Busca y elimina los bloques marcados entre:
//        // DEV_MODE_START
//        // DEV_MODE_END
//      en /components/SettingsModal.tsx y /App.tsx
//   3. Elimina la clave localStorage 'ci_dev_mode' y 'ci_dev_custom_agents' si existen.
//
// IMPORTANTE: Este módulo opera únicamente en el cliente para pruebas de UX y
// nunca modifica suscripciones reales en Firestore ni omite reglas del servidor.
// ============================================================================

import { Agent } from '../types';

export const DEV_MODE_TAPS_REQUIRED = 10;

const DEV_MODE_KEY = 'ci_dev_mode';
const DEV_AGENTS_KEY = 'ci_dev_custom_agents';

export function isDevModeEnabled(): boolean {
  try {
    return localStorage.getItem(DEV_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setDevModeEnabled(enabled: boolean): void {
  try {
    if (enabled) {
      localStorage.setItem(DEV_MODE_KEY, '1');
    } else {
      localStorage.removeItem(DEV_MODE_KEY);
    }
  } catch {
    // Ignore storage restriction errors
  }
}

export function loadDevLocalAgents(): Agent[] {
  try {
    const raw = localStorage.getItem(DEV_AGENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDevLocalAgent(draft: Omit<Agent, 'id'>): Agent {
  const agent: Agent = {
    ...draft,
    id: `dev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    isCustom: true,
  };
  try {
    const next = [agent, ...loadDevLocalAgents()].slice(0, 30);
    localStorage.setItem(DEV_AGENTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage restriction errors
  }
  return agent;
}

export function deleteDevLocalAgent(agentId: string): void {
  try {
    const next = loadDevLocalAgents().filter((a) => String(a.id) !== agentId);
    localStorage.setItem(DEV_AGENTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage restriction errors
  }
}
