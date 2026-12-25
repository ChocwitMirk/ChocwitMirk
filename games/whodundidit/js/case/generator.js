// Random mysteries. The hidden answer is chosen first, then a timeline, then the evidence.
// Nothing is returned until the solver, which never sees the answer, reaches it on its own
// and still reaches it when any single clue is missing.
import { CASE_ROOMS, NPC_SPOTS, ROOMS, SPOTS } from '../layout.js';
import { validateCase } from './solver.js';

export function rng(seed) {
  let a = 2166136261;
  for (const ch of String(seed)) a = Math.imul(a ^ ch.charCodeAt(0), 16777619);
  const next = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  next.pick = l => l[Math.floor(next() * l.length)];
  next.shuffle = l => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  return next;
}

export const CAST = [
  { id: 'vale', name: 'Victor Vale', role: 'Solicitor', look: { hat: 'none', hair: 'slick', hairColor: 0x2a2220, skin: 0xe2b48c, extra: 'glasses' } },
  { id: 'lady', name: 'Lady Blackthorn', role: 'Widow', look: { hat: 'cloche', hair: 'bob', hairColor: 0x4a2f28, skin: 0xf0cfae, extra: 'pearls', skirt: true } },
  { id: 'finch', name: 'Mr. Finch', role: 'Butler', look: { hat: 'none', hair: 'side', hairColor: 0x9a9a98, skin: 0xe6c19a, extra: 'moustache' } },
  { id: 'crumb', name: 'Mrs. Crumb', role: 'Cook', look: { hat: 'chef', hair: 'bun', hairColor: 0x7a4a2c, skin: 0xc68e66, extra: 'apron' } },
  { id: 'thorne', name: 'Dr. Thorne', role: 'Physician', look: { hat: 'bowler', hair: 'side', hairColor: 0x241c1a, skin: 0xa06a48, extra: 'glasses' } },
  { id: 'marsh', name: 'Ivy Marsh', role: 'Gardener', look: { hat: 'straw', hair: 'bob', hairColor: 0xa8542c, skin: 0xf2d2b4 } },
  { id: 'rook', name: 'Captain Rook', role: 'Retired sailor', look: { hat: 'captain', hair: 'side', hairColor: 0xd9d5cc, skin: 0xd59f78, extra: 'beard' } },
  { id: 'wren', name: 'Opal Wren', role: 'Singer', look: { hat: 'none', hair: 'puff', hairColor: 0x1f1716, skin: 0x96603f, extra: 'pearls', skirt: true } },
];
export const COATS = { green: [0x3f6b4a, 0x55805a], burgundy: [0x7d2f3c, 0x94414b], navy: [0x2f4468, 0x415a82] };
const WEAPONS = [
  { id: 'bookend', name: 'Brass bookend', cls: 'blunt', prop: 'bookend' }, { id: 'candlestick', name: 'Silver candlestick', cls: 'blunt', prop: 'candlestick' },
  { id: 'knife', name: 'Kitchen knife', cls: 'blade', prop: 'knife' }, { id: 'opener', name: 'Letter opener', cls: 'blade', prop: 'knife' },
  { id: 'cord', name: 'Curtain cord', cls: 'cord', prop: 'cord' }, { id: 'wire', name: 'Piano wire', cls: 'cord', prop: 'cord' },
];
const WOUND = { blunt: 'a single heavy blow', blade: 'one narrow blade', cord: 'something thin pulled tight' };
const MOTIVES = [
  { id: 'inheritance', name: 'Family inheritance', near: 'jealousy', hint: 'It concerns family: either the will, or an affair of the heart.' },
  { id: 'jealousy', name: 'Jealousy', near: 'inheritance', hint: 'It concerns family: either an affair of the heart, or the will.' },
  { id: 'embezzlement', name: 'Conceal embezzlement', near: 'debts', hint: 'It is all about money: stolen funds, or gambling losses.' },
  { id: 'debts', name: 'Gambling debts', near: 'embezzlement', hint: 'It is all about money: gambling losses, or stolen funds.' },
  { id: 'blackmail', name: 'Escape blackmail', near: 'revenge', hint: 'It is about the past: a secret held over someone, or an old wrong repaid.' },
  { id: 'revenge', name: 'Revenge', near: 'blackmail', hint: 'It is about the past: an old wrong repaid, or a secret held over someone.' },
];
const PROOF = {
  inheritance: ['Altered will', 'A new will, signed this morning, cuts someone out completely. The murderer stood to lose a fortune by breakfast.'],
  jealousy: ['Bundle of love letters', 'Tied in ribbon, addressed to Lord Blackthorn, and torn in fury. This was about a broken heart.'],
  embezzlement: ['Doctored ledger', 'Two sets of figures for the same accounts. Somebody has been stealing for years, and he had found out.'],
  debts: ['Stack of IOUs', 'Card-table debts, all owed to Lord Blackthorn, all due tonight. Somebody could not pay.'],
  blackmail: ['Threatening note', '“Pay again by Friday or everyone learns the truth.” It is in Lord Blackthorn’s own handwriting.'],
  revenge: ['Old newspaper cutting', 'A ruined family, a court case, and Lord Blackthorn’s smiling photograph. “NEVER FORGET” is written across it.'],
};
const TRACE = { 'Library': 'old book dust and green carpet wool', 'Billiard Room': 'blue cue chalk', 'Study': 'cold hearth ash', 'Drawing Room': 'spilled tea leaves', 'Conservatory': 'fresh potting soil', 'Kitchen': 'white baking flour', 'Dining Room': 'drips of candle wax', 'Ballroom': 'beeswax floor polish' };
const PRESENT = {
  'Library': ['Lending register', n => `${n} signed out a book, and the date stamp reads 11:45.`], 'Billiard Room': ['Score slate', n => `A timed practice game, scored in ${n}’s handwriting. The last shot is marked 11:45.`],
  'Study': ['Telephone log', n => `The operator’s slip shows ${n} on the study telephone from 11:40 to 11:50.`], 'Drawing Room': ['Chess problem', n => `A solved puzzle, initialled by ${n}. The chess clock was stopped at 11:45.`],
  'Conservatory': ['Orchid diary', n => `“11:45, the night orchid opened.” ${n} drew it, and it only blooms for a few minutes.`], 'Kitchen': ['Delivery receipt', n => `The fish arrived at 11:45. ${n} signed for it, and so did the driver.`],
  'Dining Room': ['Silver inventory', n => `${n} was counting spoons. The time clock punched the card at 11:45.`], 'Ballroom': ['Recording disc', n => `${n} singing very badly into the recording machine. The label is stamped 11:45.`],
};
const SECRET = [
  ['I was helping myself to his good brandy. There. Now you know.', 'raiding the brandy'], ['I was practising a marriage proposal. To nobody in particular.', 'rehearsing a proposal'],
  ['I was feeding a stray cat. He hated cats. I did not want it thrown out.', 'hiding a cat'], ['I was reading his horoscope magazine. I have a reputation, you know.', 'reading horoscopes'],
];
const ABOUT = {
  vale: 'I have kept this family’s papers for eleven years.', lady: 'We were married nineteen years. Some were lovely.', finch: 'Thirty years in service, and never a broken plate.', crumb: 'I came for one summer. The pantry is excellent.',
  thorne: 'I treated his cough. I could do nothing about his temper.', marsh: 'I grow things. It is quieter than people.', rook: 'Forty years at sea and I never saw a night like this.', wren: 'He hired me to sing. He did not even clap.',
};
const SMALLTALK = ['Everyone here smiled at him and nobody meant it.', 'He enjoyed knowing things about people.', 'He owed apologies to half the county.', 'He was in a strange mood at dinner. He kept checking his watch.', 'I would look at whoever is being most helpful, detective.'];
const TITLES = ['The Silent Hour', 'The Quarter to Midnight Affair', 'The Blackthorn Riddle', 'The Case of the Cold Supper', 'The Stopped Pendulum', 'The Last Guest', 'The Velvet Alibi', 'The Crooked Candle'];

