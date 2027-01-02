import React, { useState, useEffect } from 'react';
import { Disc, Play, Pause, X, Sparkles } from 'lucide-react';

interface Tape0ModalProps {
  isOpen: boolean;
  onClose: () => void;
  hasFoundTape0: boolean;
  onDiscoverTape0: () => void;
}

export const Tape0Modal: React.FC<Tape0ModalProps> = ({
  isOpen,
  onClose,
  hasFoundTape0,
  onDiscoverTape0
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) {
      setIsPlaying(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePlayToggle = () => {
    if (!hasFoundTape0) {
      onDiscoverTape0();
    }
    setIsPlaying(!isPlaying);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-5 relative shadow-2xl overflow-hidden">
        
        {/* Glow backdrop */}
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-purple-500/10 rounded-full blur-2xl"></div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <Disc className={`w-5 h-5 text-purple-400 ${isPlaying ? 'animate-spin' : ''}`} />
            <div>
              <h3 className="font-mono font-bold text-slate-100 text-sm">CLASSIFIED REEL: TAPE #0</h3>
              <p className="text-[10px] text-slate-400 font-mono">Project Mirror — Route 73 Inspection Protocol (1973)</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Analog Tape Reel Deck Display */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 text-center space-y-4 font-mono">
          <div className="flex justify-around items-center py-2">
            <div className={`w-16 h-16 rounded-full border-4 border-slate-800 bg-slate-900 flex items-center justify-center ${isPlaying ? 'animate-spin' : ''}`}>
              <div className="w-6 h-6 border-2 border-slate-700 rounded-full"></div>
            </div>
            <div className="text-[10px] text-purple-400 font-bold uppercase tracking-widest">
              {isPlaying ? '•• PLAYING TRANSMISSION ••' : 'READY FOR PLAYBACK'}
            </div>
            <div className={`w-16 h-16 rounded-full border-4 border-slate-800 bg-slate-900 flex items-center justify-center ${isPlaying ? 'animate-spin' : ''}`}>
              <div className="w-6 h-6 border-2 border-slate-700 rounded-full"></div>
            </div>
          </div>

          <button
            onClick={handlePlayToggle}
            className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-slate-100 font-bold text-xs uppercase flex items-center justify-center space-x-2 transition-all shadow-lg shadow-purple-600/20"
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4" />
                <span>Pause Tape Playback</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-slate-100" />
                <span>Play Classified Tape #0</span>
              </>
            )}
          </button>
        </div>

        {/* Audio Log Transcript */}
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 text-xs font-mono space-y-2 text-slate-300 max-h-48 overflow-y-auto">
          <div className="text-[10px] text-purple-400 font-bold uppercase tracking-wider">AUDIO TRANSCRIPTION:</div>
          <p className="italic text-slate-400 leading-relaxed text-[11px]">
            &quot;If you are reading this on the night shift... the mirrors on Route 73 don&apos;t reflect what&apos;s inside the cars. They reflect what&apos;s pretending to be human. Check the thermal body temperature. Real humans maintain 37 degrees Celsius. The mimics... they run sub-zero or feverish. Don&apos;t let them past Gate 1.&quot;
          </p>
        </div>

        {/* Secret Status */}
        <div className="p-3 bg-purple-500/10 border border-purple-500/30 rounded-xl flex items-center space-x-2 text-xs font-mono text-purple-300">
          <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
          <span>
            {hasFoundTape0
              ? 'Secret Tape #0 unlocked! Will be evaluated at 06:00 AM shift end for Secret Ending.'
              : 'Press Play to listen and unlock Secret Tape #0 for the 06:00 AM shift evaluation.'}
          </span>
        </div>

      </div>
    </div>
  );
};
