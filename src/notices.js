/**
 * In-App Browser Warning & Version Update Banner (Doc, Make It Wild!)
 * Wrapped in try/catch everywhere so storage or DOM failures never break boot.
 */

const SEEN_VERSION_KEY = 'dmiw_seen_version_v1';

export function detectInAppBrowser(ua = typeof navigator !== 'undefined' ? navigator.userAgent : '') {
  try {
    const s = String(ua || '');
    if (/Line\//i.test(s)) return 'LINE';
    if (/Messenger|Orca-Android/i.test(s)) return 'Messenger';
    if (/FBAN|FBAV|FB_IAB/i.test(s)) return 'Facebook';
    if (/Instagram/i.test(s)) return 'Instagram';
    if (/BytedanceWebview|TikTok/i.test(s)) return 'TikTok';
    return null;
  } catch {
    return null;
  }
}

export function shouldNotifyVersionChange(localVersion, remoteVersion) {
  try {
    const local = typeof localVersion === 'string' ? localVersion.trim() : '';
    const remote = typeof remoteVersion === 'string' ? remoteVersion.trim() : '';
    return Boolean(remote && local && remote !== local);
  } catch {
    return false;
  }
}

export function readSeenVersion() {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(SEEN_VERSION_KEY) || '';
    }
  } catch {}
  return '';
}

export function writeSeenVersion(ver) {
  try {
    if (typeof localStorage !== 'undefined' && ver) {
      localStorage.setItem(SEEN_VERSION_KEY, String(ver));
      return true;
    }
  } catch {}
  return false;
}

export function initNotices(noticeBarEl, updateBarEl, localVersion, remoteVersion) {
  try {
    const appName = detectInAppBrowser();
    if (noticeBarEl) {
      while (noticeBarEl.firstChild) noticeBarEl.removeChild(noticeBarEl.firstChild);
      if (appName) {
        const txt = document.createElement('span');
        txt.textContent = `กำลังเปิดผ่าน ${appName} แนะนำเปิดใน Safari/Chrome หรือเก็บรหัส DMIWV1. กันเซฟหาย`;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'notice-btn';
        btn.textContent = 'รับทราบ';
        btn.addEventListener('click', () => {
          noticeBarEl.hidden = true;
        });
        noticeBarEl.append(txt, btn);
        noticeBarEl.hidden = false;
      } else {
        noticeBarEl.hidden = true;
      }
    }

    if (updateBarEl) {
      while (updateBarEl.firstChild) updateBarEl.removeChild(updateBarEl.firstChild);
      const seen = readSeenVersion();
      if (shouldNotifyVersionChange(localVersion, remoteVersion) && seen !== remoteVersion) {
        const txt = document.createElement('span');
        txt.textContent = `มีเวอร์ชันใหม่ v${remoteVersion} พร้อมแล้ว`;
        const reloadBtn = document.createElement('button');
        reloadBtn.type = 'button';
        reloadBtn.className = 'notice-btn';
        reloadBtn.textContent = 'รีโหลด';
        reloadBtn.addEventListener('click', () => {
          writeSeenVersion(remoteVersion);
          if (typeof location !== 'undefined') location.reload();
        });
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'notice-btn';
        closeBtn.textContent = 'ไว้ก่อน';
        closeBtn.addEventListener('click', () => {
          writeSeenVersion(remoteVersion);
          updateBarEl.hidden = true;
        });
        updateBarEl.append(txt, reloadBtn, closeBtn);
        updateBarEl.hidden = false;
      } else {
        updateBarEl.hidden = true;
      }
    }

    return { ok: true, inApp: appName };
  } catch {
    return { ok: false, inApp: null };
  }
}
