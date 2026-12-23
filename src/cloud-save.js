/**
 * Cloud Save Interface Stub (Standalone Offline-First)
 * Never makes any network request when CLOUD_CONFIG.enabled is false.
 */

import { CLOUD_CONFIG } from './cloud-config.js';
import { GAME_VERSION } from './engine.js';

export const CLOUD_NOT_ENABLED_MSG = 'โหมดออฟไลน์ในเครื่อง: ยังไม่เปิดซิงก์คลาวด์ ใช้รหัสย้ายเครื่อง DMIWV1. แทนได้ทันที';

export function isCloudEnabled(overrideConfig = null) {
  const cfg = overrideConfig && typeof overrideConfig === 'object' ? overrideConfig : CLOUD_CONFIG;
  return Boolean(cfg.enabled && cfg.url && cfg.publishableKey);
}

export function buildCloudMeta(state) {
  return {
    gameId: CLOUD_CONFIG.gameId,
    version: String(state?.gameVersion || GAME_VERSION),
    day: Math.max(1, Math.floor(Number(state?.day) || 1)),
    week: Math.max(1, Math.floor(Number(state?.week) || 1)),
    cash: Math.round(Number(state?.cash) || 0),
    reputation: Number(state?.reputation) || 3.8,
  };
}

export async function syncCloudSave(state, overrideConfig = null) {
  if (!isCloudEnabled(overrideConfig)) {
    return { ok: false, skipped: true, reason: 'CLOUD_DISABLED', message: CLOUD_NOT_ENABLED_MSG };
  }
  return { ok: false, skipped: true, reason: 'NOT_IMPLEMENTED', message: CLOUD_NOT_ENABLED_MSG };
}

export async function pullCloudSave(overrideConfig = null) {
  if (!isCloudEnabled(overrideConfig)) {
    return { ok: false, skipped: true, reason: 'CLOUD_DISABLED', message: CLOUD_NOT_ENABLED_MSG };
  }
  return { ok: false, skipped: true, reason: 'NOT_IMPLEMENTED', message: CLOUD_NOT_ENABLED_MSG };
}
