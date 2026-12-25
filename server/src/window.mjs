// The server's own window on Windows. A click in it marks text, and while text is marked Windows stops the program at its next line of
// output (the title begins with "Select"). CM's server once stood still for six hours like that. So marking by a click ("QuickEdit") is
// turned off for this window while the server runs. Typing commands stays as it is.
const INPUT = 0xfffffff6;                         // STD_INPUT_HANDLE, which is -10
const QUICK_EDIT = 0x40, EXTENDED = 0x80;         // from consoleapi.h. Without EXTENDED Windows doesn't listen to QUICK_EDIT

/** What Windows offers for its windows, or null: another system, or a Node.js without node:ffi (before 26.1) */
function windows() {
  if (process.platform !== 'win32') return null;
  return process.getBuiltinModule('node:ffi')?.dlopen('kernel32.dll', {
    GetStdHandle: { arguments: ['uint32'], return: 'pointer' },
    GetConsoleMode: { arguments: ['pointer', 'buffer'], return: 'int32' },
    SetConsoleMode: { arguments: ['pointer', 'uint32'], return: 'int32' },
  }).functions ?? null;
}

/** Returns true when a click can't stop the server any more, false when it still can, and null when there's no such window. */
export function keepRunning(k = undefined) {
  try {
    k = k === undefined ? windows() : k;
    if (!k) return process.platform === 'win32' && process.stdin.isTTY ? false : null;
    const input = k.GetStdHandle(INPUT), mode = Buffer.alloc(4);
    if (!k.GetConsoleMode(input, mode)) return null;      // a service, or input from a file
    const was = mode.readUInt32LE(0);
    if (!k.SetConsoleMode(input, ((was & ~QUICK_EDIT) | EXTENDED) >>> 0)) return false;
    process.once('exit', () => { k.SetConsoleMode(input, (was | EXTENDED) >>> 0); });      // whoever started it from a command prompt gets that back as it was
    return true;
  } catch { return false; }
}
