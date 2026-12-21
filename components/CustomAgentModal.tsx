import React, { useState } from 'react';
import { X, Plus, Check } from 'lucide-react';
import { Agent, Language } from '../types';
import { PASTEL_CARD_THEMES } from '../constants/visualAssets';

interface CustomAgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  isLight: boolean;
  onSave: (agent: Omit<Agent, 'id'>) => Promise<void>;
}

const DIAGRAM_TYPES = [
  'graph TD',
  'flowchart LR',
  'mindmap',
  'timeline',
  'quadrantChart',
  'sequenceDiagram',
  'stateDiagram-v2',
  'gantt',
  'erDiagram',
];

const ICONS = ['🎯', '🧭', '📊', '🧠', '🛡️', '⚙️', '💼', '🚀', '📈', '📝'];

const CustomAgentModal: React.FC<CustomAgentModalProps> = ({
  isOpen,
  onClose,
  language,
  isLight,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Estrategia Interna');
  const [description, setDescription] = useState('');
  const [avatarIcon, setAvatarIcon] = useState('🎯');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [mermaidType, setMermaidType] = useState('graph TD');
  const [maxQuestions, setMaxQuestions] = useState(6);
  const [cardTheme, setCardTheme] = useState<string>('sky');
  const [requiresDisclaimer, setRequiresDisclaimer] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;
  const isEn = language === 'en';
  const isZh = language === 'zh';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || systemPrompt.trim().length < 10) {
      setError(
        isEn
          ? 'Please enter an agent name and at least 10 characters of instructions.'
          : 'Ingresa un nombre y al menos 10 caracteres en las instrucciones del agente.'
      );
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        name: name.trim(),
        category: category.trim() || 'Personalizados',
        description: description.trim() || name.trim(),
        avatar_icon: avatarIcon,
        system_prompt_modifier: systemPrompt.trim(),
        mermaid_template_type: mermaidType,
        max_questions: maxQuestions,
        isCustom: true,
        requiresDisclaimer,
        disclaimerType: requiresDisclaimer ? 'legal' : null,
        cardTheme,
      });
      setName('');
      setDescription('');
      setSystemPrompt('');
      setCardTheme('sky');
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Error guardando el agente personalizado.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div
        className={`w-full max-w-xl max-h-[90vh] flex flex-col rounded-xl border overflow-hidden ${
          isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-slate-900 border-slate-700 text-slate-100'
        }`}
      >
        <div className={`px-6 py-4 border-b flex items-center justify-between ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
          <h2 className="text-base font-bold">
            {isEn ? 'Create custom consultant' : 'Crear agente consultivo a medida'}
          </h2>
          <button onClick={onClose} className="p-1 opacity-70 hover:opacity-100" aria-label="Cerrar">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-sm">
          <div>
            <label className="block text-xs font-medium mb-1">{isEn ? 'Icon' : isZh ? '图标' : 'Icono'}</label>
            <div className="flex flex-wrap gap-1.5">
              {ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setAvatarIcon(ic)}
                  className={`w-9 h-9 rounded-lg border text-lg flex items-center justify-center transition-colors ${
                    avatarIcon === ic
                      ? 'border-sky-500 bg-sky-500/15'
                      : isLight
                        ? 'border-slate-200 hover:bg-slate-100'
                        : 'border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  {ic}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">
              {isEn ? 'Card pastel background (10 presets)' : isZh ? '卡片柔和背景色（10 款预设）' : 'Color / fondo pastel de la tarjeta (10 opciones)'}
            </label>
            <div className="grid grid-cols-5 gap-2">
              {PASTEL_CARD_THEMES.map((preset) => {
                const selected = cardTheme === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setCardTheme(preset.id)}
                    title={preset.label[language]}
                    className={`group flex flex-col items-center gap-1 p-1.5 rounded-xl border transition-all ${
                      selected
                        ? `border-cyan-500 ring-2 ${preset.ringClass} ${isLight ? 'bg-slate-100' : 'bg-slate-800/80'}`
                        : isLight
                          ? 'border-slate-200 hover:border-slate-400'
                          : 'border-slate-700/80 hover:border-slate-500'
                    }`}
                  >
                    <span
                      className="w-full h-7 rounded-lg flex items-center justify-center border border-black/10"
                      style={{ background: preset.swatchStyle }}
                    >
                      {selected && <Check className="w-3.5 h-3.5 text-slate-900" />}
                    </span>
                    <span className="text-[10px] font-medium truncate w-full text-center">
                      {preset.label[language]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">{isEn ? 'Agent Name' : 'Nombre del Agente'}</label>
              <input
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isEn ? 'e.g. SaaS Pricing Strategist' : 'Ej. Auditor de Pricing SaaS'}
                className={`w-full px-3 py-2 rounded-lg border outline-none ${
                  isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-950 border-slate-700'
                }`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{isEn ? 'Category' : 'Categoría'}</label>
              <input
                type="text"
                maxLength={60}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border outline-none ${
                  isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-950 border-slate-700'
                }`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">{isEn ? 'Short Description' : 'Descripción breve'}</label>
            <input
              type="text"
              required
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={isEn ? 'What does this consultant diagnose?' : '¿Qué problema diagnostica este agente?'}
              className={`w-full px-3 py-2 rounded-lg border outline-none ${
                isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-950 border-slate-700'
              }`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              {isEn ? 'Interview Methodology / Instructions' : 'Metodología de entrevista e instrucciones'}
            </label>
            <textarea
              required
              rows={4}
              maxLength={2000}
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder={
                isEn
                  ? 'Act as a senior pricing strategist. Ask about CAC, LTV, churn, willingness to pay...'
                  : 'Actúa como especialista en pricing B2B. Pregunta por CAC, LTV, churn y disposición de pago...'
              }
              className={`w-full px-3 py-2 rounded-lg border outline-none resize-none ${
                isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-950 border-slate-700'
              }`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">{isEn ? 'Mermaid Diagram Type' : 'Tipo de Diagrama'}</label>
              <select
                value={mermaidType}
                onChange={(e) => setMermaidType(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border outline-none ${
                  isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-950 border-slate-700'
                }`}
              >
                {DIAGRAM_TYPES.map((dt) => (
                  <option key={dt} value={dt}>{dt}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                {isEn ? 'Max Questions (0 = open chat)' : 'Máximo de preguntas (0 = libre)'}
              </label>
              <input
                type="number"
                min={0}
                max={15}
                value={maxQuestions}
                onChange={(e) => setMaxQuestions(Number(e.target.value))}
                className={`w-full px-3 py-2 rounded-lg border outline-none tabular-nums ${
                  isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-950 border-slate-700'
                }`}
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs cursor-pointer select-none">
            <input
              type="checkbox"
              checked={requiresDisclaimer}
              onChange={(e) => setRequiresDisclaimer(e.target.checked)}
              className="w-4 h-4 accent-sky-600"
            />
            <span>
              {isEn
                ? 'Require informational disclaimer before session (legal/health/financial)'
                : 'Mostrar aviso legal obligatorio antes de iniciar (salud, legal o finanzas)'}
            </span>
          </label>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 rounded-lg border font-medium ${
                isLight ? 'border-slate-300 text-slate-700' : 'border-slate-700 text-slate-300'
              }`}
            >
              {isEn ? 'Cancel' : 'Cancelar'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              {saving ? '...' : isEn ? 'Save agent' : 'Guardar agente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CustomAgentModal;
