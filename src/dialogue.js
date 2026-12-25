/**
 * Centralized Dialogue Engine — Doc, Make It Wild! (หมอ....ทำหน้าให้มันส์หน่อย)
 * Pure, deterministic, zero-DOM ES module.
 *
 * Every line a client / staff / future character says goes through formatDialogue():
 * - Tokens: {name} {role} {modeLabel} {courseName} {self} {ka} {kha} {naKa} {doc} {exclaimKa}
 * - Variants: plain string | string[] (picked by seed) | { byVoice, byGender, byMode, default }
 * - Output is plain text only (never HTML), with zero raw {token} / undefined / null / NaN.
 * See docs/DIALOGUE_GUIDE.md for the writing contract.
 */

export const DIALOGUE_TOKENS = Object.freeze([
  'name',
  'role',
  'modeLabel',
  'courseName',
  'self',
  'ka',
  'kha',
  'naKa',
  'doc',
  'exclaimKa',
]);

export const MODE_LABELS_TH = Object.freeze({
  inject: 'ฉีด',
  incision: 'ลงมีด',
  surgery: 'ผ่าตัด',
  laser: 'เลเซอร์',
  mask: 'มาสก์',
  whiten: 'ฟอกฟัน',
  lift: 'ยกกระชับ',
  hair: 'ปลูกผม',
  brow: 'สักคิ้ว',
});

const VOICE_KEYS = Object.freeze(['self', 'ka', 'kha', 'naKa', 'doc', 'exclaimKa']);

export const VOICE_PRESETS = Object.freeze({
  female_young: Object.freeze({ id: 'female_young', gender: 'female', self: 'หนู', ka: 'ค่ะ', kha: 'คะ', naKa: 'นะคะ', doc: 'หมอคะ', exclaimKa: 'ค่ะ!' }),
  female_jae: Object.freeze({ id: 'female_jae', gender: 'female', self: 'เจ๊', ka: 'ค่ะ', kha: 'คะ', naKa: 'นะคะ', doc: 'หมอคะ', exclaimKa: 'ค่ะ!' }),
  female: Object.freeze({ id: 'female', gender: 'female', self: 'เรา', ka: 'ค่ะ', kha: 'คะ', naKa: 'นะคะ', doc: 'หมอคะ', exclaimKa: 'ค่ะ!' }),
  male: Object.freeze({ id: 'male', gender: 'male', self: 'ผม', ka: 'ครับ', kha: 'ครับ', naKa: 'นะครับ', doc: 'หมอครับ', exclaimKa: 'ครับ!' }),
  male_hia: Object.freeze({ id: 'male_hia', gender: 'male', self: 'เฮีย', ka: 'ครับ', kha: 'ครับ', naKa: 'นะครับ', doc: 'หมอครับ', exclaimKa: 'ครับ!' }),
  male_lung: Object.freeze({ id: 'male_lung', gender: 'male', self: 'ลุง', ka: 'ครับ', kha: 'ครับ', naKa: 'นะครับ', doc: 'หมอครับ', exclaimKa: 'ครับ!' }),
  male_pa: Object.freeze({ id: 'male_pa', gender: 'male', self: 'ป๋า', ka: 'ครับ', kha: 'ครับ', naKa: 'นะครับ', doc: 'หมอครับ', exclaimKa: 'ครับ!' }),
  neutral: Object.freeze({ id: 'neutral', gender: 'neutral', self: 'เรา', ka: '', kha: '', naKa: 'นะ', doc: 'คุณหมอ', exclaimKa: '!' }),
});

// Longest prefixes first so 'คุณลุง' wins over 'คุณ'.
const KNOWN_PREFIXES = Object.freeze(['คุณลุง', 'คุณป้า', 'เจ๊', 'เฮีย', 'ลุง', 'ป๋า', 'น้อง', 'พี่', 'หมอ', 'คุณ']);
const YOUNG_ARCHETYPES = new Set(['grad_late_night']);

function str(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number' && !Number.isFinite(v)) return '';
  const s = String(v);
  return s === 'undefined' || s === 'null' || s === 'NaN' ? '' : s;
}

export function normalizeGenderKey(g) {
  const s = str(g).toLowerCase();
  if (s === 'm' || s === 'male') return 'male';
  if (s === 'f' || s === 'female') return 'female';
  return 'neutral';
}

