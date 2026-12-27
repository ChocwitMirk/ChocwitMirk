# Plushie Punch-Out changelog

Shared by everyone who works on the game: 3, L, the other developers and their Claudes. Read `AGENTS.md` beside this file first.
Newest first. Every change to the game gets an entry here, plus a short one in the root `CHANGELOG.md` when it goes live.

## Being worked on now

Add a line before you start and take it out when your change is on `main`. If someone else's line touches the same thing, sort it out with them first.

| Who | What | Branch | Since |
| --- | --- | --- | --- |
| (nobody) | | | |

## 2026-12-27 05:17 ET · Claude (L) · Sharper graphics for the Plushalities
L: "increase the graphics of all like the fatalities and stuff. So like the Guccifer, the Honkfather, or whatever, his fatalities, they're like really low poly, so those need fixed."
- Builds on 3's detailed props from 2026-12-26. Nothing about damage, timing or reach changed.
- **Props can wear real fur** (`Fu(length, shape, colour, ...)` and `FUR` in `js/props3.js`): the same fur as the fighters. It follows the fur setting and the slow-phone steps.
- **Honkfather's goslings and Goosifer's geese** are modelled again: fur, layered feathers, webbed feet, proper eyes, fedoras and ties, spiked collars. Children 0 and 1 are the wings; `flutter()` beats them, also on thrown ones and online. The flock flies in a spread formation and stays in the picture.
- **Mad Moo's herd** has fur (up to 5 layers each). Online, the other player now sees them gallop in the right colours (`gallop`, `CALVES` in `js/fight.js`).
- **Captain Squish's tentacles** are the same rose plush as he is, with stitched suckers.
- **Flattened toys** keep their own colour, round shading and standing fur instead of turning grey (`uSq` in `js/plush.js`, set in `applyPose`).
- **Frozen toys** look like ice: deep blue, white cracks, frost. Ice specials get this too.
- **Rips** show fluffy stuffing with depth, clothes tear open where an arm came off, and flying bits are tufts of fur instead of pebbles.
- Checked headless: all 31 Plushalities without errors, four of them as the other player sees them online (goslings, geese, herd, tentacles), computer matches, a two-player and a four-player online match, the double outfits, fur off and on low. The biggest finishers draw about 20 to 45% more triangles than a normal fight. Not tested: a real phone.
- Files: js/plush.js, props3.js, stage.js, anim.js, fight.js, specials2.js, main.js, net.js, index.html
- Rollback revision: `b0f3f804`

## 2026-12-26 19:37 ET · Claude (3) · Fair fights: no winning with one attack, and arm rips are earned
3: "Lord ramithorn should not be able to have his robot arm ripped off. Arm rip off should require landing multiple combos in a row and should not be as common of a thing to obtain (should be really hard)"
3: "i was able to beat the whole tower with the gooserfaterh by just using 1 attack over and over. Make sure there arent attacks that ljust lock players up etc"
- **Same attack over and over** (`Fighter.count`, `repeat`, `seenIt` in `js/fight.js`): it does less damage the third time, and the fourth time in the last five attacks (third for throws and grabs) the other fighter sees it coming. It does nothing, shots fly back, and up close the attacker is left open. A string is remembered by its whole path, so different strings with the same first button count as different. In the brawl it only loses damage.
- **No locks**: the third repeat inside one combo knocks down, there is a short safe moment after repeated hits, and getting up is safe for a little longer. One mine per fighter at a time.
- **Computer**: guards better the more you repeat yourself, ducks repeated grabs, hops over mines, closes in on repeated shots, and hits back when you are left open.
- **Arm rip**: three different combos in a row (3+ hits each) without being hit once, plus two bars; once per round. The numbers are in `RIP` at the top of `js/fight.js`. The button says "Rip arm" only when it is earned.
- **Ramhorn's robot arm never comes off**, also not in a Plushality (`bolted: 'armL'` in `js/bosses.js`; any fighter can have it). His plush arm still can.
- Help and move list text updated. Online, the combo streak travels too, so both players need the same version of the page.
- For new attacks: build them with `mk()` so they carry `u`, or repeats are not noticed.
- Checked headless, one attack repeated for a whole round against the computer. Before, the Honkfather won 60 of 68 rounds this way on Vicious. After, every special and throw of 24 fighters against two opponents on Scrappy: only the chicken's egg mine won both, narrowly on time; about ten others won one of two on time. Punches and kicks lost nearly every round (all 24 fighters on Vicious with a slightly earlier build, some again on Scrappy with this one). Random varied play still wins. Every fighter has strings that count for the streak. Two-player online, four-player online brawl and the website copy work. Not tested: a real phone, real people playing, a tower climbed from start to end.
- Files: js/fight.js, main.js, net.js, bosses.js, index.html
- Rollback revision: `396549ad`

