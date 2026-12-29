// The odd saves that index.mjs opens the page with (L87). A save is what the browser keeps: { key: text }, as in localStorage.
//
// To add one: a line in oddSaves() with a name, the save, and `has`, which runs inside the page once you're in the game and says true
// when what the save is about is really there (so a save the game quietly throws away isn't counted as opened).
import fs from 'node:fs';
import { loadGameModules } from '../../shared/game-modules.mjs';
import { DECOR } from '../../src/decor.mjs';

const { modules: G } = loadGameModules({});
const { CATALOG } = G['app/game/inventory.js'], { KIND_HP, TIER_HP } = G['app/game/build.js'], { PROPS } = G['app/game/carry.js'], { SPECIES } = G['app/game/farm.js'];
const { CREATURE_TYPES } = G['app/data/creature-types.js'], { CROPS } = G['app/game/crops-core.js'], { RAID_TYPES, RAID_CONFIG } = G['app/game/raids.js'], { ADDON_HUNTS } = G['app/data/addon-hunts.js'];
const { SPELLS } = G['app/data/spells.js'], { RUNES } = G['app/data/runes.js'], { CONSTELLATION } = G['app/data/constellation.js'], { OUTFITS, HATS } = G['app/view/outfits.js'];

const NOW = Date.now(), HOUR = 3600e3, DAY = 24 * HOUR;
const idOf = (name) => { const it = CATALOG.find((i) => i.name === name); if (!it) throw new Error('no item called ' + name); return it.id; };
/** a save from its parts: { key: value } to { key: text } */
const text = (parts) => Object.fromEntries(Object.entries(parts).filter(([, v]) => v !== undefined).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));

/** what an old version saved (test/fixtures), as if the game was closed `ago` ms ago */
function old(version, ago = 60e3) {
  const save = JSON.parse(fs.readFileSync(new URL(`../../test/fixtures/save-${version}.json`, import.meta.url), 'utf8')), by = NOW - ago - JSON.parse(save['ll-seen-v1']).seen;
  return Object.fromEntries(Object.entries(save).map(([k, v]) => [k, v.replace(/\b1[789]\d{11}\b/g, (t) => +t + by)]));      // the moments in it (milliseconds since 1970)
}

const SKILLS = { fist: 40, club: 60, sword: 60, axe: 60, distance: 60, shielding: 60, fishing: 40 };
/** one class's own record */
const legend = (o = {}) => ({ exp: 1e6, attackSkill: 0, points: 3, equip: {}, bag: [], gold: 0, bless: [], mlvl: 20, manaSpent: 0, skills: { ...SKILLS }, tries: Object.fromEntries(Object.keys(SKILLS).map((k) => [k, 0])), stack: {}, pets: [], bank: 5000, ...o });
/** a player of today, level 40, in the class `cls`. L: more for that class's record; data: more for what all classes share; look: more settings; rest: other keys */
const player = ({ cls = 'knight', L = {}, data = {}, look = {}, ...rest } = {}) => text({
  'll.playerName': 'Odd', 'll-home-map-v1': '1', 'll-ids-v2': '1', 'll-bare-island-v1': '1', 'll-seen-v1': { seen: NOW - 60e3, bed: false, area: 'island' },
  'll-rebuild-settings-v1': { outfit: cls, wardrobe: { owned: {}, colors: {}, wear: true }, ...look },
  'll-inventory-v1': { legends: { none: legend(), [cls]: legend(L) }, chest: [], constellation: [], stamina: { m: 2520 }, ...data }, ...rest,
});

/** things on the ground in rows, starting beside the first house in the fixtures */
const AT = { x: -40, y: 5, z: -345 };
const rows = (list, make, wide = 30, gap = 1) => list.map((x, i) => ({ id: 'odd-' + i, x: AT.x + (i % wide) * gap, y: AT.y, z: AT.z + Math.floor(i / wide) * gap, a: i % 6, ...make(x, i) }));
const thing = (it) => ({ kind: 'item', item: it.id, n: 1 });

