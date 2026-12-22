const fs = require('fs');
const html = fs.readFileSync(process.env.LL || '/home/user/chocwitmirk/games/looting-legends-playtest/index.html', 'utf8');
const a = html.indexOf('__M["app/sim/cave-volume.js"] = (() => {'), b = html.indexOf('// ===== app/sim/caves.js', a);
const __M = {}; eval(html.slice(a, b));
const map = JSON.parse(fs.readFileSync(process.env.MAP || '/home/user/chocwitmirk/games/looting-legends-playtest/assets/areas/Lootalulu.cmworld', 'utf8'));
const t = map.terrain, n = t.cells + 1, half = t.cells * t.cellSize / 2;
const buf = Buffer.from(t.heights.data, 'base64'); const Hs = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
function H(x, z) { const u = (x + half) / t.cellSize, v = (z + half) / t.cellSize; const i = Math.max(0, Math.min(n - 2, Math.floor(u))), j = Math.max(0, Math.min(n - 2, Math.floor(v))); const fx = u - i, fz = v - j;
  const h = (ii, jj) => Hs[jj * n + ii]; return h(i, j) * (1 - fx) * (1 - fz) + h(i + 1, j) * fx * (1 - fz) + h(i, j + 1) * (1 - fx) * fz + h(i + 1, j + 1) * fx * fz; }
const vol = (caves) => __M['app/sim/cave-volume.js'].makeCaveVolume(caves || map.settings.caves, H);
module.exports = { map, H, vol, __M };
