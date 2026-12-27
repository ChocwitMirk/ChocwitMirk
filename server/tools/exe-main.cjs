// What runs inside LootingLegendsServer.exe: Node plus this file. The server's code and the game sit in the "files" folder
// next to the exe, so updating them doesn't need a new exe.
const { createRequire } = require('node:module');
const path = require('node:path');

const home = path.dirname(process.execPath);

// A double-clicked window closes as soon as the program ends, so keep what matters on the screen.
const hold = () => new Promise((read) => {
  try {
    if (!process.stdin.isTTY) { read(); return; }
    console.log('\nPress Enter to close this window.');
    process.stdin.once('data', () => { process.stdin.pause(); read(); });
    process.stdin.ref?.(); process.stdin.resume();   // (admin.mjs let go of it)
  } catch { read(); /* nothing to read from, so no window to keep open */ }
});
function failed(e) {
  if (e) console.error(`The server couldn't start: ${e.message}\nIs the "files" folder still next to this program?`);
  process.exitCode = 1;
  hold().then(() => process.exit(1));
}

try {
  const { run } = createRequire(process.execPath)(path.join(home, 'files/server/src/main.mjs'));
  run({ home, hold }).then((server) => { if (!server) failed(); }, failed);
} catch (e) { failed(e); }
