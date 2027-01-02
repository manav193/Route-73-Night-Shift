import React, { useState, useEffect, useRef } from 'react';
import { Zap, AlertTriangle } from 'lucide-react';

interface PowerGridPanelProps {
  powerLevel: number;
  isPowerOnline: boolean;
  onCutPower: () => void;
  onRestorePower: () => void;
}

export const PowerGridPanel: React.FC<PowerGridPanelProps> = ({
  powerLevel,
  isPowerOnline,
  onCutPower,
  onRestorePower
}) => {
  const [breakerSwitches, setBreakerSwitches] = useState<boolean[]>([false, false, false]);
  const restoreTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isPowerOnline) {
      if (restoreTimeoutRef.current !== null) {
        clearTimeout(restoreTimeoutRef.current);
        restoreTimeoutRef.current = null;
      }
      setBreakerSwitches([false, false, false]);
    }
  }, [isPowerOnline]);

  useEffect(() => {
    return () => {
      if (restoreTimeoutRef.current !== null) {
        clearTimeout(restoreTimeoutRef.current);
        restoreTimeoutRef.current = null;
      }
    };
  }, []);

  const handleToggleBreaker = (index: number) => {
    if (restoreTimeoutRef.current !== null) {
      return;
    }

    const updated = [...breakerSwitches];
    updated[index] = !updated[index];
    setBreakerSwitches(updated);

    // If all 3 switches flipped on, restore power
    if (updated.every(s => s === true)) {
      restoreTimeoutRef.current = setTimeout(() => {
        restoreTimeoutRef.current = null;
        onRestorePower();
        setBreakerSwitches([false, false, false]);
      }, 300);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
      
      {/* Header & Status */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center space-x-2">
          <Zap className={`w-4 h-4 ${isPowerOnline ? 'text-amber-400' : 'text-red-500 animate-bounce'}`} />
          <span className="font-mono text-xs font-bold text-slate-200">BOOTH POWER GRID</span>
        </div>

        <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${
          isPowerOnline ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'
        }`}>
          {isPowerOnline ? 'GRID ONLINE' : 'POWER OUTAGE'}
        </span>
      </div>

      {/* Battery Level Gauge Bar */}
      <div className="space-y-1 font-mono text-xs">
        <div className="flex justify-between text-[10px] text-slate-400">
          <span>Battery Charge:</span>
          <span className="font-bold text-amber-300">{powerLevel.toFixed(1)}%</span>
        </div>
        <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden border border-slate-800 p-0.5">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              powerLevel > 50 ? 'bg-amber-500' : powerLevel > 20 ? 'bg-amber-600' : 'bg-red-500 animate-pulse'
            }`}
            style={{ width: `${powerLevel}%` }}
          ></div>
        </div>
      </div>

      {/* Fuse Box Reboot Section if Power Outage */}
      {!isPowerOnline && (
        <div className="bg-red-950/80 border border-red-500/50 rounded-xl p-3.5 space-y-3 text-xs font-mono animate-pulse">
          <div className="flex items-center space-x-2 text-red-400 font-bold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>FUSE BREAKER REBOOT REQUIRED</span>
          </div>

          <p className="text-[10px] text-red-200">
            Flip all 3 Breaker Switches to reset booth generator:
          </p>

          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map(i => (
              <button
                key={i}
                onClick={() => handleToggleBreaker(i)}
                className={`py-2 rounded-lg border text-[10px] font-bold uppercase transition-all flex flex-col items-center justify-center space-y-1 ${
                  breakerSwitches[i]
                    ? 'bg-emerald-600 border-emerald-400 text-slate-950 shadow-md'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-amber-400'
                }`}
              >
                <span>FUSE 0{i + 1}</span>
                <span>{breakerSwitches[i] ? 'ENGAGED' : 'TRIPPED'}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Debug Manual Trigger */}
      {isPowerOnline && (
        <button
          onClick={onCutPower}
          className="w-full py-1.5 rounded-lg border border-slate-800 bg-slate-950 hover:bg-red-950/50 hover:border-red-800 text-[10px] font-mono text-slate-400 hover:text-red-300 transition-colors flex items-center justify-center space-x-1.5"
        >
          <AlertTriangle className="w-3 h-3 text-red-400" />
          <span>Simulate Power Grid Failure</span>
        </button>
      )}

    </div>
  );
};
