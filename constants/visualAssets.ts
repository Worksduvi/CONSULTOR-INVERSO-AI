import bannerStudio from '../src/assets/images/banner_executive_studio_1797836150327.jpg';
import bannerPastel from '../src/assets/images/banner_pastel_strategy_1797836152938.jpg';
import bannerMidnight from '../src/assets/images/banner_midnight_nexus_1797836151466.jpg';
import slideSocratic from '../src/assets/images/slide_socratic_method_1797836151440.jpg';
import slideDeliverables from '../src/assets/images/slide_pdf_deliverables_1797836152480.jpg';
import slideCatalog from '../src/assets/images/slide_agent_catalog_1797836151030.jpg';

export interface BannerPreset {
  id: 'studio' | 'pastel' | 'midnight';
  src: string;
  label: { es: string; en: string; zh: string };
}

export const BANNER_PRESETS: BannerPreset[] = [
  {
    id: 'studio',
    src: bannerStudio,
    label: { es: 'Estudio Azul', en: 'Blue Studio', zh: '蓝调工作室' },
  },
  {
    id: 'pastel',
    src: bannerPastel,
    label: { es: 'Salvia Pastel', en: 'Pastel Sage', zh: '柔雾鼠尾草' },
  },
  {
    id: 'midnight',
    src: bannerMidnight,
    label: { es: 'Cian Nocturno', en: 'Midnight Cyan', zh: '午夜青光' },
  },
];

export const SLIDESHOW_IMAGES = {
  socratic: slideSocratic,
  deliverables: slideDeliverables,
  catalog: slideCatalog,
};

export interface PastelCardPreset {
  id: string;
  label: { es: string; en: string; zh: string };
  lightBg: string;
  darkBg: string;
  accentHex: string;
  ringClass: string;
  swatchStyle: string;
}

