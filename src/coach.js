/**
 * First-case coach: one short tip at a time, with a ring round the button to press.
 * The tip comes from the screen the player is on, so a refresh or a detour cannot break it.
 * What is kept is on this device only (never in the save).
 */

export const COACH_KEY = 'dmiw_coach_v1';
export const COACH_STEPS = 9;

const HOW_TO_PLAY = Object.freeze({
  inject: 'แตะตอนวงส้มหดทับเส้นประพอดี ให้ครบทุกจุด',
  incision: 'ลากนิ้วเดียวตามเส้นประ จากจุดเขียวไปจุดส้ม',
  surgery: 'แตะ 3 จังหวะ: เฝือกตรงเส้นประ เกจอยู่โซนเขียว แล้วแปะดาวให้ครบ 3 จุด',
  laser: 'ถูนิ้วลบจุดด่างไปเรื่อย ๆ ร้อนเมื่อไรให้ยกนิ้วพัก',
  mask: 'ถูนิ้วทามาสก์ให้ทั่วหน้า แล้วลากขึ้นเพื่อลอกตอนเกจเขียว',
  whiten: 'กดค้างบนฟันทีละซี่ให้ขาวขึ้น แล้วปล่อยตอนเกจเขียว',
  lift: 'จับเทปลากขึ้น ปล่อยตอนเกจเขียว แล้วดึงอีกข้างให้เท่ากัน',
  hair: 'แตะปักไรผมจุดละ 2 ครั้งให้ดกพอดี กดครั้งที่ 3 ผมจะฟูเป็นพุ่ม',
  brow: 'กดค้างเติมสีคิ้วทีละข้างแล้วปล่อยตอนโซนเขียว อย่าค้างนานจนเป็นคิ้วปลิง',
  lip: 'แตะปั๊มทีละจึ้กให้ทรงปากเข้าโซนเขียว อย่ามือลั่นจนกลายเป็นปากเป็ดหรือปากไส้กรอก',
});

const HUB_TEXT = Object.freeze({
  'start-consult': 'เริ่มกันเลย กดปุ่มนี้เพื่อรับลูกค้า',
  'resume-case': 'มีเคสค้างอยู่ กดปุ่มนี้เพื่อทำต่อ',
  'next-day': 'วันนี้หมดคิวแล้ว กดปุ่มนี้เพื่อขึ้นวันใหม่',
});

/**
 * The tip for what is on screen, or null.
 * place: side of the target the bubble prefers. cover: hold the screen until the player is ready.
 * keep: do not hide the price line that sits with the button.
 */
export function pickTip({ scene, pitchOpen = false, tab = 'clinic', cta = 'start-consult', state, base = 0, ready = false }) {
  const played = (Number(state?.stats?.casesDone) || 0) - base;
  if (played < 0 || played > 1) return null;

  if (scene === 'result') {
    if (played !== 1) return null;
    const res = state.lastResult;
    return {
      id: 'result', step: 8, place: 'above', target: '[data-act=back-to-hub]',
      text: res?.needsExcuse && !res.excuseUsed
        ? 'งานพลาดไม่เป็นไร เลื่อนลงไปเลือกมุกแถ 1 ข้อ แล้วกดกลับหน้าตึก'
        : 'จบเคสแล้ว! ดูดาวกับกำไรได้ตรงนี้ เสร็จแล้วกดกลับหน้าตึก',
    };
  }
  if (played === 1) {
    if (scene !== 'hub' || tab !== 'clinic') return null;
    return {
      id: 'grow', step: 9, place: 'below', last: true, target: '[data-slot-empty=true]',
      text: 'แตะช่องเส้นประเพื่อสร้างห้องใหม่ ได้ลูกค้าหลายแบบขึ้น หมดคิวแล้วกดขึ้นวันใหม่',
    };
  }

  if (scene === 'hub') {
    if (tab !== 'clinic') return null;
    return {
      id: 'hub', step: 1, place: 'above', target: '.clinic-main-cta',
      text: HUB_TEXT[cta] || HUB_TEXT['start-consult'],
    };
  }
  if (scene === 'consult') {
    const consult = state.activeConsult;
    if (!consult) return null;
    if (consult.walkedOut) {
      return { id: 'walkout', step: 3, place: 'above', target: '.consult-action-bar .btn-primary', text: 'ลูกค้าหมดความอดทนแล้ว ไม่เป็นไร กดรับคนถัดไป' };
    }
    if (pitchOpen) {
      return {
        id: 'pitch', step: 5, place: 'above', target: '[data-act=confirm-pitch]', keep: true,
        text: 'เลือกคอร์สที่จะขาย แล้วกดปิดดีล ถ้าลูกค้าไม่ตกลง ลองคอร์สที่ถูกลง',
      };
    }
    if (!consult.askedTopicIds?.length && !consult.inspectedClueIds?.length) {
      return { id: 'clue', step: 2, place: 'below', target: '.consult-prop-hotspot.pending', text: 'แตะวงกลมสีแดง ดูว่าลูกค้าซ่อนอะไร' };
    }
    if (!consult.askedTopicIds?.length) {
      return { id: 'ask', step: 3, place: 'above', target: '.topic-btn', text: 'แตะคำถาม 1 ข้อ ตัวเลขคือความอดทนที่ลูกค้าจะเสียไป' };
    }
    return { id: 'offer', step: 4, place: 'above', target: '[data-act=open-pitch]', text: 'รู้พอแล้ว กดเสนอคอร์สได้เลย หรือจะถามต่ออีกก็ได้' };
  }
  if (scene === 'cabinet_prep') {
    return {
      id: 'supply', step: 6, place: 'above', target: '[data-act=start-minigame]', keep: true,
      text: 'เลือกของที่จะใช้จริง ของแท้ปลอดภัย ของถูกกำไรเยอะแต่เสี่ยงโดนแฉ แล้วกดลงมือ',
    };
  }
  if (scene === 'minigame' && !ready) {
    return { id: 'play', step: 7, cover: true, text: HOW_TO_PLAY[state.activeCase?.mode] || HOW_TO_PLAY.inject };
  }
  return null;
}

