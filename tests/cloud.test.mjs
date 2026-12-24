/** Cloud save rules against an in-memory server. No real network. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCloudApi, createCloudSync, AUTH_STORAGE_KEY, CLOUD_MARK_KEY } from '../src/cloud-save.js';
import { createInitialState } from '../src/engine.js';
import { importSaveCode } from '../src/save.js';
import { loadDataInNode } from '../src/data-store.js';

const data = await loadDataInNode();
const config = { enabled: true, url: 'https://cloud.test', publishableKey: 'k', gameId: 'doc-make-it-wild', maxSaveChars: 100000 };

function makeServer() {
  const srv = { users: new Map(), rows: new Map(), tokens: new Map(), log: [], down: false, dropAnswer: false, reject: false, n: 0, now: () => 0 };
  const reply = (status, body) => ({ ok: status < 300, status, text: async () => (body === undefined ? '' : JSON.stringify(body)) });
  const login = (user) => {
    srv.n += 1;
    srv.tokens.set(`a${srv.n}`, user.id);
    user.refresh = `r${srv.n}`;
    return { access_token: `a${srv.n}`, refresh_token: user.refresh, expires_in: 3600, user: { id: user.id, email: user.email } };
  };
  srv.fetch = async (url, init) => {
    const u = new URL(url);
    srv.log.push({ method: init.method, path: u.pathname + u.search, body: init.body, keepalive: init.keepalive });
    if (srv.down) throw new TypeError('Failed to fetch');
    const body = init.body ? JSON.parse(init.body) : null;
    if (u.pathname === '/auth/v1/signup') {
      if (srv.users.has(body.email)) return reply(422, { error_code: 'user_already_exists', msg: 'User already registered' });
      const user = { id: `u${srv.users.size + 1}`, email: body.email, password: body.password };
      srv.users.set(body.email, user);
      return reply(200, login(user));
    }
    if (u.pathname === '/auth/v1/token') {
      const user = [...srv.users.values()].find((x) => (body.refresh_token ? x.refresh === body.refresh_token : x.email === body.email && x.password === body.password));
      return user ? reply(200, login(user)) : reply(400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
    }
    if (u.pathname === '/auth/v1/logout') return reply(204);
    const uid = srv.tokens.get((init.headers.Authorization || '').replace('Bearer ', ''));
    if (!uid) return reply(401, { message: 'JWT expired' });
    if (srv.reject && init.method !== 'GET') return reply(400, { code: '23514', message: 'violates check constraint' });
    const row = srv.rows.get(uid);
    const stamp = () => { srv.n += 1; return `2026-12-24T10:00:00.${String(srv.n).padStart(6, '0')}+00:00`; };
    if (init.method === 'GET') return reply(200, row ? [row] : []);
    if (init.method === 'DELETE') { srv.rows.delete(uid); return reply(204); }
    if (init.method === 'POST' && row) return reply(409, { code: '23505', message: 'duplicate key' });
    if (init.method === 'PATCH' && (!row || u.searchParams.get('updated_at') !== `eq.${row.updated_at}`)) return reply(200, []);
    const next = { ...(row || {}), ...body, updated_at: stamp() };
    srv.rows.set(uid, next);
    if (srv.dropAnswer) throw new TypeError('Failed to fetch');
    return reply(init.method === 'POST' ? 201 : 200, [{ updated_at: next.updated_at }]);
  };
  return srv;
}

function makeDevice(srv, { day = 1, hasSave = true, clock = { t: 1e6 }, trustLocal = true, store = null } = {}) {
  const map = store || new Map();
  const storage = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
  const dev = { map, clock, state: createInitialState(7, data), hasSave };
  dev.state.day = day;
  const now = () => clock.t;
  dev.sync = createCloudSync({
    getLocal: () => ({ state: dev.state, hasSave: dev.hasSave }), data, storage, config, now, trustLocal,
    api: createCloudApi({ config, storage, fetchImpl: srv.fetch, now, timeoutMs: 500 }),
  });
  dev.phase = () => dev.sync.get().phase;
  dev.play = async (cash) => { dev.state.day += 1; dev.state.cash = cash; dev.sync.touch(); clock.t += 100000; await dev.sync.onNewDay(); };
  return dev;
}
const cloudState = (srv, uid = 'u1') => importSaveCode(srv.rows.get(uid).save_code, data).state;
const writes = (srv) => srv.log.filter((l) => /game_saves/.test(l.path) && l.method !== 'GET').length;

test('cloud: first sign up uploads, a new day follows, wrong input never leaves the device', async () => {
  const srv = makeServer();
  const a = makeDevice(srv, { day: 3 });
  assert.equal((await a.sync.signUp('nope', '123456')).code, 'EMAIL');
  assert.equal((await a.sync.signUp('a@b.co', '123')).code, 'PASSWORD');
  assert.equal(srv.log.length, 0);
  await a.sync.signUp(' A@B.co ', 'secret1');
  assert.equal(a.phase(), 'synced');
  assert.equal(cloudState(srv).day, 3);
  await a.play(777);
  assert.equal(cloudState(srv).cash, 777);
  assert.equal([...a.map.values()].join().includes('secret1'), false);
  const b = makeDevice(srv);
  assert.equal((await b.sync.signIn('a@b.co', 'wrong-pass')).code, 'LOGIN');
  assert.equal(b.phase(), 'signed_out');
  assert.equal((await b.sync.signUp('a@b.co', 'secret1')).code, 'TAKEN');
});

test('cloud: a second device asks first, and an old device never overwrites newer progress', async () => {
  const srv = makeServer();
  const a = makeDevice(srv, { day: 5 });
  await a.sync.signUp('a@b.co', 'secret1');
  const b = makeDevice(srv, { hasSave: false });
  const before = writes(srv);
  await b.sync.signIn('a@b.co', 'secret1');
  assert.equal(b.phase(), 'conflict');
  assert.equal(b.sync.get().cloud.recommended, 'cloud');
  assert.equal(writes(srv), before);
  assert.equal(b.sync.takeCloud((s) => { b.state = s; b.hasSave = true; }), true);
  assert.equal(b.state.day, 5);
  await b.play(9000);
  assert.equal(cloudState(srv).cash, 9000);
  await a.play(1);
  assert.equal(a.phase(), 'conflict');
  assert.equal(cloudState(srv).cash, 9000);
  await a.play(2);
  assert.equal(cloudState(srv).cash, 9000);
  await a.sync.keepLocal();
  assert.equal(a.phase(), 'synced');
  assert.equal(cloudState(srv).cash, 2);
});

test('cloud: reset or import stops the sync until the player chooses', async () => {
  const srv = makeServer();
  const a = makeDevice(srv, { day: 40 });
  await a.sync.signUp('a@b.co', 'secret1');
  a.state = createInitialState(8, data);
  a.hasSave = false;
  await a.sync.forget();
  assert.equal(a.phase(), 'conflict');
  a.hasSave = true;
  await a.play(5);
  a.clock.t += 100000;
  await a.sync.onHide();
  assert.equal(cloudState(srv).day, 40);
});

test('cloud: a restart continues by itself, a lost or restored local save asks', async () => {
  const srv = makeServer();
  const a = makeDevice(srv, { day: 6 });
  await a.sync.signUp('a@b.co', 'secret1');
  const again = makeDevice(srv, { day: 7, store: a.map });
  await again.sync.start();
  assert.equal(again.phase(), 'synced');
  assert.equal(again.sync.get().dirty, true);
  for (const opts of [{ day: 1, hasSave: false }, { day: 6, trustLocal: false }, { day: 5 }]) {
    const lost = makeDevice(srv, { ...opts, store: new Map(a.map) });
    lost.state.cash = 3;
    await lost.sync.start();
    assert.equal(lost.phase(), 'conflict', JSON.stringify(opts));
  }
});

test('cloud: offline keeps the game going, a lost answer is not a conflict', async () => {
  const srv = makeServer();
  const a = makeDevice(srv, { day: 2 });
  await a.sync.signUp('a@b.co', 'secret1');
  srv.down = true;
  await a.play(10);
  assert.equal(a.phase(), 'synced');
  assert.equal(a.sync.get().dirty, true);
  assert.ok(a.sync.get().error);
  srv.down = false;
  srv.dropAnswer = true;
  await a.play(11);
  srv.dropAnswer = false;
  await a.play(12);
  await a.play(13);
  assert.equal(a.phase(), 'synced');
  assert.equal(cloudState(srv).cash, 13);
  assert.equal(a.sync.get().error, '');
});

test('cloud: expired login refreshes, a dead login asks again, sign out is this browser only', async () => {
  const srv = makeServer();
  const a = makeDevice(srv, { day: 2 });
  await a.sync.signUp('a@b.co', 'secret1');
  a.clock.t += 3600 * 1000;
  await a.play(50);
  assert.equal(cloudState(srv).cash, 50);
  srv.tokens.clear();
  await a.play(51);
  assert.equal(cloudState(srv).cash, 51);
  srv.down = true;
  a.clock.t += 3600 * 1000;
  await a.play(52);
  assert.equal(a.phase(), 'synced');
  srv.down = false;
  [...srv.users.values()][0].refresh = 'gone';
  await a.play(53);
  assert.equal(a.phase(), 'signed_out');
  assert.equal(a.map.has(AUTH_STORAGE_KEY), false);
  await a.sync.signIn('a@b.co', 'secret1');
  assert.equal(a.phase(), 'synced');
  await a.sync.signOut();
  assert.ok(srv.log.at(-1).path.includes('logout?scope=local'));
});

test('cloud: another account does not get this game by itself, delete stops the sync, refused saves say so', async () => {
  const srv = makeServer();
  const a = makeDevice(srv, { day: 2 });
  await a.sync.signUp('a@b.co', 'secret1');
  await a.sync.signOut();
  await a.sync.signUp('c@d.co', 'secret1');
  assert.equal(a.phase(), 'empty');
  await a.play(5);
  assert.equal(srv.rows.has('u2'), false);
  a.clock.t += 20000;
  await a.sync.syncNow();
  assert.equal(srv.rows.has('u2'), true);
  await a.sync.deleteCloud();
  await a.play(6);
  assert.equal(srv.rows.has('u2'), false);
  assert.equal(a.map.has(CLOUD_MARK_KEY), false);
  srv.reject = true;
  a.clock.t += 20000;
  assert.equal((await a.sync.syncNow()).code, 'REJECTED');
  assert.equal(a.sync.get().phase, 'empty');
});

test('cloud: a save from a newer game is neither opened nor replaced', async () => {
  const srv = makeServer();
  const a = makeDevice(srv, { day: 2 });
  await a.sync.signUp('a@b.co', 'secret1');
  srv.rows.set('u1', { ...srv.rows.get('u1'), app_version: '99.0.0', save_code: 'DMIWV1.e30', updated_at: 'x' });
  await a.play(5);
  assert.equal(a.phase(), 'conflict');
  assert.equal(a.sync.takeCloud(() => {}), false);
  assert.equal((await a.sync.keepLocal()).ok, false);
  assert.equal(srv.rows.get('u1').app_version, '99.0.0');
});