export const PASTEL_CARD_THEMES: PastelCardPreset[] = [
  {
    id: 'sky',
    label: { es: 'Cielo', en: 'Sky', zh: '天蓝' },
    lightBg: 'bg-gradient-to-br from-[#eef7ff] via-[#f7fbff] to-[#e4f2ff] border-sky-200/80',
    darkBg: 'bg-gradient-to-br from-[#0f2236]/90 via-[#101c2d]/90 to-[#0d2738]/90 border-sky-400/25',
    accentHex: '#38bdf8',
    ringClass: 'ring-sky-400',
    swatchStyle: 'linear-gradient(135deg, #bae6fd, #e0f2fe)',
  },
  {
    id: 'lavender',
    label: { es: 'Lavanda', en: 'Lavender', zh: '薰衣草' },
    lightBg: 'bg-gradient-to-br from-[#f4f0ff] via-[#faf8ff] to-[#ece5ff] border-violet-200/80',
    darkBg: 'bg-gradient-to-br from-[#1d1734]/90 via-[#151428]/90 to-[#23193b]/90 border-violet-400/25',
    accentHex: '#a78bfa',
    ringClass: 'ring-violet-400',
    swatchStyle: 'linear-gradient(135deg, #ddd6fe, #f3e8ff)',
  },
  {
    id: 'mint',
    label: { es: 'Menta', en: 'Mint', zh: '薄荷' },
    lightBg: 'bg-gradient-to-br from-[#ebfbf4] via-[#f6fefb] to-[#dff7ec] border-emerald-200/80',
    darkBg: 'bg-gradient-to-br from-[#0d2820]/90 via-[#0e1e1c]/90 to-[#0f2b22]/90 border-emerald-400/25',
    accentHex: '#34d399',
    ringClass: 'ring-emerald-400',
    swatchStyle: 'linear-gradient(135deg, #a7f3d0, #d1fae5)',
  },
  {
    id: 'peach',
    label: { es: 'Durazno', en: 'Peach', zh: '蜜桃' },
    lightBg: 'bg-gradient-to-br from-[#fff3eb] via-[#fff9f5] to-[#ffe7d8] border-orange-200/80',
    darkBg: 'bg-gradient-to-br from-[#2c1c14]/90 via-[#1e1717]/90 to-[#2f1d13]/90 border-orange-300/25',
    accentHex: '#fb923c',
    ringClass: 'ring-orange-300',
    swatchStyle: 'linear-gradient(135deg, #fed7aa, #ffedd5)',
  },
  {
    id: 'rose',
    label: { es: 'Rosa Pastel', en: 'Blush Rose', zh: '浅粉' },
    lightBg: 'bg-gradient-to-br from-[#fff0f4] via-[#fff7f9] to-[#ffe4ec] border-rose-200/80',
    darkBg: 'bg-gradient-to-br from-[#2b1521]/90 via-[#1b141e]/90 to-[#311826]/90 border-rose-400/25',
    accentHex: '#fb7185',
    ringClass: 'ring-rose-300',
    swatchStyle: 'linear-gradient(135deg, #fecdd3, #ffe4e6)',
  },
  {
    id: 'aqua',
    label: { es: 'Cian Glaciar', en: 'Glacier Cyan', zh: '冰青' },
    lightBg: 'bg-gradient-to-br from-[#eafcff] via-[#f4feff] to-[#dbf7fc] border-cyan-200/80',
    darkBg: 'bg-gradient-to-br from-[#0b2730]/90 via-[#0d1c26]/90 to-[#0e2d34]/90 border-cyan-400/30',
    accentHex: '#22d3ee',
    ringClass: 'ring-cyan-400',
    swatchStyle: 'linear-gradient(135deg, #a5f3fc, #cffafe)',
  },
  {
    id: 'sage',
    label: { es: 'Salvia', en: 'Sage', zh: '鼠尾草' },
    lightBg: 'bg-gradient-to-br from-[#f1f6ee] via-[#f8fbf6] to-[#e4eee0] border-lime-200/80',
    darkBg: 'bg-gradient-to-br from-[#192419]/90 via-[#141d18]/90 to-[#1e291d]/90 border-lime-300/25',
    accentHex: '#a3e635',
    ringClass: 'ring-lime-300',
    swatchStyle: 'linear-gradient(135deg, #d9f99d, #ecfccb)',
  },
  {
    id: 'butter',
    label: { es: 'Crema Solar', en: 'Warm Butter', zh: '暖杏' },
    lightBg: 'bg-gradient-to-br from-[#fef9e7] via-[#fffdf4] to-[#fcf0c8] border-amber-200/80',
    darkBg: 'bg-gradient-to-br from-[#2a2310]/90 via-[#1c1914]/90 to-[#2e2412]/90 border-amber-300/25',
    accentHex: '#fbbf24',
    ringClass: 'ring-amber-300',
    swatchStyle: 'linear-gradient(135deg, #fde68a, #fef3c7)',
  },
  {
    id: 'periwinkle',
    label: { es: 'Índigo Suave', en: 'Periwinkle', zh: '柔靛' },
    lightBg: 'bg-gradient-to-br from-[#eef2ff] via-[#f7f9ff] to-[#e0e7ff] border-indigo-200/80',
    darkBg: 'bg-gradient-to-br from-[#141b38]/90 via-[#121629]/90 to-[#1a2040]/90 border-indigo-400/25',
    accentHex: '#818cf8',
    ringClass: 'ring-indigo-400',
    swatchStyle: 'linear-gradient(135deg, #c7d2fe, #e0e7ff)',
  },
  {
    id: 'sand',
    label: { es: 'Arena Perla', en: 'Pearl Sand', zh: '珍珠沙' },
    lightBg: 'bg-gradient-to-br from-[#f8f5f0] via-[#fcfaf7] to-[#efe9df] border-stone-200/90',
    darkBg: 'bg-gradient-to-br from-[#24201c]/90 via-[#191716]/90 to-[#29241e]/90 border-stone-400/25',
    accentHex: '#d6d3d1',
    ringClass: 'ring-stone-300',
    swatchStyle: 'linear-gradient(135deg, #e7e5e4, #f5f5f4)',
  },
];

const CATEGORY_DEFAULT_THEME: Record<string, string> = {
  A: 'sky',
  B: 'butter',
  C: 'mint',
  D: 'rose',
  E: 'aqua',
  F: 'lavender',
  'Negocios y Emprendimiento': 'sky',
  'Desarrollo Personal': 'butter',
  'Salud y Bienestar': 'mint',
  'Creatividad y Ocio': 'rose',
  'Tecnología y Habilidades': 'aqua',
  'Futuro 2026': 'lavender',
};

export function getPastelThemeById(themeId?: string, category?: string): PastelCardPreset {
  if (themeId) {
    const found = PASTEL_CARD_THEMES.find((t) => t.id === themeId);
    if (found) return found;
  }
  const catTheme = category ? CATEGORY_DEFAULT_THEME[category] : undefined;
  return (
    PASTEL_CARD_THEMES.find((t) => t.id === catTheme) || PASTEL_CARD_THEMES[0]
  );
}

export function getAgentPastelTheme(agentId: number | string, category?: string, customThemeId?: string): PastelCardPreset {
  if (customThemeId) return getPastelThemeById(customThemeId, category);
  const base = getPastelThemeById(undefined, category);
  // Subtle harmonic variation across agents within the same category
  if (typeof agentId === 'number' && agentId > 0) {
    const catIdx = PASTEL_CARD_THEMES.findIndex((p) => p.id === base.id);
    const offset = agentId % 3 === 0 ? 1 : agentId % 5 === 0 ? -1 : 0;
    const finalIdx = (catIdx + offset + PASTEL_CARD_THEMES.length) % PASTEL_CARD_THEMES.length;
    return PASTEL_CARD_THEMES[finalIdx];
  }
  return base;
}
