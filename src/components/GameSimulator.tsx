import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameState, GameMode, AnomalyType, AnomalySeverity, Vehicle, GameStats, GameEventLog } from '../types';
import { CCTVPanel } from './CCTVPanel';
import { DocumentScanner } from './DocumentScanner';
import { PowerGridPanel } from './PowerGridPanel';
import { EventConsole } from './EventConsole';
import { Tape0Modal } from './Tape0Modal';
import { createUVWatermarkData, canToggleUVTorch, isEditableKeyboardTarget } from '../utils/uvWatermark';
import { Play, Pause, RotateCcw, Clock, ShieldAlert, Sparkles, Award, Disc } from 'lucide-react';

export interface SimulatorMetrics {
  inGameTime: string;
  gameState: GameState;
  accuracy: number;
}

interface GameSimulatorProps {
  onMetricsChange?: (metrics: SimulatorMetrics) => void;
}

const TOTAL_SHIFT_MINUTES = 8 * 60; // 10:00 PM to 06:00 AM

function formatShiftTime(hour24: number, minute: number): string {
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const paddedMinute = minute < 10 ? `0${minute}` : `${minute}`;
  const period = hour24 >= 12 && hour24 < 24 ? 'PM' : 'AM';
  return `${hour12}:${paddedMinute} ${period}`;
}

