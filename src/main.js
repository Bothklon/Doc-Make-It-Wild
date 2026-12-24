/**
 * Entry Point — Doc, Make It Wild! (หมอ....ทำหน้าให้มันส์หน่อย) v0.1.0
 */

import { GAME_VERSION } from './engine.js';
import { loadDataInBrowser } from './data-store.js';
import { loadGame, saveGame } from './save.js';
import { createAudio } from './audio.js';
import { initNotices } from './notices.js';
import { createAppUI } from './ui.js';
import { createCloudSync } from './cloud-save.js';
import { createCounter, createPlayTracker } from './analytics.js';

async function boot() {
  const sceneRoot = document.getElementById('scene-root');
  try {
    const data = await loadDataInBrowser('./');
    const loaded = loadGame(data);
    const audio = createAudio();

    initNotices(
      document.getElementById('notice-bar'),
      document.getElementById('update-bar'),
      GAME_VERSION,
      data?.version?.version || null
    );

    const count = createCounter();
    const tracker = createPlayTracker(count, loaded.state, { hasSave: loaded.ok });

    const ui = createAppUI({
      state: loaded.state,
      data,
      audio,
      hasSave: loaded.ok,
      onPersist: (st, info) => {
        saveGame(st);
        tracker.onSave(st, info);
      },
      onCoachEnd: (how) => count(`coach-${how}`),
    });

    const cloud = createCloudSync({
      getLocal: ui.getLocal,
      data,
      trustLocal: loaded.ok && !loaded.restoredFromBackup,
      onChange: () => {
        ui.onCloudChange();
        if (cloud.get().phase === 'synced') count('cloud-save');
      },
    });
    ui.attachCloud(cloud);

    ui.render();
    cloud.start();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') cloud.onHide();
      else cloud.onShow();
    });
    window.addEventListener('pagehide', () => cloud.onHide());

    if (loaded.restoredFromBackup) {
      ui.showToast('กู้เซฟล่าสุดจากข้อมูลสำรองในเครื่องเรียบร้อย');
    }

    // Expose safe debug hook for automated QA only (no secrets)
    window.__DMIW_APP__ = ui;

    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  } catch (err) {
    if (sceneRoot) {
      while (sceneRoot.firstChild) sceneRoot.removeChild(sceneRoot.firstChild);
      const box = document.createElement('div');
      box.className = 'paper-card';
      box.textContent = `เปิดคลินิกไม่สำเร็จ: ${err?.message || 'เกิดข้อผิดพลาด'}`;
      sceneRoot.appendChild(box);
    }
  }
}

boot();
