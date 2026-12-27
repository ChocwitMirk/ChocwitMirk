// How each thing is held. Shared by the chapters. See `carry` in actors/walker.js for what the numbers mean.
const UP = -.62; // a slate is tipped back so the reader can see it
export const SLATE = { at: [.10, 1.17, .37], rot: [UP, Math.PI, 0], grips: { L: { p: [-.062, -.075, -.006], n: [0, 0, 1], d: [.62, .78, 0], curl: .12, thumb: .95 } } };
export const TRAY = { at: [0, 1.06, .44], grips: { L: { p: [.165, -.011, -.02], n: [0, 1, 0], d: [-.42, 0, .9], curl: -.03, thumb: .9 }, R: { p: [-.165, -.011, -.02], n: [0, 1, 0], d: [.42, 0, .9], curl: -.03, thumb: .9 } } };
export const MUG = { at: [0, 1.05, .34], grips: { R: { p: [-.040, .045, -.012], n: [1, 0, .12], d: [0, .10, 1], curl: .62, thumb: .5, elbow: .35 }, L: { p: [.040, .045, -.012], n: [-1, 0, .12], d: [0, .10, 1], curl: .62, thumb: .5, elbow: .35 } } };
export const TOOL = t => ({ at: [-.07, .80, .42], rot: () => [.95 + Math.sin(t() * 1.3) * .22, .55, -.42 + Math.sin(t() * 2.1) * .20], grips: { R: { p: [-.013, .012, 0], n: [1, 0, 0], d: [0, 0, 1], curl: 1.15, thumb: 1.0 } } });
