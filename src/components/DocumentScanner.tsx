import React, { useState, useEffect } from 'react';
import { Vehicle } from '../types';
import { Check, X, ShieldAlert, ShieldCheck, Thermometer, Volume2, FileCheck, Eye, HelpCircle, Flashlight } from 'lucide-react';

interface DocumentScannerProps {
  vehicle: Vehicle | null;
  onApprove: () => void;
  onDeny: () => void;
  isProcessing: boolean;
  isPowerOnline: boolean;
  isUVTorchActive: boolean;
  onToggleUVTorch: () => void;
}

export const DocumentScanner: React.FC<DocumentScannerProps> = ({
  vehicle,
  onApprove,
  onDeny,
  isProcessing,
  isPowerOnline,
  isUVTorchActive,
  onToggleUVTorch
}) => {
  const [showHint, setShowHint] = useState<boolean>(false);

  useEffect(() => {
    setShowHint(false);
  }, [vehicle?.id]);

  if (!vehicle) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-3">
        <FileCheck className="w-10 h-10 text-slate-600 mx-auto animate-bounce" />
        <h3 className="text-slate-300 font-mono font-bold text-sm">NO VEHICLE AT INSPECTION BARRIER</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          Waiting for next vehicle approach on Route 73... Advance in-game time to trigger vehicle arrival.
        </p>
      </div>
    );
  }

  const doc = vehicle.document;
  const isExpired = new Date(doc.expiryDate) < new Date();
  const plateMismatch = doc.vehiclePlate !== doc.actualPlateOnCar;
  const abnormalTemp = doc.thermalTemp < 30 || doc.thermalTemp > 40;
  const abnormalPitch = doc.audioPitch < 90 || doc.audioPitch > 300;
  const missingReflection = !doc.hasReflection;
  const effectiveUVActive = isUVTorchActive && isPowerOnline;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5">
      
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center space-x-2">
            <span className="font-mono text-xs font-bold text-amber-400">INSPECTION CLIPBOARD</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
              ID: {vehicle.id}
            </span>
          </div>
          <h3 className="text-sm font-bold text-slate-100 font-mono mt-0.5">
            {vehicle.model} ({vehicle.color}) — {vehicle.licensePlate}
          </h3>
        </div>

        <div className="flex items-center space-x-2">
          <button
            id="toggle-uv-torch-btn"
            type="button"
            aria-pressed={effectiveUVActive}
            disabled={!isPowerOnline || isProcessing}
            onClick={onToggleUVTorch}
            className={`flex items-center space-x-1.5 text-[11px] font-mono px-2.5 py-1 rounded-lg border transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              effectiveUVActive
                ? 'bg-purple-600/30 border-purple-400/70 text-purple-200 shadow-md shadow-purple-500/20'
                : 'bg-slate-800 border-slate-700 hover:bg-slate-700 hover:border-purple-500/50 text-slate-300'
            }`}
          >
            <Flashlight className={`w-3.5 h-3.5 ${effectiveUVActive ? 'text-purple-300' : 'text-purple-400'}`} aria-hidden="true" />
            <span>UV Blacklight</span>
            <kbd className="text-[10px] px-1 rounded bg-slate-950/60 border border-slate-700 text-slate-300">F</kbd>
          </button>

          <button
            onClick={() => setShowHint(!showHint)}
            className="flex items-center space-x-1 text-[11px] font-mono px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title="Toggle Inspector Analysis Notes"
          >
            <HelpCircle className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span>{showHint ? 'Hide Notes' : 'Inspect Notes'}</span>
          </button>
        </div>
      </div>

      {/* Driver ID Card & Verification Document */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Document Card */}
        <div
          className={`rounded-xl p-4 space-y-3 font-mono text-xs border transition-all ${
            effectiveUVActive
              ? 'border-purple-500/60 bg-purple-950/20 shadow-lg shadow-purple-500/10'
              : 'bg-slate-950 border-slate-800'
          }`}
        >
          <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-800/80 pb-1">
            Driver Identification Permit
          </div>

          <div className="flex items-start space-x-3">
            <div className="w-16 h-16 bg-slate-900 border border-slate-800 rounded-lg overflow-hidden shrink-0 flex items-center justify-center">
              <img
                src={doc.photoUrl}
                alt={doc.driverName}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-1 text-[11px]">
              <div>
                <span className="text-slate-500">NAME: </span>
                <span className="text-slate-200 font-bold">{doc.driverName}</span>
              </div>
              <div>
                <span className="text-slate-500">ID NO: </span>
                <span className="text-slate-300">{doc.idNumber}</span>
              </div>
              <div>
                <span className="text-slate-500">EXPIRY: </span>
                <span className={`font-bold ${isExpired ? 'text-red-400' : 'text-emerald-400'}`}>
                  {doc.expiryDate} {isExpired && '(EXPIRED)'}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800/80 space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-500">REGISTERED PLATE:</span>
              <span className="text-slate-200">{doc.vehiclePlate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">PHYSICAL VEHICLE PLATE:</span>
              <span className={`font-bold ${plateMismatch ? 'text-red-400' : 'text-slate-200'}`}>
                {doc.actualPlateOnCar} {plateMismatch && '(MISMATCH!)'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">PERMIT CODE:</span>
              <span className="text-cyan-300">{doc.entryPermitCode}</span>
            </div>
          </div>

          {/* UV Security Watermark Overlay Panel */}
          {effectiveUVActive ? (
            doc.uvWatermarkValid ? (
              <div className="p-2.5 rounded-lg border border-purple-400/40 bg-purple-500/15 text-purple-200 space-y-0.5">
                <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5 text-purple-300 shrink-0" aria-hidden="true" />
                  <span>UV Seal Verified</span>
                </div>
                <div className="text-[11px] font-bold text-purple-100">{doc.uvSealCode}</div>
                <div className="text-[9px] text-purple-300/80 uppercase tracking-wider">
                  Route 73 Sector Authority
                </div>
              </div>
            ) : (
              <div className="p-2.5 rounded-lg border border-red-500/60 bg-red-950/60 text-red-300 space-y-0.5 animate-pulse">
                <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider">
                  <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0" aria-hidden="true" />
                  <span>UV Watermark Corrupted!</span>
                </div>
                <div className="text-[11px] font-bold text-red-200">{doc.uvSealCode}</div>
              </div>
            )
          ) : (
            <div className="p-2 rounded-lg border border-dashed border-slate-800 bg-slate-900/60 text-[10px] text-slate-500 text-center uppercase tracking-wider">
              {!isPowerOnline
                ? 'UV Watermark: Booth Power Offline'
                : 'UV Watermark: Hidden (Toggle UV Blacklight [F])'}
            </div>
          )}
        </div>

        {/* Biometric & Sensor Scanner */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3 font-mono text-xs">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-800/80 pb-1">
            Biometric & Optical Sensors
          </div>

          <div className="space-y-2 text-[11px]">
            {/* Thermal Sensor */}
            <div className="bg-slate-900 p-2 rounded-lg border border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Thermometer className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span className="text-slate-400">Thermal Body Temp:</span>
              </div>
              <span className={`font-bold ${abnormalTemp ? 'text-red-400' : 'text-emerald-400'}`}>
                {(doc.thermalTemp ?? 36.8).toFixed(1)} °C {abnormalTemp && '(ANOMALOUS)'}
              </span>
            </div>

            {/* Audio Voice Frequency */}
            <div className="bg-slate-900 p-2 rounded-lg border border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Volume2 className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                <span className="text-slate-400">Audio Voice Pitch:</span>
              </div>
              <span className={`font-bold ${abnormalPitch ? 'text-red-400' : 'text-cyan-300'}`}>
                {(doc.audioPitch ?? 150).toFixed(0)} Hz {abnormalPitch && '(DISTORTED)'}
              </span>
            </div>

            {/* Rearview Reflection */}
            <div className="bg-slate-900 p-2 rounded-lg border border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Eye className="w-4 h-4 text-purple-400" aria-hidden="true" />
                <span className="text-slate-400">Mirror Reflection:</span>
              </div>
              <span className={`font-bold ${missingReflection ? 'text-red-400' : 'text-emerald-400'}`}>
                {doc.hasReflection ? 'Present' : 'NONE DETECTED (MIMIC!)'}
              </span>
            </div>

            {/* UV Security Seal */}
            <div className="bg-slate-900 p-2 rounded-lg border border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center space-x-2 shrink-0">
                <Flashlight className="w-4 h-4 text-purple-400" aria-hidden="true" />
                <span className="text-slate-400">UV Security Seal:</span>
              </div>
              <span
                className={`text-right ${
                  !effectiveUVActive
                    ? 'text-slate-500'
                    : doc.uvWatermarkValid
                      ? 'text-purple-300 font-bold'
                      : 'text-red-400 font-bold'
                }`}
              >
                {!effectiveUVActive
                  ? 'Unscanned (Press [F])'
                  : doc.uvWatermarkValid
                    ? `Authentic (${doc.uvSealCode})`
                    : 'FORGED / CORRUPTED (MIMIC!)'}
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* Analysis Hint Callout */}
      {showHint && (
        <div className="bg-amber-500/10 border border-amber-500/30 p-3 rounded-xl text-xs font-mono space-y-1 text-amber-200">
          <div className="font-bold flex items-center space-x-1.5 text-amber-400">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Inspector Analysis Notes:</span>
          </div>
          <p className="text-[11px] text-amber-200/80">
            {vehicle.isMimic ? (
              <span className="text-red-300 font-bold">
                ⚠️ ANOMALY CONFIRMED: {vehicle.anomalyDescription} (Do NOT approve!)
              </span>
            ) : (
              <span className="text-emerald-300">
                ✓ HUMAN VERIFIED: All documents and biometric sensors fall within safe human parameters.
              </span>
            )}
          </p>
        </div>
      )}

      {/* Decision Buttons */}
      <div className="grid grid-cols-2 gap-4 pt-2">
        <button
          id="approve-driver-btn"
          onClick={onApprove}
          disabled={isProcessing}
          className="flex items-center justify-center space-x-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs uppercase font-mono shadow-lg shadow-emerald-600/20 transition-all disabled:opacity-50"
        >
          <Check className="w-4 h-4 stroke-[3]" />
          <span>Approve Entry (Human)</span>
        </button>

        <button
          id="deny-driver-btn"
          onClick={onDeny}
          disabled={isProcessing}
          className="flex items-center justify-center space-x-2 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-slate-100 font-bold text-xs uppercase font-mono shadow-lg shadow-red-600/20 transition-all disabled:opacity-50"
        >
          <X className="w-4 h-4 stroke-[3]" />
          <span>Deny / Quarantine (Mimic)</span>
        </button>
      </div>

    </div>
  );
};
