export const CORRUPTED_UV_STAMPS = [
  'MISSING UV SECURITY SEAL',
  'FORGED STAMP // MIRROR-73',
  'CORRUPTED PHOSPHOR EMBLEM'
] as const;

export interface UVWatermarkData {
  uvWatermarkValid: boolean;
  uvSealCode: string;
}

export function createUVWatermarkData(
  entryPermitCode: string,
  isCorrupted: boolean,
  randomValue = Math.random()
): UVWatermarkData {
  if (isCorrupted) {
    const normalized = Math.min(1, Math.max(0, randomValue));
    const idx = Math.min(
      CORRUPTED_UV_STAMPS.length - 1,
      Math.floor(normalized * CORRUPTED_UV_STAMPS.length)
    );
    return {
      uvWatermarkValid: false,
      uvSealCode: CORRUPTED_UV_STAMPS[idx]
    };
  }

  const digitsMatch = entryPermitCode.match(/(\d+)$/);
  const code = digitsMatch ? digitsMatch[1] : '073';
  return {
    uvWatermarkValid: true,
    uvSealCode: `R73-UV-${code}-OK`
  };
}

export function canToggleUVTorch(params: {
  hasVehicle: boolean;
  isPowerOnline: boolean;
  isProcessing: boolean;
}): boolean {
  return params.hasVehicle && params.isPowerOnline && !params.isProcessing;
}

export function isEditableKeyboardTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') {
    return false;
  }

  if (typeof HTMLElement !== 'undefined' && target instanceof HTMLElement) {
    const tag = target.tagName.toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  const candidate = target as { tagName?: unknown; isContentEditable?: unknown };
  if (typeof candidate.tagName === 'string') {
    const tag = candidate.tagName.toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      return true;
    }
  }

  return candidate.isContentEditable === true;
}
