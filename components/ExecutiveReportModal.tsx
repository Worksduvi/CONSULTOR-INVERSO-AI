import React, { useState } from 'react';
import { X, FileDown, FileText, Image as ImageIcon, Loader2 } from 'lucide-react';
import { ExecutiveReportData, Language, Message } from '../types';
import {
  downloadMermaidAsPng,
  downloadSessionMarkdown,
  generateCorporatePdf,
} from '../services/exportService';
import MermaidRenderer from './MermaidRenderer';

interface ExecutiveReportModalProps {
  report: ExecutiveReportData | null;
  messages: Message[];
  language: Language;
  isLight: boolean;
  canExportPdf: boolean;
  clientName?: string;
  brandName?: string;
  onClose: () => void;
  onRequirePro: () => void;
}

const ExecutiveReportModal: React.FC<ExecutiveReportModalProps> = ({
  report,
  messages,
  language,
  isLight,
  canExportPdf,
  clientName,
  brandName,
  onClose,
  onRequirePro,
}) => {
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  if (!report) return null;
  const isEn = language === 'en';

  const handleDownloadPdf = async () => {
    if (!canExportPdf) {
      onRequirePro();
      return;
    }
    setExportingPdf(true);
    setPdfError(null);
    try {
      await generateCorporatePdf({ report, language, clientName, brandName });
    } catch (err: any) {
      setPdfError(err?.message || 'Error exportando PDF.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleDownloadPng = async () => {
    if (!canExportPdf) {
      onRequirePro();
      return;
    }
    if (!report.mermaidCode) return;
    setExportingPng(true);
    try {
      await downloadMermaidAsPng(report.mermaidCode, report.executiveTitle.slice(0, 32));
    } finally {
      setExportingPng(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div
        className={`w-full max-w-4xl max-h-[90vh] flex flex-col rounded-xl border overflow-hidden ${
          isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-slate-900 border-slate-700 text-slate-100'
        }`}
      >
        {/* Header */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b ${
            isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-800 bg-slate-950'
          }`}
        >
          <div className="min-w-0">
            <p className={`text-xs font-medium ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              {(brandName || 'JAMKAI · Consultor Inverso AI')} · {report.agentName}
            </p>
            <h2 className="text-lg font-bold truncate">{report.executiveTitle}</h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => downloadSessionMarkdown({ agentName: report.agentName, messages, report })}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                isLight ? 'border-slate-300 hover:bg-slate-100' : 'border-slate-700 hover:bg-slate-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              MD
            </button>
            {report.mermaidCode && (
              <button
                onClick={handleDownloadPng}
                disabled={exportingPng}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  isLight ? 'border-slate-300 hover:bg-slate-100' : 'border-slate-700 hover:bg-slate-800'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                {exportingPng ? '...' : 'PNG HD'}
              </button>
            )}
            <button
              onClick={handleDownloadPdf}
              disabled={exportingPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors whitespace-nowrap shrink-0"
            >
              {exportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
              {canExportPdf
                ? isEn ? 'Download PDF' : 'Descargar PDF'
                : isEn ? 'PDF (Pro)' : 'PDF (Pro)'}
            </button>
            <button onClick={onClose} className="p-2 opacity-70 hover:opacity-100" aria-label="Cerrar">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {pdfError && (
            <div className="p-3 text-xs rounded-lg border border-red-500/40 bg-red-950/20 text-red-400">
              {pdfError}
            </div>
          )}

          {/* Summary */}
          <section className="space-y-2">
            <h3 className="text-sm font-semibold tracking-tight">
              {isEn ? 'Executive Summary' : 'Resumen Ejecutivo'}
            </h3>
            <p className={`text-sm leading-relaxed ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              {report.executiveSummary}
            </p>
          </section>

          {/* Key Insights */}
          {report.keyInsights?.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-sm font-semibold tracking-tight">
                {isEn ? 'Key Insights' : 'Hallazgos Clave'}
              </h3>
              <ul className={`space-y-1.5 text-sm ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                {report.keyInsights.map((ins, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="mt-2 w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
                    <span>{ins}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Findings Table */}
          {report.findings?.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold tracking-tight">
                {isEn ? 'Diagnostic Findings' : 'Tabla de Diagnóstico y Recomendaciones'}
              </h3>
              <div className={`overflow-x-auto rounded-lg border ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                <table className="w-full text-left text-xs border-collapse">
                  <thead className={isLight ? 'bg-slate-50 text-slate-600' : 'bg-slate-950 text-slate-400'}>
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">{isEn ? 'Area' : 'Área'}</th>
                      <th className="py-2.5 px-3 font-semibold">{isEn ? 'Finding' : 'Hallazgo'}</th>
                      <th className="py-2.5 px-3 font-semibold">{isEn ? 'Priority' : 'Prioridad'}</th>
                      <th className="py-2.5 px-3 font-semibold">{isEn ? 'Recommendation' : 'Recomendación'}</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-slate-800'}`}>
                    {report.findings.map((f, i) => (
                      <tr key={i}>
                        <td className="py-2.5 px-3 font-semibold whitespace-nowrap">{f.area}</td>
                        <td className="py-2.5 px-3 leading-relaxed">{f.finding}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`font-medium ${
                              f.priority === 'Alta' || f.priority === 'High'
                                ? 'text-red-500'
                                : f.priority === 'Media' || f.priority === 'Medium'
                                  ? 'text-amber-500'
                                  : 'text-emerald-500'
                            }`}
                          >
                            {f.priority}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 leading-relaxed">{f.recommendation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Action Plan Table */}
          {report.actionPlan?.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold tracking-tight">
                {isEn ? 'Execution Roadmap' : 'Plan de Acción Recomendado'}
              </h3>
              <div className={`overflow-x-auto rounded-lg border ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                <table className="w-full text-left text-xs border-collapse">
                  <thead className={isLight ? 'bg-slate-50 text-slate-600' : 'bg-slate-950 text-slate-400'}>
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">{isEn ? 'Phase' : 'Fase'}</th>
                      <th className="py-2.5 px-3 font-semibold">{isEn ? 'Action' : 'Acción'}</th>
                      <th className="py-2.5 px-3 font-semibold">{isEn ? 'Owner' : 'Responsable'}</th>
                      <th className="py-2.5 px-3 font-semibold">{isEn ? 'Timeframe' : 'Plazo'}</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-slate-800'}`}>
                    {report.actionPlan.map((step, i) => (
                      <tr key={i}>
                        <td className="py-2.5 px-3 font-semibold whitespace-nowrap">{step.phase}</td>
                        <td className="py-2.5 px-3 leading-relaxed">{step.action}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap">{step.owner}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap tabular-nums">{step.timeframe}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Mermaid Diagram */}
          {report.mermaidCode && (
            <section className="space-y-2">
              <h3 className="text-sm font-semibold tracking-tight">
                {isEn ? 'Visual Strategy Diagram' : 'Diagrama Visual Estratégico'}
              </h3>
              <MermaidRenderer
                chart={report.mermaidCode}
                canExportHd={canExportPdf}
                onRequirePro={onRequirePro}
                title={report.executiveTitle}
              />
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExecutiveReportModal;
