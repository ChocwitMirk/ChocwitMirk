# How the server's pieces plug together

Several AIs build the server at the same time. To make their pieces fit without editing each other's files, every piece is a
module that exports one of these shapes, and only `src/main.mjs` (S01) imports and wires them.

## The shared context `ctx`

`src/main.mjs` builds one object and passes it to every piece:

```js
ctx = {
  config,      // parsed server.ini (S01), e.g. ctx.config.server.port, ctx.config.world.xp_rate
  log,         // log.info(msg, extra?), log.warn(...), log.error(...)   (S01)
  db,          // the database functions from src/db/index.mjs (S02)
  game,        // loadGameModules().modules: the game's own code by module name (shared/game-modules.mjs)
  world,       // the world from src/world/index.mjs (S12): heightAt, blocked, spawnPoint, areas
  players,     // Map characterId -> session (S13), see below
  tick,        // { now, dt, n } of the current world tick (S01)
  on(event, fn), emit(event, ...args),   // a tiny event bus (S01), events listed below
}
```

## HTTP routes

A piece that answers HTTP exports `routes`:

```js
export const routes = [
  { method: 'POST', path: '/api/login', handler: async (req, body, ctx) => ({ status: 200, json: { ... } }) },
];
```

`body` is already parsed JSON (S01 refuses bodies over 16 KB). `req.token` is the bearer token if one was sent, and
`req.ip` the caller's address. Return `{ status, json }`. Throwing `{ status, code, message }` gives the error shape in
`PROTOCOL.md`.

## WebSocket messages

A piece that handles game messages exports `messages`, keyed by `t`:

```js
export const messages = {
  move: (session, msg, ctx) => { ... },
};
```

S01 checks every message with `shared/protocol.mjs` (S03) before calling the handler, so handlers get clean data.
`session` = `{ id, ws, ip, account, character, area, pos, send(msg), close(code, message) }`; `session.character` is set
once `enter` succeeds. `session.motion.first` is true from arriving in an area until the player's game has loaded its map and
sends the first `move` there: don't let anything hurt them meanwhile. Until then only `enter`, `ping` and `bye` reach a handler, and after that a second `enter` is
refused. S01 also enforces the limits in `PROTOCOL.md` (4 KB, 60 a second, 20 bad messages, 10 seconds to enter, 30 seconds
of silence).

## The tick

A piece that does work every tick exports `tick(ctx)`; S01 calls them in this order each tick: players (S13), creatures
(S21), combat (S23), then everything else alphabetically. `ctx.tick.now` is `Date.now()` (milliseconds), `ctx.tick.dt` is
seconds since the last tick (at most 0.25), `ctx.tick.n` counts up from 1.

## Start-up and shutdown

Optional `async start(ctx)` (called once, in the order: db, world, everything else) and `async stop(ctx)` (reverse order,
on Ctrl+C or `shutdown`: save everything). On shutdown S01 first closes every session, then emits `save`, then calls each
`stop`, the database last. `ctx.shutdown(message)` starts it.

## Events on `ctx`

| Event | Args | Sent by |
|---|---|---|
| `session:close` | session | S01, exactly once when a connection ends for any reason (S13 turns it into `player:leave`) |
| `player:enter` | session | S13 after `enter` succeeds |
| `player:area` | session, area they were in | S36 after a player moved to another area (`session.area` is the new one) |
| `player:sailed` | session | S36 after `travel` took a player to another area (not teleports or the falcon) |
| `player:leave` | session | S13 on `bye` or disconnect (S11 saves the character on it) |
| `creature:death` | creature, killer | S23 |
| `player:cure` | session | S30 when an antidote is drunk (S23 ends the poison) |
| `save` | – | S01 every minute and on shutdown |

Listeners run straight away, in order. `emit` returns a promise that settles when any async listeners are done.

## Changing what a player owns

Anything that moves items or gold goes through `change()` in `src/inventory.mjs`. It saves everyone involved in one step or undoes it
all, so a crash can't copy or lose an item. Don't edit `character.data.inv` any other way, except for experience and skills.

## Pieces and files

| File | Exports | Task |
|---|---|---|
| `src/main.mjs`, `config.mjs`, `events.mjs`, `log.mjs`, `http.mjs`, `tick.mjs`, `ws.mjs` | runs everything | S01 |
| `src/pace.mjs` | `createPace` (made in `http.mjs`, kept in `ctx.pace`): files wait for the game's own messages; `atHome(ip)` | L113 |
| `src/db/index.mjs` | `start`, `stop`, table functions | S02 |
| `src/accounts.mjs` | `routes` | S10 |
| `src/characters.mjs` | `routes`, `start` (listens for `player:leave`, `save`) | S11 |
| `src/world/index.mjs` | `start` (builds `ctx.world`; its functions are listed at the top of the file) | S12 |
| `src/players.mjs` | `messages` (`enter`, `move`, `look`, `travel`, `bye`, `ping`, `pong`), `start`, `tick`, `nearby(ctx, session, metres)`, `place(ctx, session, pos)` | S13 |
| `src/chat.mjs` | `messages` (`chat`, `emote`, `fx`), `start`, `tell(session, text, kind)` | S14 |
| `src/inventory.mjs` | `messages` (`inv`, `pickup`), `start`, `tick`, `inventoryOf`, `change`, `dropAt`, `sendStats` (explained at the top of the file) | S30 |
| `src/build.mjs` | `messages` (`build`, `piece`, `gather`), `start`, `tick`; puts `damage`, `near`, `bed`, `onFloor` on `ctx.buildings` (explained at the top of the file) | S32 |
| `src/loot.mjs` | `messages` (`loot`), `start` (listens for `creature:death`), `tick`, `rollLoot(game, def, opts)` | S24 |
| `src/party.mjs` | `messages` (`party`), `start`, `tick`; puts `same`, `friendlyFire`, `command`, `say` on `ctx.party` and shares experience through `ctx.xpShares` (explained at the top of the file) | S34 |
| `src/admin.mjs` | `start`, `stop`; puts `chat(session, text)` on `ctx.admin` | S40 |
| `src/pets.mjs` | `messages` (`pet`), `start`, `tick`; puts `getOff(session)` and `useShard` on `ctx.pets` and answers `ctx.npcInfo` (explained at the top of the file) | S37 |
| `src/farm.mjs` | `messages` (`farm`), `start`, `tick`. Needs `ctx.buildings.noFarm` from `src/build.mjs` | S38 |
| `src/tools.mjs` | `start`; puts `dig` (for `farm.mjs`) and `axe` (for `build.mjs`) on `ctx.tools`, and answers `ctx.npcInfo` for tools, passing other topics on | S48 |
| `src/npcs.mjs` | `messages` (`npc`), `start`, `tick`, `npcsIn(ctx, area)` | S31 |
| `src/creatures.mjs` | `start`, `tick` | S21 |
| `shared/protocol.mjs` | `check(msg)` → `{ ok, msg }` or `{ ok: false, error }`, `PROTOCOL_VERSION` | S03 |

`main.mjs` finds the pieces itself: every `src/<name>.mjs` and `src/<folder>/index.mjs` that isn't one of S01's own files. Until
a piece exists it's simply not there, so each can be built and tested alone. A piece that exists but doesn't load stops the
server with a message saying which one.
