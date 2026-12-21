import React, { useRef } from 'react';
import { Eye, EyeOff, Upload, Image as ImageIcon } from 'lucide-react';
import { Language } from '../types';
import { BANNER_PRESETS } from '../constants/visualAssets';

interface HeaderBannerProps {
  language: Language;
  isLight: boolean;
  visible: boolean;
  selectedId: 'studio' | 'pastel' | 'midnight' | 'custom';
  customImageUrl?: string;
  onToggleVisible: () => void;
  onSelectPreset: (id: 'studio' | 'pastel' | 'midnight') => void;
  onUploadCustom: (dataUrl: string) => void;
}

const HeaderBanner: React.FC<HeaderBannerProps> = ({
  language,
  isLight,
  visible,
  selectedId,
  customImageUrl,
  onToggleVisible,
  onSelectPreset,
  onUploadCustom,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const isEn = language === 'en';
  const isZh = language === 'zh';

  const activePreset = BANNER_PRESETS.find((b) => b.id === selectedId) || BANNER_PRESETS[0];
  const displaySrc = selectedId === 'custom' && customImageUrl ? customImageUrl : activePreset.src;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadCustom(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2.5">
      {/* Compact banner controls bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <button
          onClick={onToggleVisible}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium transition-colors whitespace-nowrap shrink-0 ${
            isLight
              ? 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
              : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-cyan-500/50'
          }`}
        >
          {visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          <span>
            {visible
              ? isEn ? 'Hide banner' : isZh ? '隐藏横幅' : 'Ocultar portada'
              : isEn ? 'Show banner' : isZh ? '显示横幅' : 'Mostrar portada'}
          </span>
        </button>

        {visible && (
          <div className="flex flex-wrap items-center gap-1.5">
            {BANNER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => onSelectPreset(preset.id)}
                className={`px-2.5 py-1 rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  selectedId === preset.id
                    ? 'bg-cyan-600 border-cyan-500 text-white font-semibold'
                    : isLight
                      ? 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                      : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {preset.label[language]}
              </button>
            ))}

            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
            />
            <button
              onClick={() => inputRef.current?.click()}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                selectedId === 'custom'
                  ? 'bg-cyan-600 border-cyan-500 text-white font-semibold'
                  : isLight
                    ? 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                    : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-cyan-500/50'
              }`}
              title={isEn ? 'Upload custom banner from device' : 'Subir imagen desde dispositivo'}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isEn ? 'Upload' : isZh ? '上传图片' : 'Subir imagen'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Rectangular header banner */}
      {visible && (
        <div
          className={`relative w-full h-40 sm:h-52 md:h-60 rounded-2xl overflow-hidden border transition-all duration-300 ${
            isLight ? 'border-slate-200 bg-slate-100' : 'border-slate-800 bg-slate-900'
          }`}
        >
          <img
            src={displaySrc}
            alt="Consultor Inverso AI Banner"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center transition-opacity duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-slate-950/15 to-transparent pointer-events-none" />
          <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-white/95">
            <div className="flex items-center gap-2 text-xs font-medium drop-shadow">
              <ImageIcon className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span className="truncate">
                {selectedId === 'custom'
                  ? isEn ? 'Custom Studio Banner' : isZh ? '自定义横幅' : 'Portada personalizada'
                  : activePreset.label[language]}
              </span>
            </div>
            <span className="text-[11px] font-mono opacity-80 hidden sm:inline">
              JAMKAI Studio
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default HeaderBanner;
