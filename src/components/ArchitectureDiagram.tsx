import React, { useState } from 'react';
import { GitFork, Zap, Radio, ShieldCheck, FileCode, CheckCircle2, ArrowRight } from 'lucide-react';

export const ArchitectureDiagram: React.FC = () => {
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);

  const eventBusDetails: Record<string, { sender: string; subscribers: string[]; payload: string; description: string }> = {
    'OnGameStateChanged': {
      sender: 'GameStateManager.cs',
      subscribers: ['AnomalyManager.cs', 'PowerSystem.cs', 'CCTVController.cs', 'AudioEngine.cs'],
      payload: '(GameState oldState, GameState newState)',
      description: 'Fired whenever the high-level game state switches (e.g. NormalShift -> PowerOutage -> BreachEvent). Drives UI overlays and lighting changes.'
    },
    'OnHourPassed': {
      sender: 'GameStateManager.cs',
      subscribers: ['AnomalyManager.cs', 'AmbientHorrorDirector.cs', 'HUDClock.cs'],
      payload: '(int hour24)',
      description: 'Fired at top of every in-game hour (22, 23, 0, 1, 2, 3, 4, 5, 6). AnomalyManager uses this to scale mimic spawn probabilities dynamically.'
    },
    'OnPowerCut': {
      sender: 'GameStateManager.cs',
      subscribers: ['PowerSystem.cs', 'CCTVController.cs', 'PlayerInteraction.cs', 'BoothLighting.cs'],
      payload: 'void',
      description: 'Broadcasts power grid blackout. Kills booth lights, disables CCTV monitors, and forces player to operate fuse box or flashlight.'
    },
    'OnAnomalySpawned': {
      sender: 'AnomalyManager.cs',
      subscribers: ['DocumentScanner.cs', 'CCTVController.cs', 'ThermalCamera.cs', 'AudioAnalyzer.cs'],
      payload: '(AnomalyData data)',
      description: 'Dispatched when an incoming vehicle arrives at the inspection gate. CCTVController uses this to spike static distortion on active feeds.'
    },
    'OnInspectionSubmitted': {
      sender: 'AnomalyManager.cs',
      subscribers: ['GateBarrierController.cs', 'ScoreHUD.cs', 'GameStateManager.cs'],
      payload: '(InspectionResult result)',
      description: 'Fired when inspector approves or denies entry. Triggers gate lift or quarantine barrier. If false approval occurs, triggers power cut/breach.'
    },
    'OnShiftEnd': {
      sender: 'GameStateManager.cs',
      subscribers: ['ShiftEvaluationScreen.cs', 'SaveSystem.cs'],
      payload: '(bool secretUnlocked)',
      description: 'Fired at 06:00 AM. Passes whether Tape #0 secret was found to trigger the True Secret Ending sequence.'
    },
    'OnUVTorchToggled': {
      sender: 'PlayerInteraction.cs',
      subscribers: ['DocumentScanner.cs', 'UVLightFX.cs'],
      payload: '(bool isTorchOn)',
      description: 'Dispatched when player toggles UV Blacklight Flashlight [F]. DocumentScanner uses this to reveal hidden watermarks.'
    },
    'OnCCTVStaticDistortionTriggered': {
      sender: 'Tape0Secret.cs',
      subscribers: ['CCTVController.cs', 'PostProcessVolume.cs'],
      payload: '(float duration)',
      description: 'Triggered when Tape #0 is inserted into VCR player. Distorts CCTV screen feeds for 5 seconds.'
    },
    'OnBreachStart': {
      sender: 'GameStateManager.cs',
      subscribers: ['AnomalyManager.cs', 'AudioEngine.cs', 'BoothLighting.cs', 'HUDAlerts.cs'],
      payload: 'void',
      description: 'Broadcasts a mimic breach emergency after repeated false approvals. Triggers lockdown alarms, camera shake, and breach overlay.'
    },
    'OnScoreUpdated': {
      sender: 'AnomalyManager.cs',
      subscribers: ['ScoreHUD.cs', 'ShiftEvaluationScreen.cs'],
      payload: '(int correctCount, int totalCount, float accuracy)',
      description: 'Dispatched after each inspection decision to keep live accuracy metrics and evaluation UI synchronized.'
    },
    'OnTape0Discovered': {
      sender: 'AnomalyManager.cs',
      subscribers: ['GameStateManager.cs', 'SaveSystem.cs', 'ShiftEvaluationScreen.cs'],
      payload: 'void',
      description: 'Raised when the player locates and plays Secret Tape #0, unlocking eligibility for the 06:00 AM Secret Ending.'
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Title */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <div className="flex items-center space-x-3 text-amber-400 font-mono text-xs uppercase tracking-wider mb-2">
          <GitFork className="w-4 h-4" />
          <span>Decoupled System Architecture</span>
        </div>
        <h2 className="text-2xl font-bold text-slate-100">C# Event Bus & Action Dispatch Flow</h2>
        <p className="text-slate-400 text-sm mt-1 max-w-3xl leading-relaxed">
          The architecture uses static C# <code className="text-cyan-300 font-mono text-xs">System.Action</code> delegates to maintain zero tight coupling.
          Managers don't reference each other directly; they broadcast state changes, allowing subsystems to subscribe independently.
        </p>
      </div>

      {/* Visual Flow Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Column 1: GameStateManager */}
        <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-5 space-y-4 relative">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-amber-500 animate-ping"></div>
              <h3 className="font-mono font-bold text-amber-300 text-sm">GameStateManager.cs</h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">SINGLETON</span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Controls shift clock (10 PM to 6 AM) and state machine. Broadcasts time ticks and hazard events.
          </p>

          <div className="space-y-2">
            <div className="text-[11px] font-mono font-semibold text-slate-400 uppercase tracking-wider">Outbound C# Actions</div>
            
            {[
              'OnGameStateChanged',
              'OnHourPassed',
              'OnPowerCut',
              'OnBreachStart',
              'OnShiftEnd'
            ].map(eventName => (
              <button
                key={eventName}
                onClick={() => setSelectedEvent(eventName)}
                className={`w-full text-left p-2.5 rounded-lg border text-xs font-mono transition-all flex items-center justify-between ${
                  selectedEvent === eventName
                    ? 'bg-amber-500/20 border-amber-500 text-amber-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <Radio className="w-3.5 h-3.5 text-amber-400" />
                  <span>{eventName}</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
              </button>
            ))}
          </div>
        </div>

        {/* Column 2: Event Bus Middle Tier */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 text-cyan-400 font-mono text-xs font-bold uppercase tracking-wider mb-3">
              <Zap className="w-4 h-4" />
              <span>Event Dispatch Bus</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              Click an Action event to inspect its payload, sender, and subscriber scripts.
            </p>

            {selectedEvent && eventBusDetails[selectedEvent] ? (
              <div className="bg-slate-900 border border-cyan-500/30 rounded-xl p-4 space-y-3 font-mono text-xs animate-fadeIn">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-bold text-cyan-300">{selectedEvent}</span>
                  <span className="text-[10px] text-slate-500">System.Action</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase block">Sender Class</span>
                  <span className="text-slate-200">{eventBusDetails[selectedEvent].sender}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase block">Event Payload</span>
                  <span className="text-amber-300">{eventBusDetails[selectedEvent].payload}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase block">Subscribers</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {eventBusDetails[selectedEvent].subscribers.map((sub, i) => (
                      <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                        {sub}
                      </span>
                    ))}
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 leading-relaxed">
                  {eventBusDetails[selectedEvent].description}
                </p>
              </div>
            ) : (
              <div className="bg-slate-900/50 border border-dashed border-slate-800 rounded-xl p-6 text-center text-xs text-slate-500">
                Select an event from either column to view payload details.
              </div>
            )}
          </div>

          <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl text-[11px] text-slate-400 flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Prevents cyclic script dependencies in Unity project build.</span>
          </div>
        </div>

        {/* Column 3: AnomalyManager */}
        <div className="bg-slate-900/90 border border-cyan-500/30 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-cyan-400 animate-ping"></div>
              <h3 className="font-mono font-bold text-cyan-300 text-sm">AnomalyManager.cs</h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">SINGLETON</span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Tracks inspection accuracy, generates hour-scaled mimics, and tracks Tape #0 discovery.
          </p>

          <div className="space-y-2">
            <div className="text-[11px] font-mono font-semibold text-slate-400 uppercase tracking-wider">Outbound C# Actions</div>
            
            {[
              'OnAnomalySpawned',
              'OnInspectionSubmitted',
              'OnScoreUpdated',
              'OnTape0Discovered'
            ].map(eventName => (
              <button
                key={eventName}
                onClick={() => setSelectedEvent(eventName)}
                className={`w-full text-left p-2.5 rounded-lg border text-xs font-mono transition-all flex items-center justify-between ${
                  selectedEvent === eventName
                    ? 'bg-cyan-500/20 border-cyan-500 text-cyan-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <Radio className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{eventName}</span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Additional Supporting Systems Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 font-mono text-xs">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="flex items-center space-x-2 font-bold text-amber-300">
            <FileCode className="w-4 h-4" />
            <span>PowerSystem.cs & FuseBoxMinigame.cs</span>
          </div>
          <p className="text-[11px] text-slate-400">Subscribes to <code className="text-amber-400">OnPowerCut</code>. Implements <code className="text-amber-300">IInteractable</code> for 4-breaker reboot sequence.</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="flex items-center space-x-2 font-bold text-emerald-300">
            <FileCode className="w-4 h-4" />
            <span>PlayerInteraction.cs & DocumentScanner.cs</span>
          </div>
          <p className="text-[11px] text-slate-400">Raycasts ~2.5m, handles [E] & [F] UV blacklight. DocumentScanner reveals UV watermarks & stamps Approve/Deny.</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-1">
          <div className="flex items-center space-x-2 font-bold text-cyan-300">
            <FileCode className="w-4 h-4" />
            <span>CCTVController.cs & Tape0Secret.cs</span>
          </div>
          <p className="text-[11px] text-slate-400">Manages 4 camera views. Unlocks Tape #0 from desk drawer and plays VCR log, causing 5s CCTV static distortion.</p>
        </div>
      </div>

    </div>
  );
};