function draft(seed) {
  const R = rng(seed);
  const cast = R.shuffle(CAST).slice(0, 6), [K, A, B, C, D, E] = R.shuffle(cast);
  const [crime, P, Q, S, U, T] = R.shuffle(CASE_ROOMS); // true rooms: K crime, A+B P, C Q, D S, E U (says T)
  // Traits: no single one gives the killer away, but together they do.
  const traits = {};
  const colours = R.shuffle(Object.keys(COATS)), hands = R() < 0.4 ? ['left', 'right'] : ['right', 'left'], shoes = R.shuffle(['hobnailed boots', 'smooth soles']);
  const others = R.shuffle([A, B, C, D, E]);
  traits[K.id] = { colour: colours[0], hand: hands[0], shoe: shoes[0] };
  [[0, 1, 1], [0, 1, 0], [1, 0, 0], [1, 0, 1], [2, 0, 0]].forEach(([c, h, s], i) => { traits[others[i].id] = { colour: colours[c], hand: hands[h], shoe: shoes[s] }; });

  const w = R.pick(WEAPONS), motive = R.pick(MOTIVES), near = MOTIVES.find(m => m.id === motive.near);
  const missing = R.pick(WEAPONS.filter(x => x.cls !== w.cls)), gossipM = R.pick(MOTIVES.filter(m => m !== motive && m !== near));
  const wing = ROOMS.find(r => r.name === crime).wing, inWing = CASE_ROOMS.filter(r => ROOMS.find(o => o.name === r).wing === wing);
  const heard = inWing.length > 1 ? inWing : [crime, 'Library', 'Kitchen'];
  const items = [], used = new Set(), npcRooms = R.shuffle(Object.keys(NPC_SPOTS));
  const place = room => {
    const rooms = room ? [room, ...R.shuffle(Object.keys(SPOTS))] : R.shuffle(Object.keys(SPOTS));
    for (const r of rooms) for (const s of R.shuffle(SPOTS[r])) { const k = r + s; if (!used.has(k)) { used.add(k); return { room: r, x: s[0], z: s[1], y: s[2] }; } }
  };
  const item = (id, room, prop, title, text, detail, facts) => items.push({ id, ...place(room), prop, title, text, detail, facts });
  const elsewhere = () => R.pick(CASE_ROOMS.filter(r => r !== crime));

  item('trace', 'Grand Gallery', 'magnifier', 'Marks on the victim’s sleeve', `Lord Blackthorn’s cuffs are covered in ${TRACE[crime]}. There is none of it here on the gallery floor, so he was moved.`, `Only one room in the manor would leave ${TRACE[crime]} on a man’s sleeves.`, [{ k: 'roomIn', ids: [crime] }]);
  item('struggle', crime, 'shards', 'Signs of a struggle', `A small table has been knocked over in the ${crime} and stood up again in a hurry. Broken china has been swept under the rug.`, 'A few drops of water are still drying. This happened tonight.', [{ k: 'roomIn', ids: [crime] }]);
  item('medical', 'Entrance Hall', 'paper', 'Medical note', `The doctor’s card reads: “Death by ${WOUND[w.cls]}, at 11:45. The attacker was ${hands[0]}-handed.”`, 'The angle was measured twice. There is no doubt about the hand.', [{ k: 'weaponIn', ids: WEAPONS.filter(x => x.cls === w.cls).map(x => x.id) }, { k: 'culprit', trait: 'hand', value: hands[0] }]);
  item('missing', null, 'paper', 'Household inventory', `Two things are not in their usual places tonight: the ${R.shuffle([w, missing]).map(x => x.name.toLowerCase()).join(' and the ')}.`, 'Everything else in the manor is accounted for.', [{ k: 'weaponIn', ids: [w.id, missing.id] }]);
  item('weapon', elsewhere(), w.prop, `Hidden ${w.name.toLowerCase()}`, `The ${w.name.toLowerCase()} was pushed out of sight and wiped clean, but not quite clean enough.`, 'This was used tonight. Someone hoped nobody would look here.', [{ k: 'weaponIn', ids: [w.id] }]);
  item('thread', crime, 'thread', 'Torn thread', `A few ${colours[0]} threads are caught on a splinter. They came from the killer’s coat.`, `Good ${colours[0]} wool. Compare it with what the suspects are wearing.`, [{ k: 'culprit', trait: 'colour', value: colours[0] }]);
  item('print', 'Grand Gallery', 'footprint', 'Shoe print', `Someone dragged a weight through here and left one clear print: ${shoes[0]}.`, 'The print points toward the stairs, deep at the heel.', [{ k: 'culprit', trait: 'shoe', value: shoes[0] }]);
  item('proof', elsewhere(), 'paper', ...PROOF[motive.id], 'The paper is genuine, and the creases are fresh.', [{ k: 'motiveIn', ids: [motive.id] }]);
  item('scrap', null, 'paper', 'Burnt scrap', `Most of this page is gone. ${motive.hint}`, 'It was burned within the last few hours.', [{ k: 'motiveIn', ids: [motive.id, near.id] }]);
  const present = (id, p, room, lie) => item(id, room, 'paper', PRESENT[room][0], PRESENT[room][1](p.name), lie ? `So ${p.name} really was in the ${room} at 11:45. Ask about it.` : 'The time stamp cannot be faked.', [{ k: 'present', who: p.id, room }]);
  present('presentC', C, Q); present('presentD', D, S); present('presentE', E, U, true);

  const secret = R.pick(SECRET), chat = R.shuffle(SMALLTALK), claims = { [K.id]: S, [A.id]: P, [B.id]: P, [C.id]: Q, [D.id]: S, [E.id]: T };
  const suspects = cast.map((p, i) => {
    const t = traits[p.id], room = claims[p.id], buddy = p === A ? B : p === B ? A : null;
    const alibi = { text: '', facts: [{ k: 'claim', who: p.id, room }] };
    if (buddy) { alibi.text = `“At 11:45? In the ${room} with ${buddy.name}. We were talking the whole time.”`; alibi.facts.push({ k: 'with', by: p.id, who: buddy.id }); }
    else if (p === C || p === D) { alibi.text = `“I was in the ${room} at 11:45. I was the only one in there, I am quite sure of it.”`; alibi.facts.push({ k: 'alone', by: p.id }); }
    else alibi.text = p === K ? `“The ${room}. Yes, the ${room}, at 11:45. I did not notice who else was about.”` : `“I was in the ${room}. By myself. Must we go into it?”`;
    const seen = p === A ? { text: `“There was a thud at 11:45, and then something being dragged. It came from ${wing === 'west' ? 'the west wing' : wing === 'east' ? 'the east wing' : 'the north side, or near it'}. The ${heard.join(', the ')}, somewhere there.”`, facts: [{ k: 'roomIn', ids: heard }] }
      : { text: p === K ? '“Nothing. Nothing at all. A very quiet evening.”' : R.pick(['“The lights flickered. That is all I noticed.”', '“I heard hurried steps in the gallery, but I saw nobody.”', '“A door closed softly. People only close doors softly when they are hiding something.”']) };
    const gossip = p === B ? { text: `“I overheard him arguing yesterday. Something about ${R.shuffle([motive, gossipM]).map(m => m.name.toLowerCase()).join(', or perhaps ')}. The door was closed.”`, facts: [{ k: 'motiveIn', ids: [motive.id, gossipM.id] }] } : { text: `“${chat[i % chat.length]}”` };
    const about = { text: `“${ABOUT[p.id]}” You notice that ${p.name} is ${t.hand}-handed, and wears ${t.shoe === 'smooth soles' ? 'smooth-soled shoes' : t.shoe}.`, facts: [{ k: 'trait', who: p.id, trait: 'hand', value: t.hand }, { k: 'trait', who: p.id, trait: 'shoe', value: t.shoe }] };
    const confront = {};
    if (p === E) confront.presentE = { text: `${p.name} sighs. “Fine. I was not in the ${T}. I was in the ${U}. ${secret[0]}”` };
    if (p === K) Object.assign(confront, {
      presentD: { text: `“${D.name} was in the ${S}? Well, it is a large room.” It is not a large room.` }, thread: { text: '“Lots of people own a coat like mine.” One hand moves to cover a sleeve.' },
      weapon: { text: '“I have never seen that before.” You had not yet said what it was.' }, proof: { text: 'A long silence. “Where did you get that?”' }, print: { text: '“Half the house wears shoes like these.”' },
    });
    if (p === C) confront.presentC = { text: '“Just as I told you, detective.”' };
    if (p === D) confront.presentD = { text: `“Yes, that is mine. And I was alone in the ${S}, whatever anyone else says.”` };
    const at = npcRooms[i];
    return { id: p.id, name: p.name, role: p.role, room: at, x: NPC_SPOTS[at][0], z: NPC_SPOTS[at][1], look: { ...p.look, coat: COATS[t.colour][i % 2] }, traits: { colour: t.colour }, topics: { alibi, seen, gossip, about }, confront };
  });
  const rooms = [...CASE_ROOMS];
  return {
    id: 'gen-' + seed, seed: String(seed), title: R.pick(TITLES), time: '11:45', victim: 'Lord Blackthorn',
    intro: 'Lord Blackthorn was found at the foot of the gallery stairs. He was killed somewhere else at 11:45 and moved. One suspect did it, alone. Find who, with what, where, and why.',
    weapons: WEAPONS.map(({ id, name }) => ({ id, name })), rooms, motives: MOTIVES.map(({ id, name }) => ({ id, name })), items, suspects,
    solution: { suspect: K.id, weapon: w.id, room: crime, motive: motive.id },
    explain: `${K.name} killed Lord Blackthorn in the ${crime} with the ${w.name.toLowerCase()}. The motive: ${motive.name.toLowerCase()}. ${K.name} claimed to be in the ${S}, but ${D.name} was alone there. ${E.name} lied too, but only about ${secret[1]}.`,
  };
}

export function generateCase(seed) {
  for (let i = 0; i < 40; i++) {
    const c = draft(i ? `${seed}~${i}` : seed), v = validateCase(c);
    if (v.robust) { c.id = 'gen-' + seed; c.seed = String(seed); c.attempts = i + 1; return c; }
  }
  throw new Error('No solvable case for seed ' + seed);
}
const WORDS = ['raven', 'candle', 'velvet', 'ember', 'thistle', 'marble', 'willow', 'copper', 'midnight', 'ivory', 'lantern', 'crimson'];
export const randomSeed = () => `${WORDS[Math.floor(Math.random() * WORDS.length)]}-${Math.floor(1000 + Math.random() * 9000)}`;
