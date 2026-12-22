/* What the Deck?! — catalog: every tunable number, card, power-up and mode lives here as data.
   Loaded as a plain script in the browser and with require() in Node; both fill globalThis.WTD. */
(function (root) {
  'use strict';
  const W = root.WTD = root.WTD || {};

  W.VERSION = '0.3.0';

  W.COLORS = [
    { id: 'red', name: 'Red', shape: 'diamond' },
    { id: 'blue', name: 'Blue', shape: 'circle' },
    { id: 'green', name: 'Green', shape: 'triangle' },
    { id: 'yellow', name: 'Yellow', shape: 'star' },
  ];
  W.COLOR_IDS = W.COLORS.map(c => c.id);

  /* copies are per color for colored cards, total for wild cards. draw = penalty size. */
  W.CARDS = {
    number: { name: 'Number' },
    skip: { name: 'Skip', copies: 2, action: true, text: 'The next player loses their turn.' },
    reverse: { name: 'Reverse', copies: 2, action: true, text: 'Play changes direction.' },
    draw2: { name: 'Draw Two', copies: 2, action: true, draw: 2, text: 'The next player draws two and loses their turn.' },
    double: { name: 'Double Play', copies: 2, action: true, text: 'Play one more legal card this turn.' },
    wild: { name: 'Wild', copies: 4, wild: true, text: 'Choose the active color.' },
    wild4: { name: 'Wild Draw Four', copies: 4, wild: true, action: true, draw: 4, text: 'Choose the color. The next player draws four.' },
  };

  /* type: reaction (answers an attack), victory (answers a win), active, attack (active and can be defended).
     target: 'one' needs an opponent, 'all' hits every opponent. pick: extra choice made when used. */
  W.ITEMS = [
    { id: 'shield', name: 'Shield', rarity: 'common', type: 'reaction', desc: 'Block one incoming negative effect, even a full draw penalty.' },
    { id: 'xray', name: 'X-Ray', rarity: 'common', type: 'active', target: 'one', desc: 'Privately see an opponent’s hand as it is right now.' },
    { id: 'paint', name: 'Paint Bucket', rarity: 'common', type: 'active', pick: 'color', desc: 'Choose a new active color.' },
    { id: 'trap', name: 'Bear Trap', rarity: 'common', type: 'attack', target: 'one', desc: 'An opponent skips their next turn.' },
    { id: 'recharge', name: 'Recharge', rarity: 'common', type: 'active', n: 2, desc: 'Move your mystery box progress forward by {n}.' },
    { id: 'magnet', name: 'Magnet', rarity: 'common', type: 'active', target: 'one', desc: 'Take one random card from an opponent into your hand.' },
    { id: 'bandage', name: 'Bandage', rarity: 'common', type: 'reaction', n: 2, desc: 'Reduce one incoming draw penalty by {n}.' },
    { id: 'smoke', name: 'Smoke Bomb', rarity: 'common', type: 'active', desc: 'Hide your hand count from opponents for one round.' },
    { id: 'mirror', name: 'Mirror', rarity: 'rare', type: 'reaction', desc: 'Send one single-target attack back to its sender.' },
    { id: 'timebomb', name: 'Time Bomb', rarity: 'rare', type: 'attack', target: 'one', min: 3, max: 6, desc: 'Stick a ticking bomb on an opponent. It goes off in {min} to {max} turns.' },
    { id: 'freeze', name: 'Freeze', rarity: 'rare', type: 'attack', target: 'one', n: 2, desc: 'An opponent can’t use power-ups for their next {n} turns.' },
    { id: 'mind', name: 'Mind Control', rarity: 'rare', type: 'attack', target: 'one', desc: 'You choose the card an opponent plays on their next turn.' },
    { id: 'gamble', name: 'Gamble', rarity: 'rare', type: 'active', chance: 0.5, n: 3, desc: '50/50: discard up to {n} random cards, or draw {n}.' },
    { id: 'sweep', name: 'Clean Sweep', rarity: 'rare', type: 'active', pick: 'color', desc: 'Discard every card of one color from your hand.' },
    { id: 'pickpocket', name: 'Pickpocket', rarity: 'rare', type: 'attack', target: 'one', desc: 'Steal one random power-up from an opponent.' },
    { id: 'silence', name: 'Silence', rarity: 'rare', type: 'attack', target: 'one', desc: 'An opponent can’t play action cards on their next turn.' },
    { id: 'blackhole', name: 'Black Hole', rarity: 'legendary', type: 'active', desc: 'Collect every hand, shuffle, and deal them back out evenly.' },
    { id: 'identity', name: 'Identity Theft', rarity: 'legendary', type: 'attack', target: 'one', desc: 'Swap your whole hand with an opponent.' },
    { id: 'apocalypse', name: 'Apocalypse', rarity: 'legendary', type: 'attack', target: 'all', n: 4, desc: 'Every opponent draws {n} cards.' },
    { id: 'resurrection', name: 'Resurrection', rarity: 'legendary', type: 'victory', n: 3, desc: 'Cancel an opponent’s win and make them draw {n}.' },
    { id: 'timemachine', name: 'Time Machine', rarity: 'legendary', type: 'active', desc: 'Undo the turn that just finished. That player takes it again.' },
    { id: 'clone', name: 'Clone', rarity: 'legendary', type: 'active', target: 'one', desc: 'Copy a power-up an opponent is holding.' },
    { id: 'dragon', name: 'Dragon’s Breath', rarity: 'legendary', type: 'attack', target: 'all', n: 2, desc: 'Every opponent draws {n} and loses a random power-up.' },
  ];
  W.ITEM = {};
  for (const it of W.ITEMS) {
    it.desc = it.desc.replace(/\{(\w+)\}/g, (_, k) => it[k]);
    W.ITEM[it.id] = it;
  }
  W.CLONE_BLOCKED = ['clone', 'timemachine'];
  W.RARITIES = ['common', 'rare', 'legendary'];

  /* Mystery box odds, percent. */
  W.ODDS = {
    leading: { common: 80, rare: 19, legendary: 1 },
    middle: { common: 60, rare: 35, legendary: 5 },
    trailing: { common: 40, rare: 45, legendary: 15 },
  };

  /* Hot Potato bombs go off so often that five cards each would keep small matches from ending. */
  W.BOMB = { draw: 5, potatoDraw: 2 };
  W.CALLOUT = { correct: 2, wrong: 1 };

  W.DEFAULTS = {
    players: 4, startCards: 7, slots: 2, boxEvery: 3, startItems: 1,
    turnMs: 20000, reactMs: 3000, lastMs: 3000, chooseMs: 10000,
    powerups: true, stacking: true, legendary: true, bombs: true, comeback: true,
    lastCard: true, counters: true, attacks: true,
    hotPotato: false, penaltyX: 1, legendaryBonus: 0,
    cardsOff: [], itemsOff: [],
  };
  W.MODES = [
    { id: 'classic', name: 'Classic', text: 'Seven cards, two item slots, a mystery box every three turns.', set: {} },
    { id: 'quick', name: 'Quick Play', text: 'Five cards and ten-second turns.', set: { startCards: 5, turnMs: 10000 } },
    { id: 'chaos', name: 'Chaos', text: 'Three item slots and a mystery box every single turn.', set: { slots: 3, boxEvery: 1 } },
    { id: 'nomercy', name: 'No Mercy', text: 'Draw Two and Wild Draw Four hit twice as hard, and legendaries drop more often.', set: { penaltyX: 2, legendaryBonus: 5 } },
    { id: 'potato', name: 'Hot Potato', text: 'There is always a bomb in play. Always.', set: { hotPotato: true } },
    { id: 'pure', name: 'Pure Cards', text: 'No power-ups, no boxes, no bombs. Just cards.', set: { powerups: false } },
    { id: 'custom', name: 'Custom', text: 'Start from Classic and change whatever you like.', set: {}, custom: true },
  ];
  W.MODES_PLANNED = ['Team Battle', 'Survival'];

  W.config = function (modeId, extra) {
    const mode = W.MODES.find(m => m.id === modeId) || W.MODES[0];
    const c = Object.assign({}, W.DEFAULTS, mode.set, extra || {}, { mode: mode.id });
    /* Dependent systems switch off together. */
    if (!c.powerups) { c.startItems = 0; c.hotPotato = false; }
    if (!c.bombs) c.hotPotato = false;
    return c;
  };
  W.itemEnabled = function (cfg, id) {
    const it = W.ITEM[id];
    if (!cfg.powerups || cfg.itemsOff.includes(id)) return false;
    if (it.rarity === 'legendary' && !cfg.legendary) return false;
    if (id === 'timebomb' && !cfg.bombs) return false;
    if (it.type === 'victory' && !cfg.counters) return false;
    if (it.type === 'attack' && it.target === 'one' && !cfg.attacks) return false;
    return true;
  };
  W.makeDeck = function (cfg) {
    const off = (cfg && cfg.cardsOff) || [], out = [];
    const add = (kind, color, value) => out.push({ id: out.length + 1, kind, color, value });
    for (const c of W.COLOR_IDS) {
      add('number', c, 0);
      for (let v = 1; v <= 9; v++) { add('number', c, v); add('number', c, v); }
      for (const k of ['skip', 'reverse', 'draw2', 'double'])
        if (!off.includes(k)) for (let i = 0; i < W.CARDS[k].copies; i++) add(k, c, null);
    }
    for (const k of ['wild', 'wild4'])
      if (!off.includes(k)) for (let i = 0; i < W.CARDS[k].copies; i++) add(k, null, null);
    return out;
  };
  /* Returns a reason the setup can't be played, or null. */
  W.configProblem = function (cfg) {
    if (cfg.players < 2 || cfg.players > 8) return 'Pick between 2 and 8 players.';
    if (cfg.startCards < 3 || cfg.startCards > 15) return 'Starting cards must be between 3 and 15.';
    const deck = W.makeDeck(cfg).length;
    if (cfg.players * cfg.startCards > deck - 16)
      return `${cfg.players} players with ${cfg.startCards} cards each leaves too few in the deck. Lower one of them.`;
    if (cfg.powerups && !['common', 'rare'].some(r => W.ITEMS.some(i => i.rarity === r && W.itemEnabled(cfg, i.id))))
      return 'Leave at least one common or rare power-up on, or turn power-ups off.';
    return null;
  };
  W.cardName = function (c) {
    const col = c.color ? W.COLORS.find(x => x.id === c.color).name + ' ' : '';
    return c.kind === 'number' ? col + c.value : col + W.CARDS[c.kind].name;
  };

  /* Log text uses {0} for a player, {0's} for a possessive and [you form|they form] for verbs. */
  W.format = function (text, names, viewer) {
    let you = false;
    return text.replace(/\{(\d+)('s)?\}|\[([^|\]]*)\|([^\]]*)\]/g, (m, id, poss, a, b, at) => {
      if (id === undefined) return you ? a : b;
      const v = +id === viewer, start = at === 0 || /[.!?] $/.test(text.slice(0, at));
      you = v;
      if (v) return poss ? (start ? 'Your' : 'your') : (start ? 'You' : 'you');
      return names[id] + (poss ? '’s' : '');
    });
  };
})(globalThis);
