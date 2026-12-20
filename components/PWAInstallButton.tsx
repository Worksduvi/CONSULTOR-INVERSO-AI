import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Language } from '../types';

interface PWAInstallButtonProps {
  language: Language;
  onClickSound?: () => void;
}

const LABELS: Record<Language, {
  install: string;
  installIOS: string;
  iosTitle: string;
  iosStep1: string;
  iosStep2: string;
  close: string;
}> = {
  es: {
    install: 'Instalar App',
    installIOS: 'Instalar en iOS',
    iosTitle: 'Instalar en iPhone / iPad',
    iosStep1: '1. Toca el botón Compartir en la barra inferior de Safari.',
    iosStep2: '2. Desliza hacia abajo y selecciona Añadir a pantalla de inicio.',
    close: 'Cerrar',
  },
  en: {
    install: 'Install App',
    installIOS: 'Install on iOS',
    iosTitle: 'Install on iPhone / iPad',
    iosStep1: '1. Tap the Share button in Safari toolbar.',
    iosStep2: '2. Scroll down and tap Add to Home Screen.',
    close: 'Close',
  },
  zh: {
    install: '安装应用',
    installIOS: '在 iOS 上安装',
    iosTitle: '安装到 iPhone / iPad',
    iosStep1: '1. 点击 Safari 工具栏中的“分享”按钮。',
    iosStep2: '2. 向下滚动并点击“添加到主屏幕”。',
    close: '关闭',
  },
};

const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ language, onClickSound }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const t = LABELS[language] || LABELS.es;

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        onClick={() => {
          onClickSound?.();
          install();
        }}
        className="bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold px-3.5 py-2 rounded-full shadow-lg flex items-center gap-1.5 transition-all active:scale-95"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
        <span>{t.install}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => {
            onClickSound?.();
            setShowIOSGuide(true);
          }}
          className="bg-slate-800/80 hover:bg-slate-700 border border-cyan-500/40 text-cyan-300 text-xs font-bold px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 transition-all active:scale-95"
        >
          <span>📲</span>
          <span>{t.installIOS}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-cyan-500/40 p-6 shadow-2xl text-white">
              <h3 className="text-lg font-bold text-cyan-400">{t.iosTitle}</h3>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                {t.iosStep1}
                <br />
                <br />
                {t.iosStep2}
              </p>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-cyan-600 hover:bg-cyan-500 py-2.5 text-sm font-bold text-white transition-colors"
              >
                {t.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export default PWAInstallButton;
