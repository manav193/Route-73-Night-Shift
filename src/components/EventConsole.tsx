import React from 'react';
import { GameEventLog } from '../types';
import { Terminal, ShieldAlert, Zap, Clock, Radio, Sparkles } from 'lucide-react';

interface EventConsoleProps {
  logs: GameEventLog[];
  onClearLogs: () => void;
}

export const EventConsole: React.FC<EventConsoleProps> = ({ logs, onClearLogs }) => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3 font-mono text-xs">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center space-x-2">
          <Terminal className="w-4 h-4 text-emerald-400" />
          <span className="font-bold text-slate-200 text-xs">LIVE UNITY C# EVENT BUS CONSOLE</span>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            {logs.length} EVENTS EMITTED
          </span>
          <button
            onClick={onClearLogs}
            className="text-[10px] text-slate-500 hover:text-slate-300 underline"
          >
            Clear Log
          </button>
        </div>
      </div>

      {/* Log Feed */}
      <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-3 h-56 overflow-y-auto space-y-1.5 text-[11px]">
        {logs.length === 0 ? (
          <div className="text-center text-slate-600 py-8">
            No events broadcasted yet. Start simulation clock to listen to C# Action emissions.
          </div>
        ) : (
          logs.map((log) => {
            const isState = log.type === 'state';
            const isTime = log.type === 'time';
            const isAnomaly = log.type === 'anomaly';
            const isPower = log.type === 'power';
            const isBreach = log.type === 'breach';
            const isSecret = log.type === 'secret';

            return (
              <div
                key={log.id}
                className="flex items-start space-x-2 py-1 border-b border-slate-900/80 last:border-0 hover:bg-slate-900/40 px-1.5 rounded transition-colors"
              >
                <span className="text-[10px] text-slate-500 shrink-0">{log.gameTime}</span>
                
                {isPower && <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />}
                {isAnomaly && <Radio className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />}
                {isBreach && <ShieldAlert className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5 animate-pulse" />}
                {isSecret && <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />}
                {isTime && <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />}
                {isState && <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />}

                <div className="flex-1 min-w-0">
                  <span className={`font-bold ${
                    isBreach ? 'text-red-400' :
                    isPower ? 'text-amber-300' :
                    isTime ? 'text-amber-200' :
                    isAnomaly ? 'text-cyan-300' :
                    isSecret ? 'text-purple-300' : 'text-emerald-300'
                  }`}>
                    {log.eventName}
                  </span>
                  <span className="text-slate-400 ml-2">{log.details}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

    </div>
  );
};