/** a house `wide` by `deep` squares and `high` floors, with every kind of piece in every material, and `decor` standing in it. It holds: a row of walls every third square carries the ceilings */
function house(wide, deep, high, decor = [], more = {}) {
  const P = [], tiers = Object.keys(TIER_HP), add = (kind, x, y, z, a = 0, o = {}) => P.push({ id: 'oddb' + P.length, owner: 'local', kind, tier: tiers[P.length % tiers.length], x: AT.x + x, y: +(AT.y + y).toFixed(3), z: AT.z + z, a, rep: NOW, ...more, ...o });
  for (let f = 0; f < high; f++) for (let i = 0; i < wide; i++) for (let j = 0; j < deep; j++) {
    const x = i * 3, z = j * 3, y = f * 3.25;
    add(f ? 'ceiling' : 'foundation', x, f ? y - 0.25 : 0, z);
    if (j % 3 === 0) add(['wall', 'window'][i % 2], x, y, z - 1.5);
    if (j === deep - 1) { add(i % 2 ? 'doorframe' : 'wall', x, y, z + 1.5); if (i % 2) add('door', x, y, z + 1.5, 0, { open: i % 4 === 1 || undefined }); }
    if (!i) add('wall', x - 1.5, y, z, 1.5708);
    if (i === wide - 1) add('wall', x + 1.5, y, z, 1.5708);
    if (f === high - 1 && j % 3 === 0) add('roof', x, y + 3, z);
  }
  for (const [i, kind] of ['bed', 'sleepbag', 'stairs', 'tri'].entries()) add(kind, (i % wide) * 3, 0, 0);
  add('pillar', -1.5, 0, -1.5); add('fence', 0, 0, 1.5); add('gate', 3, 0, 1.5);
  decor.forEach((o, i) => add('decor', (i % (wide * 2)) * 1.5, 0.15, 3 + Math.floor(i / (wide * 2)) * 1.5, 0, { tier: 'wood', ...o }));
  return P;
}
const pet = (kind, i = 0) => ({ id: 'oddp' + i, kind, exp: i * 700, skill: 10 + i % 20, tries: 0, name: i % 2 ? 'Pet ' + i : undefined });
const raid = (type, o = {}) => ({ home: 'homestead', pressure: 0, lastRaidPlay: 1, pending: { id: 'raid-odd', type, area: 'homestead', at: NOW - 30e3, warned: NOW - 90e3, away: false, resolved: false, ...o }, reports: [], done: [], awaySince: null });
const animals = () => { const kinds = Object.keys(SPECIES); return Array.from({ length: 24 }, (_, i) => ({ id: 'odda' + i, species: kinds[i % kinds.length], sex: i % 8 < 4 ? 'f' : 'm', born: i % 3 ? -5000 : 0, hunger: (i % 10) / 10, owner: 'me', parents: null, lastLay: 0, lastBreed: 0, pregnantUntil: i % 8 < 4 ? 50 : 0, pregnantBy: null, tamed: true, x: AT.x + 20 + i % 6, y: AT.y, z: AT.z + Math.floor(i / 6), hp: 5 })); };
const field = () => { const P = {}, all = Object.keys(CROPS); for (let i = 0; i < 80; i++) { const x = -20 + i % 10, z = -340 + Math.floor(i / 10), id = `${x}_${z}`; P[id] = { id, x: x + 0.5, z: z + 0.5, owner: 'local', tilledAt: NOW - HOUR, stage: 0, grownMs: 0, at: NOW, wetUntil: i % 2 ? NOW + HOUR : 0, harvests: 0, ...(i % 6 ? { crop: +all[i % all.length], stage: i % 5, grownMs: i * 1e5, plantedAt: NOW - HOUR, plantedBy: 'local' } : {}) }; } return P; };

