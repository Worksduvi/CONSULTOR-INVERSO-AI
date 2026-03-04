import React, { useEffect, useRef, useState } from 'react';

interface MermaidRendererProps {
  chart: string;
}

declare global {
  interface Window {
    mermaid: any;
  }
}

const MermaidRenderer: React.FC<MermaidRendererProps> = ({ chart }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svgContent, setSvgContent] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const renderChart = async () => {
      if (!window.mermaid) {
        setError("Librería visual no cargada.");
        return;
      }

      try {
        window.mermaid.initialize({ 
            startOnLoad: false,
            theme: 'base',
            themeVariables: {
              primaryColor: '#3b82f6',
              edgeLabelBackground: '#ffffff',
              tertiaryColor: '#f1f5f9'
            }
        });
        
        // Generate a unique ID for this render to avoid conflicts
        const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
        
        // Use mermaid.render to generate SVG
        const { svg } = await window.mermaid.render(id, chart);
        setSvgContent(svg);
        setError(null);
      } catch (err) {
        console.error("Mermaid Render Error:", err);
        setError("Error visualizando el diagrama. Sintaxis inválida retornada.");
      }
    };

    if (chart) {
      renderChart();
    }
  }, [chart]);

  if (error) {
    return <div className="text-red-400 text-xs p-2 border border-red-800 rounded">{error}</div>;
  }

  return (
    <div 
        ref={containerRef}
        className="mermaid-wrapper shadow-lg"
        dangerouslySetInnerHTML={{ __html: svgContent }} 
    />
  );
};

export default MermaidRenderer;
