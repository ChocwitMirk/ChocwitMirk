// What players have built, as the server tells a page: without it a bot walks through a house and the server puts it back, again and again (L117).
import { decorDef } from '../../src/decor.mjs';

/** makes the game's Build follow `pieces` and `decor` in the one world a group of bots shares. A piece stands for as long as one of them knows of it. */
export class Houses {
  constructor(game, world) { this.Build = game['app/game/build.js'].Build; this.world = world; this.areas = new Map(); }

  in(area) {
    let A = this.areas.get(area);
    if (A) return A;
    const b = Object.create(this.Build.prototype), world = this.world.get(area).world;
    Object.assign(b, { world, key: area, pieces: [], unmodel() {}, model() {} });
    b.setDecorApi({ def: decorDef, list: () => [], mesh: () => null, book() {} });
    this.areas.set(area, A = { b, ids: new Map() });
    return A;
  }

  /** what the server tells `bot` about the area it is in */
  hear(bot, m) {
    const A = this.in(bot.area);
    for (const id of m.gone || []) this.leave(A, bot, id);
    for (const row of m.add || []) {
      const [id, kind, tier, x, y, z, a] = row, decor = m.t === 'decor', open = !decor && !!row[8];
      let p = A.ids.get(id);
      if (!p) {
        p = decor ? { id, kind: 'decor', tier: 'wood', d: row[1], x: row[2], y: row[3], z: row[4], a: row[5] } : { id, kind, tier, x, y, z, a, open };
        Object.assign(p, { boxes: [], ramps: [], seen: new Set() });
        A.ids.set(id, p); A.b.pieces.push(p); A.b.collide(p); A.b.sills(p);
      } else if (!!p.open !== open) { p.open = open; A.b.collide(p); }
      p.seen.add(bot);
    }
  }

  leave(A, bot, id) {
    const p = A.ids.get(id);
    if (!p?.seen.delete(bot) || p.seen.size) return;
    const { world } = A.b;
    world.boxes = world.boxes.filter((o) => !p.boxes.includes(o)); world.ramps = world.ramps.filter((o) => !p.ramps.includes(o)); world._grid = null;
    A.ids.delete(id); A.b.pieces.splice(A.b.pieces.indexOf(p), 1); A.b.sills(p);
  }

  /** it went to another area or left: the server starts telling it from nothing */
  forget(bot) { for (const A of this.areas.values()) for (const id of [...A.ids.keys()]) this.leave(A, bot, id); }
}
