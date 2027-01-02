import React, { useState } from 'react';
import { PORTFOLIO_ASSETS } from '../data/portfolioData';
import { Store, Share2, Copy, Check, Sparkles, FolderGit2, FileText, Award, CheckCircle2, Terminal } from 'lucide-react';

export const PortfolioViewer: React.FC = () => {
  const [selectedAssetId, setSelectedAssetId] = useState<string>('github_readme');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeAsset = PORTFOLIO_ASSETS.find(a => a.id === selectedAssetId) || PORTFOLIO_ASSETS[0];

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Failed to copy markdown to clipboard:', err);
    }
  };

  const renderIcon = (iconName: string) => {
    switch (iconName) {
      case 'Github': return <FolderGit2 className="w-4 h-4 text-amber-400" />;
      case 'Store': return <Store className="w-4 h-4 text-cyan-400" />;
      case 'Linkedin': return <Share2 className="w-4 h-4 text-purple-400" />;
      default: return <FileText className="w-4 h-4 text-emerald-400" />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Banner Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-2 text-amber-400 font-mono text-xs font-semibold uppercase tracking-wider mb-2">
              <Award className="w-4 h-4" />
              <span>Technical Game Producer & Portfolio Specialist</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-100 tracking-tight">
              Route 73: Night Shift — Portfolio Package
            </h1>
            <p className="text-slate-400 text-sm mt-1 max-w-2xl leading-relaxed">
              Production-ready GitHub <code className="text-amber-300 font-mono text-xs">README.md</code>, Itch.io Store Page Layout & Copy, and recruiter LinkedIn showcase copy with CV bullet points.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => handleCopy('all_portfolio', PORTFOLIO_ASSETS.map(a => `=== ${a.title} ===\n\n${a.markdownContent}`).join('\n\n=========================================\n\n'))}
              className="flex items-center space-x-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs rounded-xl shadow-lg shadow-amber-500/10 transition-all cursor-pointer"
            >
              {copiedId === 'all_portfolio' ? <Check className="w-4 h-4 text-slate-950" /> : <Copy className="w-4 h-4 text-slate-950" />}
              <span>{copiedId === 'all_portfolio' ? 'Copied Full Portfolio!' : 'Copy All 3 Assets'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Asset Selector Tabs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PORTFOLIO_ASSETS.map((asset) => {
          const isSelected = asset.id === activeAsset.id;
          return (
            <button
              key={asset.id}
              onClick={() => setSelectedAssetId(asset.id)}
              className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between space-y-3 cursor-pointer ${
                isSelected
                  ? 'bg-slate-900 border-amber-500/50 shadow-lg shadow-amber-500/5 text-slate-100'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {renderIcon(asset.iconName)}
                  <span className="font-bold text-sm text-slate-200">{asset.title}</span>
                </div>
                {isSelected && <CheckCircle2 className="w-4 h-4 text-amber-400" />}
              </div>
              <p className="text-xs text-slate-400 leading-normal">
                {asset.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Main Asset Viewer Container */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
        
        {/* Header Bar */}
        <div className="border-b border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="bg-amber-500/10 border border-amber-500/20 p-2 rounded-lg text-amber-400">
              {renderIcon(activeAsset.iconName)}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100">{activeAsset.title}</h2>
              <p className="text-xs text-slate-400">{activeAsset.subtitle}</p>
            </div>
          </div>

          <button
            onClick={() => handleCopy(activeAsset.id, activeAsset.markdownContent)}
            className="flex items-center space-x-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono rounded-lg transition-colors border border-slate-700 cursor-pointer self-start sm:self-center"
          >
            {copiedId === activeAsset.id ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-amber-400" />}
            <span>{copiedId === activeAsset.id ? 'Copied Markdown!' : 'Copy Markdown'}</span>
          </button>
        </div>

        {/* Content Box */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 font-mono text-xs text-slate-300 leading-relaxed overflow-x-auto whitespace-pre-wrap selection:bg-amber-500/30 selection:text-amber-200">
          {activeAsset.markdownContent}
        </div>

        {/* Footer info */}
        <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-xs font-mono text-slate-500">
          <div className="flex items-center space-x-2">
            <Terminal className="w-4 h-4 text-amber-500" />
            <span>Ready for GitHub, Itch.io, and LinkedIn Deployment</span>
          </div>
          <span>Route 73 Portfolio Suite</span>
        </div>

      </div>

    </div>
  );
};