// what each class wears and holds, so that every kind of weapon is in somebody's hands
const GEAR = {
  knight: [{ weapon: 'fire sword', shield: 'dwarven shield', head: 'steel helmet', body: 'plate armor', legs: 'plate legs', feet: 'leather boots', pack: 'backpack' }, { weapon: 'battle axe', pack: 'bag' }],
  paladin: [{ weapon: 'bow', pack: 'backpack' }, { weapon: 'crossbow', pack: 'backpack' }],
  sorcerer: [{ weapon: 'wand of vortex', shield: 'spellbook', head: 'magician hat', pack: 'backpack' }, { weapon: 'spear', pack: 'backpack' }],
  druid: [{ weapon: 'snakebite rod', shield: 'demon shield', pack: 'backpack' }, { weapon: 'club', shield: 'wooden shield' }],
};
const LOOKS = OUTFITS.filter((o) => ADDON_HUNTS[o.key]).flatMap((o) => ['', ...(o.styles ?? []).map((s) => s.id)].map((style, k) => ({ cls: o.key, style, gear: GEAR[o.key][k % 2] })));

/** every save, as { name, save, has }. `has` is the text of an expression for the page; L is its window.__lab */
export function oddSaves() {
  const all = [], add = (name, save, has = 'true') => all.push({ name, save, has }), ground = (n) => `L.carry.objs.filter((o) => String(o.id).startsWith('odd-')).length === ${n}`;
  const everything = rows(CATALOG, thing), LEFT = { leftTutorial: true, mainlandReached: true, voyageQuest: { rats: 3, completed: true } };

  add('a new player', {}, `L.areaKey === 'island'`);
  // very old saves, and coming back after a month (the house on the Home Island has fallen apart by then)
  for (const v of ['0.7.339', '0.7.400', '0.7.447']) add(`saved in v${v}`, old(v), `L.build.pieces.length > 30 && L.inv.current === 'knight'`);
  add('saved in v0.7.339, closed for a month', old('0.7.339', 30 * DAY), `L.inv.current === 'knight'`);

  // things on the ground
  add('one of every item on the Home Island', player({ 'll-props-v1': { island: everything } }), ground(everything.length));
  add('one of every item on Lootalulu', player({ data: { ...LEFT, lastSpot: { area: 'lootalulu' } }, 'll-props-v1': { lootalulu: everything } }), `L.areaKey === 'lootalulu' && ` + ground(everything.length));
  { const list = [...Object.keys(PROPS).map((kind) => ({ kind })), ...CATALOG.filter((i) => i.slot === 'pack').map((i) => ({ ...thing(i), inside: [{ id: 2148, n: 250 }, { id: idOf('sword'), n: 1 }], until: 1e9, by: 'Odd' })),
      ...CATALOG.filter((i) => i.stack || i.kind === 'coin').map((i) => ({ ...thing(i), n: 100 })), { ...thing({ id: idOf('spear') }), n: 1, wear: 3 }];
    add('furniture, full backpacks and heaps on the ground', player({ 'll-props-v1': { island: rows(list, (o) => o) } }), ground(list.length)); }

  // houses
  { const P = house(10, 8, 2); add(`a big house (${P.length} pieces)`, player({ 'll.build.v1': { island: P } }), `L.build.pieces.length > ${P.length * 0.9 | 0}`); }
  { const shown = CATALOG.filter((i) => i.slot && i.slot !== 'pack').filter((_, i) => i % 6 === 0), D = [...DECOR.map((d) => ({ d: d.id })), ...shown.map((i) => ({ d: 'stand', it: i.id }))], P = house(12, 6, 1, D);
    add(`every decoration, and ${shown.length} things on stands`, player({ 'll.build.v1': { island: P } }), `L.build.pieces.filter((p) => p.kind === 'decor').length > ${D.length * 0.9 | 0}`); }
  add('a house on fire, half broken', player({ 'll.build.v1': { island: house(5, 4, 2, [], { fire: { left: 30 }, burnt: true, hurt: 100, hp: 200 }) } }), 'L.build.pieces.length > 0');

  // part of a house falls while the page is still starting, with things on it (v0.7.490 to v0.7.493 didn't start then)
  { const P = [...house(2, 2, 1), ...rows([0, 1, 2], () => ({ owner: 'local', kind: 'ceiling', tier: 'wood', rep: NOW }), 3, 3).map((p, i) => ({ ...p, id: 'oddup' + i, y: AT.y + 9 }))];
    add('a floor in the air, with things on it', player({ 'll.build.v1': { island: P }, 'll-props-v1': { island: rows(CATALOG.slice(0, 6), thing).map((o) => ({ ...o, y: AT.y + 9.25 })) } }),
      `!L.build.pieces.some((p) => p.id.startsWith('oddup')) && ${ground(6)} && L.carry.objs.every((o) => o.y < ${AT.y + 4})`); }

  // animals, crops, pets, bodies
  add('a full farm, every crop and animal', player({ 'll-farm-v1': { island: { v: 1, animals: animals(), eggs: Object.keys(SPECIES).flatMap((species, i) => [true, false].map((fertile, k) => ({ id: `odde${i}${k}`, species, laid: 0, fertile, progress: 0.9, viability: 1, cold: 0, parents: null, x: AT.x + 20 + i, y: AT.y, z: AT.z - 2 - k, warmth: 0 }))), heaters: [{ kind: 'incubator', id: 'oddh1', x: AT.x + 26, z: AT.z }, { kind: 'campfire', id: 'oddh2', x: AT.x + 28, z: AT.z }] } }, 'll-crops-v2': { v: 2, areas: { island: { plots: field() } } } }),
    `L.raids.ctx.farm.animals.length > 10`);
  { const kinds = Object.keys(CREATURE_TYPES), pets = kinds.map(pet); add('a pet of every kind, alive and in shards', player({ L: { pets: [...pets.slice(0, 12), 'Wolf'], shardPets: pets, deadShards: pets.slice(0, 40) } }), 'L.petLab.petList().length > 10');
    const bodies = kinds.map((type, i) => ({ id: 'oddc' + i, type, victimId: 'x' + i, victim: type, killerId: 'me', killer: 'Odd', time: NOW - 60e3, area: 'island', state: 'intact', expires: NOW + HOUR, x: AT.x + (i % 12) * 2, y: AT.y, z: AT.z + Math.floor(i / 12) * 2, yaw: 0, loot: [{ id: 2148, n: 5 }] }));
    add('a dead body of every kind', player({ 'll-corpses-v1': { island: bodies } }), 'L.corpses.list.length > 10'); }

  // raids: closed in the middle of one, and one that was due while the page was closed
  const chest = CATALOG.filter((i) => i.slot).slice(0, 40).map((i) => i.id), isle = house(4, 3, 1).map((p) => ({ ...p, x: p.x - AT.x + 2, y: +(p.y - AT.y + 4.35).toFixed(3), z: p.z - AT.z - 6 }));
  const HOME = { 'll.build.v1': { homestead: isle }, L: { homeQuest: { step: 6 } }, data: { ...LEFT, lastSpot: { area: 'homestead' }, chest } };
  add('closed in the middle of a raid', player({ ...HOME, 'll-raids-v1': raid('goblin', { resolved: true, live: true }) }), 'L.build.pieces.length > 0');
  for (const type of Object.keys(RAID_TYPES)) add(`a raid due now: ${type}`, player({ ...HOME, 'll-raids-v1': raid(type) }), RAID_CONFIG.on ? `!!L.raids.live && L.raids.live.type === '${type}'` : '!L.raids.live && !L.raids.s.pending');

  // they used to come to the Home Island: one that is still due there never comes
  add('a raid due on the Home Island, where they used to come', player({ 'll.build.v1': { island: house(4, 3, 1) }, data: { chest }, 'll-raids-v1': { ...raid('goblin', { area: 'island' }), home: undefined } }), 'L.build.pieces.length > 0 && !L.raids.live && !L.raids.s.pending');

  // every outfit, with every add-on earned
  const worn = (cls, style, hat, equip) => player({ cls, L: { equip: Object.fromEntries(Object.entries(equip).map(([slot, name]) => [slot, idOf(name)])), quests: { addons: { done: ADDON_HUNTS[cls].map((h) => h.tag), on: null, n: 0 } } }, look: { outfitStyles: { [cls]: style }, outfitHat: hat, look: { height: 1, build: 2, skin: '#8d5524' } } });
  for (const { cls, style, gear } of LOOKS) add(`outfit: ${cls}${style && ', ' + style}`, worn(cls, style, undefined, gear), `L.state.outfit === '${cls}' && !L.state.outfitLoading`);
  HATS.forEach((h, i) => { const { cls, style, gear } = LOOKS[i * 2 + i % 2]; add(`hat: ${h.name.toLowerCase()} on a ${cls}`, worn(cls, style, h.id, gear), `L.state.outfit === '${cls}' && !L.state.outfitLoading`); });

  // a player who has everything, and other places
  { const gone = CATALOG.filter((i) => i.slot).map((i) => i.id), hot = [...Object.keys(SPELLS).map((id) => ({ k: 'spell', id })), ...RUNES.map((r) => ({ k: 'rune', id: r.id })), { k: 'item', id: '7618' }, null];
    add('level 500, a full chest, every star, a wanted murderer', player({ L: { exp: 2e9, mlvl: 120, bag: CATALOG.slice(100, 120).map((i) => i.id), equip: { pack: 1988 }, bless: [1, 2, 3, 4, 5], homeQuest: { step: 9, boss: true, chart: true, camps: {}, lit: true, cave: true } },
      data: { chest: gone, constellation: CONSTELLATION.map((s) => s.id), treePoints: 99 }, 'll-hotkeys-v1': { knight: hot.slice(0, 8), sorcerer: hot.slice(-8) },
      'll-pvp-v1': { v: 1, me: { id: 'me', name: 'You', whiteUntil: 1e9, wantedUntil: 1e9, kills: [1, 2, 3], totalUnjust: 9, bounty: 5000, bountyFrom: [], aggro: {} }, claims: {} } }), 'L.inv.level > 400'); }
  add('on Kyra', player({ data: { ...LEFT, lastSpot: { area: 'newisland', x: 0, y: 5, z: 0, facing: 1, cls: 'knight', hp: 5, mana: 0 } } }), `L.areaKey === 'newisland'`);

  // saves that are damaged: cut off, empty, the wrong shape, or with things in them that no version knows
  const whole = old('0.7.447'), each = (f) => Object.fromEntries(Object.entries(whole).map(([k, v]) => [k, /^[[{]/.test(v) ? f(v, k) : v]));
  add('every part of the save cut off half way', each((v) => v.slice(0, v.length >> 1)));
  add('every part of the save is null', each(() => 'null'));
  add('every part of the save is empty: {}', each(() => '{}'));
  { const odd = { kind: 'no such kind', tier: 'gold', d: 'no such thing' }, base = JSON.parse(player({ L: { equip: { weapon: 999999, head: 999998 }, bag: [999999, null, 2148], pets: [pet('No Such Creature')], shardPets: [pet('No Such Creature', 1)] }, data: { chest: [999999, 2376] } })['ll-inventory-v1']);
    add('things, pieces, pets and crops that no version knows', { ...player({ cls: 'no such class' }), ...text({ 'll-inventory-v1': base, 'll-props-v1': { island: rows([{ kind: 'item', item: 999999, n: 1 }, { kind: 'no such kind' }], (o) => o) },
      'll.build.v1': { island: house(2, 2, 1).map((p, i) => (i % 5 ? p : { ...p, ...odd })) }, 'll-farm-v1': { island: { v: 1, animals: [{ ...animals()[0], species: 'unicorn' }] } },
      'll-crops-v2': { v: 2, areas: { island: { plots: { '1_1': { id: '1_1', x: 1.5, z: 1.5, crop: 999999, stage: 9, owner: 'local', grownMs: 0, at: NOW } } } } } }) }); }
  return all;
}
