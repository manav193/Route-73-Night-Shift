import React, { useState } from 'react';
import { CSHARP_CODE_FILES } from '../data/csharpCode';
import { CSharpCodeFile } from '../types';
import { Copy, Download, Check, Search, FileCode, CheckCircle2, ShieldCheck, Sparkles, BookOpen } from 'lucide-react';

export const CodeViewer: React.FC = () => {
  const [selectedFileId, setSelectedFileId] = useState<string>('game_state_manager');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyAllSuccess, setCopyAllSuccess] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const activeFile = CSHARP_CODE_FILES.find(f => f.id === selectedFileId) || CSHARP_CODE_FILES[0];

  const handleCopyCode = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Failed to copy code to clipboard:', err);
    }
  };

  const handleCopyAll = async () => {
    const combined = CSHARP_CODE_FILES.map(f => `// ==========================================\n// FILE: ${f.filename}\n// ==========================================\n${f.code}`).join('\n\n');
    try {
      await navigator.clipboard.writeText(combined);
      setCopyAllSuccess(true);
      setTimeout(() => setCopyAllSuccess(false), 2500);
    } catch (err) {
      console.error('Failed to copy scripts to clipboard:', err);
    }
  };

  const handleDownloadFile = (file: CSharpCodeFile) => {
    const element = document.createElement('a');
    const blob = new Blob([file.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    element.href = url;
    element.download = file.filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const filteredFiles = CSHARP_CODE_FILES.filter(f => 
    f.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Banner / Lead C# Architecture Overview */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-2 text-amber-400 font-mono text-xs font-semibold uppercase tracking-wider mb-2">
              <Sparkles className="w-4 h-4" />
              <span>Unity URP Horror Game Architecture</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-100 tracking-tight">
              Route 73: Night Shift — C# Game Managers
            </h1>
            <p className="text-slate-400 text-sm mt-1 max-w-2xl leading-relaxed">
              Production-ready, decoupled Unity C# architecture built around <code className="text-amber-300 font-mono text-xs">GameStateManager.cs</code> and <code className="text-amber-300 font-mono text-xs">AnomalyManager.cs</code>. Fully utilizes C# <code className="text-cyan-300 font-mono text-xs">System.Action</code> events to prevent spaghetti dependencies.
            </p>
          </div>

          <button
            id="copy-all-csharp-btn"
            onClick={handleCopyAll}
            className="flex items-center justify-center space-x-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-all shadow-lg shadow-amber-500/20 whitespace-nowrap"
          >
            {copyAllSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-slate-950" />
                <span>All Scripts Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy All C# Scripts</span>
              </>
            )}
          </button>
        </div>

        {/* Feature Pill Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-800/80 text-xs font-mono">
          <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80 flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-slate-300">Safe Singleton Pattern</span>
          </div>
          <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80 flex items-center space-x-2">
            <FileCode className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="text-slate-300">Strong Enums (No Strings)</span>
          </div>
          <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80 flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-slate-300">System.Action Event Bus</span>
          </div>
          <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80 flex items-center space-x-2">
            <BookOpen className="w-4 h-4 text-purple-400 shrink-0" />
            <span className="text-slate-300">Tape #0 Secret Included</span>
          </div>
        </div>
      </div>

      {/* Main Code View Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Sidebar File List */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
          
          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search scripts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
            />
          </div>

          {/* Files List */}
          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
            {filteredFiles.map((file) => {
              const isSelected = file.id === selectedFileId;
              return (
                <button
                  key={file.id}
                  onClick={() => setSelectedFileId(file.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all flex flex-col space-y-1 ${
                    isSelected
                      ? 'bg-amber-500/10 border-amber-500/40 text-slate-100 shadow-sm'
                      : 'bg-slate-950/40 border-slate-800/60 text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-xs text-amber-300 flex items-center space-x-2">
                      <FileCode className="w-3.5 h-3.5" />
                      <span>{file.filename}</span>
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-800 text-slate-400 uppercase">
                      {file.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                    {file.description}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Instructions Summary */}
          <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl text-xs space-y-2">
            <div className="font-semibold text-slate-300 flex items-center space-x-1.5">
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span>Unity Integration Instructions</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Drop these <code className="text-amber-300 font-mono text-[10px]">.cs</code> scripts into your Unity project under <code className="text-slate-300 font-mono text-[10px]">Assets/Scripts/Core</code>. Create an empty GameObject named <code className="text-amber-300 font-mono text-[10px]">_GameManagers</code> and attach both <code className="text-slate-200 font-mono text-[10px]">GameStateManager</code> and <code className="text-slate-200 font-mono text-[10px]">AnomalyManager</code>.
            </p>
          </div>

        </div>

        {/* Right Code Display Container */}
        <div className="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-xl">
          
          {/* Header Actions */}
          <div className="bg-slate-900 px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <FileCode className="w-4 h-4 text-amber-400" />
              <div>
                <h3 className="font-mono font-bold text-sm text-slate-200">{activeFile.filename}</h3>
                <p className="text-[11px] text-slate-400">{activeFile.description}</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => handleCopyCode(activeFile.id, activeFile.code)}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono transition-colors"
                title="Copy Script Code"
              >
                {copiedId === activeFile.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              <button
                onClick={() => handleDownloadFile(activeFile)}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono transition-colors"
                title="Download .cs File"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .cs</span>
              </button>
            </div>
          </div>

          {/* C# Code Window */}
          <div className="p-4 bg-[#0d1117] overflow-x-auto max-h-[650px] font-mono text-xs text-slate-200 leading-relaxed selection:bg-amber-500/30">
            <pre>
              <code>
                {activeFile.code.split('\n').map((line, idx) => (
                  <div key={idx} className="flex hover:bg-slate-900/60 px-2 rounded">
                    <span className="w-10 shrink-0 text-slate-600 select-none text-right pr-4 text-[11px]">
                      {idx + 1}
                    </span>
                    <span className="whitespace-pre">
                      {formatCSharpSyntax(line)}
                    </span>
                  </div>
                ))}
              </code>
            </pre>
          </div>

        </div>

      </div>

    </div>
  );
};

/**
 * Basic C# Syntax Highlighter Helper
 */
function formatCSharpSyntax(line: string) {
  // Comments
  if (line.trim().startsWith('//') || line.trim().startsWith('///') || line.trim().startsWith('/*') || line.trim().startsWith('*')) {
    return <span className="text-slate-500 italic">{line}</span>;
  }

  // Directives & Keywords
  const formattedLine = line.split(/(\b(?:using|namespace|public|private|protected|static|class|struct|enum|event|void|int|float|bool|string|override|virtual|return|new|if|else|switch|case|break|typeof|null|true|false)\b)/g).map((part, i) => {
    if (['using', 'namespace', 'public', 'private', 'protected', 'static', 'class', 'struct', 'enum', 'event', 'void', 'override', 'virtual', 'return', 'new', 'if', 'else', 'switch', 'case', 'break', 'typeof'].includes(part)) {
      return <span key={i} className="text-purple-400 font-semibold">{part}</span>;
    }
    if (['int', 'float', 'bool', 'string', 'Action', 'Vector3', 'MonoBehaviour', 'GameState', 'AnomalyType', 'AnomalySeverity', 'DriverDocument', 'AnomalyData', 'InspectionResult'].includes(part)) {
      return <span key={i} className="text-cyan-300 font-semibold">{part}</span>;
    }
    if (['null', 'true', 'false'].includes(part)) {
      return <span key={i} className="text-amber-400">{part}</span>;
    }
    return part;
  });

  return <>{formattedLine}</>;
}