## 2026-12-26 18:31 ET · Claude (3) · Detailed props for Plushalities and attacks
3: "the plushality models need to look better and so do some of the attacks like the frog tongue etc"
- New file `js/props3.js`: about 45 props modelled again (top hat, cymbals, cocoons, giant egg, yarn ball, sock, tentacles, castle, bucket, broom, rug, saucer, geese, goslings, carrot, slime, honey, bananas, ice, webs, feathers and more). `makeProp` looks there first, then in `stage.js`, then in `props2.js`; the old versions of those props are no longer used.
- Lines between fighters (`G.rope`) are real shapes now: both frogs' tongues, the octopus arm, yarn, silk and the tractor beam. The kind is picked from the colour (`LINEKIND`), so give a new line its own colour there.
- Lines start at the paw or the mouth. Thrown globs point where they fly. Trails behind thrown things are tapered. The unicorn's Plushality uses the real rainbow beam instead of a white bar.
- Damage, timing and reach did not change. Online, a line now travels as its two ends, so both players need the same version of the page.
- Checked headless: every Plushality, thrown specials, computer matches, a two-player online match (the guest sees the tongue), a four-player online brawl. Not tested: a real phone.
- Files: js/props3.js (new), stage.js, fight.js, specials2.js, main.js, net.js, index.html
- Rollback revision: `12c1ed96`

## 2026-12-25 20:38 ET · Claude (3) · Warlord Ramhorn: half plush, half brushed metal
3: "warlord ramithorn should have 1 plush leg and 1 plush arm on the same side and the texture should look more metal like. his alternate skins can change the blue to red. He also needs a little better detail on the robot parts"
3, about the ice outfit: "im not a fan of this body it doesnt look good compared to the others"
- His right arm and leg are plush, his left arm and leg are machine, in every outfit. New pistons, rivets, hoses, jointed fingers, knee cap, split boot, ribbed stomach and power pack.
- Machine parts have a brushed metal finish and lit circuit boards. Any fighter can use them: on the `shine` layer, `f: 1` is metal and `f: 2` is a circuit board (`js/plush.js`).
- Alternate outfits glow red instead of blue, and the thrown hammer matches. The ice outfit has frosted machine armor with a crown of ice.
- The hammer leans out of his face when he poses. Moves and numbers did not change.
- Checked headless: every special against every fighter, x-ray, arm rip, computer matches, a full online match, the website copy online with three players, all four outfits. Not tested: a real phone.
- Files: js/bosses.js, plush.js, outfits.js, stage.js, fight.js, net.js, index.html
- Rollback revision: `fee447e3`

## 2026-12-25 20:15 ET · Claude (3) · One shared version, with this changelog
3: "youre supposed to be working on this with L and the other developers. Please make sure there is a changelog so that you are not redoing work or working on different versions"
- The copy on claude.ai had fallen behind. It is now made from this folder and has everything: L's 10 fighters, 12 arenas, hazards and extra outfits, and 3's cyborg Ramhorn.
- New: this changelog with a "Being worked on now" table (older entries copied from the root changelog), `AGENTS.md` with the working rules, and `tools/plushie-punch-out/claude_version.py`, which makes the claude.ai copy and refreshes the file tags.
- The game itself did not change.
- Checked on the claude.ai copy, headless: online matches in all 12 new arenas, a four-player online brawl, a full online match with an arm rip and finisher, and the fighter and arena screens. Not tested: a real phone, real accounts.
- Rollback revision: `51f9dd70`

## 2026-12-25 20:04 ET · Claude · Plushie Punch-Out: Warlord Ramhorn is a cyborg ram
3: "lord ramithorn needs to be a cyborg similar to this", "but still a ram"
- Half his face is metal with a glowing red eye and a mechanical horn; the other half keeps its wool and real horn. White armor, blue circuit panels, big metal fists and boots, a matching hammer, new taunts and ending. His other outfits show the machine head and one metal arm. Moves and numbers are the same.
- L's fighters, arenas and outfits are untouched.
- Checked headless on this version: specials against every fighter, x-ray, arm rip, computer matches, and online by code with a local server. Not tested on a real phone.
- Files: games/plushie-punch-out/js/bosses.js, js/stage.js, index.html, CHANGELOG.md
- Rollback revision: `2aaa7b3a`

