import React, { useState } from 'react';
import { NARRATIVE_CATEGORIES, NarrativeScriptItem } from '../data/narrativeScripts';
import { Radio, User, FileCode, Zap, Copy, Check, Sparkles, BookOpen, Volume2, ShieldAlert, Search } from 'lucide-react';

export const NarrativeViewer: React.FC = () => {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('radio_bulletins');
  const [selectedScriptId, setSelectedScriptId] = useState<string>('radio_10pm');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const activeCategory = NARRATIVE_CATEGORIES.find(c => c.id === selectedCategoryId) || NARRATIVE_CATEGORIES[0];
  
  // Find current script or fallback
  const allScripts = NARRATIVE_CATEGORIES.flatMap(c => c.scripts);
  const activeScript = allScripts.find(s => s.id === selectedScriptId) || activeCategory.scripts[0] || allScripts[0];

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Failed to copy text to clipboard:', err);
    }
  };

  const renderCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'Radio': return <Radio className="w-4 h-4 text-amber-400" />;
      case 'User': return <User className="w-4 h-4 text-cyan-400" />;
      case 'FileCode': return <FileCode className="w-4 h-4 text-purple-400" />;
      case 'Zap': return <Zap className="w-4 h-4 text-red-400" />;
      default: return <BookOpen className="w-4 h-4 text-emerald-400" />;
    }
  };

  const filteredCategories = NARRATIVE_CATEGORIES.map(category => {
    const scripts = category.scripts.filter(s =>
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.transcript.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.context.toLowerCase().includes(searchQuery.toLowerCase())
    );
    return { ...category, scripts };
  }).filter(c => c.scripts.length > 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-2 text-amber-400 font-mono text-xs font-semibold uppercase tracking-wider mb-2">
              <Sparkles className="w-4 h-4" />
              <span>Lead Narrative Designer — 1990s Analog Horror</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-100 tracking-tight">
              Route 73: Night Shift — Narrative Scripts
            </h1>
            <p className="text-slate-400 text-sm mt-1 max-w-2xl leading-relaxed">
              Complete, atmospheric voice acting transcripts, radio broadcasts, driver interviews, classified <code className="text-purple-300 font-mono text-xs">Project Mirror</code> logs, and the 05:00 AM climax dialogue.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => handleCopy('all_narrative', NARRATIVE_CATEGORIES.map(c => `=== ${c.title} ===\n\n` + c.scripts.map(s => `--- ${s.title} ---\nContext: ${s.context}\n\n${s.transcript}`).join('\n\n')).join('\n\n=========================================\n\n'))}
              className="flex items-center space-x-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs rounded-xl shadow-lg shadow-amber-500/10 transition-all cursor-pointer"
            >
              {copiedId === 'all_narrative' ? <Check className="w-4 h-4 text-slate-950" /> : <Copy className="w-4 h-4 text-slate-950" />}
              <span>{copiedId === 'all_narrative' ? 'Copied All Scripts!' : 'Copy Entire Narrative Bible'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Sidebar Categories vs Content Script */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Nav: Script List & Search */}
        <div className="lg:col-span-4 space-y-4">
          
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search narrative dialogue & logs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/50 font-mono transition-colors"
            />
          </div>

          {/* Category Sections */}
          <div className="space-y-4">
            {filteredCategories.map((category) => (
              <div key={category.id} className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden">
                <div className="px-3.5 py-2.5 bg-slate-950/60 border-b border-slate-800/80 flex items-center space-x-2">
                  {renderCategoryIcon(category.iconName)}
                  <span className="font-mono text-xs font-bold text-slate-300">{category.title}</span>
                </div>

                <div className="p-1.5 space-y-1">
                  {category.scripts.map((script) => {
                    const isSelected = script.id === activeScript.id;
                    return (
                      <button
                        key={script.id}
                        onClick={() => {
                          setSelectedCategoryId(category.id);
                          setSelectedScriptId(script.id);
                        }}
                        className={`w-full text-left p-2.5 rounded-lg text-xs transition-all flex flex-col space-y-1 cursor-pointer ${
                          isSelected
                            ? 'bg-amber-500/10 border border-amber-500/30 text-amber-200'
                            : 'hover:bg-slate-800/50 text-slate-400 hover:text-slate-200 border border-transparent'
                        }`}
                      >
                        <div className="font-semibold text-slate-200 flex items-center justify-between">
                          <span className="truncate">{script.title}</span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500">{script.timestampOrSpeaker}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

        </div>

        {/* Right Content: Detailed Script Reader */}
        <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 flex flex-col justify-between">
          
          <div className="space-y-6">
            {/* Active Script Metadata Header */}
            <div className="border-b border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center space-x-2 mb-1">
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 font-mono text-[10px] text-amber-400 font-bold uppercase">
                    {activeScript.timestampOrSpeaker}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-100 tracking-tight">
                  {activeScript.title}
                </h2>
                <p className="text-xs text-slate-400 mt-1 italic">
                  Context: {activeScript.context}
                </p>
              </div>

              <button
                onClick={() => handleCopy(activeScript.id, activeScript.transcript)}
                className="self-start sm:self-center flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono rounded-lg transition-colors border border-slate-700 cursor-pointer"
              >
                {copiedId === activeScript.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-amber-400" />}
                <span>{copiedId === activeScript.id ? 'Copied!' : 'Copy Script'}</span>
              </button>
            </div>

            {/* Transcript Code Block */}
            <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-5 font-mono text-xs text-slate-300 leading-relaxed overflow-x-auto whitespace-pre-wrap selection:bg-amber-500/30 selection:text-amber-200">
              {activeScript.transcript}
            </div>
          </div>

          {/* Bottom Bar Info */}
          <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono text-slate-500">
            <div className="flex items-center space-x-2">
              <Volume2 className="w-4 h-4 text-amber-500 animate-pulse" />
              <span>Voice Acting Audio Script & SFX Cues</span>
            </div>
            <span>Route 73 Narrative Bible</span>
          </div>

        </div>

      </div>

    </div>
  );
};
