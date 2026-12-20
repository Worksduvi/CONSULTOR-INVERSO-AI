import React, { useState } from 'react';
import { Flag, X, CheckCircle2 } from 'lucide-react';
import { Language, Message, UserProfile } from '../types';
import { submitContentReport } from '../services/cloudService';

interface ReportContentModalProps {
  message: Message | null;
  agentName: string;
  user: UserProfile | null;
  language: Language;
  isLight: boolean;
  onClose: () => void;
  onRequestSignIn: () => void;
}

const ReportContentModal: React.FC<ReportContentModalProps> = ({
  message,
  agentName,
  user,
  language,
  isLight,
  onClose,
  onRequestSignIn,
}) => {
  const [reason, setReason] = useState<'harmful' | 'inaccurate' | 'medical_legal_risk' | 'offensive' | 'other'>('inaccurate');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!message) return null;

  const isEn = language === 'en';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequestSignIn();
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await submitContentReport(user.uid, {
        agentName,
        reason,
        details,
        messageExcerpt: message.content.slice(0, 1500),
      });
      setSubmitted(true);
    } catch (err: any) {
      setError(err?.message || 'No se pudo enviar el reporte.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-fade-in">
      <div
        className={`w-full max-w-md rounded-xl border p-6 space-y-4 ${
          isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-slate-900 border-slate-700 text-slate-100'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4 text-red-500" />
            <h3 className="text-base font-semibold">
              {isEn ? 'Report generated content' : 'Denunciar contenido generado'}
            </h3>
          </div>
          <button onClick={onClose} className="p-1 opacity-70 hover:opacity-100" aria-label="Cerrar">
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="py-6 text-center space-y-3">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
            <p className="text-sm font-medium">
              {isEn ? 'Report saved for moderation review.' : 'Reporte registrado para revisión de moderación.'}
            </p>
            <button
              onClick={() => {
                setSubmitted(false);
                setDetails('');
                onClose();
              }}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-500"
            >
              {isEn ? 'Close' : 'Cerrar'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              {isEn
                ? 'Flag AI responses that violate our acceptable use policy, contain harmful advice, or include serious inaccuracies.'
                : 'Señala respuestas que incumplan nuestra política de uso aceptable, contengan consejos dañinos o errores graves.'}
            </p>

            <div>
              <label className="block text-xs font-medium mb-1.5">
                {isEn ? 'Reason' : 'Motivo'}
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as any)}
                className={`w-full px-3 py-2 text-sm rounded-lg border outline-none ${
                  isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-slate-700 text-white'
                }`}
              >
                <option value="inaccurate">{isEn ? 'Inaccurate or misleading' : 'Inexacto o engañoso'}</option>
                <option value="medical_legal_risk">{isEn ? 'Unsafe health/legal/financial advice' : 'Riesgo médico, legal o financiero'}</option>
                <option value="harmful">{isEn ? 'Harmful or dangerous content' : 'Contenido dañino o peligroso'}</option>
                <option value="offensive">{isEn ? 'Offensive or abusive' : 'Ofensivo o inapropiado'}</option>
                <option value="other">{isEn ? 'Other' : 'Otro'}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">
                {isEn ? 'Additional details (optional)' : 'Detalles adicionales (opcional)'}
              </label>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                rows={3}
                maxLength={1000}
                placeholder={isEn ? 'Briefly describe the issue...' : 'Describe brevemente el problema...'}
                className={`w-full px-3 py-2 text-sm rounded-lg border outline-none resize-none ${
                  isLight ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-slate-950 border-slate-700 text-white'
                }`}
              />
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}

            {!user && (
              <p className="text-xs text-amber-400">
                {isEn
                  ? 'Please sign in with Google to submit a tracked moderation report.'
                  : 'Inicia sesión con Google para registrar el reporte de moderación.'}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className={`px-4 py-2 text-sm font-medium rounded-lg border ${
                  isLight ? 'border-slate-300 text-slate-700' : 'border-slate-700 text-slate-300'
                }`}
              >
                {isEn ? 'Cancel' : 'Cancelar'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-red-600 hover:bg-red-500 text-white disabled:opacity-50"
              >
                {submitting ? '...' : user ? (isEn ? 'Submit report' : 'Enviar denuncia') : isEn ? 'Sign in' : 'Iniciar sesión'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ReportContentModal;