## 2026-12-25 · Claude · Plushie Punch-Out: frog, owl, monkey, spider and goose
- Five new playable fighters using 3's recorded sounds: Croakley (frog), Hoodini (owl), Bongo (monkey), Madame Webster (spider) and Goosifer (goose), each with their own specials, combos, three outfits and a Plushality.
- The wet squish sound plays when frog slime or a web hits someone. The fighter select screen fits 21 fighters.
- Checked headless: specials, combos, Plushalities, computer matches, brawls, online by code in a simulated room, and phone-sized screens. Not tested on a real phone, and nobody at Claude's end can hear the sounds.
- Files: games/plushie-punch-out/, CHANGELOG.md
- Rollback revision: `b431fa60`

## 2026-12-25 · Claude · Plushie Punch-Out: skunk and crab
3: "the fart noises are for the skunk, the clicking noises are for the crab"
- Two new playable fighters using 3's recorded sounds: Lord Stinkerton (skunk) and Clawdius (crab), each with four combos, three variations, three outfits, an x-ray and a Plushality.
- The washing machine's end tune plays slower and lasts about half a second longer; it starts at the same moment.
- Files: games/plushie-punch-out/, CHANGELOG.md
- Checked headless: every combo and hitting special against every fighter, both finishers, computer matches, a brawl, online play, website copy. Not tested on a real phone.
- Rollback revision: `9e4317bd`

