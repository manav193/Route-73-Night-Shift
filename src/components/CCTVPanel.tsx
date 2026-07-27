import React, { useState } from 'react';
import { Camera, Radio, ShieldAlert, EyeOff, Zap, Car, Thermometer, User, Droplets } from 'lucide-react';
import { Vehicle } from '../types';

interface CCTVPanelProps {
  isPowerOnline: boolean;
  gameState: string;
  isMimicPresent: boolean;
  currentVehicle?: Vehicle | null;
}

export const CCTVPanel: React.FC<CCTVPanelProps> = ({
  isPowerOnline,
  gameState,
  isMimicPresent,
  currentVehicle
}) => {
  const [activeCam, setActiveCam] = useState<number>(1);

  const cameras = [
    { id: 1, name: 'CAM 01: GATE BARRIER', location: 'Toll Entrance' },
    { id: 2, name: 'CAM 02: HIGHWAY APPROACH', location: 'Route 73 North' },
    { id: 3, name: 'CAM 03: BOOTH EXTERIOR', location: 'Inspection Zone' },
    { id: 4, name: 'CAM 04: GENERATOR ROOM', location: 'Power Room B1' }
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3 relative overflow-hidden shadow-2xl">
      
      {/* CCTV Monitor Header with CRT Badge */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-800">
        <div className="flex items-center space-x-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></div>
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-400">
            1998 CRT CCTV MONITOR [URP]
          </span>
        </div>
        <div className="flex items-center space-x-2 text-[10px] font-mono text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
          <Camera className="w-3 h-3 text-amber-400" />
          <span>PHOSPHOR: GREEN/AMBER</span>
        </div>
      </div>

      {/* CCTV CRT Screen */}
      <div className="relative w-full aspect-video bg-slate-950 rounded-xl overflow-hidden border-2 border-slate-800 flex items-center justify-center shadow-inner">
        
        {!isPowerOnline ? (
          <div className="text-center space-y-2 p-4 text-red-400 bg-slate-950/95 inset-0 absolute flex flex-col items-center justify-center">
            <EyeOff className="w-10 h-10 mx-auto animate-pulse text-red-500" />
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-red-400">NO SIGNAL — BOOTH POWER CUT</p>
            <p className="text-[10px] text-slate-500 font-mono">Reboot generator fuse panel B1 to restore 1998 CRT feeds</p>
          </div>
        ) : (
          <>
            {/* CRT Scanline & Grain Overlay */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.35)_50%)] bg-[length:100%_4px] pointer-events-none z-20 opacity-50"></div>
            
            {/* CRT Screen Glow Vignette */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.08)_0%,rgba(2,6,23,0.9)_100%)] pointer-events-none z-20"></div>

            {/* Static Distortion lines if Mimic present */}
            {isMimicPresent && (
              <div className="absolute inset-0 bg-red-500/10 mix-blend-overlay pointer-events-none z-30 animate-pulse"></div>
            )}

            {/* Simulated 3D Surveillance Scene */}
            <div className="relative w-full h-full flex items-center justify-center bg-slate-950 p-4 overflow-hidden">
              
              {/* Rain particle animation overlay */}
              <div className="absolute inset-0 opacity-30 pointer-events-none bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px] animate-ping"></div>

              {/* CAM 01: GATE BARRIER VIEW */}
              {activeCam === 1 && (
                <div className="relative w-full h-full flex flex-col items-center justify-center z-10 space-y-2">
                  
                  {/* Gate structure & headlights */}
                  <div className="relative w-full max-w-sm h-36 bg-gradient-to-b from-slate-900 to-slate-950 rounded-xl border border-slate-800 p-3 flex flex-col justify-between overflow-hidden shadow-2xl">
                    
                    {/* Rain on camera lens */}
                    <div className="absolute top-2 right-4 flex items-center space-x-1 text-[9px] font-mono text-cyan-400 opacity-60">
                      <Droplets className="w-3 h-3 animate-bounce" />
                      <span>RAIN 88%</span>
                    </div>

                    {/* Toll Gate Barrier Arm */}
                    <div className="absolute top-1/2 left-0 right-0 h-1.5 bg-gradient-to-r from-red-600 via-white to-red-600 shadow-lg z-20"></div>

                    {/* Approaching Vehicle Visual */}
                    {currentVehicle ? (
                      <div className="relative z-10 flex items-center justify-between mt-2 px-3">
                        {/* Vehicle Body Graphic */}
                        <div className="flex items-center space-x-3 bg-slate-900/90 border border-slate-700 p-2.5 rounded-lg shadow-xl">
                          <Car className="w-8 h-8 text-amber-400" />
                          <div>
                            <p className="text-xs font-mono font-bold text-amber-300">{currentVehicle.model} ({currentVehicle.color})</p>
                            <p className="text-[10px] font-mono text-slate-400">PLATE: <span className="text-emerald-400 font-bold">{currentVehicle.licensePlate}</span></p>
                          </div>
                        </div>

                        {/* Driver Silhouette & Temp */}
                        <div className="flex flex-col items-end space-y-1">
                          <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center overflow-hidden">
                            {currentVehicle.document?.photoUrl ? (
                              <img src={currentVehicle.document.photoUrl} alt={currentVehicle.document.driverName} className="w-full h-full object-cover" />
                            ) : (
                              <User className="w-5 h-5 text-slate-400" />
                            )}
                          </div>
                          <div className="flex items-center space-x-1 text-[10px] font-mono bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">
                            <Thermometer className="w-3 h-3 text-cyan-400" />
                            <span className={(currentVehicle.document?.thermalTemp ?? 36.8) < 20 ? 'text-cyan-400 font-bold' : 'text-slate-300'}>
                              {(currentVehicle.document?.thermalTemp ?? 36.8).toFixed(1)}°C
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-slate-500 font-mono text-xs">
                        <Car className="w-6 h-6 mb-1 opacity-40" />
                        <span>NO VEHICLE AT BARRIER</span>
                      </div>
                    )}

                    {/* Headlight beam effect */}
                    {currentVehicle && (
                      <div className="absolute -bottom-4 left-1/4 w-1/2 h-16 bg-gradient-to-t from-amber-200/20 via-amber-400/5 to-transparent blur-md pointer-events-none"></div>
                    )}
                  </div>

                  <p className="text-xs font-mono text-emerald-400 font-bold bg-slate-900/90 px-3 py-1 rounded-full border border-slate-800">
                    {currentVehicle ? `VEHICLE STATIONARY: ${currentVehicle.document?.driverName ?? 'DRIVER'}` : 'MONITORING BARRIER 01'}
                  </p>
                </div>
              )}

              {/* CAM 02: HIGHWAY APPROACH */}
              {activeCam === 2 && (
                <div className="relative w-full h-full flex flex-col items-center justify-center z-10 space-y-3">
                  <div className="w-full max-w-sm h-36 bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-col justify-between relative overflow-hidden">
                    <div className="text-[10px] font-mono text-amber-400 flex justify-between">
                      <span>ROUTE 73 NORTH — RADAR ACTIVE</span>
                      <span>SPEED: 28 MPH</span>
                    </div>

                    {/* Simulated Highway headlights approaching */}
                    <div className="flex justify-center items-center h-20 relative">
                      <div className="w-full h-1 bg-slate-800 absolute top-1/2"></div>
                      <div className="w-12 h-6 bg-amber-400/80 rounded-full blur-md animate-pulse"></div>
                      <div className="w-2 h-2 bg-amber-200 rounded-full z-10 shadow-lg shadow-amber-400"></div>
                    </div>

                    <p className="text-[10px] font-mono text-slate-400 text-center">
                      Approaching Vehicle detected 150m from Toll Barrier
                    </p>
                  </div>
                  <p className="text-xs font-mono text-slate-300">Highway Approach Radar Feed</p>
                </div>
              )}

              {/* CAM 03: BOOTH EXTERIOR */}
              {activeCam === 3 && (
                <div className="relative w-full h-full flex flex-col items-center justify-center z-10 space-y-2">
                  <div className="w-full max-w-sm h-36 bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-xs font-mono text-slate-300">
                      <span>BOOTH WINDOW PERIPHERY</span>
                      <span className="text-emerald-400 text-[10px]">INSPECTOR CABIN SECURE</span>
                    </div>
                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-center font-mono">
                      <p className="text-xs text-amber-400 font-bold">OUTSIDE TEMPERATURE: 8°C</p>
                      <p className="text-[10px] text-slate-400 mt-1">Inspection Window Closed & Locked</p>
                    </div>
                  </div>
                  <p className="text-xs font-mono text-slate-300">Exterior Booth Surveillance Zone</p>
                </div>
              )}

              {/* CAM 04: GENERATOR ROOM B1 */}
              {activeCam === 4 && (
                <div className="relative w-full h-full flex flex-col items-center justify-center z-10 space-y-2">
                  <div className="w-full max-w-sm h-36 bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-xs font-mono text-amber-400 font-bold">
                      <span>BASEMENT B1 GENERATOR</span>
                      <Zap className="w-4 h-4 text-amber-400 animate-pulse" />
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-center font-mono text-[11px]">
                      <div className="bg-slate-950 p-2 rounded border border-slate-800">
                        <span className="text-slate-500 block text-[9px]">MAIN GRID</span>
                        <span className="text-emerald-400 font-bold">ONLINE</span>
                      </div>
                      <div className="bg-slate-950 p-2 rounded border border-slate-800">
                        <span className="text-slate-500 block text-[9px]">FUSE BREAKERS</span>
                        <span className="text-amber-400 font-bold">4/4 ENGAGED</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs font-mono text-slate-300">Generator & Fuse Switch Board</p>
                </div>
              )}

              {/* Timestamp & Cam Name overlay */}
              <div className="absolute top-3 left-3 flex items-center space-x-2 text-[10px] font-mono text-amber-400 bg-slate-900/95 px-2.5 py-1 rounded-lg border border-slate-800 z-30 shadow-md">
                <Radio className="w-3.5 h-3.5 text-red-500 animate-pulse" />
                <span>REC • {cameras.find(c => c.id === activeCam)?.name}</span>
              </div>

              {/* Warning if Mimic present */}
              {isMimicPresent && activeCam === 1 && (
                <div className="absolute bottom-3 right-3 bg-red-950/95 border border-red-500 text-red-300 px-3 py-1 rounded-lg text-[10px] font-mono flex items-center space-x-1.5 animate-pulse z-30 shadow-lg">
                  <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
                  <span className="font-bold">MIMIC NOISE INTERFERENCE</span>
                </div>
              )}
            </div>
          </>
        )}

      </div>

      {/* Cam Switcher Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {cameras.map(cam => (
          <button
            key={cam.id}
            onClick={() => setActiveCam(cam.id)}
            disabled={!isPowerOnline}
            className={`p-2.5 rounded-xl text-left border text-[11px] font-mono transition-all flex flex-col justify-between ${
              activeCam === cam.id && isPowerOnline
                ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-semibold shadow-md shadow-amber-500/10'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
            } ${!isPowerOnline ? 'opacity-40 cursor-not-allowed' : ''}`}
          >
            <div className="flex items-center space-x-1.5">
              <Camera className="w-3.5 h-3.5 text-amber-400" />
              <span>CAM 0{cam.id}</span>
            </div>
            <span className="text-[9px] text-slate-500 truncate mt-0.5">{cam.location}</span>
          </button>
        ))}
      </div>

    </div>
  );
};

