import React, { useState } from 'react';
import { Navbar } from './components/Navbar';
import { CodeViewer } from './components/CodeViewer';
import { GameSimulator } from './components/GameSimulator';
import { ArchitectureDiagram } from './components/ArchitectureDiagram';
import { NarrativeViewer } from './components/NarrativeViewer';
import { PortfolioViewer } from './components/PortfolioViewer';

export default function App() {
  const [activeTab, setActiveTab] = useState<'code' | 'simulator' | 'architecture' | 'narrative' | 'portfolio'>('simulator');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-amber-500/30 selection:text-amber-200 antialiased">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        inGameTime="10:00 PM"
        gameState="NormalShift"
        accuracy={100}
      />

      <main className="pb-16">
        {activeTab === 'simulator' && <GameSimulator />}
        {activeTab === 'code' && <CodeViewer />}
        {activeTab === 'architecture' && <ArchitectureDiagram />}
        {activeTab === 'narrative' && <NarrativeViewer />}
        {activeTab === 'portfolio' && <PortfolioViewer />}
      </main>

      <footer className="border-t border-slate-900 bg-slate-950/80 py-6 text-center text-xs text-slate-500 font-mono">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            <span className="text-slate-400 font-semibold">Route 73: Night Shift</span> — Unity URP Horror Game Architecture
          </div>
          <div className="flex items-center space-x-4">
            <span>C# Events Architecture</span>
            <span>•</span>
            <span>GameStateManager & AnomalyManager</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
