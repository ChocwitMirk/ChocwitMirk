// Plays on a running server the way two players would, to check a build works as a whole:
//   node tools/smoke.mjs http://localhost:7171
// It makes two accounts with random names and leaves them there, so use it on a test server.
import assert from 'node:assert/strict';
import WebSocket from 'ws';

const base = (process.argv[2] ?? 'http://localhost:7171').replace(/\/$/, '');
const done = (what) => console.log(`ok  ${what}`);
const letters = Array.from({ length: 8 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join('');

async function api(method, path, body, token) {
  const r = await fetch(base + path, {
    method, body: body && JSON.stringify(body), headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: AbortSignal.timeout(10000),
  });
  const json = await r.json();
  assert.ok(r.ok, `${method} ${path}: ${r.status} ${JSON.stringify(json)}`);
  return json;
}

async function play(token, characterId) {
  const ws = new WebSocket(`${base.replace(/^http/, 'ws')}/ws`);
  const inbox = [], waits = new Set();
  ws.on('message', (d) => { inbox.push(JSON.parse(d)); for (const w of waits) w(); });
  await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); });
  const p = {
    ws, say: (m) => ws.send(JSON.stringify(m)),
    /** the next message that fits, waiting up to 5 seconds */
    until: (what, fits) => new Promise((res, rej) => {
      const look = () => { const i = inbox.findIndex(fits); if (i >= 0) { finish(); res(inbox.splice(i, 1)[0]); } };
      const timer = setTimeout(() => { finish(); rej(new Error(`Never got: ${what}. Got: ${JSON.stringify(inbox).slice(0, 500)}`)); }, 5000);
      const finish = () => { clearTimeout(timer); waits.delete(look); };
      waits.add(look); look();
    }),
  };
  p.say({ t: 'enter', token, characterId, protocol: 1, gameVersion: 'smoke' });
  p.welcome = await p.until('welcome', (m) => m.t === 'welcome' || m.t === 'refuse');
  assert.equal(p.welcome.t, 'welcome', JSON.stringify(p.welcome));
  return p;
}

const info = await api('GET', '/api/info');
done(`${info.name}, server version ${info.version}`);
assert.match(await (await fetch(base)).text(), /name="ll-server"/);
done('game page');

const people = [];
for (const n of ['a', 'b']) {
  const account = `t_${letters}${n}`, password = `pw-${letters}-${n}`;
  await api('POST', '/api/register', { account, password });
  const { token } = await api('POST', '/api/login', { account, password });
  const { character } = await api('POST', '/api/characters', { name: `T${letters}${n}`, vocation: 'knight', look: {} }, token);
  people.push({ token, character });
}
done('accounts and characters');

const [a, b] = [await play(people[0].token, people[0].character.id), await play(people[1].token, people[1].character.id)];
const idA = people[0].character.id, idB = people[1].character.id;
await a.until('b joining', (m) => m.t === 'join' && m.id === idB);
done(`both in ${a.welcome.area}, and they see each other`);

b.say({ t: 'chat', ch: 'say', text: 'hello' });
await a.until("b's chat", (m) => m.t === 'chat' && m.text === 'hello');
done('chat');

// try a small step each way until one isn't into a wall
const p = a.welcome.pos;
let seq = 0, moved = null;
for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
  await new Promise((r) => setTimeout(r, 300));
  const to = { x: Math.round((p.x + dx * 0.4) * 100) / 100, z: Math.round((p.z + dz * 0.4) * 100) / 100 };
  a.say({ t: 'move', seq: ++seq, ...to, y: p.y, yaw: 0, vx: 0, vz: 0, anim: 'walk', area: a.welcome.area });
  moved = await b.until('a moving', (m) => m.t === 'st' && m.p.some((r) => r[0] === idA && Math.abs(r[1] - to.x) < 0.01 && Math.abs(r[3] - to.z) < 0.01)).catch(() => null);
  if (moved) break;
}
assert.ok(moved, "b never saw a's step");
done('movement');
a.say({ t: 'move', seq: ++seq, x: p.x + 60, y: p.y, z: p.z, yaw: 0, vx: 0, vz: 0, anim: 'walk', area: a.welcome.area });
await a.until('being put back', (m) => m.t === 'fix' && m.seq === seq);
done('teleporting is refused');

b.say({ t: 'bye' });
await a.until('b leaving', (m) => m.t === 'leave' && m.id === idB);
a.ws.close();
done('leaving');
const { characters } = await api('GET', '/api/characters', null, people[1].token);
assert.equal(characters[0].id, idB);
console.log('Everything works.');
process.exit(0);
