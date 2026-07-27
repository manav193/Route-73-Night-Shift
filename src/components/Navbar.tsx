import React from 'react';
import { ShieldAlert, Code2, Play, GitFork, Radio, FileText, Award } from 'lucide-react';

interface NavbarProps {
  activeTab: 'code' | 'simulator' | 'architecture' | 'narrative' | 'portfolio';
  setActiveTab: (tab: 'code' | 'simulator' | 'architecture' | 'narrative' | 'portfolio') => void;
  inGameTime: string;
  gameState: string;
  accuracy: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  inGameTime,
  gameState,
  accuracy
}) => {
  return (
    <header className="bg-slate-950 border-b border-slate-800 text-slate-100 sticky top-0 z-50 backdrop-blur-md bg-opacity-90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand & Game Title */}
        <div className="flex items-center space-x-3">
          <div className="bg-amber-500/10 border border-amber-500/30 p-2 rounded-lg flex items-center justify-center text-amber-500">
            <ShieldAlert className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-mono font-bold tracking-wider text-base text-amber-400">ROUTE 73:</span>
              <span className="text-slate-300 font-semibold text-sm tracking-wide uppercase">Night Shift</span>
            </div>
            <p className="text-[11px] text-slate-400 flex items-center space-x-2">
              <span>Unity URP C# Architecture</span>
              <span className="text-slate-600">•</span>
              <span className="text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                v1.0 Ready
              </span>
            </p>
          </div>
        </div>

        {/* Simulator Status Bar Quick Metrics */}
        {activeTab === 'simulator' && (
          <div className="hidden md:flex items-center space-x-4 bg-slate-900/80 border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-mono">
            <div className="flex items-center space-x-2">
              <Radio className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
              <span className="text-slate-400">SHIFT TIME:</span>
              <span className="text-amber-300 font-bold text-sm">{inGameTime}</span>
            </div>
            <div className="h-3 w-[1px] bg-slate-800"></div>
            <div>
              <span className="text-slate-400">STATE: </span>
              <span className={`font-semibold ${
                gameState === 'BreachEvent' ? 'text-red-400 animate-pulse' :
                gameState === 'PowerOutage' ? 'text-amber-400' : 'text-emerald-400'
              }`}>{gameState}</span>
            </div>
            <div className="h-3 w-[1px] bg-slate-800"></div>
            <div>
              <span className="text-slate-400">ACCURACY: </span>
              <span className="text-cyan-300 font-bold">{accuracy.toFixed(1)}%</span>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <nav className="flex items-center space-x-1 sm:space-x-2 bg-slate-900/90 p-1 rounded-xl border border-slate-800/80">
          <button
            id="nav-tab-simulator"
            onClick={() => setActiveTab('simulator')}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'simulator'
                ? 'bg-amber-500 text-slate-950 font-semibold shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Playable Simulator</span>
            <span className="sm:hidden">Play</span>
          </button>

          <button
            id="nav-tab-code"
            onClick={() => setActiveTab('code')}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'code'
                ? 'bg-amber-500 text-slate-950 font-semibold shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Unity C# Scripts</span>
            <span className="sm:hidden">C# Code</span>
          </button>

          <button
            id="nav-tab-architecture"
            onClick={() => setActiveTab('architecture')}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'architecture'
                ? 'bg-amber-500 text-slate-950 font-semibold shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <GitFork className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Event Architecture</span>
            <span className="sm:hidden">Diagram</span>
          </button>

          <button
            id="nav-tab-narrative"
            onClick={() => setActiveTab('narrative')}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'narrative'
                ? 'bg-amber-500 text-slate-950 font-semibold shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Narrative Scripts</span>
            <span className="sm:hidden">Scripts</span>
          </button>

          <button
            id="nav-tab-portfolio"
            onClick={() => setActiveTab('portfolio')}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'portfolio'
                ? 'bg-amber-500 text-slate-950 font-semibold shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Portfolio & Store</span>
            <span className="sm:hidden">Portfolio</span>
          </button>
        </nav>

      </div>
    </header>
  );
};
