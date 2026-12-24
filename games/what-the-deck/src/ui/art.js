/* What the Deck?! — original artwork, drawn as SVG strings: cards, power-up icons and the bot characters. */
(function (root) {
  'use strict';
  const W = root.WTD = root.WTD || {};
  const INK = '#22121f', CREAM = '#fff4df';
  const HEX = { red: '#ea4531', blue: '#2b7de1', green: '#2ba35a', yellow: '#f8c524' };
  const A = W.art = { HEX, INK, CREAM };

  const SHAPE = {
    diamond: 'M50 26 86 70 50 114 14 70Z',
    circle: 'M50 34a36 36 0 1 0 .1 0Z',
    triangle: 'M50 28 90 104H10Z',
    star: 'M50 27 61.8 53.8 90.9 56.7 69 76 75.3 104.6 50 89.6 24.7 104.6 31 76 9.1 56.7 38.2 53.8Z',
  };
  const shapeOf = c => W.COLORS.find(x => x.id === c).shape;
  A.shape = (color, cls) => `<svg class="shape ${cls || ''}" viewBox="4 20 92 100" aria-hidden="true"><path d="${SHAPE[shapeOf(color)]}" fill="${HEX[color]}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/></svg>`;

  const line = `fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"`;
  /* Glyphs are centered on 0,0 and about 44 wide. */
  const GLYPH = {
    skip: `<path ${line} d="M-21 8C-15-20 11-22 18 4M19-9 18 5 5 1"/><circle cy="13" r="6.5" fill="${INK}"/>`,
    reverse: `<path ${line} d="M-19-8H15M5-18 16-8 5 2M19 12H-15M-5 2-16 12-5 22"/>`,
    double: `<rect x="-20" y="-20" width="25" height="34" rx="5" fill="${CREAM}" stroke="${INK}" stroke-width="6"/><rect x="-4" y="-10" width="25" height="34" rx="5" fill="${CREAM}" stroke="${INK}" stroke-width="6"/><path ${line} stroke-width="5" d="M8.500 1V13M2.500 7H14.500"/>`,
  };
  const text = (x, y, size, s, fill) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" font-family="'Lilita One',Impact,sans-serif" fill="${fill || INK}">${s}</text>`;
  const penalty = (c, x) => '+' + W.CARDS[c.kind].draw * (x || 1);

  A.card = function (c, mult) {
    let g;
    if (W.CARDS[c.kind].wild) {
      const q = [['red', 27, 38], ['blue', 73, 38], ['yellow', 27, 102], ['green', 73, 102]];
      g = `<rect x="3" y="3" width="94" height="134" rx="13" fill="${INK}"/>` +
        q.map(([k, x, y]) => `<path transform="translate(${x} ${y}) scale(.42) translate(-50 -70)" d="${SHAPE[shapeOf(k)]}" fill="${HEX[k]}" stroke="${HEX[k]}" stroke-width="8" stroke-linejoin="round"/>`).join('') +
        `<rect x="9" y="52" width="82" height="36" rx="18" fill="${CREAM}"/>` + text(50, 80.500, c.kind === 'wild4' ? 32 : 28, c.kind === 'wild4' ? penalty(c, mult) : 'WILD');
    } else {
      const s = shapeOf(c.color), dy = s === 'triangle' ? 11 : s === 'star' ? 3 : 0, num = c.kind === 'number';
      const mid = num ? text(50, 87 + dy, s === 'triangle' || s === 'star' ? 46 : 52, c.value) + (c.value === 6 || c.value === 9 ? `<path d="M40 ${94 + dy}H60" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` : '')
        : c.kind === 'draw2' ? text(50, 83 + dy, 36, penalty(c, mult))
          : `<g transform="translate(50 ${70 + dy}) scale(${s === 'triangle' ? 0.8 : s === 'star' ? 0.85 : 1})">${GLYPH[c.kind]}</g>`;
      const corner = num ? text(16, 28, 25, c.value, CREAM) : c.kind === 'draw2' ? text(20, 26, 20, penalty(c, mult), CREAM) : `<g transform="translate(18 19) scale(.48)">${GLYPH[c.kind]}</g>`;
      g = `<rect x="3" y="3" width="94" height="134" rx="13" fill="${HEX[c.color]}"/><path d="M3 92Q50 116 97 84V124a13 13 0 0 1-13 13H16A13 13 0 0 1 3 124Z" fill="${INK}" opacity=".13"/>` +
        `<path d="${SHAPE[s]}" fill="${CREAM}" stroke="${CREAM}" stroke-width="7" stroke-linejoin="round"/>${mid}${corner}<g transform="rotate(180 50 70)">${corner}</g>`;
    }
    return `<svg class="card" viewBox="0 0 100 140" aria-hidden="true">${g}<rect x="3" y="3" width="94" height="134" rx="13" fill="none" stroke="${W.CARDS[c.kind].wild ? CREAM : INK}" stroke-width="5"/></svg>`;
  };
  A.back = () => `<svg class="card" viewBox="0 0 100 140" aria-hidden="true"><rect x="3" y="3" width="94" height="134" rx="13" fill="#ff7a59" stroke="${INK}" stroke-width="5"/><path d="M12 30 50 12 88 30V110L50 128 12 110Z" fill="#ffd9a8"/><path d="M29 52q0-18 21-18t21 17q0 11-11 16-7 3-7 12" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><circle cx="52" cy="98" r="7.500" fill="${INK}"/></svg>`;

  /* ---- power-up icons, 40 × 40 ---- */
  const I = (d, f, x) => `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round" ${x || ''}/>`;
  const L = (d, c, w) => `<path d="${d}" fill="none" stroke="${c || INK}" stroke-width="${w || 2.6}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const O = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${INK}" stroke-width="2.600"/>`;
  const ICON = {
    shield: I('M20 4 34 9V20Q33 31 20 37 7 31 6 20V9Z', '#5ab4e8') + L('M20 11V29M12 19H28', '#fff', 4),
    xray: I('M3 20Q20 3 37 20 20 37 3 20Z', '#fff') + O(20, 20, 7, '#5fd0a8') + `<circle cx="20" cy="20" r="2.600" fill="${INK}"/>`,
    paint: I('M8 15H30L27 36H11Z', '#cfd6dd') + I('M6 12H32V18Q30 25 27 18 24 30 20 18 16 22 14 18H6Z', '#ea4531') + L('M10 12Q19 -2 28 12'),
    trap: I('M4 26Q20 38 36 26L33 32Q20 40 7 32Z', '#9aa3ad') + I('M5 25 8 12 13 20 17 10 20 19 23 10 27 20 32 12 35 25Q20 34 5 25Z', '#dfe5ea'),
    recharge: I('M23 3 8 23H18L15 37 32 16H21Z', '#ffd23f'),
    magnet: I('M7 7V21A13 13 0 0 0 33 21V7H25V21A5 5 0 0 1 15 21V7Z', '#ea4531') + I('M7 7H15V13H7ZM25 7H33V13H25Z', '#fff'),
    bandage: I('M6 25 25 6Q30 3 34 7T34 16L16 34Q10 38 6 34T6 25Z', '#f3b98c') + I('M14 18 22 26 27 21 19 13Z', '#fff'),
    smoke: O(13, 24, 8, '#cbbfd2') + O(26, 25, 9, '#cbbfd2') + O(20, 15, 9, '#e6dcea') + `<path d="M8 26H32V32H12Z" fill="#cbbfd2"/>` + L('M11 32H28'),
    mirror: L('M20 28V38M13 38H27', INK, 4) + `<ellipse cx="20" cy="16" rx="12" ry="14" fill="#bfe9f5" stroke="${INK}" stroke-width="3"/>` + L('M14 19 21 9M19 22 26 12', '#fff', 3),
    timebomb: O(18, 24, 13, '#3a2a40') + I('M22 9 28 14 32 9 27 5Z', '#8a7b90') + L('M30 7Q34 1 37 7', '#c98d4a', 3) + `<circle cx="37" cy="9" r="3" fill="#ffd23f"/>` + L('M18 17V24H23', '#fff', 3),
    freeze: L('M20 3V37M5 11.500 35 28.500M35 11.500 5 28.500', INK, 7) + L('M20 3V37M5 11.500 35 28.500M35 11.500 5 28.500', '#8fdcff', 3.4) + O(20, 20, 5, '#fff'),
    mind: I('M8 20Q5 6 20 5T33 18Q36 27 28 28V35H15V29Q9 28 8 20Z', '#f7a6c4') + L('M21 12a5 5 0 1 0 5 6 8 8 0 0 0-8-9'),
    gamble: I('M5 14 20 6 35 14V28L20 36 5 28Z', '#fff') + L('M5 14 20 22 35 14M20 22V36') + `<g fill="${INK}"><circle cx="20" cy="14" r="2.400"/><circle cx="10" cy="22" r="2"/><circle cx="15" cy="29" r="2"/><circle cx="27" cy="25" r="2"/></g>`,
    sweep: L('M31 4 20 20', '#a8692f', 5) + I('M13 17 25 25 20 36 4 30Z', '#ffd23f') + L('M10 28 14 31M15 24 19 30'),
    pickpocket: I('M10 18V9A3 3 0 0 1 16 9V7A3 3 0 0 1 22 7V9A3 3 0 0 1 28 10V22L32 19Q37 20 33 25L27 34Q14 40 10 28Z', '#f3b98c') + L('M16 9V18M22 9V18'),
    silence: O(20, 20, 16, '#ffd23f') + `<circle cx="14" cy="15" r="2.400" fill="${INK}"/><circle cx="26" cy="15" r="2.400" fill="${INK}"/>` + L('M12 26H28M14 23V29M20 23V29M26 23V29'),
    blackhole: `<ellipse cx="20" cy="20" rx="18" ry="9" transform="rotate(-24 20 20)" fill="#ff7a59" stroke="${INK}" stroke-width="2.600"/>` + O(20, 20, 8.5, INK) + L('M6 29Q21 32 33 13', '#ffd9a8', 2.4),
    identity: I('M4 10Q13 14 22 10V20Q21 30 13 31 5 30 4 20Z', '#fff') + I('M18 15Q27 19 36 15V25Q35 35 27 36 19 35 18 25Z', '#f7a6c4') + L('M23 24H25M30 24H32M24 31Q27 28 31 31M9 19H11'),
    apocalypse: I('M20 2Q24 12 32 15 38 28 29 36H11Q2 28 9 18 13 22 14 18 14 8 20 2Z', '#ea4531') + I('M20 19Q27 26 24 35H16Q12 28 20 19Z', '#ffd23f'),
    resurrection: L('M20 20V37M13 27H27', INK, 9) + L('M20 20V37M13 27H27', '#ffd23f', 4) + `<ellipse cx="20" cy="12" rx="7" ry="9" fill="none" stroke="${INK}" stroke-width="8"/><ellipse cx="20" cy="12" rx="7" ry="9" fill="none" stroke="#ffd23f" stroke-width="4"/>`,
    timemachine: I('M9 4H31V9L23 20 31 31V36H9V31L17 20 9 9Z', '#bfe9f5') + I('M13 31 20 24 27 31V34H13Z', '#f8c524') + L('M7 4H33M7 36H33', INK, 4),
    clone: O(14, 14, 8, '#5fd0a8') + I('M3 36Q4 23 14 23T25 36Z', '#5fd0a8') + O(26, 14, 8, '#a4ecd1') + I('M15 36Q16 23 26 23T37 36Z', '#a4ecd1'),
    dragon: I('M3 15 13 6 16 11Q28 9 30 18L22 20 30 25Q24 33 11 30 4 25 3 15Z', '#2ba35a') + `<circle cx="14" cy="17" r="2.400" fill="${INK}"/>` + I('M28 22Q34 17 38 22 34 24 38 29 31 31 27 26Z', '#ff7a59'),
  };
  /* Line icons for the round buttons. */
  const UI = { expand: 'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15', shrink: 'M9 4V9H4M20 9H15V4M15 20V15H20M4 15H9V20', book: 'M4 5Q8 3 12 6 16 3 20 5V19Q16 17 12 20 8 17 4 19ZM12 6V20', gear: 'M12 3V6M12 18V21M3 12H6M18 12H21M5.600 5.600 7.800 7.800M16.200 16.200 18.400 18.400M18.400 5.600 16.200 7.800M7.800 16.200 5.600 18.400M17 12A5 5 0 1 1 7 12 5 5 0 1 1 17 12Z', pause: 'M8 5V19M16 5V19', log: 'M8 6H20M8 12H20M8 18H20M4 6H4.100M4 12H4.100M4 18H4.100', mask: 'M4 9Q12 3 20 9 21 20 12 21 3 20 4 9ZM8.500 11.500H9M15 11.500H15.500M8.500 15.500Q12 18.500 15.500 15.500M4 9 2 4M20 9 22 4' };
  A.ui = id => `<svg class="ui" viewBox="0 0 24 24" aria-hidden="true"><path d="${UI[id]}" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  A.item = id => `<svg class="icon" viewBox="0 0 40 40" aria-hidden="true">${ICON[id]}</svg>`;
  A.box = () => `<svg class="icon" viewBox="0 0 40 40" aria-hidden="true">${I('M5 14H35V36H5Z', '#ff7a59') + I('M3 8H37V16H3Z', '#ffa285') + I('M17 8H23V36H17Z', '#ffd9a8') + L('M20 8Q10-3 8 4T20 8 32 4 20 8')}</svg>`;
  A.bomb = n => `<svg class="bombicon" viewBox="0 0 44 48" aria-hidden="true"><path d="M27 12Q32 2 39 8" fill="none" stroke="#c98d4a" stroke-width="4" stroke-linecap="round"/><path class="spark" d="M40 1 42 6 44 9 40 11 37 14 36 9 34 5 38 5Z" fill="#ffd23f"/><circle cx="20" cy="29" r="17" fill="#33213a" stroke="${CREAM}" stroke-width="3"/><path d="M9 23Q12 16 19 16" stroke="#8d7497" stroke-width="3" fill="none" stroke-linecap="round"/>${text(20, 37, 22, n, '#fff')}</svg>`;

  /* ---- characters: seven original table-mates, drawn from parts ---- */
  const HEADS = [
    { c: '#9fb95b', d: '#7f9a41', head: 'M18 54Q16 22 50 22T82 54Q82 88 50 88T18 54Z', back: 'M22 46 0 32 8 62 24 62ZM78 46 100 32 92 62 76 62Z', front: '<path d="M36 74 39 65 43 73M57 73 61 65 64 74" fill="#fff4df" stroke="#22121f" stroke-width="3" stroke-linejoin="round"/>' },
    { c: '#f0dcc0', d: '#d8bd98', head: 'M28 50H72V72Q70 90 50 90T28 72Z', back: '', cap: '<path d="M8 50Q10 8 50 8T92 50Q50 60 8 50Z" fill="#b14d7c" stroke="#22121f" stroke-width="4"/><circle cx="32" cy="30" r="7" fill="#ffd9e8"/><circle cx="60" cy="22" r="6" fill="#ffd9e8"/><circle cx="74" cy="38" r="5" fill="#ffd9e8"/>', y: 12 },
    { c: '#58b59a', d: '#3d9179', head: 'M28 46Q28 10 50 10T72 46V68Q72 92 50 92T28 68Z', back: '', front: '<g fill="#3d9179"><circle cx="36" cy="28" r="3"/><circle cx="62" cy="24" r="3.500"/><circle cx="65" cy="78" r="3"/><circle cx="36" cy="80" r="2.500"/></g>' },
    { c: '#b9a3e3', d: '#9480c4', head: 'M20 56Q20 28 50 28T80 56Q80 90 50 90T20 56Z', back: '', cap: '<path d="M30 31V6H70V31Z" fill="#33213a" stroke="#22121f" stroke-width="4" stroke-linejoin="round"/><path d="M30 24H70V31H30Z" fill="#ff7a59"/><path d="M18 32H82" stroke="#22121f" stroke-width="8" stroke-linecap="round"/>', monocle: 1, y: 6 },
    { c: '#f08a6b', d: '#d26a4c', head: 'M14 50Q18 24 50 26T86 50Q88 86 50 88T14 50Z', back: 'M22 34Q8 22 14 6 28 12 36 28ZM78 34Q92 22 86 6 72 12 64 28Z', big: 1 },
    { c: '#8ecbe6', d: '#69a9c7', head: 'M50 14Q86 40 80 66 74 90 50 90T20 66Q14 40 50 14Z', back: '', front: '<path d="M30 48Q34 36 44 30" stroke="#e4f7ff" stroke-width="5" fill="none" stroke-linecap="round"/>', y: 8 },
    { c: '#f5cf7a', d: '#d9ac4c', head: 'M50 20a35 35 0 1 0 .1 0Z', back: '', cap: '<path d="M50 20V6" stroke="#22121f" stroke-width="4"/><circle cx="50" cy="6" r="6" fill="#ea4531" stroke="#22121f" stroke-width="3"/>', one: 1 },
  ];
  A.face = function (i, mood) {
    const h = HEADS[(i + HEADS.length) % HEADS.length], soot = mood === 'soot', y = 50 + (h.y || 0);
    const c = soot ? '#4a3d4c' : mood === 'cold' ? '#a9dcf0' : h.c, d = soot ? '#33283a' : mood === 'cold' ? '#7dbdd6' : h.d;
    const xs = h.one ? [50] : [37, 63], r = h.one ? 14 : 9;
    const eyes = xs.map(x => {
      if (mood === 'sleep') return `<path d="M${x - 8} ${y}Q${x} ${y + 7} ${x + 8} ${y}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
      if (mood === 'happy') return `<path d="M${x - 8} ${y + 3}Q${x} ${y - 9} ${x + 8} ${y + 3}" fill="none" stroke="${INK}" stroke-width="4.500" stroke-linecap="round"/>`;
      const big = mood === 'worry' || mood === 'shock' || soot ? r + 2 : r, p = mood === 'worry' || mood === 'shock' || soot ? 3 : 4.5;
      return `<circle cx="${x}" cy="${y}" r="${big}" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="${y + 1}" r="${p}" fill="${INK}"/>`;
    }).join('') + (mood === 'angry' ? `<path d="M26 ${y - 15} 44 ${y - 8}M74 ${y - 15} 56 ${y - 8}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` : '') +
      (h.monocle && mood !== 'happy' && mood !== 'sleep' ? `<circle cx="63" cy="${y}" r="13" fill="none" stroke="#c98d4a" stroke-width="3"/>` : '');
    const m = y + 21;
    const mouth = { happy: `<path d="M34 ${m - 4}Q50 ${m + 16} 66 ${m - 4}Z" fill="#7a1f33" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/>`, shock: `<ellipse cx="50" cy="${m + 2}" rx="7" ry="9" fill="#7a1f33" stroke="${INK}" stroke-width="3"/>`,
      worry: `<path d="M35 ${m + 3}Q40 ${m - 4} 45 ${m + 2}T55 ${m + 2} 65 ${m + 1}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`, sleep: `<ellipse cx="50" cy="${m + 1}" rx="5" ry="4" fill="#7a1f33" stroke="${INK}" stroke-width="3"/>`,
      angry: `<path d="M38 ${m + 5}Q50 ${m - 5} 62 ${m + 5}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` }[mood === 'soot' ? 'worry' : mood === 'cold' ? 'worry' : mood] ||
      `<path d="M39 ${m}Q50 ${m + 8} 61 ${m}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
    const st = `stroke="${INK}" stroke-width="4" stroke-linejoin="round"`;
    return `<svg class="face" viewBox="-2 -2 104 98" aria-hidden="true">${h.back ? `<path d="${h.back}" fill="${d}" ${st}/>` : ''}<path d="${h.head}" fill="${c}" ${st}/>${soot ? '' : h.front || ''}${eyes}${mouth}${h.cap || ''}` +
      (soot ? `<path d="M24 24Q18 12 26 4M50 16Q44 6 51-1M74 24Q70 12 78 5" stroke="#9c8fa2" stroke-width="4" fill="none" stroke-linecap="round"/>` : '') +
      (mood === 'sleep' ? text(88, 22, 24, 'z', CREAM) + text(76, 34, 16, 'z', CREAM) : '') + '</svg>';
  };
})(globalThis);
