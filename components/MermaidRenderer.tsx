import React, { useEffect, useState } from 'react';
import { Copy, Check, Download, Maximize2, X, Image as ImageIcon, Code2 } from 'lucide-react';
import {
  downloadMermaidAsPng,
  downloadMermaidAsSvg,
  renderMermaidToSvg,
} from '../services/exportService';

interface MermaidRendererProps {
  chart: string;
  canExportHd?: boolean;
  onRequirePro?: () => void;
  title?: string;
}

const MermaidRenderer: React.FC<MermaidRendererProps> = ({
  chart,
  canExportHd = true,
  onRequirePro,
  title = 'diagrama_consultor',
}) => {
  const [svgContent, setSvgContent] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showSource, setShowSource] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [exporting, setExporting] = useState<'png' | 'svg' | null>(null);

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      try {
        const svg = await renderMermaidToSvg(chart);
        if (!cancelled) {
          setSvgContent(svg);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Mermaid render error:', err);
          setError('No se pudo renderizar la sintaxis del diagrama Mermaid.');
        }
      }
    };
    if (chart?.trim()) render();
    return () => {
      cancelled = true;
    };
  }, [chart]);

  const safeSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 36) || 'diagrama';

  const handleCopy = async () => {
    await navigator.clipboard.writeText(chart);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleExportPng = async () => {
    if (!canExportHd && onRequirePro) {
      onRequirePro();
      return;
    }
    setExporting('png');
    try {
      await downloadMermaidAsPng(chart, safeSlug);
    } finally {
      setExporting(null);
    }
  };

  const handleExportSvg = async () => {
    if (!canExportHd && onRequirePro) {
      onRequirePro();
      return;
    }
    setExporting('svg');
    try {
      await downloadMermaidAsSvg(chart, safeSlug);
    } finally {
      setExporting(null);
    }
  };

  if (error) {
    return (
      <div className="mt-3 border border-amber-500/40 bg-amber-950/20 rounded-lg p-3 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs text-amber-300">
          <span>{error}</span>
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded border border-amber-500/40 hover:bg-amber-500/10 whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copiado' : 'Copiar código'}
          </button>
        </div>
        <pre className="text-xs font-mono overflow-x-auto opacity-80 whitespace-pre-wrap">{chart}</pre>
      </div>
    );
  }

  return (
    <>
      <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-700/70 bg-white overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200 text-slate-700">
          <span className="text-xs font-medium tracking-tight truncate">
            Diagrama estratégico
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => setShowSource((v) => !v)}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md hover:bg-slate-200/70 transition-colors whitespace-nowrap shrink-0"
              title="Ver código Mermaid"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{showSource ? 'Ocultar' : 'Código'}</span>
            </button>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md hover:bg-slate-200/70 transition-colors whitespace-nowrap shrink-0"
              title="Copiar código"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={handleExportSvg}
              disabled={exporting !== null}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md hover:bg-slate-200/70 transition-colors whitespace-nowrap shrink-0"
              title="Descargar SVG vectorial"
            >
              <Download className="w-3.5 h-3.5" />
              <span>SVG</span>
            </button>
            <button
              onClick={handleExportPng}
              disabled={exporting !== null}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              title="Descargar PNG alta resolución (3x)"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{exporting === 'png' ? '...' : 'PNG HD'}</span>
            </button>
            <button
              onClick={() => setIsFullscreen(true)}
              className="inline-flex items-center p-1 rounded-md hover:bg-slate-200/70 transition-colors shrink-0"
              title="Ampliar diagrama"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {showSource ? (
          <pre className="p-4 text-xs font-mono bg-slate-950 text-slate-200 overflow-x-auto whitespace-pre-wrap">
            {chart}
          </pre>
        ) : (
          <div
            className="mermaid-wrapper"
            // Mermaid output is sanitized with securityLevel: 'strict'
            dangerouslySetInnerHTML={{ __html: svgContent }}
          />
        )}
      </div>

      {isFullscreen && (
        <div className="fixed inset-0 z-[90] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-300">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200">
              <span className="text-sm font-semibold">Vista ampliada del diagrama</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportPng}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  PNG HD
                </button>
                <button
                  onClick={handleExportSvg}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 hover:bg-slate-100"
                >
                  <Download className="w-3.5 h-3.5" />
                  SVG
                </button>
                <button
                  onClick={() => setIsFullscreen(false)}
                  className="p-1.5 rounded-md hover:bg-slate-100"
                  aria-label="Cerrar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div
              className="flex-1 overflow-auto p-6 flex items-center justify-center bg-white"
              dangerouslySetInnerHTML={{ __html: svgContent }}
            />
          </div>
        </div>
      )}
    </>
  );
};

export default MermaidRenderer;
