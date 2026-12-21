import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Language } from '../types';
import { SLIDESHOW_IMAGES } from '../constants/visualAssets';

interface HeroSlideshowProps {
  language: Language;
  isLight: boolean;
  onExploreAgent: (agentId: number) => void;
}

const SLIDES = [
  {
    id: 'socratic',
    image: SLIDESHOW_IMAGES.socratic,
    agentId: 7,
    accent: 'from-violet-200/85 via-sky-100/60 to-transparent',
    kicker: { es: 'Consultoría Inversa · Ejemplo #7', en: 'Reverse Consulting · Agent #7', zh: '反向咨询 · 专家 #7' },
    title: {
      es: 'Validador Lean Canvas que desafía tus supuestos antes de invertir',
      en: 'Lean Canvas Validator that stress-tests your idea before you invest',
      zh: '在投入资金前，用精益画布专家验证每一个商业假设',
    },
    desc: {
      es: 'En lugar de halagar tu idea, te interroga sobre tu cliente real, canal de adquisición y monetización hasta obtener claridad estratégica.',
      en: 'Instead of generic praise, it interrogates your real pain point, early adopter profile, and pricing model step by step.',
      zh: '拒绝空泛赞美，逐步追问真实痛点、早期客户与盈利模式。',
    },
    cta: { es: 'Probar Validador #7', en: 'Try Validator #7', zh: '体验验证官 #7' },
  },
  {
    id: 'deliverables',
    image: SLIDESHOW_IMAGES.deliverables,
    agentId: 1,
    accent: 'from-emerald-100/85 via-cyan-50/55 to-transparent',
    kicker: { es: 'Entregable Ejecutivo · Ejemplo #1', en: 'Executive Deliverable · Agent #1', zh: '企业级报告 · 专家 #1' },
    title: {
      es: 'De entrevista socrática a PDF corporativo y diagrama Mermaid HD',
      en: 'From Socratic interview to corporate PDF report and HD Mermaid diagram',
      zh: '将深度访谈一键转化为企业级 PDF 与高清 Mermaid 战略图',
    },
    desc: {
      es: 'El Creador de Planes de Negocio (#1) sintetiza tus respuestas en tabla de hallazgos, plan de acción y gráficos vectoriales listos para inversores.',
      en: 'The Business Plan Architect (#1) turns your answers into a structured findings table, roadmap, and investor-ready visuals.',
      zh: '商业计划架构师 (#1) 自动生成结论表格、行动路线图与演示级图表。',
    },
    cta: { es: 'Abrir Plan de Negocio #1', en: 'Open Business Plan #1', zh: '打开商业计划 #1' },
  },
  {
    id: 'catalog',
    image: SLIDESHOW_IMAGES.catalog,
    agentId: 8,
    accent: 'from-rose-100/85 via-amber-50/55 to-transparent',
    kicker: { es: '55 Especialistas + Voz y Documentos · #8', en: '55 Specialists + Voice & Docs · #8', zh: '55 位专家 + 语音与文档 · #8' },
    title: {
      es: 'Sube tu pitch deck o balance y deja que el VC te entreviste por voz',
      en: 'Upload your pitch deck or financials and let the VC agent interview you by voice',
      zh: '上传商业计划书或财务数据，让投资人专家语音追问',
    },
    desc: {
      es: 'Desde Arquitecto de Pitch Deck (#8) hasta Ciberseguridad (#44) y Longevidad (#54), todos sincronizados en la nube entre móvil y ordenador.',
      en: 'From Pitch Deck Architect (#8) to Cybersecurity (#44) and Strategy (#2), synced across every device automatically.',
      zh: '涵盖融资路演 (#8)、网络安全 (#44) 与战略规划，跨设备实时云端同步。',
    },
    cta: { es: 'Lanzar Pitch Deck #8', en: 'Launch Pitch Deck #8', zh: '启动路演架构师 #8' },
  },
];

const HeroSlideshow: React.FC<HeroSlideshowProps> = ({ language, isLight, onExploreAgent }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [isPaused]);

  const current = SLIDES[activeIndex];

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className={`relative w-full rounded-2xl overflow-hidden border transition-colors ${
        isLight ? 'border-slate-200 bg-white' : 'border-slate-800 bg-slate-900'
      }`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[280px] sm:min-h-[300px]">
        {/* Left Value Copy */}
        <div
          className={`lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-5 relative z-10 bg-gradient-to-br ${
            isLight ? current.accent : 'from-slate-900 via-slate-900/95 to-slate-950/90'
          }`}
        >
          <div className="space-y-3 animate-fade-in" key={current.id}>
            <p className={`text-xs font-semibold tracking-wide ${isLight ? 'text-sky-700' : 'text-cyan-400'}`}>
              {current.kicker[language]}
            </p>
            <h2 className={`text-xl sm:text-2xl font-bold leading-snug tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
              {current.title[language]}
            </h2>
            <p className={`text-sm leading-relaxed max-w-xl ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              {current.desc[language]}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <button
              onClick={() => onExploreAgent(current.agentId)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                isLight
                  ? 'bg-slate-900 text-white hover:bg-slate-800'
                  : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
              }`}
            >
              <span>{current.cta[language]}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {/* Pagination dots */}
            <div className="flex items-center gap-2" role="tablist" aria-label="Slideshow">
              {SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  onClick={() => setActiveIndex(idx)}
                  role="tab"
                  aria-selected={idx === activeIndex}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === activeIndex
                      ? isLight
                        ? 'w-6 bg-slate-900'
                        : 'w-6 bg-cyan-400'
                      : isLight
                        ? 'w-2 bg-slate-400/60 hover:bg-slate-600'
                        : 'w-2 bg-slate-600 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Hyper-Realistic Pastel Photography */}
        <div className="lg:col-span-6 relative min-h-[200px] lg:min-h-full overflow-hidden">
          {SLIDES.map((slide, idx) => (
            <img
              key={slide.id}
              src={slide.image}
              alt={slide.title[language]}
              referrerPolicy="no-referrer"
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                idx === activeIndex ? 'opacity-100 scale-100' : 'opacity-0 scale-105 pointer-events-none'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroSlideshow;