export const GameSimulator: React.FC<GameSimulatorProps> = ({ onMetricsChange }) => {
  // Game State & Mode
  const [gameState, setGameState] = useState<GameState>(GameState.NormalShift);
  const [gameMode, setGameMode] = useState<GameMode>(GameMode.QuickDemo);
  const [elapsedMinutes, setElapsedMinutes] = useState<number>(0); // 0 = 10:00 PM, 480 = 06:00 AM
  const [isClockRunning, setIsClockRunning] = useState<boolean>(true);
  const [timeMultiplier, setTimeMultiplier] = useState<number>(3); // Default 3x for QuickDemo mode

  const hour24 = (22 + Math.floor(elapsedMinutes / 60)) % 24;
  const minute = elapsedMinutes % 60;
  const formattedShiftTime = formatShiftTime(hour24, minute);

  // Power System
  const [powerLevel, setPowerLevel] = useState<number>(100);
  const [isPowerOnline, setIsPowerOnline] = useState<boolean>(true);

  // Vehicles & Inspection
  const [currentVehicle, setCurrentVehicle] = useState<Vehicle | null>(null);
  const [isProcessingInspection, setIsProcessingInspection] = useState<boolean>(false);
  const [isUVTorchActive, setIsUVTorchActive] = useState<boolean>(false);

  // Metrics & Tape 0
  const [stats, setStats] = useState<GameStats>({
    totalInspected: 0,
    correctApprovals: 0,
    correctRejections: 0,
    falseApprovals: 0,
    falseRejections: 0,
    breachesSurvived: 0,
    hasFoundTape0: false
  });

  const [isTape0ModalOpen, setIsTape0ModalOpen] = useState<boolean>(false);
  const [eventLogs, setEventLogs] = useState<GameEventLog[]>([]);

  // Refs to avoid stale closures in timers and keep state updaters pure
  const elapsedMinutesRef = useRef<number>(elapsedMinutes);
  const hasFoundTape0Ref = useRef<boolean>(stats.hasFoundTape0);
  const statsRef = useRef<GameStats>(stats);
  const isPowerOnlineRef = useRef<boolean>(isPowerOnline);
  const powerLevelRef = useRef<number>(powerLevel);
  const pendingTimeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  elapsedMinutesRef.current = elapsedMinutes;
  hasFoundTape0Ref.current = stats.hasFoundTape0;
  statsRef.current = stats;
  isPowerOnlineRef.current = isPowerOnline;
  powerLevelRef.current = powerLevel;

  const scheduleTimeout = useCallback((callback: () => void, delayMs: number) => {
    const timeoutId = setTimeout(() => {
      pendingTimeoutsRef.current = pendingTimeoutsRef.current.filter(id => id !== timeoutId);
      callback();
    }, delayMs);
    pendingTimeoutsRef.current.push(timeoutId);
  }, []);

  const clearPendingTimeouts = useCallback(() => {
    pendingTimeoutsRef.current.forEach(id => clearTimeout(id));
    pendingTimeoutsRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearPendingTimeouts();
    };
  }, [clearPendingTimeouts]);

  // Helper to add event log
  const logEvent = useCallback((
    eventName: string,
    details: string,
    type: 'state' | 'time' | 'anomaly' | 'power' | 'breach' | 'secret',
    overrideTime?: string
  ) => {
    const currentElapsed = elapsedMinutesRef.current;
    const currentHour24 = (22 + Math.floor(currentElapsed / 60)) % 24;
    const currentMinute = currentElapsed % 60;
    const gameTime = overrideTime ?? formatShiftTime(currentHour24, currentMinute);
    const newLog: GameEventLog = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date().toLocaleTimeString(),
      gameTime,
      eventName,
      details,
      type
    };
    setEventLogs(prev => [newLog, ...prev.slice(0, 49)]);
  }, []);

  // Function to switch game mode from main menu controller
  const selectGameMode = (mode: GameMode) => {
    setGameMode(mode);
    if (mode === GameMode.QuickDemo) {
      setTimeMultiplier(3);
      logEvent('MainMenuManager.LaunchMode', 'Selected Quick Demo / Recruiter Mode (3x Clock Speed, Fixed Triggers)', 'state');
      logEvent('GameStateManager.ConfigureGameMode', 'Configured: QuickDemo (inGameMinutesPerRealSecond = 3.0f, Recruiter Metrics Summary enabled)', 'state');
    } else {
      setTimeMultiplier(1);
      logEvent('MainMenuManager.LaunchMode', 'Selected Full Campaign (1x Speed, Dynamic 20%-85% Scaling)', 'state');
      logEvent('GameStateManager.ConfigureGameMode', 'Configured: FullCampaign (inGameMinutesPerRealSecond = 1.0f)', 'state');
    }
  };

  // Toggle UV Blacklight Torch ([F])
  const toggleUVTorch = useCallback(() => {
    if (!canToggleUVTorch({
      hasVehicle: Boolean(currentVehicle),
      isPowerOnline,
      isProcessing: isProcessingInspection
    })) {
      return;
    }

    const nextActive = !isUVTorchActive;
    setIsUVTorchActive(nextActive);
    logEvent(
      'PlayerInteraction.OnUVTorchToggled',
      `UV Blacklight Torch ${nextActive ? 'ONLINE' : 'OFFLINE'}${nextActive && currentVehicle ? ` — Watermark: ${currentVehicle.document.uvSealCode}` : ''}`,
      'anomaly'
    );
  }, [currentVehicle, isPowerOnline, isProcessingInspection, isUVTorchActive, logEvent]);

  // Keyboard shortcut [F] for UV Blacklight Torch
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isEditableKeyboardTarget(e.target)) {
        return;
      }
      if (
        isTape0ModalOpen ||
        gameState === GameState.BreachEvent ||
        gameState === GameState.GameWon ||
        gameState === GameState.GameOver
      ) {
        return;
      }
      if (e.key === 'f' || e.key === 'F') {
        toggleUVTorch();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleUVTorch, isTape0ModalOpen, gameState]);

  // Trigger Power Outage
  const triggerPowerCut = useCallback(() => {
    isPowerOnlineRef.current = false;
    setIsPowerOnline(false);
    setIsUVTorchActive(false);
    setGameState(GameState.PowerOutage);
    logEvent('GameStateManager.OnPowerCut', 'CRITICAL: Booth power blackout triggered!', 'power');
  }, [logEvent]);

  // 1. Clock Engine Effect (1 sec = 1 in-game minute scaled by timeMultiplier)
  useEffect(() => {
    if (!isClockRunning || gameState === GameState.GameWon || gameState === GameState.GameOver) return;

    const interval = setInterval(() => {
      const nextElapsed = Math.min(TOTAL_SHIFT_MINUTES, elapsedMinutesRef.current + 1);
      elapsedMinutesRef.current = nextElapsed;
      setElapsedMinutes(nextElapsed);

      if (nextElapsed % 60 === 0) {
        const nextHour = (22 + Math.floor(nextElapsed / 60)) % 24;
        logEvent('GameStateManager.OnHourPassed', `Top of the hour reached: ${nextHour}:00`, 'time');

        if (nextElapsed >= TOTAL_SHIFT_MINUTES) {
          setGameState(GameState.GameWon);
          setIsClockRunning(false);
          logEvent('GameStateManager.OnShiftEnd', `Shift Completed at 06:00 AM! Tape #0 Found: ${hasFoundTape0Ref.current}`, 'state');
          return;
        }
      }

      // Battery Drain
      if (isPowerOnlineRef.current) {
        const nextLevel = Math.max(0, powerLevelRef.current - 0.08);
        powerLevelRef.current = nextLevel;
        setPowerLevel(nextLevel);
        if (nextLevel <= 0) {
          triggerPowerCut();
        }
      }
    }, 1000 / timeMultiplier);

    return () => clearInterval(interval);
  }, [isClockRunning, timeMultiplier, gameState, logEvent, triggerPowerCut]);

  // 2. Spawn Vehicle Logic
  const spawnVehicle = () => {
    if (currentVehicle || gameState === GameState.PowerOutage || gameState === GameState.BreachEvent) return;

    // Calculate anomaly chance based on hour (10 PM = 20%, 5 AM = 85%)
    const hoursElapsed = Math.floor(elapsedMinutesRef.current / 60);
    const progress = Math.min(1, hoursElapsed / 7.0);
    const anomalyProbability = 0.20 + progress * 0.65;

    const isMimic = Math.random() <= anomalyProbability;
    const vehicleModels = ['Sedan 1971', 'Station Wagon', 'Delivery Van', 'Muscle Coupe', 'Old Pickup'];
    const colors = ['Rust Red', 'Midnight Black', 'Dirty Green', 'Desert Beige', 'Faded Blue'];
    const model = vehicleModels[Math.floor(Math.random() * vehicleModels.length)];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const id = `V-${Math.floor(1000 + Math.random() * 9000)}`;

    const names = ['John Miller', 'Elena Rostova', 'Marcus Vance', 'Clara Hayes', 'David Thorne', 'Aria Sterling'];
    const driverName = names[Math.floor(Math.random() * names.length)];
    const plate = `73-${Math.floor(100 + Math.random() * 800)}-X`;
    const currentYear = new Date().getFullYear();

    let anomalyType = AnomalyType.None;
    let anomalySeverity = AnomalySeverity.Low;
    let description = 'Human Driver';
    let docPlate = plate;
    let thermalTemp = 36.5 + (Math.random() * 0.8 - 0.4);
    let voicePitch = 150 + Math.floor(Math.random() * 30);
    let hasReflection = true;
    let expiryDate = `${currentYear + 2}-11-15`;

    if (isMimic) {
      const types = [
        AnomalyType.LicensePlateMismatch,
        AnomalyType.ExpiredID,
        AnomalyType.UnnaturalThermalSignature,
        AnomalyType.AudioFrequencyDistortion,
        AnomalyType.MirrorReflectionDiscrepancy,
        AnomalyType.UVWatermarkCorrupted
      ];
      anomalyType = types[Math.floor(Math.random() * types.length)];
      anomalySeverity = AnomalySeverity.High;

      switch (anomalyType) {
        case AnomalyType.LicensePlateMismatch:
          docPlate = `73-${Math.floor(100 + Math.random() * 800)}-Z`;
          description = 'License plate typo mismatch between document and bumper';
          break;
        case AnomalyType.ExpiredID:
          expiryDate = `${currentYear - 4}-04-10`;
          description = 'Driver ID permit is expired';
          break;
        case AnomalyType.UnnaturalThermalSignature:
          thermalTemp = Math.random() > 0.5 ? 12.4 : 46.8; // Sub-zero or extreme fever
          description = `Abnormal body temperature (${thermalTemp.toFixed(1)}°C)`;
          break;
        case AnomalyType.AudioFrequencyDistortion:
          voicePitch = Math.random() > 0.5 ? 42 : 880; // Sub-bass rumble or metallic pitch
          description = `Distorted voice frequency (${voicePitch} Hz)`;
          break;
        case AnomalyType.MirrorReflectionDiscrepancy:
          hasReflection = false;
          description = 'Driver lacks rearview mirror reflection';
          break;
        case AnomalyType.UVWatermarkCorrupted:
          description = 'Corrupted / forged UV security watermark on driver permit';
          break;
      }
    }

    const entryPermitCode = `PRM-${Math.floor(100 + Math.random() * 900)}`;
    const uvData = createUVWatermarkData(entryPermitCode, anomalyType === AnomalyType.UVWatermarkCorrupted);

    const newVehicle: Vehicle = {
      id,
      model,
      color,
      licensePlate: plate,
      isMimic,
      anomalyType,
      anomalySeverity,
      anomalyDescription: description,
      document: {
        idNumber: `ID-${Math.floor(100000 + Math.random() * 900000)}`,
        driverName,
        issueDate: '2021-01-10',
        expiryDate,
        vehiclePlate: docPlate,
        actualPlateOnCar: plate,
        entryPermitCode,
        photoUrl: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80`,
        thermalTemp,
        audioPitch: voicePitch,
        hasReflection,
        ...uvData
      }
    };

    setCurrentVehicle(newVehicle);
    setIsUVTorchActive(false);
    setGameState(GameState.InspectionMode);
    logEvent('AnomalyManager.OnAnomalySpawned', `Vehicle ${id} approached gate. IsMimic: ${isMimic}, Anomaly: ${anomalyType}`, 'anomaly');
  };

  // Auto spawn vehicle if empty
  useEffect(() => {
    if (!currentVehicle && gameState === GameState.NormalShift && isClockRunning) {
      const timer = setTimeout(() => {
        spawnVehicle();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [currentVehicle, gameState, isClockRunning]);

  // Handle Inspection Decision
  const handleInspectionDecision = (approve: boolean) => {
    if (!currentVehicle || isProcessingInspection) return;

    setIsProcessingInspection(true);
    const wasMimic = currentVehicle.isMimic;
    const wasCorrect = (approve && !wasMimic) || (!approve && wasMimic);

    setStats(prev => {
      const totalInspected = prev.totalInspected + 1;
      let correctApprovals = prev.correctApprovals;
      let correctRejections = prev.correctRejections;
      let falseApprovals = prev.falseApprovals;
      let falseRejections = prev.falseRejections;

      if (approve) {
        if (!wasMimic) correctApprovals++;
        else falseApprovals++;
      } else {
        if (wasMimic) correctRejections++;
        else falseRejections++;
      }

      return {
        ...prev,
        totalInspected,
        correctApprovals,
        correctRejections,
        falseApprovals,
        falseRejections
      };
    });

    logEvent(
      'AnomalyManager.OnInspectionSubmitted',
      `Vehicle ${currentVehicle.id} ${approve ? 'APPROVED' : 'DENIED'}. Correct: ${wasCorrect}`,
      wasCorrect ? 'state' : 'breach'
    );

    // If False Approval (Let Mimic In) -> Trigger Power Cut or Breach!
    if (approve && wasMimic) {
      const nextFalseApprovals = statsRef.current.falseApprovals + 1;
      scheduleTimeout(() => {
        if (nextFalseApprovals >= 2) {
          triggerBreach();
        } else {
          triggerPowerCut();
        }
      }, 600);
    }

    // Reset vehicle
    scheduleTimeout(() => {
      setCurrentVehicle(null);
      setIsUVTorchActive(false);
      setIsProcessingInspection(false);
      setGameState(prev =>
        prev === GameState.PowerOutage ||
        prev === GameState.BreachEvent ||
        prev === GameState.GameWon ||
        prev === GameState.GameOver
          ? prev
          : GameState.NormalShift
      );
    }, 1000);
  };

  // Restore Power
  const restorePower = () => {
    isPowerOnlineRef.current = true;
    powerLevelRef.current = 60;
    setIsPowerOnline(true);
    setPowerLevel(60);
    setGameState(GameState.NormalShift);
    logEvent('GameStateManager.OnPowerRestored', 'Generator rebooted. Power restored to booth.', 'power');
  };

  // Trigger Breach
  const triggerBreach = () => {
    setGameState(GameState.BreachEvent);
    logEvent('GameStateManager.OnBreachStart', 'DANGER: Mimic breach event initiated!', 'breach');
  };

  // Resolve Breach
  const resolveBreach = () => {
    setGameState(GameState.NormalShift);
    setStats(prev => ({ ...prev, breachesSurvived: prev.breachesSurvived + 1 }));
    logEvent('GameStateManager.OnBreachResolved', 'Emergency lock down contained mimic breach.', 'state');
  };

  // Discover Tape #0
  const handleDiscoverTape0 = () => {
    hasFoundTape0Ref.current = true;
    setStats(prev => ({ ...prev, hasFoundTape0: true }));
    logEvent('AnomalyManager.OnTape0Discovered', 'SECRET UNLOCKED: Tape #0 ("Project Mirror Transmission") acquired!', 'secret');
  };

  // Reset Shift
  const handleResetShift = () => {
    clearPendingTimeouts();
    elapsedMinutesRef.current = 0;
    powerLevelRef.current = 100;
    isPowerOnlineRef.current = true;
    hasFoundTape0Ref.current = false;
    setElapsedMinutes(0);
    setGameState(GameState.NormalShift);
    setIsClockRunning(true);
    setPowerLevel(100);
    setIsPowerOnline(true);
    setCurrentVehicle(null);
    setIsUVTorchActive(false);
    setIsProcessingInspection(false);
    setStats({
      totalInspected: 0,
      correctApprovals: 0,
      correctRejections: 0,
      falseApprovals: 0,
      falseRejections: 0,
      breachesSurvived: 0,
      hasFoundTape0: false
    });
    setEventLogs([]);
    logEvent('GameStateManager.StartShift', 'Shift restarted at 10:00 PM.', 'state', '10:00 PM');
  };

  // Calculate Accuracy
  const accuracy = stats.totalInspected === 0
    ? 100
    : ((stats.correctApprovals + stats.correctRejections) / stats.totalInspected) * 100;

  useEffect(() => {
    onMetricsChange?.({
      inGameTime: formattedShiftTime,
      gameState,
      accuracy
    });
  }, [formattedShiftTime, gameState, accuracy, onMetricsChange]);

  // Grade calculation
  const getGrade = () => {
    if (accuracy >= 95 && stats.hasFoundTape0) return 'S (SECRET ENDING)';
    if (accuracy >= 90) return 'A (EXEMPLARY INSPECTOR)';
    if (accuracy >= 75) return 'B (SATISFACTORY)';
    if (accuracy >= 60) return 'C (MARGINAL PASS)';
    return 'F (TERMINATED)';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Main Menu Mode Selection Banner */}
      <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-4 shadow-xl space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-amber-400">Main Menu Controller (MainMenuManager.cs)</span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 font-mono">
              Select dual execution mode to configure GameStateManager parameter profiles:
            </p>
          </div>

          <div className="flex items-center space-x-2 bg-slate-950 p-1 rounded-xl border border-slate-800 font-mono text-xs">
            <button
              onClick={() => selectGameMode(GameMode.QuickDemo)}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1.5 font-bold ${
                gameMode === GameMode.QuickDemo
                  ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span>Quick Demo</span>
              <span className="text-[10px] bg-slate-950/40 px-1.5 py-0.5 rounded text-amber-950">3x Speed</span>
            </button>

            <button
              onClick={() => selectGameMode(GameMode.FullCampaign)}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1.5 font-bold ${
                gameMode === GameMode.FullCampaign
                  ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span>Full Campaign</span>
              <span className="text-[10px] bg-slate-950/40 px-1.5 py-0.5 rounded text-cyan-950">1x Speed</span>
            </button>
          </div>
        </div>

        {/* Dynamic Mode Description Display */}
        <div className="bg-slate-950/80 rounded-xl p-3 border border-slate-800 text-xs font-mono flex flex-col md:flex-row items-start md:items-center justify-between gap-2">
          <div className="space-y-1">
            <span className="text-amber-300 font-bold uppercase tracking-wider block">
              {gameMode === GameMode.QuickDemo ? 'QUICK DEMO / RECRUITER MODE' : 'FULL CAMPAIGN (1998 NIGHT SHIFT)'}
            </span>
            <p className="text-slate-400">
              {gameMode === GameMode.QuickDemo
                ? '3x Clock Speed | Fixed Anomaly Spawns | Code Evaluation Summary at 06:00 AM'
                : '1x Real-Time Speed | Dynamic Anomaly Spawns (20% → 85%) | Full Narrative & Secret Endings'}
            </p>
          </div>
          <div className="text-[11px] text-slate-500 bg-slate-900/80 px-2.5 py-1 rounded border border-slate-800 whitespace-nowrap">
            OnGameModeLaunched → GameStateManager.ConfigureGameMode({gameMode})
          </div>
        </div>
      </div>

      {/* Simulation Control Bar & Shift Clock */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Clock & Status */}
        <div className="flex items-center space-x-4">
          <div className="bg-amber-500/10 border border-amber-500/30 p-3 rounded-xl flex items-center space-x-3 text-amber-400">
            <Clock className="w-6 h-6 animate-pulse" />
            <div>
              <span className="text-[10px] font-mono uppercase text-slate-400 block">IN-GAME SHIFT CLOCK</span>
              <span className="font-mono text-xl font-bold text-amber-300">
                {hour24 % 12 === 0 ? 12 : hour24 % 12}:{minute < 10 ? '0' : ''}{minute} {hour24 >= 12 && hour24 < 24 ? 'PM' : 'AM'}
              </span>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-mono text-slate-500 uppercase block">ACTIVE GAME STATE</span>
            <span className={`font-mono text-sm font-bold ${
              gameState === GameState.BreachEvent ? 'text-red-400 animate-pulse' :
              gameState === GameState.PowerOutage ? 'text-amber-400' : 'text-emerald-400'
            }`}>
              {gameState}
            </span>
          </div>
        </div>

        {/* Time Speed & Controls */}
        <div className="flex items-center space-x-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800 font-mono text-xs">
          <button
            onClick={() => setIsClockRunning(!isClockRunning)}
            className={`px-3 py-1.5 rounded-lg flex items-center space-x-1.5 font-semibold transition-all ${
              isClockRunning ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {isClockRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isClockRunning ? 'Pause' : 'Play'}</span>
          </button>

          {[1, 2, 5, 10].map(multiplier => (
            <button
              key={multiplier}
              onClick={() => setTimeMultiplier(multiplier)}
              className={`px-2.5 py-1.5 rounded-lg transition-all ${
                timeMultiplier === multiplier
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {multiplier}x
            </button>
          ))}

          <button
            onClick={handleResetShift}
            className="p-1.5 text-slate-400 hover:text-slate-200 transition-colors"
            title="Reset Shift to 10 PM"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Secret Item Drawer Button */}
        <button
          onClick={() => setIsTape0ModalOpen(true)}
          className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl border text-xs font-mono transition-all ${
            stats.hasFoundTape0
              ? 'bg-purple-500/20 border-purple-500/40 text-purple-300 shadow-md shadow-purple-500/10'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-purple-500/40'
          }`}
        >
          <Disc className={`w-4 h-4 ${stats.hasFoundTape0 ? 'text-purple-400 animate-spin' : 'text-slate-500'}`} />
          <span>{stats.hasFoundTape0 ? 'Tape #0 Unlocked' : 'Inspect Booth Desk (Tape #0)'}</span>
        </button>

      </div>

      {/* Main Gameplay Screen Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: CCTV Surveillance & Power Grid */}
        <div className="lg:col-span-5 space-y-6">
          <CCTVPanel
            isPowerOnline={isPowerOnline}
            gameState={gameState}
            isMimicPresent={currentVehicle ? currentVehicle.isMimic : false}
            currentVehicle={currentVehicle}
          />

          <PowerGridPanel
            powerLevel={powerLevel}
            isPowerOnline={isPowerOnline}
            onCutPower={triggerPowerCut}
            onRestorePower={restorePower}
          />
        </div>

        {/* Right Column: Driver Inspection Clipboard & Scanner */}
        <div className="lg:col-span-7">
          <DocumentScanner
            vehicle={currentVehicle}
            onApprove={() => handleInspectionDecision(true)}
            onDeny={() => handleInspectionDecision(false)}
            isProcessing={isProcessingInspection}
            isPowerOnline={isPowerOnline}
            isUVTorchActive={isUVTorchActive}
            onToggleUVTorch={toggleUVTorch}
          />
        </div>

      </div>

      {/* Bottom Row: Real-time Unity C# Event Console */}
      <EventConsole logs={eventLogs} onClearLogs={() => setEventLogs([])} />

      {/* Breach Alert Modal Overlay if active breach */}
      {gameState === GameState.BreachEvent && (
        <div className="fixed inset-0 z-50 bg-red-950/90 backdrop-blur-md flex items-center justify-center p-4 animate-pulse">
          <div className="bg-slate-950 border-2 border-red-500 rounded-2xl p-6 max-w-md w-full text-center space-y-4 shadow-2xl">
            <ShieldAlert className="w-12 h-12 text-red-500 mx-auto animate-bounce" />
            <h3 className="font-mono text-xl font-bold text-red-400">CRITICAL: MIMIC BREACH EVENT</h3>
            <p className="text-xs font-mono text-slate-300 leading-relaxed">
              A mimic was approved into the inspection perimeter! Emergency lockdown protocol engaged.
            </p>
            <button
              onClick={resolveBreach}
              className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-500 text-slate-100 font-bold font-mono text-xs uppercase transition-all shadow-lg shadow-red-600/30"
            >
              Engage Emergency Barrier Lockdown
            </button>
          </div>
        </div>
      )}

      {/* Shift End / Victory Modal at 06:00 AM */}
      {gameState === GameState.GameWon && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl relative">
            <div className="text-center space-y-2">
              <Award className="w-12 h-12 text-amber-400 mx-auto" />
              <h3 className="font-mono text-2xl font-bold text-slate-100">SHIFT CONCLUDED — 06:00 AM</h3>
              <p className="text-xs font-mono text-slate-400">Route 73 Toll Booth Inspection Report</p>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs space-y-2">
              <div className="flex justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-400">INSPECTOR EVALUATION GRADE:</span>
                <span className="font-bold text-amber-400 text-sm">{getGrade()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Overall Accuracy:</span>
                <span className="text-cyan-300 font-bold">{accuracy.toFixed(1)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Total Vehicles Inspected:</span>
                <span className="text-slate-200">{stats.totalInspected}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Correct Human Approvals:</span>
                <span className="text-emerald-400">{stats.correctApprovals}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Mimics Quarantined (Correct):</span>
                <span className="text-emerald-400">{stats.correctRejections}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">False Approvals (Mimics Passed):</span>
                <span className="text-red-400 font-bold">{stats.falseApprovals}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-800/80">
                <span className="text-slate-400">Tape #0 Secret Unlocked:</span>
                <span className={`font-bold ${stats.hasFoundTape0 ? 'text-purple-400' : 'text-slate-600'}`}>
                  {stats.hasFoundTape0 ? 'YES (SECRET ENDING)' : 'NO'}
                </span>
              </div>
            </div>

            <button
              onClick={handleResetShift}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold font-mono text-xs uppercase transition-all shadow-lg shadow-amber-500/20"
            >
              Start Next Night Shift
            </button>
          </div>
        </div>
      )}

      {/* Secret Tape Modal */}
      <Tape0Modal
        isOpen={isTape0ModalOpen}
        onClose={() => setIsTape0ModalOpen(false)}
        hasFoundTape0={stats.hasFoundTape0}
        onDiscoverTape0={handleDiscoverTape0}
      />

    </div>
  );
};