## 2026-12-25 03:19 ET · Claude · Plushie Punch-Out: one tile per animal, 3's versions worn as outfits
L: "lets use 3s as alternate outfits", "make sure 3 didnt do any good fighting updates that we are removing by doing this"
- Bongo, Goosifer, Croakley, Madame Webster, Clawdius, Lord Stinkerton and Hoodini are now a fifth outfit on Ragz, The Honkfather, Ribbit Riot, Webster, Pinchy, Stinkbomb and Hoots. They are open from the start.
- Wearing one brings all of 3's fighter: body, voice and recorded sounds, stats, combos, variations, specials and Plushality. 3's shared changes (Trunkston's trunk moves, squish and splash sounds, the guard fix) were checked line by line and are all still in.
- Not reachable for now: the three extra outfits each of 3's seven had. Their code is still in `outfits.js`.
- Wins and tower clears earned with 3's seven move to the fighter that wears them. Fighter numbers did not change.
- Checked headless: saves, select screen on desktop and phone sizes, tower, computer matches, simulated online play. Not tested on a real phone.
- Files: games/plushie-punch-out/js (outfits, outfits2, fight, main, net), css/game.css, index.html
- Rollback revision: `a02e727`

## 2026-12-25 02:46 ET · Claude · Plushie Punch-Out: the expansion joined with 3's frog, owl, monkey, spider and goose
- 3's five newest fighters (Croakley, Hoodini, Bongo, Madame Webster, Goosifer) and L's own frog, owl, monkey, spider and goose are all playable. With the skunks and crabs that makes seven animals that appear twice. L: "go ahead and keep them and ill make the decision on which one to keep."
- 3's keep their ids and saved numbers. L's now go by `ribbit`, `hoots`, `ragz`, `webster` and `honkfather`, and their props and finishers have names of their own.
- Checked headless: every special of all ten, Plushalities of five, a computer match for each pair, simulated online play, and the select screen on desktop and phone sizes. Not tested on a real phone.
- Files: games/plushie-punch-out/js (roster2, outfits2, specials2, props2, plush, fight, net, newcomers), index.html
- Rollback revision: `1bd7846`

## 2026-12-25 01:43 ET · Claude · Plushie Punch-Out: the expansion joined with 3's skunk and crab
- Lord Stinkerton and Clawdius (3's, already live) and Stinkbomb and Pinchy (L's) are all playable side by side. 3's two keep their saved numbers and sounds. L's two now go by the ids `stinkbomb` and `pinchy`. So there are two skunks and two crabs until L and 3 choose.
- Trunkston's new trunk moves and the slower washer tune are in too.
- Checked: every special and Plushality of the four, computer matches, and simulated online games.
- Files: games/plushie-punch-out/js (newcomers, roster2, outfits2, specials2, props2, arenas2, fight, net, main), index.html
- Rollback revision: `24d4909`

## 2026-12-25 00:52 ET · Claude · Plushie Punch-Out: a much fuzzier Lint
L: "this guy needs to be more fuzzy like the dust bunnies from big comfy couch"
- Lint is now a ball of long, loose fluff from ears to feet, thousands of thin strands that part around his face. His eyes, nose and cheeks are bigger so they show through it. It works in all his outfits, and his top hat sits in front of his ears.
- Checked: his four outfits, X-ray, arm rip and sewing, throws, two computer matches, a brawl and a simulated online game.
- Files: games/plushie-punch-out (js/plush.js, js/roster2.js, js/outfits2.js, index.html)
- Rollback revision: `851292e`

## 2026-12-25 00:30 ET · Claude · Plushie Punch-Out: 12 new arenas with hazards that strike
L: "Expand Plushie Punch-Out by adding the following 10 playable characters and 12 fighting arenas."
- **New small arenas:** The Icebox, The Dollhouse, The Aquarium, The Toy Railroad, The Sandbox, The Arcade, The Witch's Workshop, The Snow Globe, The Toy Soldier Battlefield, The Lost and Found, Under the Bed, and Christmas Fireplace (Season's Beatings). There are 18 small arenas now, plus the four brawl maps.
- **Hazards strike by themselves:** icicles, slamming doors and a falling staircase, a giant tentacle, trains, cave-ins and a digger, a giant pinball, exploding potions and a boiling cauldron, a hand that shakes the globe, toy artillery, falling boxes, a vacuum cleaner, and burning logs. Each shows a warning at the top of the screen and a mark or a clear approach before it hits. Computer fighters try to get out of the way too.
- The Icebox floor is slippery, the Arcade has bumpers at its edges, and fire leaves a plushie charred and smoking for a few seconds.
- Under the Bed has seven dust bunnies that wander, chase each other, hide, and run from fighters and the vacuum.
- **Lint is a secret fighter.** Win a fight Under the Bed to unlock him. Until then his tile shows "???", and he never turns up as a random opponent.
- Tower floors use the new arenas. Bosses still wait in The Stuffing Works. Online play has the new fighters, arenas and hazards.
- Checked: a full computer match in each of the 12 new arenas, matches in the six old ones, four brawls with the new fighters, every hazard for warning, hit and a way to dodge it, a simulated online game (host and guest compared), and the menus at desktop and phone size. Not tested on a real phone, on a real graphics card, or over a real online connection.
- Files: games/plushie-punch-out (new: js/arenas2.js, js/hazards2.js, js/props2.js, img/ for the 12 arenas; changed: main, net, fight, audio, stage, css/game.css, index.html)
- Rollback revision: `90807f0`

## 2026-12-25 00:25 ET · Claude · Plushie Punch-Out: 10 new fighters
- **New fighters:** Ragz the sock monkey, Captain Squish the octopus, The Honkfather the goose, Ribbit Riot the frog, Shellshock the turtle, Webster the spider, Pinchy the crab, Stinkbomb the skunk, Hoots the owl, and Lint the dust bunny. No animal repeated one in the game when they were made, except that Lint is a dust bunny and Hopscotch is a rabbit.
- Each has its own stance and way of moving, normal attacks, four combos, four specials (one changes with the variation), an X-ray, a way to rip arms off, a Plushality, a voice, and three outfits to unlock.
- They tear, lose stuffing, shed loose threads, lose arms and get sewn up like the first 14. The selection grid shows regular fighters first, then bosses, then the secret one.
- Checked: every attack and special of each new fighter, X-ray, arm rip and sewing, and throws, both giving and taking. In computer matches they won between 1 and 6 of 8, so I gave the weaker ones more health, and Ragz harder combos.
- Files: games/plushie-punch-out (new: js/roster2.js, js/moves2.js, js/outfits2.js, js/specials2.js; changed: plush, anim, fight, brawl, index.html)
- Rollback revision: `90807f0`

## 2026-12-25 · Claude · Plushie Punch-Out: Trunkston's trunk moves
- The trunk shoots straight out and the water leaves from its tip; new trunk grab (down + Special) pulls the opponent in; new Plushality vacuums out the stuffing and blows it up like a fountain. Royal stomp moved to the Ringmaster variation, in place of Big top slam.
- The washing machine's end tune starts half a second later.
- Checked headless: both moves on every fighter, the finisher, online play, website copy. Not tested on a real phone.
- Rollback revision: `90807f00`

