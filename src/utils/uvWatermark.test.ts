import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CORRUPTED_UV_STAMPS,
  createUVWatermarkData,
  canToggleUVTorch,
  isEditableKeyboardTarget
} from './uvWatermark.ts';

describe('createUVWatermarkData', () => {
  it('generates an authentic UV seal using the trailing digits of the permit code', () => {
    const result = createUVWatermarkData('PRM-482', false);
    assert.deepEqual(result, {
      uvWatermarkValid: true,
      uvSealCode: 'R73-UV-482-OK'
    });
  });

  it('falls back to 073 when the permit code has no trailing digits', () => {
    const result = createUVWatermarkData('PRM-ALPHA', false);
    assert.deepEqual(result, {
      uvWatermarkValid: true,
      uvSealCode: 'R73-UV-073-OK'
    });
  });

  it('selects deterministic corrupted stamps when isCorrupted is true', () => {
    assert.deepEqual(createUVWatermarkData('PRM-101', true, 0), {
      uvWatermarkValid: false,
      uvSealCode: CORRUPTED_UV_STAMPS[0]
    });
    assert.deepEqual(createUVWatermarkData('PRM-101', true, 0.5), {
      uvWatermarkValid: false,
      uvSealCode: CORRUPTED_UV_STAMPS[1]
    });
    assert.deepEqual(createUVWatermarkData('PRM-101', true, 0.99), {
      uvWatermarkValid: false,
      uvSealCode: CORRUPTED_UV_STAMPS[2]
    });
  });

  it('clamps out-of-range randomValue when selecting corrupted stamps', () => {
    assert.equal(
      createUVWatermarkData('PRM-101', true, -0.5).uvSealCode,
      CORRUPTED_UV_STAMPS[0]
    );
    assert.equal(
      createUVWatermarkData('PRM-101', true, 1.5).uvSealCode,
      CORRUPTED_UV_STAMPS[CORRUPTED_UV_STAMPS.length - 1]
    );
  });
});

describe('canToggleUVTorch', () => {
  it('returns true only when vehicle is present, power is online, and not processing', () => {
    assert.equal(
      canToggleUVTorch({ hasVehicle: true, isPowerOnline: true, isProcessing: false }),
      true
    );
    assert.equal(
      canToggleUVTorch({ hasVehicle: false, isPowerOnline: true, isProcessing: false }),
      false
    );
    assert.equal(
      canToggleUVTorch({ hasVehicle: true, isPowerOnline: false, isProcessing: false }),
      false
    );
    assert.equal(
      canToggleUVTorch({ hasVehicle: true, isPowerOnline: true, isProcessing: true }),
      false
    );
  });
});

describe('isEditableKeyboardTarget', () => {
  it('returns false for null and non-editable objects', () => {
    assert.equal(isEditableKeyboardTarget(null), false);
    assert.equal(isEditableKeyboardTarget({ tagName: 'BUTTON', isContentEditable: false } as unknown as EventTarget), false);
    assert.equal(isEditableKeyboardTarget({ tagName: 'DIV', isContentEditable: false } as unknown as EventTarget), false);
  });

  it('returns true for input, textarea, select, and contentEditable targets', () => {
    assert.equal(isEditableKeyboardTarget({ tagName: 'input' } as unknown as EventTarget), true);
    assert.equal(isEditableKeyboardTarget({ tagName: 'TEXTAREA' } as unknown as EventTarget), true);
    assert.equal(isEditableKeyboardTarget({ tagName: 'SELECT' } as unknown as EventTarget), true);
    assert.equal(isEditableKeyboardTarget({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget), true);
  });
});
