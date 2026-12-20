import React, { useState } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { Agent, Language } from '../types';

interface DisclaimerModalProps {
  agent: Agent | null;
  type: 'legal' | 'health' | 'financial' | null;
  language: Language;
  isLight: boolean;
  onAccept: () => void;
  onCancel: () => void;
}

const COPY = {
  legal: {
    es: {
      title: 'Aviso Legal Obligatorio',
      body: 'Este agente ofrece orientación informativa basada en IA para estructurar ideas, acuerdos preliminares y preguntas clave. No constituye asesoramiento jurídico ni sustituye la consulta con un abogado colegiado en tu jurisdicción.',
      check: 'Entiendo que este servicio es meramente informativo y no sustituye asesoría legal profesional.',
      accept: 'Aceptar y continuar',
      cancel: 'Cancelar',
    },
    en: {
      title: 'Mandatory Legal Disclaimer',
      body: 'This agent provides informational AI guidance to structure ideas, preliminary terms, and key questions. It does not constitute legal advice and does not replace consultation with a licensed attorney in your jurisdiction.',
      check: 'I understand this service is informational only and does not replace professional legal counsel.',
      accept: 'Accept and continue',
      cancel: 'Cancel',
    },
    zh: {
      title: '法律免责声明',
      body: '本代理仅提供基于 AI 的信息性指导，用于梳理条款与问题，不构成正式法律意见，也不替代执业律师的专业建议。',
      check: '我已了解本服务仅供信息参考，不替代执业律师咨询。',
      accept: '同意并继续',
      cancel: '取消',
    },
  },
  health: {
    es: {
      title: 'Aviso de Salud y Bienestar',
      body: 'Este agente ofrece información educativa general sobre hábitos, nutrición, ergonomía o bienestar emocional. No realiza diagnósticos médicos, prescripciones ni tratamientos, y no sustituye la evaluación de un médico, nutricionista, fisioterapeuta o psicólogo colegiado.',
      check: 'Entiendo que este servicio es informativo y consultaré a un profesional de salud colegiado ante cualquier síntoma o decisión clínica.',
      accept: 'Aceptar y continuar',
      cancel: 'Cancelar',
    },
    en: {
      title: 'Health & Wellness Disclaimer',
      body: 'This agent shares general educational information on habits, nutrition, ergonomics, or emotional well-being. It does not diagnose, prescribe, or treat medical conditions and does not replace a licensed healthcare professional.',
      check: 'I understand this guidance is informational only and will consult a licensed healthcare provider for medical decisions.',
      accept: 'Accept and continue',
      cancel: 'Cancel',
    },
    zh: {
      title: '健康与医疗免责声明',
      body: '本代理提供一般性的健康教育信息，不进行医疗诊断、处方或治疗，也不能替代执业医师、营养师或心理专家的评估。',
      check: '我理解本内容仅供参考，医疗决定将咨询执业专业人士。',
      accept: '同意并继续',
      cancel: '取消',
    },
  },
  financial: {
    es: {
      title: 'Aviso de Orientación Financiera',
      body: 'Este agente ayuda a estructurar presupuestos y metas financieras con fines educativos. No constituye asesoramiento financiero regulado ni recomendación de inversión.',
      check: 'Entiendo que esta información es educativa y no constituye asesoría financiera regulada.',
      accept: 'Aceptar y continuar',
      cancel: 'Cancelar',
    },
    en: {
      title: 'Financial Guidance Disclaimer',
      body: 'This agent helps structure budgets and personal goals for educational purposes. It does not constitute regulated financial advice or investment recommendations.',
      check: 'I understand this guidance is educational only and not regulated financial advice.',
      accept: 'Accept and continue',
      cancel: 'Cancel',
    },
    zh: {
      title: '财务信息免责声明',
      body: '本代理仅用于教育目的协助梳理预算与财务目标，不构成受监管的财务建议或投资推荐。',
      check: '我理解本内容仅供学习参考，不构成投资建议。',
      accept: '同意并继续',
      cancel: '取消',
    },
  },
};

const DisclaimerModal: React.FC<DisclaimerModalProps> = ({
  agent,
  type,
  language,
  isLight,
  onAccept,
  onCancel,
}) => {
  const [checked, setChecked] = useState(false);

  if (!agent || !type) return null;
  const c = COPY[type][language];

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-fade-in">
      <div
        className={`w-full max-w-lg rounded-xl border p-6 space-y-5 ${
          isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-slate-900 border-slate-700 text-slate-100'
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <h3 className="text-base font-semibold">{c.title}</h3>
              <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                {agent.name}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setChecked(false);
              onCancel();
            }}
            className="p-1 opacity-70 hover:opacity-100"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className={`text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
          {c.body}
        </p>

        <label className="flex items-start gap-3 text-sm cursor-pointer select-none">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            className="mt-1 w-4 h-4 accent-sky-600 shrink-0"
          />
          <span className={isLight ? 'text-slate-700' : 'text-slate-200'}>{c.check}</span>
        </label>

        <div className="flex justify-end gap-3 pt-2">
          <button
            onClick={() => {
              setChecked(false);
              onCancel();
            }}
            className={`px-4 py-2 text-sm font-medium rounded-lg border transition-colors ${
              isLight ? 'border-slate-300 text-slate-700 hover:bg-slate-100' : 'border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {c.cancel}
          </button>
          <button
            disabled={!checked}
            onClick={() => {
              setChecked(false);
              onAccept();
            }}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors"
          >
            {c.accept}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DisclaimerModal;
