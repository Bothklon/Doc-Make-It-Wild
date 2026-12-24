/** Cloud save card in the account sheet: sign in, status, and the choice between two saves. */

import { buildCloudMeta } from './cloud-save.js';

const money = (n) => `${Math.round(Number(n) || 0).toLocaleString('th-TH')} บาท`;

function when(iso) {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/** One line for the start screen button. */
export function cloudStatusText({ phase, busy }) {
  if (phase === 'checking' || busy) return 'เซฟออนไลน์: กำลังตรวจ';
  if (phase === 'signed_out') return 'เซฟออนไลน์: เข้าสู่ระบบ';
  if (phase === 'conflict') return 'เซฟออนไลน์: เลือกเซฟที่จะเล่น';
  if (phase === 'error') return 'เซฟออนไลน์: ต่อไม่ได้ เล่นในเครื่องได้';
  if (phase === 'empty') return 'เซฟออนไลน์: ยังไม่มีเซฟบนคลาวด์';
  return 'เซฟออนไลน์: เปิดอยู่';
}

export function createCloudPanel({ cloud, h, clearNode, getState, hasSave, onTake }) {
  const el = h('section', { class: 'cloud-panel', 'aria-label': 'เซฟออนไลน์' });
  let ask = ''; // '' | 'delete' | 'keep'
  let note = '';
  let drawn = '';
  let form = null;

  const text = (value, cls = 'cloud-text') => h('p', { class: cls, text: value });
  const button = (act, label, onClick, cls = 'btn-secondary') => h('button', {
    type: 'button', class: `btn ${cls} paper-press`, 'data-act': act, text: label, onClick,
  });
  const go = (next) => { ask = next; note = ''; draw(true); };

  async function doJob(job, done = '') {
    ask = '';
    note = '';
    const res = await job();
    if (res?.ok && done && !res.conflict) note = done;
    else if (res && !res.ok && res.code === 'RATE') note = res.error;
    draw(true);
  }

  function buildForm() {
    const email = h('input', { id: 'cloud-email', class: 'clinic-name-input', type: 'email', inputmode: 'email', autocomplete: 'email', autocapitalize: 'off', spellcheck: 'false' });
    const pass = h('input', { id: 'cloud-pass', class: 'clinic-name-input', type: 'password', autocomplete: 'current-password', minlength: '6' });
    const send = async (method) => {
      if (cloud.get().busy) return;
      const res = await cloud[method](email.value, pass.value);
      if (res?.ok) pass.value = '';
    };
    const error = h('p', { class: 'cloud-error', role: 'alert' });
    const signIn = h('button', { type: 'submit', class: 'btn btn-primary paper-press', 'data-act': 'cloud-sign-in' });
    const signUp = button('cloud-sign-up', 'สมัครบัญชีใหม่', () => send('signUp'));
    const node = h('form', {
      class: 'cloud-form',
      novalidate: 'novalidate',
      onSubmit: (ev) => { ev.preventDefault(); send('signIn'); },
    }, [
      text('เข้าสู่ระบบแล้วเล่นต่อเครื่องอื่นได้ ใช้บัญชีเดียวกับ Nosy Landlord: Full House'),
      h('label', { class: 'start-label', for: 'cloud-email', text: 'อีเมล' }),
      email,
      h('label', { class: 'start-label', for: 'cloud-pass', text: 'รหัสผ่าน (อย่างน้อย 6 ตัว)' }),
      pass,
      error,
      signIn,
      signUp,
      text('อีเมลและเซฟจะเก็บบนเซิร์ฟเวอร์ของเกม ไม่ล็อกอินก็เล่นได้ตามปกติ', 'cloud-text muted'),
    ]);
    return {
      node,
      update(info) {
        error.textContent = info.busy ? '' : info.error;
        error.hidden = !error.textContent;
        signIn.textContent = info.busy ? 'รอสักครู่' : 'เข้าสู่ระบบ';
        signIn.disabled = info.busy;
        signUp.disabled = info.busy;
      },
    };
  }

  function side(title, meta, extra, recommended) {
    return h('div', { class: `paper-card cloud-side ${recommended ? 'recommended' : ''}` }, [
      text(recommended ? `${title} · แนะนำ` : title, 'cloud-text muted'),
      h('div', { class: 'cloud-side-name', text: meta.name }),
      text(`${meta.day ? `วันที่ ${meta.day}` : `สัปดาห์ที่ ${meta.week}`} · ${money(meta.cash)}`),
      extra ? text(extra, 'cloud-text muted') : null,
    ]);
  }

  function drawConflict(info) {
    const { cloud: other } = info;
    const useCloud = other.recommended === 'cloud';
    const mine = hasSave();
    const out = [text(mine ? 'เซฟสองอันไม่ตรงกัน จะเล่นอันไหนต่อ' : 'เจอเซฟเดิมบนคลาวด์')];
    out.push(side('บนคลาวด์', other.meta, when(other.updatedAt) ? `บันทึก ${when(other.updatedAt)}` : '', useCloud && Boolean(other.state)));
    if (other.state) out.push(button('cloud-take', 'เล่นเซฟบนคลาวด์', () => cloud.takeCloud(onTake), 'btn-primary'));
    else if (other.newer) out.push(text('เซฟนี้มาจากเกมรุ่นใหม่กว่า ปิดเกมแล้วเปิดใหม่เพื่ออัปเดตก่อน'));
    else out.push(text('เซฟบนคลาวด์อันนี้เปิดไม่ได้'));
    if (mine) {
      out.push(side('ในเครื่องนี้', buildCloudMeta(getState()), '', false));
      if (!other.newer) {
        if (ask === 'keep') {
          out.push(text('เซฟบนคลาวด์จะถูกแทนด้วยเซฟในเครื่องนี้ กู้คืนไม่ได้'));
          out.push(button('cloud-keep-yes', 'ยืนยัน ใช้เซฟในเครื่องนี้', () => doJob(cloud.keepLocal, 'บันทึกขึ้นคลาวด์แล้ว'), 'btn-coral'));
          out.push(button('cloud-keep-no', 'ยังไม่เลือก', () => go('')));
        } else out.push(button('cloud-keep', 'เล่นเซฟในเครื่องนี้', () => go('keep')));
      }
    }
    if (other.state && mine && ask !== 'keep') out.push(text('เลือกเซฟบนคลาวด์แล้ว เซฟในเครื่องนี้จะถูกแทน ถ้ายังไม่แน่ใจ คัดลอกรหัสย้ายเครื่องด้านล่างเก็บไว้ก่อน', 'cloud-text muted'));
    return out;
  }

  function drawSignedIn(info) {
    const out = [];
    if (info.phase === 'checking') return [text('กำลังตรวจเซฟบนคลาวด์')];
    if (info.phase === 'conflict') out.push(...drawConflict(info));
    else if (info.phase === 'error') out.push(button('cloud-sync', 'ลองใหม่', () => doJob(cloud.syncNow), 'btn-primary'));
    else if (info.phase === 'empty') {
      out.push(text(hasSave() ? 'ยังไม่มีเซฟเกมนี้บนคลาวด์' : 'ยังไม่มีเซฟเกมนี้บนคลาวด์ เปิดคลินิกก่อนได้เลย'));
      if (hasSave()) out.push(button('cloud-sync', 'บันทึกขึ้นคลาวด์', () => doJob(cloud.syncNow, 'บันทึกขึ้นคลาวด์แล้ว'), 'btn-primary'));
    } else {
      out.push(text(info.dirty ? 'มีของใหม่ในเครื่อง จะขึ้นคลาวด์เองเมื่อขึ้นวันใหม่หรือออกจากเกม' : 'เซฟล่าสุดอยู่บนคลาวด์แล้ว'));
      if (when(info.savedAt)) out.push(text(`ขึ้นคลาวด์ล่าสุด ${when(info.savedAt)}`, 'cloud-text muted'));
      out.push(button('cloud-sync', info.dirty ? 'บันทึกขึ้นคลาวด์ตอนนี้' : 'ตรวจเซฟบนคลาวด์', () => doJob(cloud.syncNow, 'เซฟตรงกันแล้ว'), 'btn-primary'));
    }
    if (info.error) out.push(h('p', { class: 'cloud-error', role: 'alert', text: info.error }));
    if (note) out.push(h('p', { class: 'cloud-text', role: 'status', text: note }));
    out.push(text(`เข้าสู่ระบบด้วย ${info.email}`, 'cloud-text muted'));
    if (ask === 'delete') {
      out.push(text('เซฟเกมนี้บนคลาวด์จะหายถาวร เซฟในเครื่องยังอยู่'));
      out.push(button('cloud-delete-yes', 'ยืนยัน ลบเซฟบนคลาวด์', () => doJob(cloud.deleteCloud, 'ลบเซฟบนคลาวด์แล้ว'), 'btn-coral'));
      out.push(button('cloud-delete-no', 'ไม่ลบ', () => go('')));
    } else {
      out.push(button('cloud-sign-out', 'ออกจากระบบ', () => doJob(cloud.signOut)));
      if (info.phase === 'synced') out.push(button('cloud-delete', 'ลบเซฟบนคลาวด์', () => go('delete')));
    }
    return out;
  }

  function draw(force = false) {
    const info = cloud.get();
    if (info.phase === 'signed_out') {
      // The form stays in place, so typed text is kept while waiting or after a wrong password.
      if (drawn !== 'form') {
        form = buildForm();
        clearNode(el);
        el.append(h('h3', { class: 'section-title', text: 'เซฟออนไลน์' }), form.node);
        drawn = 'form';
      }
      form.update(info);
      return;
    }
    const key = [info.phase, info.busy, info.dirty, info.error, info.savedAt, info.cloud?.updatedAt].join('|');
    if (!force && key === drawn) return;
    drawn = key;
    clearNode(el);
    el.append(h('h3', { class: 'section-title', text: 'เซฟออนไลน์' }), ...drawSignedIn(info).filter(Boolean));
    if (info.busy) for (const b of el.querySelectorAll('button')) b.disabled = true;
  }

  draw();
  return { el, update: () => draw() };
}
