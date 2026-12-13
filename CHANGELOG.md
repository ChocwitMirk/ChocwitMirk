## 2026-12-13 07:22 ET · Claude · TrashCraft: play as the opossums

- The menu has Play as Raccoons and Play as Opossums. Solo, the AI base in the top right plays the other side. Online, each player picks a side in the lobby.
- Opossums now have a match for every raccoon role: Forager (worker), Biter, Spitter, Rabid Brute (fast heavy fighter), Rot Lobber (siege), Moss Priest (heals; Mend, Play Dead, Night Eyes) and Bog Conjurer (Tick Swarm, Sludge Storm, Puddle Golem). Summons: Giant Tick and Puddle Golem.
- Opossum buildings are buildable: Opossum Den, Nest, Hiss Pit, Rot Mill, Bone Smithy, Rabies Pen, Possum Temple, Hiss Tower, with their own upgrades (Sour Spit, Filed Teeth, Thick Hide) and spell research (Play Dead, Bog Pact).
- Play Dead hides a critter from enemies for 30 seconds, until it attacks or casts.
- Tested headless: solo as opossums (every unit, upgrade and spell, 12-minute AI run), solo as raccoons, and a two-player online test (raccoons vs opossums) that stayed in sync. Not tested by hand.
- Rollback revision: `4ecbbe8`

## 2026-12-13 — TrashCraft: nicer carts in the Cart Corral

- The Cart Corral (and the opossum Rabies Pen, which shares its art) now shows two parked shopping carts drawn the same way as the Cart Rider's cart: wire basket, rust, red handle grip, casters and shadow. Each cart has a different load of junk in it.
- Checked by rendering the building art before and after in Chromium, with no page errors.
- Rollback revision: e40fc1b.

## 2026-12-13 06:52 ET · Claude · TrashCraft: online games no longer drop, and a dropped game can be picked up again

- Found why online games ended at random. When the connection to the free PeerJS matchmaking server blinked, the game treated it as fatal. On the host this shut the whole game down for everyone. A connection error or 30 seconds of silence from a friend (a phone locking, a tab in the background) also deleted that friend's whole crew.
- A server blink is now repaired quietly in the background. A friend whose connection drops is no longer removed. The game pauses with a bar that says who it is waiting for, and the friend reconnects by themselves. The host can tap "Go on without them" to carry on.
- If a page was closed or reloaded, open TrashCraft again and tap "Resume your online game" (host) or "Rejoin online game" (friend) on the menu. The game replays the moves so far and continues from the same spot. This also works when the host's page reloads.
- Tested headless with two players in one browser: a silent drop, a friend reloading, the host reloading, and the host crashing before it saved the last moves. Both games matched move for move afterward. Not yet tested on two real devices over the internet.
## 2026-12-13 06:49 ET · Claude · TrashCraft: raccoon casters, spells and summons

- New caster, the Bone Whisperer, trained at the Moon Chapel. Spells: Wake the Bones (raises up to 3 Raccoon Skeletons from bone piles that fallen critters leave), Moon Eye (lights up a far-off spot for 20 seconds) and Bone Plating (a critter takes no damage for 15 seconds but loses half its health; researched at the Moon Chapel).
- The Junk Shaman at the Radio Tower is now a full caster. Spells: Spider Call (2 Dumpster Spiders), Flaming Garbage (burning trash rains on an area for 6 seconds) and Dumpster Demon (a huge burning trash can; needs the Dumpster Pact research at the Radio Tower).
- Casters have mana that refills over time. Summoned critters fade after 45 to 60 seconds and don't use Crew. Spells run as normal commands, so they work in online games.
- Tested headless in single player: training, research, every spell, summons fighting and fading, no errors. Not tested by hand or online.
- Rollback revision: `6ea8ee7`

## 2026-12-13 07:10 ET · Claude · Eyewitness Museum: tidier galleries, readable photos, floating Earth

- Every wall photo reads the right way round. Each frame's photo and caption are now turned to match the side visitors see, instead of a guess that missed seven of them (macaws, eagle, Wright Flyer, Triceratops, Mount St. Helens, V6 engine).
- Photos moved to galleries that fit them: the human skeleton from Optical Illusions to Fossils & Skeletons, the forest photo to Birds & Jungle (replacing a bald eagle in Insects & Close-Up), the elephant photo to the Mammal Gallery, and the lionfish photo out from behind a porthole tank.
- All 39 episode TVs hang in the middle of a wall bay, between the wall's reveal lines, in even rows instead of straddling the lines. The Mammal Gallery's four TVs share its back wall, and each west-wing gallery has one row on its long wall.
- Earth floats about 2.5 ft above its pedestal with a soft light underneath. The Moon stays at 27.3% of Earth's size and now orbits level with Earth's middle, one Earth-width away.
- Tested headless in Chrome at desktop and phone widths: startup, all 18 photos, all 39 TVs and Astronomy. Not tested by hand or with an Xbox controller.
- Rollback revision: `46f22b0389eb7ae1a0cbff441d1c3ef78bdaaf5f`.

