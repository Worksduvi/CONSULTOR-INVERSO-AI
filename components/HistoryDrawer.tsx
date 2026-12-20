import React from 'react';
import { X, Trash2, Clock, FileText, ArrowRight } from 'lucide-react';
import { ConsultationSession, Language, UserProfile } from '../types';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: ConsultationSession[];
  loading: boolean;
  user: UserProfile | null;
  language: Language;
  isLight: boolean;
  onSelectSession: (session: ConsultationSession) => void;
  onDeleteSession: (sessionId: string) => void;
  onSignIn: () => void;
}

const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  onClose,
  sessions,
  loading,
  user,
  language,
  isLight,
  onSelectSession,
  onDeleteSession,
  onSignIn,
}) => {
  if (!isOpen) return null;
  const isEn = language === 'en';

  return (
    <div className="fixed inset-0 z-[75] flex justify-end bg-black/55 backdrop-blur-sm animate-fade-in">
      <div className="flex-1" onClick={onClose} />
      <aside
        className={`w-full max-w-md h-full border-l flex flex-col ${
          isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-slate-950 border-slate-800 text-slate-100'
        }`}
      >
        <div className={`px-6 py-4 border-b flex items-center justify-between ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
          <div>
            <h2 className="text-base font-bold">
              {isEn ? 'Cloud History' : 'Historial en la nube'}
            </h2>
            <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              {isEn ? 'Synced across all your devices' : 'Sincronizado entre tus dispositivos'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 opacity-70 hover:opacity-100" aria-label="Cerrar">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {!user ? (
            <div className="py-12 px-4 text-center space-y-4">
              <Clock className="w-8 h-8 mx-auto opacity-40" />
              <p className={`text-sm ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                {isEn
                  ? 'Sign in with Google to save and resume your consulting diagnoses on any device.'
                  : 'Inicia sesión con Google para guardar y retomar tus diagnósticos en cualquier dispositivo.'}
              </p>
              <button
                onClick={onSignIn}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-sky-600 hover:bg-sky-500 text-white"
              >
                {isEn ? 'Sign in with Google' : 'Iniciar sesión con Google'}
              </button>
            </div>
          ) : loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`h-20 rounded-xl border animate-pulse ${
                    isLight ? 'bg-slate-100 border-slate-200' : 'bg-slate-900 border-slate-800'
                  }`}
                />
              ))}
            </div>
          ) : sessions.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2">
              <p className={`text-sm font-medium ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                {isEn ? 'No saved consultations yet' : 'Aún no tienes sesiones guardadas'}
              </p>
              <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                {isEn
                  ? 'Start any interview and it will sync here automatically.'
                  : 'Inicia una entrevista y se sincronizará aquí automáticamente.'}
              </p>
            </div>
          ) : (
            sessions.map((sess) => (
              <div
                key={sess.id}
                className={`group rounded-xl border p-4 transition-colors ${
                  isLight
                    ? 'bg-slate-50/70 border-slate-200 hover:border-sky-400'
                    : 'bg-slate-900/60 border-slate-800 hover:border-sky-500/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    onClick={() => onSelectSession(sess)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg shrink-0">{sess.agentIcon}</span>
                      <span className="text-sm font-semibold truncate">{sess.agentName}</span>
                    </div>
                    <div className={`mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      <span>{sess.messageCount} {isEn ? 'msgs' : 'msgs'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{sess.updatedAt ? sess.updatedAt.toLocaleDateString() : ''}</span>
                      {sess.latestMermaid && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-sky-500">{isEn ? 'Diagram' : 'Diagrama'}</span>
                        </>
                      )}
                    </div>
                    {sess.documentName && (
                      <div className="mt-1.5 flex items-center gap-1 text-xs text-sky-400 truncate">
                        <FileText className="w-3 h-3 shrink-0" />
                        <span className="truncate">{sess.documentName}</span>
                      </div>
                    )}
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => onSelectSession(sess)}
                      className={`p-1.5 rounded-md ${isLight ? 'hover:bg-slate-200' : 'hover:bg-slate-800'}`}
                      title={isEn ? 'Resume' : 'Retomar'}
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDeleteSession(sess.id)}
                      className="p-1.5 rounded-md text-slate-400 hover:text-red-500 transition-colors"
                      title={isEn ? 'Delete' : 'Eliminar'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
};

export default HistoryDrawer;
