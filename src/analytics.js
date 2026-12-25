/**
 * Anonymous play counters for GoatCounter, on top of the page view that index.html already sends.
 * Only fixed event names from EVENTS leave the game: never the clinic name, email, save, or money.
 * index.html loads the counter script on *.github.io only, so local and QA runs send nothing.
 */

const PREFIX = 'doc-make-it-wild/';
const DAY_MARKS = [2, 3, 5, 7, 14, 30];
const MAX_WAITING = 20;

/** Event name -> title shown on the GoatCounter page. */
export const EVENTS = Object.freeze({
  start: 'เริ่มร้านใหม่',
  'coach-done': 'เรียนบทสอนจนจบ',
  'coach-skip': 'ข้ามบทสอน',
  'case-inject': 'ทำเคสฉีดจบ',
  'case-incision': 'ทำเคสลงมีดจบ',
  'case-surgery': 'ทำเคสผ่าตัดจบ',
  'case-laser': 'ทำเคสเลเซอร์จบ',
  'case-mask': 'ทำเคสมาสก์จบ',
  'case-whiten': 'ทำเคสฟอกฟันจบ',
  'case-lift': 'ทำเคสยกกระชับจบ',
  'case-hair': 'ทำเคสปลูกผมจบ',
  'case-brow': 'ทำเคสสักคิ้วจบ',
  'day-2': 'เล่นถึงวันที่ 2',
  'day-3': 'เล่นถึงวันที่ 3',
  'day-5': 'เล่นถึงวันที่ 5',
  'day-7': 'เล่นถึงวันที่ 7',
  'day-14': 'เล่นถึงวันที่ 14',
  'day-30': 'เล่นถึงวันที่ 30',
  'build-inject_room': 'สร้างห้องฉีด',
  'build-incision_room': 'สร้างห้องลงมีด',
  'build-surgery_room': 'สร้างห้องผ่าตัด',
  'build-laser_room': 'สร้างห้องเลเซอร์',
  'build-mask_room': 'สร้างห้องมาสก์',
  'build-whiten_room': 'สร้างห้องฟอกฟัน',
  'build-lift_room': 'สร้างห้องยกกระชับ',
  'build-hair_room': 'สร้างห้องปลูกผม',
  'build-brow_room': 'สร้างห้องสักคิ้ว',
  'build-lip_room': 'สร้างห้องปั้นปากกระจับ',
  'build-pr_office': 'สร้างห้องประชาสัมพันธ์',
  'build-photo_studio': 'สร้างสตูดิโอถ่ายภาพ',
  'build-vip_lounge': 'สร้างเลานจ์รอคิว',
  'build-recovery_ward': 'สร้างห้องพักฟื้น',
  'build-stairs_f2': 'เปิดชั้น 2',
  'build-stairs_f3': 'เปิดชั้น 3',
  'booth-2': 'เปิดคูหา 2',
  'booth-3': 'เปิดคูหา 3',
  'cloud-save': 'ใช้เซฟออนไลน์',
});

function snapshot(state) {
  const rooms = {};
  for (const b of state?.buildings || []) {
    for (const f of b?.floors || []) {
      for (const s of f?.slots || []) if (s?.roomType) rooms[s.roomType] = (rooms[s.roomType] || 0) + 1;
    }
  }
  const isOpen = (id) => (state?.buildings || []).some((b) => b?.id === id && b.unlocked);
  return {
    booths: [isOpen('unit_2_vip') && 'booth-2', isOpen('unit_3_agency') && 'booth-3'].filter(Boolean),
    day: Number(state?.day) || 1,
    cases: Number(state?.stats?.casesDone) || 0,
    result: state?.lastResult || null,
    rooms,
  };
}

/** Sends each event at most once per page load. Never throws, so a blocked counter cannot stop the game. */
export function createCounter({ win = globalThis.window, doc = globalThis.document } = {}) {
  const sent = new Set();
  let waiting = [];

  function send(name) {
    try {
      win.goatcounter.count({ path: PREFIX + name, title: `เกมหมอ: ${EVENTS[name]}`, event: true });
    } catch {}
  }

  const ready = () => typeof win?.goatcounter?.count === 'function';
  const script = doc?.querySelector?.('script[data-goatcounter]') || null;
  let blocked = !script;
  if (script && !ready()) {
    script.addEventListener('load', () => {
      const list = waiting;
      waiting = [];
      if (ready()) list.forEach(send);
      else blocked = true;
    });
    script.addEventListener('error', () => { blocked = true; waiting = []; });
  }

  return function count(name) {
    if (!Object.hasOwn(EVENTS, name) || sent.has(name)) return;
    sent.add(name);
    if (ready()) send(name);
    else if (!blocked && waiting.length < MAX_WAITING) waiting.push(name);
  };
}

/** Compares each save with the one before and counts what the player just did. */
export function createPlayTracker(count, state, { hasSave = false } = {}) {
  let last = snapshot(state);
  let fresh = !hasSave;

  return {
    /** replaced: a cloud save or an imported code came in, so nothing in it was done just now. */
    onSave(next, { replaced = false } = {}) {
      const prev = last;
      last = snapshot(next);
      if (replaced) {
        fresh = false;
        return;
      }
      if (last.day < prev.day || last.cases < prev.cases) { // the player wiped the save
        fresh = false;
        count('start');
        return;
      }
      if (fresh) {
        fresh = false;
        count('start');
      }
      if (last.cases > prev.cases && last.result && last.result !== prev.result) count(`case-${last.result.mode}`);
      for (const mark of DAY_MARKS) if (prev.day < mark && last.day >= mark) count(`day-${mark}`);
      for (const [type, n] of Object.entries(last.rooms)) if (n > (prev.rooms[type] || 0)) count(`build-${type}`);
      for (const booth of last.booths) if (!prev.booths.includes(booth)) count(booth);
    },
  };
}
