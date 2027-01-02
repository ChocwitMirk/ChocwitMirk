// node build.mjs [win32|linux|darwin] [x64|arm64]: the app with the game in it, into out/ (or LL_OUT). Nothing of it belongs in the repository
import { packager } from '@electron/packager'; import { FuseV1Options as F, FuseVersion, flipFuses } from '@electron/fuses'; import fs from 'node:fs'; import path from 'node:path';
const here = import.meta.dirname, [platform = 'win32', arch = 'x64'] = process.argv.slice(2), game = path.resolve(here, '../../games/looting-legends-playtest');
const version = /<title>[^<]*v(\d+\.\d+\.\d+)/.exec(fs.readFileSync(path.join(game, 'index.html'), 'utf8').slice(0, 4000))[1];
const [dir] = await packager({ dir: here, name: 'Looting Legends', executableName: 'Looting Legends', platform, arch, appVersion: version, buildVersion: version, out: path.resolve(process.env.LL_OUT || path.join(here, 'out')), overwrite: true, prune: true, asar: true,
  ignore: [/^\/out/, /^\/test/, /^\/build\.mjs$/, /^\/README/, /^\/\.git/], win32metadata: { CompanyName: 'Chocwit Mirk Studios', FileDescription: 'Looting Legends' } });
const res = platform === 'darwin' ? path.join(dir, 'Looting Legends.app/Contents/Resources') : path.join(dir, 'resources');
// the music lies there twice, for browsers that can't play the smaller .ogg (L114). This one can
const sfx = path.join(game, 'assets/sfx'), twin = (f) => path.dirname(f) === sfx && /\.(mp3|wav)$/.test(f) && fs.existsSync(f.replace(/\.\w+$/, '.ogg'));
fs.cpSync(game, path.join(res, 'game'), { recursive: true, filter: (f) => !twin(f) });
// the program can't be used as Node, or be told to run something else
await flipFuses(path.join(dir, { win32: 'Looting Legends.exe', darwin: 'Looting Legends.app', linux: 'Looting Legends' }[platform]), { version: FuseVersion.V1, resetAdHocDarwinSignature: platform === 'darwin',
  [F.RunAsNode]: false, [F.EnableNodeOptionsEnvironmentVariable]: false, [F.EnableNodeCliInspectArguments]: false, [F.OnlyLoadAppFromAsar]: true, [F.EnableCookieEncryption]: true });
let size = 0; for (const f of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) if (f.isFile()) size += fs.statSync(path.join(f.parentPath, f.name)).size;
console.log(`${dir}: v${version}, ${Math.round(size / 1e6)} MB on the disk`);
