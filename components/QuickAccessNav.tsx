import React from 'react';
import { CategoryGroup, Agent, AppSettings } from '../types';
import { CATEGORY_TRANSLATIONS, AGENTS_DB } from '../constants';

interface QuickAccessNavProps {
  categories: CategoryGroup[];
  onAgentSelect: (agent: Agent) => void;
  settings: AppSettings;
  playClickSound: () => void;
}

const QuickAccessNav: React.FC<QuickAccessNavProps> = ({ categories, onAgentSelect, settings, playClickSound }) => {
  // Sort categories by popularity descending
  const sortedCategories = [...categories].sort((a, b) => b.popularity - a.popularity);
  const isLight = settings.theme === 'light';

  // Get special agents
  const generalAgent = AGENTS_DB.find(a => a.id === 0);
  const conversationAgent = AGENTS_DB.find(a => a.id === 99);

  const handleSelect = (agent: Agent) => {
      playClickSound();
      onAgentSelect(agent);
  };

  const getTranslatedCategory = (catName: string) => {
      return CATEGORY_TRANSLATIONS[catName]?.[settings.language] || catName;
  };

  const buttonClass = `
    group relative flex items-center justify-center
    w-11 h-11 rounded-full transition-all duration-300
    border
    hover:scale-110 hover:-translate-y-1
    active:scale-95 active:shadow-[0_0_20px_rgba(6,182,212,0.8)]
    ${isLight
      ? 'bg-white border-slate-200 text-slate-700 hover:border-cyan-400 shadow-sm'
      : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:border-cyan-400 shadow-lg shadow-black/20'
    }
  `;

  return (
    <div className="w-full space-y-8">
        
      {/* Special Main Buttons */}
      <div className="flex flex-col md:flex-row gap-4 mb-8 justify-center">
          {generalAgent && (
              <button 
                onClick={() => handleSelect(generalAgent)}
                className={`flex-1 py-4 px-6 rounded-2xl flex items-center justify-center gap-3 transition-all transform hover:scale-105 active:scale-95 border
                ${isLight ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-blue-500/20 shadow-xl border-blue-400' : 'bg-gradient-to-r from-blue-900/60 to-cyan-900/60 border-cyan-500/50 text-cyan-100 hover:shadow-cyan-500/20 shadow-lg'}`}
              >
                  <span className="text-2xl">{generalAgent.avatar_icon}</span>
                  <div className="text-left">
                      <div className="font-bold text-lg uppercase tracking-wider">{settings.language === 'en' ? 'General Chat' : settings.language === 'zh' ? '通用聊天' : 'Chat General'}</div>
                      <div className="text-[10px] opacity-80">{settings.language === 'en' ? 'Ask anything freely' : settings.language === 'zh' ? '随意提问' : 'Pregunta libremente'}</div>
                  </div>
              </button>
          )}
           {conversationAgent && (
              <button 
                onClick={() => handleSelect(conversationAgent)}
                className={`flex-1 py-4 px-6 rounded-2xl flex items-center justify-center gap-3 transition-all transform hover:scale-105 active:scale-95 border
                ${isLight ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-purple-500/20 shadow-xl border-purple-400' : 'bg-gradient-to-r from-purple-900/60 to-pink-900/60 border-purple-500/50 text-purple-100 hover:shadow-purple-500/20 shadow-lg'}`}
              >
                  <span className="text-2xl">{conversationAgent.avatar_icon}</span>
                  <div className="text-left">
                      <div className="font-bold text-lg uppercase tracking-wider">{settings.language === 'en' ? 'Conversational' : settings.language === 'zh' ? '对话模式' : 'Conversacional'}</div>
                      <div className="text-[10px] opacity-80">{settings.language === 'en' ? 'Voice optimized' : settings.language === 'zh' ? '语音优化' : 'Optimizado para voz'}</div>
                  </div>
              </button>
          )}
      </div>

      {/* Categories Stack - Vertical Layout */}
      <div className="flex flex-col gap-8">
        {sortedCategories.map((cat) => (
          <div key={cat.id} className="w-full">
             <div className="mb-4 flex items-center gap-3">
                 <span className={`h-px flex-1 ${isLight ? 'bg-slate-300' : 'bg-slate-800'}`}></span>
                 <h3 className={`text-xs font-bold uppercase tracking-[0.2em] px-2 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    {getTranslatedCategory(cat.name)}
                 </h3>
                 <span className={`h-px flex-1 ${isLight ? 'bg-slate-300' : 'bg-slate-800'}`}></span>
             </div>

             {/* Agents Row - Horizontal Scroll */}
             <div className="flex gap-4 overflow-x-auto pb-4 px-2 scrollbar-hide justify-center md:justify-start">
                 {cat.agents.map(agent => (
                     <button
                          key={agent.id}
                          onClick={() => handleSelect(agent)}
                          className={buttonClass}
                          aria-label={agent.name}
                     >
                         {/* Icon */}
                         <span className="text-lg filter drop-shadow-md">{agent.avatar_icon}</span>

                         {/* Magic Glow Element */}
                         <span className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-cyan-400/10 blur-md"></span>

                         {/* Tooltip */}
                         <div className={`
                            absolute top-full mt-3 left-1/2 -translate-x-1/2 
                            px-3 py-1.5 rounded-lg 
                            whitespace-nowrap z-50 pointer-events-none
                            opacity-0 group-hover:opacity-100 transition-all duration-300 transform group-hover:translate-y-0 translate-y-[-5px]
                            shadow-xl text-[10px] font-bold tracking-wide backdrop-blur-md border
                            ${isLight 
                                ? 'bg-slate-800/90 text-white border-slate-700' 
                                : 'bg-cyan-950/90 text-cyan-100 border-cyan-500/30'
                            }
                         `}>
                             {agent.name}
                             <div className={`absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 ${isLight ? 'bg-slate-800/90' : 'bg-cyan-950/90'}`}></div>
                         </div>
                     </button>
                 ))}
             </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default QuickAccessNav;