/** Infers the honorific prefix from a display name like 'คุณลุงแซม · ...' -> 'คุณลุง'. */
export function inferPrefix(displayName) {
  const head = str(displayName).split('·')[0].trim();
  for (const p of KNOWN_PREFIXES) {
    if (head.startsWith(p) && head.length > p.length) return p;
  }
  return '';
}

function hashSeed(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) return Math.abs(Math.floor(seed)) >>> 0;
  let h = 2166136261 >>> 0;
  const s = str(seed);
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * Deterministic voice resolver.
 * speaker: { gender, prefix, archetypeId, displayName, voice, isFixedHero, kind }
 * - explicit speaker.voice (full or partial) always wins over the derived preset
 * - missing/unknown gender -> neutral fallback (no gendered particles)
 */
export function resolveSpeakerVoice(speaker = {}) {
  const sp = speaker && typeof speaker === 'object' ? speaker : {};
  const gender = normalizeGenderKey(sp.gender);
  const prefix = str(sp.prefix) || inferPrefix(sp.displayName);
  const kind = str(sp.kind);

  let base = VOICE_PRESETS.neutral;
  if (gender === 'female') {
    if (prefix === 'เจ๊') base = VOICE_PRESETS.female_jae;
    else if (prefix === 'น้อง' || YOUNG_ARCHETYPES.has(str(sp.archetypeId)) || kind === 'staff') base = VOICE_PRESETS.female_young;
    else base = VOICE_PRESETS.female;
  } else if (gender === 'male') {
    if (prefix === 'เฮีย') base = VOICE_PRESETS.male_hia;
    else if (prefix === 'ลุง' || prefix === 'คุณลุง') base = VOICE_PRESETS.male_lung;
    else if (prefix === 'ป๋า') base = VOICE_PRESETS.male_pa;
    else base = VOICE_PRESETS.male;
  }

  const voice = { ...base, prefix };
  const override = sp.voice && typeof sp.voice === 'object' ? sp.voice : null;
  if (override) {
    for (const k of VOICE_KEYS) {
      if (typeof override[k] === 'string') voice[k] = override[k];
    }
    if (typeof override.exclaimKa !== 'string' && typeof override.ka === 'string') {
      voice.exclaimKa = override.ka ? `${override.ka}!` : '!';
    }
    voice.id = typeof override.id === 'string' ? override.id : `custom_${voice.self}`;
  }
  voice.gender = gender;
  return voice;
}

function resolveCtxVoice(ctx) {
  if (ctx && ctx.voiceResolved && typeof ctx.voiceResolved === 'object') return ctx.voiceResolved;
  return resolveSpeakerVoice(ctx?.speaker || ctx || {});
}

/**
 * Picks the concrete template string for a dialogue entry.
 * entry: string | string[] | { byVoice, byGender, byMode, default }
 */
export function pickDialogueVariant(entry, ctx = {}, seed = 0, depth = 0) {
  if (depth > 6) return '';
  if (entry === null || entry === undefined) return '';
  if (typeof entry === 'string') return entry;
  if (typeof entry === 'number') return Number.isFinite(entry) ? String(entry) : '';
  if (Array.isArray(entry)) {
    const list = entry.filter((e) => e !== null && e !== undefined);
    if (!list.length) return '';
    return pickDialogueVariant(list[hashSeed(seed) % list.length], ctx, seed, depth + 1);
  }
  if (typeof entry === 'object') {
    const voice = resolveCtxVoice(ctx);
    const gKey = normalizeGenderKey(voice.gender);
    const gShort = gKey === 'male' ? 'm' : gKey === 'female' ? 'f' : 'n';
    const mode = str(ctx?.mode);
    if (entry.byVoice && typeof entry.byVoice === 'object') {
      const hit = entry.byVoice[voice.id] ?? entry.byVoice[voice.self];
      if (hit !== undefined) return pickDialogueVariant(hit, ctx, seed, depth + 1);
    }
    if (entry.byGender && typeof entry.byGender === 'object') {
      const hit = entry.byGender[gKey] ?? entry.byGender[gShort];
      if (hit !== undefined) return pickDialogueVariant(hit, ctx, seed, depth + 1);
    }
    if (entry.byMode && typeof entry.byMode === 'object' && mode) {
      const hit = entry.byMode[mode];
      if (hit !== undefined) return pickDialogueVariant(hit, ctx, seed, depth + 1);
    }
    if (entry.default !== undefined) return pickDialogueVariant(entry.default, ctx, seed, depth + 1);
    // Last resort: first available branch so nothing renders blank or raw.
    for (const key of ['byGender', 'byMode', 'byVoice']) {
      const group = entry[key];
      if (group && typeof group === 'object') {
        const first = Object.keys(group).sort()[0];
        if (first) return pickDialogueVariant(group[first], ctx, seed, depth + 1);
      }
    }
  }
  return '';
}

