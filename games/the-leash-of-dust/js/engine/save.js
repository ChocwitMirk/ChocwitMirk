// Settings and progress. Reads and writes are guarded: private windows and previews may refuse storage.
const get = (k, d) => { try { return JSON.parse(localStorage.getItem('leash.' + k)) ?? d; } catch { return d; } }, set = (k, v) => { try { localStorage.setItem('leash.' + k, JSON.stringify(v)); } catch {} };
export const DEFAULT_KEYS = { fwd: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', use: 'KeyE', run: 'ShiftLeft', crouch: 'ControlLeft', connect: 'KeyQ', torch: 'KeyF', journal: 'Tab' };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const DEFAULTS = { sens: 1, vol: .8, voice: 1, fov: 70, text: 1, subs: true, words: true, motion: !calm, flash: !calm, grain: 1, distort: calm ? .5 : 1, nav: false, invert: false, toggleRun: false, rumble: true, quality: 'auto', keys: { ...DEFAULT_KEYS } };
export const opt = { ...DEFAULTS, ...get('settings', {}) }; opt.keys = { ...DEFAULT_KEYS, ...opt.keys };
export const saveOpt = () => set('settings', opt);
// save = { chapter, cp, flags, companion, journal, unlocked: { ch01: ['start', ...] } }
export const load = () => get('story', null), store = s => set('story', s), unlocked = () => get('unlocked', {});
export const unlock = (ch, cp) => { const u = unlocked(); (u[ch] ||= []).includes(cp) || u[ch].push(cp); set('unlocked', u); };
