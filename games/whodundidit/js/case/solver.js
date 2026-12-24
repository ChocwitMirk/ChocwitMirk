// Deterministic case solver. It knows nothing about the hidden answer: it keeps every
// (suspect, room, weapon, motive) theory that does not contradict the facts it was given.
//
// Facts
//   roomIn / weaponIn / motiveIn / suspectIn {ids}   the answer is one of these
//   culprit {trait, value}                           physical evidence about the killer
//   trait {who, trait, value}                        something observed about a suspect
//   present {who, room}                              hard proof of where someone was at the time
//   claim {who, room}, with {by, who}, alone {by}, saw {by, who, room}   testimony
// Rule of the genre: one killer, working alone. An innocent person may hide an embarrassment,
// but then hard proof (present) replaces their claim.

export function solve(pub, facts) {
  const of = k => facts.filter(f => f.k === k);
  const narrow = (all, k) => all.filter(id => of(k).every(f => f.ids.includes(id)));
  const ids = pub.suspects.map(s => s.id);
  const present = {}, claim = {}, traits = {};
  for (const s of pub.suspects) traits[s.id] = { ...(s.traits || {}) };
  for (const f of of('present')) present[f.who] = f.room;
  for (const f of of('claim')) claim[f.who] = f.room;
  for (const f of of('trait')) traits[f.who][f.trait] = f.value;
  const suspectPool = narrow(ids, 'suspectIn'), roomPool = narrow(pub.rooms, 'roomIn');

  const fits = (killer, room) => {
    if (present[killer] && present[killer] !== room) return false;
    for (const f of of('culprit')) { const v = traits[killer][f.trait]; if (v !== undefined && v !== f.value) return false; }
    const at = {};
    for (const i of ids) at[i] = i === killer ? room : present[i] || claim[i];
    for (const i of ids) if (i !== killer && at[i] === room) return false;
    for (const f of of('with')) if (f.by !== killer && at[f.by] && at[f.who] && at[f.by] !== at[f.who]) return false;
    for (const f of of('alone')) if (f.by !== killer && at[f.by] && ids.some(i => i !== f.by && at[i] === at[f.by])) return false;
    for (const f of of('saw')) if (f.by !== killer && at[f.who] && at[f.who] !== f.room) return false;
    return true;
  };
  const pairs = [];
  for (const s of suspectPool) for (const r of roomPool) if (fits(s, r)) pairs.push([s, r]);
  const weapons = narrow(pub.weapons.map(w => w.id), 'weaponIn'), motives = narrow(pub.motives.map(m => m.id), 'motiveIn');
  const count = pairs.length * weapons.length * motives.length;
  return {
    count, suspects: [...new Set(pairs.map(p => p[0]))], rooms: [...new Set(pairs.map(p => p[1]))], weapons, motives,
    answer: count === 1 ? { suspect: pairs[0][0], room: pairs[0][1], weapon: weapons[0], motive: motives[0] } : null,
  };
}

// Every fact-bearing clue in a case, as separate things a detective can miss.
export function clueUnits(c) {
  const out = c.items.filter(i => i.facts?.length).map(i => ({ id: i.id, facts: i.facts }));
  for (const s of c.suspects) for (const [t, v] of Object.entries(s.topics)) if (v.facts?.length) out.push({ id: `ask:${s.id}:${t}`, facts: v.facts });
  return out;
}
export const sameAnswer = (a, b) => !!a && !!b && ['suspect', 'weapon', 'room', 'motive'].every(k => a[k] === b[k]);

// ok: all the evidence leads to exactly the true answer.
// robust: that still holds when any single clue is never found.
export function validateCase(c) {
  const units = clueUnits(c), run = skip => solve(c, units.filter(u => u.id !== skip).flatMap(u => u.facts)).answer;
  const ok = sameAnswer(run(null), c.solution);
  const essential = ok ? units.filter(u => !sameAnswer(run(u.id), c.solution)).map(u => u.id) : [];
  return { ok, robust: ok && !essential.length, essential, clues: units.length };
}