/** Where the bubble goes: the preferred side if it fits, else the other, else the roomier one. */
export function placeBubble({ target, height, top, bottom, place = 'above', gap = 14 }) {
  const min = top + 6;
  const max = Math.max(min, bottom - height - 6);
  if (!target) return { side: 'none', y: max };
  const above = target.top - gap - height;
  const below = target.bottom + gap;
  const fits = { above: above >= min, below: below <= max };
  const other = place === 'above' ? 'below' : 'above';
  const roomier = target.top - top >= bottom - target.bottom ? 'above' : 'below';
  const side = fits[place] ? place : (fits[other] ? other : roomier);
  return { side, y: Math.min(max, Math.max(min, side === 'above' ? above : below)) };
}

function readMemory(storage) {
  try {
    const rec = JSON.parse(storage.getItem(COACH_KEY));
    return { done: rec?.done === true, base: Math.max(0, Math.floor(Number(rec?.base) || 0)) };
  } catch {
    return { done: false, base: 0 };
  }
}

function getStorage() {
  try { return window.localStorage; } catch { return null; }
}

function box(className, tag = 'div') {
  const el = document.createElement(tag);
  el.className = className;
  return el;
}

/** Nudges the scrolling list the target sits in, and nothing else, so the locked frame never moves. */
function reveal(target, stop) {
  for (let el = target.parentElement; el; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(el).overflowY)) {
      const t = target.getBoundingClientRect();
      const v = el.getBoundingClientRect();
      const bottom = v.bottom - (parseFloat(getComputedStyle(el).scrollPaddingBottom) || 0); // a sticky bar covers this much
      if (t.top < v.top || t.bottom > bottom) el.scrollTop += (t.top + t.bottom - v.top - bottom) / 2;
    }
    if (el === stop) return;
  }
}

