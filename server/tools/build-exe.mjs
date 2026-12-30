// Builds the folder a host runs: LootingLegendsServer(.exe), the server's code and the game.
//   npm run build               Windows
//   npm run build -- linux      Linux
//   npm run build -- windows --no-models   leaves out the models and sounds (about 450 MB)
// It downloads the official Node.js program for that system, checks it against nodejs.org's checksums, and uses Node's own
// single-executable feature (--build-sea). Nothing is installed. The result is in dist/.
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const NODE = 'v26.15.1'; // the Node.js inside the exe; the same version has to do the building
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GAME = path.resolve(ROOT, '../games/looting-legends-playtest');
const DIST = path.join(ROOT, 'dist'), CACHE = path.join(DIST, 'cache');
const TARGETS = {
  windows: { exe: 'LootingLegendsServer.exe', file: 'win-x64/node.exe' },
  linux: { exe: 'LootingLegendsServer', file: `node-${NODE}-linux-x64.tar.xz`, inside: `node-${NODE}-linux-x64/bin/node` },
};

const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith('--')) ?? 'windows';
if (!TARGETS[target]) { console.error(`Unknown system "${target}": use windows or linux`); process.exit(1); }

let sums = null;
/** Download one Node.js program into dist/cache (once), and return its path. */
async function getNode(name) {
  const t = TARGETS[name];
  const saved = path.join(CACHE, `${NODE}-${path.basename(t.file)}`);
  const get = async (file) => {
    const r = await fetch(`https://nodejs.org/dist/${NODE}/${file}`);
    if (!r.ok) throw new Error(`Downloading ${file} failed: ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
  };
  sums ??= (await get('SHASUMS256.txt')).toString('utf8');
  const want = sums.split('\n').map((l) => l.trim().split(/\s+/)).find(([, file]) => file === t.file)?.[0];
  const sha = (data) => crypto.createHash('sha256').update(data).digest('hex');
  if (!fs.existsSync(saved) || sha(fs.readFileSync(saved)) !== want) {
    console.log(`Downloading ${t.file}...`);
    const data = await get(t.file);
    if (!want || sha(data) !== want) throw new Error(`${t.file} doesn't match nodejs.org's checksum`);
    fs.writeFileSync(saved, data, { mode: 0o755 });
  }
  if (!t.inside) return saved;
  const out = path.join(CACHE, t.inside);
  if (!fs.existsSync(out)) execFileSync('tar', ['-xf', saved, '-C', CACHE, t.inside]);
  return out;
}

fs.mkdirSync(CACHE, { recursive: true });
if (!['ws', 'three'].every((p) => fs.existsSync(path.join(ROOT, 'node_modules', p)))) throw new Error('Run "npm install" first');
const builder = await getNode(process.platform === 'win32' ? 'windows' : 'linux');
const base = await getNode(target);

const out = path.join(DIST, target, 'LootingLegendsServer');
fs.rmSync(path.join(DIST, target), { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'files/server'), { recursive: true });
const exe = path.join(out, TARGETS[target].exe);
const settings = path.join(CACHE, 'sea.json');
fs.writeFileSync(settings, JSON.stringify({
  main: path.join(ROOT, 'tools/exe-main.cjs'), executable: base, output: exe,
  disableExperimentalSEAWarning: true, useSnapshot: false, useCodeCache: false,
  execArgv: ['--disable-warning=ExperimentalWarning'], execArgvExtension: 'none',
}));
execFileSync(builder, ['--build-sea', settings], { stdio: 'inherit' });
fs.chmodSync(exe, 0o755);

const three = ['package.json', 'LICENSE', 'build/three.module.js', 'examples/jsm/loaders/GLTFLoader.js', 'examples/jsm/utils/BufferGeometryUtils.js'];
for (const f of ['src', 'shared', 'package.json', 'server.example.ini', 'node_modules/ws', ...three.map((f) => 'node_modules/three/' + f)]) {
  fs.cpSync(path.join(ROOT, f), path.join(out, 'files/server', f), { recursive: true });
}
const assets = path.join(GAME, 'assets'), maps = path.join(assets, 'areas'); // the server itself reads the maps
fs.cpSync(GAME, path.join(out, 'files/games/looting-legends-playtest'), {
  recursive: true, filter: (f) => !args.includes('--no-models') || path.dirname(f) !== assets || f === maps,
});
// Windows Notepad reads the guides best as .txt
for (const f of ['HOSTING', 'UPDATE-DAY']) fs.copyFileSync(path.join(ROOT, `${f}.md`), path.join(out, `${f}.txt`));
console.log(`Built ${path.relative(process.cwd(), exe)}`);
