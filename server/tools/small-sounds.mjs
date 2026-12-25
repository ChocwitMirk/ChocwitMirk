// Makes the smaller copies (.ogg, Opus) of the music and the long sounds that the game page loads first (L114).
//
//   node tools/small-sounds.mjs             the ones whose .mp3 or .wav is new or has changed
//   node tools/small-sounds.mjs --all       all of them
//
// Needs ffmpeg with libopus. The list is SMALL in the page (app/view/sfx.js). The .mp3 stays: a browser that can't play Opus loads that,
// and it is what the copy is made from. Changed a song? Run this, or the game goes on playing the old one (a test says so).
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { listModules } from '../shared/game-modules.mjs';

export const FOLDER = fileURLToPath(new URL('../../games/looting-legends-playtest/assets/sfx/', import.meta.url));
export const MADE_FROM = FOLDER + 'small.json';      // name -> what the .mp3 was when its copy was made

export const names = () => /const SMALL = '([^']+)'/.exec(listModules().find((m) => m.name === 'app/view/sfx.js').code)[1].split(' ');
export const original = (name) => FOLDER + name + (/^coins_/.test(name) ? '.wav' : '.mp3');
export const stamp = (name) => crypto.createHash('sha256').update(fs.readFileSync(original(name))).digest('hex').slice(0, 16);

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const was = fs.existsSync(MADE_FROM) ? JSON.parse(fs.readFileSync(MADE_FROM, 'utf8')) : {}, now = {}; let before = 0, after = 0;
  for (const name of names()) {
    const from = original(name), to = FOLDER + name + '.ogg'; now[name] = stamp(name);
    if (process.argv.includes('--all') || was[name] !== now[name] || !fs.existsSync(to)) {
      const one = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=channels', '-of', 'csv=p=0', from]).toString().trim() === '1';
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', from, '-map', '0:a', '-map_metadata', '-1', '-c:a', 'libopus', '-b:a', one ? '48k' : '96k', '-vbr', 'on', '-compression_level', '10', '-frame_duration', '20', to]);
    }
    const [a, b] = [from, to].map((f) => fs.statSync(f).size); before += a; after += b;
    console.log(`${name.padEnd(22)}${a.toLocaleString('en').padStart(12)}${b.toLocaleString('en').padStart(12)}`);
  }
  fs.writeFileSync(MADE_FROM, JSON.stringify(now, null, 1) + '\n');
  console.log(`${'all'.padEnd(22)}${before.toLocaleString('en').padStart(12)}${after.toLocaleString('en').padStart(12)}`);
}