/** onEnd('done' | 'skip') runs once when the player finishes or closes the tutorial. */
export function createCoach({ shell, hud, storage = getStorage(), onTap, onEnd }) {
  let memory = readMemory(storage);
  let tip = null;
  let onReady = null;
  let ready = false;
  let layer = null;
  let queued = false;

  function save() {
    try { storage.setItem(COACH_KEY, JSON.stringify(memory)); } catch {}
  }

  function clear() {
    layer?.remove();
    layer = null;
    tip = null;
    shell.classList.remove('coach-on');
  }

  function start() {
    ready = true;
    const go = onReady;
    onReady = null;
    go?.();
  }

  function end(how) {
    memory = { ...memory, done: true };
    save();
    clear();
    start();
    onEnd?.(how);
  }

  function place(first) {
    if (!layer || !tip) return;
    const target = tip.target ? shell.querySelector(`#scene-root ${tip.target}`) : null;
    if (first && target) reveal(target, shell);
    const frame = shell.getBoundingClientRect();
    const top = hud.getBoundingClientRect().bottom - frame.top;
    const bottom = shell.clientHeight;
    const { ring, bubble, tail } = layer.parts;
    let rect = null;
    if (target) {
      const r = target.getBoundingClientRect();
      const middle = (r.top + r.bottom) / 2 - frame.top;
      if (r.width && middle > top && middle < bottom) {
        rect = { top: r.top - frame.top, bottom: r.bottom - frame.top, left: r.left - frame.left - shell.clientLeft, width: r.width };
      }
    }
    ring.hidden = !rect;
    tail.hidden = !rect;
    const free = rect && tip.keep ? { ...rect, top: target.parentElement.getBoundingClientRect().top - frame.top } : rect;
    const spot = placeBubble({ target: free, height: bubble.offsetHeight, top, bottom, place: tip.place });
    bubble.style.top = tip.cover ? `${Math.round((top + bottom - bubble.offsetHeight) / 2)}px` : `${Math.round(spot.y)}px`;
    if (!rect) return;
    Object.assign(ring.style, { left: `${rect.left - 5}px`, top: `${rect.top - 5}px`, width: `${rect.width + 10}px`, height: `${rect.bottom - rect.top + 10}px` });
    bubble.dataset.side = spot.side;
    const mid = rect.left + rect.width / 2 - bubble.offsetLeft - 8;
    tail.style.left = `${Math.max(14, Math.min(bubble.offsetWidth - 34, mid))}px`;
  }

  function draw() {
    layer = box(`coach-layer ${tip.cover ? 'is-cover' : ''}`);
    layer.dataset.tip = tip.id;
    const ring = box('coach-ring');
    ring.setAttribute('aria-hidden', 'true');
    const bubble = box('coach-bubble');
    const tail = box('coach-tail');
    tail.setAttribute('aria-hidden', 'true');
    const words = box('coach-words');
    words.setAttribute('role', 'status');
    const count = box('coach-count');
    count.textContent = `สอนเล่น ${tip.step}/${COACH_STEPS}`;
    const text = box('coach-text');
    text.textContent = tip.text;
    words.append(count, text);
    const buttons = box('coach-buttons');
    const add = (act, label, className, run) => {
      const btn = box(`btn paper-press ${className}`, 'button');
      btn.type = 'button';
      btn.dataset.act = act;
      btn.textContent = label;
      btn.addEventListener('click', () => { onTap?.(); run(); });
      buttons.append(btn);
    };
    if (tip.last) add('coach-done', 'เข้าใจแล้ว', 'btn-primary', () => end('done'));
    else {
      if (tip.cover) add('coach-ready', 'พร้อมแล้ว เริ่มเลย', 'btn-primary', () => { clear(); start(); });
      add('coach-skip', 'ข้าม', 'btn-secondary', () => end('skip'));
      buttons.lastChild.setAttribute('aria-label', 'ข้ามบทสอน');
    }
    bubble.append(words, buttons, tail);
    layer.append(ring, bubble);
    layer.parts = { ring, bubble, tail };
    shell.append(layer);
    shell.classList.add('coach-on');
  }

  const again = () => place(false);
  window.addEventListener('resize', again);
  shell.addEventListener('scroll', again, { capture: true, passive: true });
  document.fonts?.ready?.then(again);

  function baseFor(state) {
    if ((Number(state?.stats?.casesDone) || 0) < memory.base) memory = { ...memory, base: 0 }; // another clinic
    return memory.base;
  }

  return {
    /** Call after each render with { scene, pitchOpen, tab, cta, state }. */
    update(view) {
      clear();
      if (view.scene !== 'minigame') {
        ready = false;
        onReady = null;
      }
      if (memory.done || view.scene === 'start') return;
      tip = pickTip({ ...view, base: baseFor(view.state), ready });
      if (!tip) return;
      draw();
      if (queued) return;
      queued = true;
      // After the tap handler ends: some handlers move the scroll right after they render
      queueMicrotask(() => { queued = false; place(true); });
    },
    /** Runs the minigame now, or once the player has read how to play it. */
    whenReady(state, run) {
      if (!memory.done && pickTip({ scene: 'minigame', state, base: baseFor(state), ready })?.cover) {
        onReady = run;
        return;
      }
      ready = true;
      run();
    },
    isDone: () => Boolean(memory.done),
    /** Teach again from the next case. */
    replay(state) {
      memory = { done: false, base: Math.max(0, Math.floor(Number(state?.stats?.casesDone) || 0)) };
      save();
    },
  };
}