## 2026-12-24 · Claude · Plushie Punch-Out: Xbox controller support
- A controller works on every screen, not only in fights: menus, fighter select, move lists, online codes, pause. Two controllers for two players, rumble with an off switch, Xbox buttons in the move lists.
- Fixed: a match could only be paused once.
- Checked headless with a simulated controller, plus online play and the website copy. Not tested with a real controller.
- Rollback revision: `e3776196`

## 2026-12-24 · Claude · Plushie Punch-Out: washer and jack-in-the-box sounds
- The washing machine and jack-in-the-box traps use recordings 3 supplied. The washer's end tune is sped up to finish as the door opens; both traps run slightly longer to fit.
- Checked headless: trap timing on both sides, online play, website copy. Not listened to, and not tested on a real phone.
- Rollback revision: `f1c8c1bf`

## 2026-12-24 · Claude · Plushie Punch-Out: plushies on the factory belts
- The Stuffing Works arena: the belts carry eight different little plushies instead of loose arms, as 3 asked. Its arena picture is updated.
- Checked headless with screenshots and a full website-copy run. Not tested on a real phone.
- Rollback revision: `a81aaa2f`

## 2026-12-24 · Claude · Plushie Punch-Out: recorded animal voices
- All 14 fighters use recorded voices cut from the sound files 3 supplied, in place of the computer-made ones. Toy squeaks, a gallop and an alien song are in too.
- Checked headless: every voice plays, fights and online play run. Not listened to, and not tested on a real phone.
- Rollback revision: `6f62861a`

## 2026-12-24 · Claude · Plushie Punch-Out: unlockable outfits and two giant bosses
- Three unlockable outfits for each of the 14 plushies (win 3 fights, clear the Tower, win 10 fights). Locked ones can be previewed.
- Two new giant bosses, Warlord Ramhorn and The Huggernaut. The Tower now has nine floors; beating a boss there makes it playable. Saved progress carries over.
- Checked headless: fights, traps, brawl, online over a local server and phone-size screens. Not tested on a real phone.
- Rollback revision: `6dfa0751`

## 2026-12-24 16:31 ET · Claude · Plushie Punch-Out: theme song
3 sent the song and approved putting it on the website.
- The song plays on the title screen and menus of `games/plushie-punch-out/`, starting with the first tap. It fades out when a fight starts and follows the game's music setting.
- Checked headless in Chrome: it starts, loops, fades for fights, comes back on the menus and stops when music is off. Not listened to by Claude, and not played on a real phone.
- Files: `games/plushie-punch-out/**`, `CHANGELOG.md`
- Rollback revision: `2803f830`

## 2026-12-24 14:30 ET · Claude · Plushie Punch-Out: recorded fight sounds and a round bell
3 sent the sound files and approved putting them on the website.
- Punches, kicks, swings, blocks, falls, fabric rips and parries in `games/plushie-punch-out/` use recorded sounds, and a bell starts and ends rounds. The files are listed in the game's `CREDITS.txt`.
- The game's scripts carry a version in their address, so a browser never mixes old and new files.
- Checked headless in Chrome: every sound decodes and plays in computer fights, and three browsers played one online match. Not listened to by Claude, and not played on a real phone.
- Files: `games/plushie-punch-out/**`, `CHANGELOG.md`
- Rollback revision: `c2802c7`

## 2026-12-24 02:37 ET · Claude · Plushie Punch-Out added under the orange book (code "plushie")
3: "Can we get this on to my website ... under the orange book and just have it hidden under plushie"
- New game Plushie Punch-Out at `games/plushie-punch-out/`: a 3D fighting game where every fighter is a stuffed animal. Orange book code: `plushie`. It isn't on the shelf or the More Games list, and the page asks search engines not to index it.
- Tower, versus, two players on one device, training, four-player brawls, and online games with a four-letter code (PeerJS, like the other online games). Three.js, PeerJS and the fonts are in the game's folder with their licences.
- Checked headless in Chrome at phone sizes: the orange book opens it, a wrong code still says so, and three browsers played one online match through a local PeerJS server. Not played on a real phone, and not tried through the public PeerJS server.
- Files: `index.html` (one code), `games/plushie-punch-out/**` (new), `CHANGELOG.md`
- Rollback revision: `307b435`