const DUP_PARTICLES = [
  [/(ครับ)(\s*ครับ)+/g, '$1'],
  [/(ค่ะ|คะ)(\s*(ค่ะ|คะ(?!แนน|เน)))+/g, '$1'],
  [/นะ(คะ|ครับ)\s*(ค่ะ|คะ(?!แนน|เน)|ครับ)/g, 'นะ$1'],
  [/นะค่ะ/g, 'นะคะ'],
  [/หมอค่ะ/g, 'หมอคะ'],
  [/ไหมค่ะ/g, 'ไหมคะ'],
  [/หรอค่ะ/g, 'หรอคะ'],
  [/เหรอค่ะ/g, 'เหรอคะ'],
  [/สิค่ะ/g, 'สิคะ'],
];

/** Fills every token, cleans spacing/duplicate particles and guarantees plain safe text. */
export function formatDialogue(entry, ctx = {}, seed = 0) {
  const template = pickDialogueVariant(entry, ctx, seed);
  const voice = resolveCtxVoice(ctx);
  const mode = str(ctx?.mode);
  const values = {
    name: str(ctx?.name ?? ctx?.speaker?.displayName).split('·')[0].trim(),
    role: str(ctx?.role ?? ctx?.speaker?.role),
    modeLabel: str(ctx?.modeLabel) || MODE_LABELS_TH[mode] || '',
    courseName: str(ctx?.courseName),
    self: str(voice.self) || 'เรา',
    ka: str(voice.ka),
    kha: str(voice.kha),
    naKa: str(voice.naKa) || 'นะ',
    doc: str(voice.doc) || 'คุณหมอ',
    exclaimKa: str(voice.exclaimKa) || '!',
  };

  let out = str(template).replace(/\{([A-Za-z_]+)\}/g, (_, key) => (
    Object.prototype.hasOwnProperty.call(values, key) ? values[key] : ''
  ));
  // Strip any stray braces / unsafe literals that slipped through
  out = out.replace(/[{}]/g, '').replace(/\b(undefined|null|NaN)\b/g, '');
  out = out.replace(/[<>]/g, '');
  for (const [re, rep] of DUP_PARTICLES) out = out.replace(re, rep);
  out = out
    .replace(/!{2,}/g, '!')
    .replace(/\?{2,}/g, '?')
    .replace(/[ \t\u00A0]{2,}/g, ' ')
    .replace(/\s+([!?,.])/g, '$1')
    .replace(/^[\s,]+/, '')
    .trim();
  return out;
}

/** Convenience: builds a ctx object once and formats several lines with the same voice. */
export function createDialogueContext(speaker = {}, extra = {}) {
  const voiceResolved = resolveSpeakerVoice(speaker);
  return {
    ...extra,
    speaker,
    voiceResolved,
    name: extra.name ?? speaker.displayName ?? '',
    role: extra.role ?? speaker.role ?? '',
  };
}

/** Infers the treatment mode from a Thai course label suffix such as 'กล่องทอง (ฉีด)'. */
export function inferModeFromCourseName(courseName) {
  const s = str(courseName);
  if (s.includes('เลเซอร์')) return 'laser';
  if (s.includes('มาสก์')) return 'mask';
  if (s.includes('ฟอกฟัน')) return 'whiten';
  if (s.includes('ยกกระชับ')) return 'lift';
  if (s.includes('ปลูกผม')) return 'hair';
  if (s.includes('สักคิ้ว')) return 'brow';
  if (s.includes('ปั้นปาก')) return 'lip';
  if (s.includes('(ผ่าตัด)') || s.includes('ผ่าตัด')) return 'surgery';
  if (s.includes('(ลงมีด)') || s.includes('ลงมีด')) return 'incision';
  if (s.includes('(ฉีด)') || s.includes('ฉีด')) return 'inject';
  return '';
}
