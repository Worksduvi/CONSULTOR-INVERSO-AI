import { jsPDF } from 'jspdf';
import { ExecutiveReportData, Language, Message } from '../types';

declare global {
  interface Window {
    mermaid: any;
  }
}

export async function renderMermaidToSvg(code: string): Promise<string> {
  if (!window.mermaid) {
    throw new Error('Mermaid library is not loaded.');
  }
  window.mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    themeVariables: {
      fontFamily: 'Plus Jakarta Sans, sans-serif',
      primaryColor: '#E0F2FE',
      primaryTextColor: '#0F172A',
      primaryBorderColor: '#0284C7',
      lineColor: '#334155',
      secondaryColor: '#F1F5F9',
      tertiaryColor: '#F8FAFC',
    },
  });
  const id = `export_mermaid_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const { svg } = await window.mermaid.render(id, code.trim());
  return svg;
}

export async function svgToHighResPng(
  svgString: string,
  scale = 3
): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgString, 'image/svg+xml');
    const svgEl = doc.documentElement;

    let width = 1000;
    let height = 600;
    const viewBox = svgEl.getAttribute('viewBox');
    if (viewBox) {
      const parts = viewBox.split(/[\s,]+/).map(Number);
      if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
        width = parts[2];
        height = parts[3];
      }
    } else {
      width = parseFloat(svgEl.getAttribute('width') || '1000') || 1000;
      height = parseFloat(svgEl.getAttribute('height') || '600') || 600;
    }

    svgEl.setAttribute('width', String(width));
    svgEl.setAttribute('height', String(height));
    const serialized = new XMLSerializer().serializeToString(svgEl);
    const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const pad = 40;
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil((width + pad * 2) * scale);
        canvas.height = Math.ceil((height + pad * 2) * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context unavailable');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.scale(scale, scale);
        ctx.drawImage(img, pad, pad, width, height);
        const dataUrl = canvas.toDataURL('image/png', 1.0);
        URL.revokeObjectURL(url);
        resolve({ dataUrl, width: canvas.width, height: canvas.height });
      } catch (e) {
        URL.revokeObjectURL(url);
        reject(e);
      }
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(new Error(`Failed to rasterize SVG diagram: ${String(e)}`));
    };
    img.src = url;
  });
}

function triggerDownload(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function downloadMermaidAsPng(code: string, filenameBase = 'diagrama_consultor'): Promise<void> {
  const svg = await renderMermaidToSvg(code);
  const { dataUrl } = await svgToHighResPng(svg, 3);
  triggerDownload(dataUrl, `${filenameBase}.png`);
}

export async function downloadMermaidAsSvg(code: string, filenameBase = 'diagrama_consultor'): Promise<void> {
  const svg = await renderMermaidToSvg(code);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, `${filenameBase}.svg`);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSessionMarkdown(params: {
  agentName: string;
  messages: Message[];
  report?: ExecutiveReportData | null;
}): void {
  const lines: string[] = [
    `# ${params.report?.executiveTitle || params.agentName}`,
    `Generated: ${new Date().toLocaleString()}`,
    '',
  ];
  if (params.report) {
    lines.push('## Executive Summary', params.report.executiveSummary, '');
    if (params.report.keyInsights.length > 0) {
      lines.push('## Key Insights', ...params.report.keyInsights.map((i) => `- ${i}`), '');
    }
    if (params.report.findings.length > 0) {
      lines.push(
        '## Strategic Findings',
        '| Area | Finding | Priority | Recommendation |',
        '| --- | --- | --- | --- |',
        ...params.report.findings.map(
          (f) => `| ${f.area} | ${f.finding} | ${f.priority} | ${f.recommendation} |`
        ),
        ''
      );
    }
    if (params.report.mermaidCode) {
      lines.push('## Strategy Diagram', '```mermaid', params.report.mermaidCode, '```', '');
    }
  }
  lines.push('## Interview Transcript', '');
  for (const m of params.messages) {
    lines.push(`### ${m.role === 'user' ? 'Client' : params.agentName}`, m.content, '');
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const slug = params.agentName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  triggerDownload(url, `consultor_inverso_${slug}.md`);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function generateCorporatePdf(params: {
  report: ExecutiveReportData;
  language: Language;
  clientName?: string;
  brandName?: string;
}): Promise<void> {
  const { report, language, clientName, brandName } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  const brand = (brandName || '').trim() || 'JAMKAI · Consultor Inverso AI';

  const labels =
    language === 'en'
      ? {
          kicker: 'EXECUTIVE DIAGNOSTIC REPORT',
          summary: 'Executive Summary',
          insights: 'Key Strategic Insights',
          findings: 'Diagnostic Findings & Recommendations',
          area: 'Area',
          finding: 'Finding',
          priority: 'Priority',
          rec: 'Recommendation',
          roadmap: 'Execution Roadmap',
          phase: 'Phase',
          action: 'Action',
          owner: 'Owner',
          time: 'Timeframe',
          diagram: 'Visual Strategy Diagram',
          preparedFor: 'Prepared for',
          specialist: 'Specialist',
          footer: `${brand} · Informational AI advisory — does not replace licensed legal, medical, or financial counsel.`,
        }
      : {
          kicker: 'INFORME EJECUTIVO DE DIAGNÓSTICO',
          summary: 'Resumen Ejecutivo',
          insights: 'Hallazgos Clave',
          findings: 'Tabla de Diagnóstico y Recomendaciones',
          area: 'Área',
          finding: 'Hallazgo',
          priority: 'Prioridad',
          rec: 'Recomendación',
          roadmap: 'Plan de Acción Recomendado',
          phase: 'Fase',
          action: 'Acción',
          owner: 'Responsable',
          time: 'Plazo',
          diagram: 'Diagrama Visual Estratégico',
          preparedFor: 'Preparado para',
          specialist: 'Especialista',
          footer: `${brand} · Orientación informativa asistida por IA — no sustituye asesoría legal, médica o financiera colegiada.`,
        };

  // Top Letterhead Band
  doc.setFillColor(11, 17, 33);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(14, 165, 233);
  doc.rect(0, 34, pageWidth, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(brand, margin, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(labels.kicker, margin, 22);

  doc.setTextColor(226, 232, 240);
  doc.setFontSize(8.5);
  doc.text(new Date(report.generatedAt).toLocaleDateString(), pageWidth - margin, 15, {
    align: 'right',
  });
  if (report.documentName) {
    doc.setTextColor(125, 211, 252);
    doc.text(`Ref: ${report.documentName.slice(0, 42)}`, pageWidth - margin, 22, {
      align: 'right',
    });
  }

  let y = 46;

  // Helper to ensure space & add new page with subtle running header
  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 20) {
      doc.addPage();
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(brand, margin, 12);
      doc.text(report.executiveTitle.slice(0, 60), pageWidth - margin, 12, { align: 'right' });
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, 15, pageWidth - margin, 15);
      y = 24;
    }
  };

  // Report Title & Meta
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  const titleLines = doc.splitTextToSize(report.executiveTitle, contentWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 8 + 2;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  const metaParts = [
    `${labels.specialist}: ${report.agentName}`,
    report.category,
    clientName ? `${labels.preparedFor}: ${clientName}` : null,
  ]
    .filter(Boolean)
    .join('  ·  ');
  doc.text(metaParts, margin, y);
  y += 10;

  // Executive Summary
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(labels.summary, margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  const summaryLines = doc.splitTextToSize(report.executiveSummary, contentWidth);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 5.2 + 7;

  // Key Insights
  if (report.keyInsights?.length) {
    ensureSpace(28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(15, 23, 42);
    doc.text(labels.insights, margin, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    for (const insight of report.keyInsights.slice(0, 6)) {
      const lines = doc.splitTextToSize(`•  ${insight}`, contentWidth - 4);
      ensureSpace(lines.length * 5 + 3);
      doc.text(lines, margin + 2, y);
      y += lines.length * 4.9 + 2;
    }
    y += 5;
  }

  // Findings Table
  if (report.findings?.length) {
    ensureSpace(32);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(15, 23, 42);
    doc.text(labels.findings, margin, y);
    y += 6;

    const colWidths = [30, 56, 20, contentWidth - 106];
    const renderTableHeader = () => {
      doc.setFillColor(241, 245, 249);
      doc.rect(margin, y, contentWidth, 8, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      let x = margin + 2;
      doc.text(labels.area, x, y + 5.5);
      x += colWidths[0];
      doc.text(labels.finding, x, y + 5.5);
      x += colWidths[1];
      doc.text(labels.priority, x, y + 5.5);
      x += colWidths[2];
      doc.text(labels.rec, x, y + 5.5);
      y += 8;
    };

    renderTableHeader();
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);

    for (const row of report.findings) {
      const c1 = doc.splitTextToSize(row.area || '', colWidths[0] - 4);
      const c2 = doc.splitTextToSize(row.finding || '', colWidths[1] - 4);
      const c3 = doc.splitTextToSize(row.priority || '', colWidths[2] - 3);
      const c4 = doc.splitTextToSize(row.recommendation || '', colWidths[3] - 4);
      const rowHeight = Math.max(c1.length, c2.length, c3.length, c4.length) * 4.2 + 5;

      if (y + rowHeight > pageHeight - 20) {
        ensureSpace(rowHeight + 12);
        renderTableHeader();
      }

      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);

      let x = margin + 2;
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.text(c1, x, y + 4.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);
      x += colWidths[0];
      doc.text(c2, x, y + 4.5);
      x += colWidths[1];
      doc.setTextColor(row.priority === 'Alta' || row.priority === 'High' ? 185 : 15, 28, 28);
      doc.text(c3, x, y + 4.5);
      doc.setTextColor(51, 65, 85);
      x += colWidths[2];
      doc.text(c4, x, y + 4.5);

      y += rowHeight;
    }
    y += 8;
  }

  // Action Plan Table
  if (report.actionPlan?.length) {
    ensureSpace(30);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(15, 23, 42);
    doc.text(labels.roadmap, margin, y);
    y += 6;

    const colWidths = [28, 80, 36, contentWidth - 144];
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y, contentWidth, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    let hx = margin + 2;
    doc.text(labels.phase, hx, y + 5.5);
    hx += colWidths[0];
    doc.text(labels.action, hx, y + 5.5);
    hx += colWidths[1];
    doc.text(labels.owner, hx, y + 5.5);
    hx += colWidths[2];
    doc.text(labels.time, hx, y + 5.5);
    y += 8;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    for (const item of report.actionPlan) {
      const c1 = doc.splitTextToSize(item.phase || '', colWidths[0] - 3);
      const c2 = doc.splitTextToSize(item.action || '', colWidths[1] - 4);
      const c3 = doc.splitTextToSize(item.owner || '', colWidths[2] - 3);
      const c4 = doc.splitTextToSize(item.timeframe || '', colWidths[3] - 3);
      const rowHeight = Math.max(c1.length, c2.length, c3.length, c4.length) * 4.2 + 5;
      ensureSpace(rowHeight + 4);

      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);

      let x = margin + 2;
      doc.setTextColor(15, 23, 42);
      doc.text(c1, x, y + 4.5);
      x += colWidths[0];
      doc.setTextColor(51, 65, 85);
      doc.text(c2, x, y + 4.5);
      x += colWidths[1];
      doc.text(c3, x, y + 4.5);
      x += colWidths[2];
      doc.text(c4, x, y + 4.5);
      y += rowHeight;
    }
    y += 8;
  }

  // Embed High-Resolution Mermaid Diagram PNG
  if (report.mermaidCode) {
    try {
      const svg = await renderMermaidToSvg(report.mermaidCode);
      const png = await svgToHighResPng(svg, 3);
      const aspect = png.width / png.height;
      let drawW = contentWidth;
      let drawH = drawW / aspect;
      const maxH = 125;
      if (drawH > maxH) {
        drawH = maxH;
        drawW = drawH * aspect;
      }
      ensureSpace(drawH + 22);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11.5);
      doc.setTextColor(15, 23, 42);
      doc.text(labels.diagram, margin, y);
      y += 5;

      const xOffset = margin + (contentWidth - drawW) / 2;
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin, y, contentWidth, drawH + 6, 2, 2, 'S');
      doc.addImage(png.dataUrl, 'PNG', xOffset, y + 3, drawW, drawH, undefined, 'FAST');
      y += drawH + 12;
    } catch (err) {
      console.warn('Could not embed Mermaid diagram into PDF:', err);
    }
  }

  // Add Footers & Page Numbers to Every Page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(labels.footer, margin, pageHeight - 8);
    doc.text(`${p} / ${totalPages}`, pageWidth - margin, pageHeight - 8, { align: 'right' });
  }

  const slug = report.executiveTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .slice(0, 42);
  doc.save(`informe_${slug || 'consultor_inverso'}.pdf`);
}
