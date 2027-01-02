## 2027-01-02 15:00 ET · Tim · Looting Legends v0.7.566, server 0.0.257: small screens with a controller, and staying in the saddle
Five jobs. No new rules, prices or balance.
- **With a controller in a window of up to 1280 x 800,** as on a Steam Deck, the small words are bigger: spell cards, life bars, wheel, hints, backpack (M58, [1614](https://github.com/ChocwitMirk/ChocwitMirk/pull/1614)).
- **Online, changing class while riding** no longer throws you off, and your pets stay where they are (M63, [1614](https://github.com/ChocwitMirk/ChocwitMirk/pull/1614)).
- **Sign in through Steam,** still off by default: the button shows on a phone now, and it goes on when Steam's confirmation ran out (M59, [1611](https://github.com/ChocwitMirk/ChocwitMirk/pull/1611)).
- **Reports:** the Mages' Guild played to the end by both classes, all right (M62). A draft of the facts a store page asks for; nothing was sent (M61).
- Files: `games/looting-legends-playtest/index.html`, `server/src/pets.mjs`, `server/src/steam.mjs`, `server/test/`, `server/handoff/M58.md`, `M59.md`, `M61.md` to `M63.md`, versions, `TASKS.md`, `HANDOVER.md`.
- Checked: @@CHECKED@@
- Not checked: a real Steam Deck or controller, real Steam, CM's server.
- Rollback revision: `b31a9d51`. Branch `claude/looting-legends-v0.7.566`.

## 2027-01-02 13:10 ET · Tim · Looting Legends v0.7.565, server 0.0.256: nothing from other websites, and the way to Steam
Seven jobs. No new rules, prices or balance.
- **The page loads nothing from other websites any more.** Three.js, PeerJS and the fonts come from our own folder, in the same versions, with their licences. Single player now works when those websites don't (M57, [1604](https://github.com/ChocwitMirk/ChocwitMirk/pull/1604)).
- **97 MB less in the game's folder** (412 to 315 MB), and nothing looks or sounds different: models and pictures that lay there many times lie there once (M60, [1610](https://github.com/ChocwitMirk/ChocwitMirk/pull/1610)).
- **Inside a hat:** when the camera gets into somebody's hat or helmet, that is left out of the picture (M64, [1610](https://github.com/ChocwitMirk/ChocwitMirk/pull/1610)).
- **Credits:** the horse and the rabbit have theirs on the Info page. It was missing.
- **Sign in through Steam,** for whoever runs a server and wants it: off until `server.ini` says so (M53, [1603](https://github.com/ChocwitMirk/ChocwitMirk/pull/1603)). The login box then has a button. The first time you pick an account name or link the account you have; all characters stay (M54, [1605](https://github.com/ChocwitMirk/ChocwitMirk/pull/1605)). No Steamworks account is needed for this.
- **Update day** fits the small step from v0.7.561 now. Practised there, back and there again: nothing lost. The table for Steam leaves the database's version alone, so the easy way back to the old server stays open (M51, [1606](https://github.com/ChocwitMirk/ChocwitMirk/pull/1606)).
- **A first Windows app** to try, source only, in `tools/looting-legends-app`: single player, or a server's address. 318 MB to download. Nothing is published (M55, [1609](https://github.com/ChocwitMirk/ChocwitMirk/pull/1609)).
- CM's server still has 0.0.252 and was not touched.
- Files: `games/looting-legends-playtest/index.html`, `games/looting-legends-playtest/lib/`, `server/src/`, `server/test/`, `server/*.md`, `server/handoff/M51.md`, `M53.md` to `M55.md`, `M57.md`, `M60.md`, `M64.md`, `server/tools/one-of-each.mjs`, `games/looting-legends-playtest/assets/`, `tools/looting-legends-app/`, versions, `TASKS.md`, `HANDOVER.md`.
- Checked: 1658 of 1658 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing. Each job was also tried by itself, see its note.
- Not checked: real Steam (only a pretend one), the app on Windows, CM's server.
- Rollback revision: `a8a60333`. Branch `claude/looting-legends-v0.7.565`.

## 2027-01-02 11:59 ET · Tim · Looting Legends v0.7.564, server 0.0.255: Settler's Isle, pets and the farm by thumb
Three jobs, from playing it all on a phone-sized page and with a controller. No new rules, prices or balance.
- **In your field** the button plants, waters and harvests first, and no longer offers "Ride" because a wolf stands near (M49, [1602](https://github.com/ChocwitMirk/ChocwitMirk/pull/1602)).
- **On a phone** the window for your pet's name stands at the top, clear of the keyboard, with names big enough to tap (M49).
- **"No farming with enemies near"** says how to put the hoe away and fight. Long spell names such as "Wound Cleansing" keep their last letter (M44, [1601](https://github.com/ChocwitMirk/ChocwitMirk/pull/1601)).
- **The help** says how to keep a fallen pet, and that online nobody builds within 12 metres of somebody else's building. [What is new since Christmas](server/handoff/whats-new-since-christmas.md) goes up to v0.7.563 (M52, [1599](https://github.com/ChocwitMirk/ChocwitMirk/pull/1599)).
- Every chapter of Settler's Isle can be finished by thumb. One thing waits for CM: on a phone, Slash misses what stands beside or behind you (see `server/handoff/M44.md`).
- Files: `games/looting-legends-playtest/index.html`, `server/test/`, `server/handoff/M44.md`, `M49.md`, `M52.md`, versions, `TASKS.md`, `HANDOVER.md`.
- Checked: 1642 of 1642 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing. Each job was also played on the real page, see its note.
- Not checked: a real phone or controller, a real graphics card.
- Rollback revision: `e2efbd52`. Branch `claude/looting-legends-v0.7.564`.

## 2027-01-02 10:30 ET · Tim · Looting Legends v0.7.563, server 0.0.254: the controller, caves, new players, and saving in Safari
3: "Yes always merge everything and make them live when I have you working this way"
Nine jobs in one release. No new rules, prices or balance.
- **New players online:** no rat has its home within 25 m of the spot where they stand any more. In one server start out of fifteen it killed newcomers who just stood there (M40, [1592](https://github.com/ChocwitMirk/ChocwitMirk/pull/1592)).
- **Lootalulu's cave near 116, 190:** you no longer get stuck in the wall, and no longer come up through the roof (M38, [1590](https://github.com/ChocwitMirk/ChocwitMirk/pull/1590)).
- **Controller:** while building, its list of buttons stands at the side (M37, [1584](https://github.com/ChocwitMirk/ChocwitMirk/pull/1584)), and the chat keeps clear of it. Southpaw holds for menus, backpack, letter board and every text. Down goes from your shoes into the backpack. No more message "null" when you put something down online (M43, [1595](https://github.com/ChocwitMirk/ChocwitMirk/pull/1595)).
- **Playing alone in Safari or on an iPhone:** such a browser clears saved games you haven't played for a week. The game says so and where to save yours to a file (M48, [1596](https://github.com/ChocwitMirk/ChocwitMirk/pull/1596)).
- **A broken line on a turtle:** the turtle swims on, and you stand at the pier it was going to. **A field nobody touched for 30 days** still becomes plain ground, but its owner is told (M46, [1594](https://github.com/ChocwitMirk/ChocwitMirk/pull/1594)).
- **Animals:** the backpack names the pets you left on another island, and news of a fallen pet's body waits until you can see the place (M42, [1589](https://github.com/ChocwitMirk/ChocwitMirk/pull/1589)).
- **Small things:** the clothes window beside the backpack on an upright iPad, the whole way to a quest on the smallest phones, harvests counted as one says it (M41, [1587](https://github.com/ChocwitMirk/ChocwitMirk/pull/1587)); pictures for torches, candles and lamps.
- **For whoever keeps the original maps:** `server/tools/keep-map-fixes.mjs` puts our map changes into a fresh map file (M39, [1585](https://github.com/ChocwitMirk/ChocwitMirk/pull/1585)).
- The page and the server should go out together. CM's server still has 0.0.252 and was not touched.
- Files: `games/looting-legends-playtest/index.html`, `server/src/`, `server/test/`, `server/tools/keep-map-fixes.mjs`, `server/handoff/M37.md` to `M43.md`, `M46.md`, `M48.md`, versions, `TASKS.md`, `HANDOVER.md`.
- Checked: 1637 of 1637 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing. Each job was also played on the real page, see its note.
- Not checked: a real controller, a real iPhone or iPad, Safari itself (only its engine), Firefox, CM's server.
- Rollback revision: `79881685`. Branch `claude/looting-legends-v0.7.563`.

## 2027-01-02 07:18 ET · Claude · GCA V1 v1.0.317: people who talk to you, and Story mode

Owner, with twelve recordings: "here are some sounds for random people that walk by. the flood guy needs to have a pink polo on and have little white dog with him. He needs to have dark greyish hoarse shoe shape hair (bald on top but not on sides) and he needs to be one of the first people you run into if you choose story mode"

- Six people of their own walk around town, one at a time: the Flood Guy (pink polo, horseshoe hair, little white dog on a leash), Gerald, Mildred, Tiffany, Randy and Big Tony. They walk up to you, turn to you and talk in their own recorded voice, two recordings each. Walk away and they stop at the next pause, come back and they go on from there.
- New Story card on the home screen: the open city where the Flood Guy finds you first, then the others.
- New in the wardrobe: a pink and a black polo with a real collar, and the Bald on Top hair.
- Leashes ("the leash isnt line up properly"): the hand closes round a handle loop, and a soft leash hangs from it to the back of the dog's collar. Everybody who walks a dog has it, in the hand on the dog's side (`gcaLeash`).
- Includes v1.0.316 (below).

Files: games/gca-v1/index.html (gcaFolk, collar() in gcaTrim, ring() in gcaHair), games/gca-v1/assets/voice/folk-*.mp3, games/gca-v1/assets/modes/story.webp.
Checked (headless): Story and Free Roam start, the Flood Guy comes first and reaches the player from most places (8 of 9 starts within 10 seconds), talking, pausing, going on, the pause menu, the next person, the dog and its leash, all twelve recordings decode, home screen on a computer and a phone size.
Not tested: how the voices sound, a real phone, online, by hand. Only the player who is walked up to hears and sees these people.
Rollback: revert the merge; the version before is v1.0.315.
Branch: claude/gca-v1.0.317-talking-people

## 2027-01-02 02:20 ET · Claude · GCA V1 v1.0.316: characters much closer to your picture
3: "youre getting there but the characters still need to look significantly better"
3: "get the models as close to that picture i sent as possible"
3: "the necks / chins need some work to look better"
- **Necks and chins:** the jaw runs in one round line from the cheeks to under the chin, all the way round, with no ridge, dark band or corner. The neck is clearly visible, goes smoothly into the shoulders and has soft cords, collarbones and a little shade under the chin (`gcaFace.chin`, `jaw`, `gcaBody.neck`).
- **Skin:** warmer colour, pores, small differences in tone, fine hairs on arms and shins from close by, and soft edges where light turns to shade (`gcaBody.SKIN`, `SOFT`, `live`). The skin you start with gets it too; the game used to leave that one colour out.
- **Hands** have four separate fingers and a thumb with joints, nails and creases, also in first person (`fingers()`).
- **Bodies:** thicker arms, bigger chest, clearer stomach muscles, kneecaps and thighs, slimmer ankles.
- **Faces:** rounder eyes closer together with lids and a glint, angled brows made of hairs, a slimmer nose, neater lips, smaller and lower ears. The edge of the face no longer shows.
- **Hair** is made of strands on most styles. The buzz cut is short fur that fades out down the sides (`strands`, `hairShell`, `hairCover`).
- **Shoes are real sneakers:** a textured sole, panels, stitching, metal eyelets, crossed laces and a tongue (`sneaker()`). Everybody's, also your starting pair.
- **Clothes:** round knitted collars, sleeves that don't flare, straight jeans that fall over the shoe, softer folds, boxers with a striped waistband, and shirt pictures as big as a real print.
- Fixed on the way: the torn vest of the police, glitter where two fingers touch, a small bump on one shoulder, and skin showing through tank tops while walking.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: side by side with the picture, 10 outfits front and back, 12 runners, 11 costumes, tank tops walking and running, police, a soldier, people in town, your own character in town and in first person, no page errors. Guns and a motorbike were checked before the neck and chin work, not after. Not tested: a real phone, online, by hand, speed on a real graphics card.
- Still different from the picture: eyes and mouth sit a little lower on the head, and hair and cloth are less fine.
- Rollback revision: `e04c3c7f` (v1.0.315). Branch `claude/gca-v1.0.316-better-characters`.

## 2027-01-02 05:56 ET · Claude · Jacko'd Up! v0.12.0 is on the site, with Trivia Mayhem
Levi: "Once this is done, go ahead and post it to the website."
- **New game at `games/jackod-up/`**: the whole party game show, plus the new trivia-only mode (413 questions, buzzers, steals, punishment stages). Open it with the orange book code `jacko`, or from More Games.
- Phones can join a host with a 4-letter code under PLAY ONLINE, each with its own buzzer. Browsers connect directly (PeerJS, no server of ours), so some mobile networks will refuse.
- One self-contained file. The source, questions and build script are in `studio-projects/jackod-up`.
- Files: `games/jackod-up/index.html`, `index.html`, `more-games/index.html`, `CHANGELOG.md`.
- Checked headless: the book code, the More Games link, trivia on desktop and phone sizes, the game's own test suites, and three browsers joined over WebRTC on one computer. Not tested: real phones, phones on different networks, real controllers, by ear.
- Rollback revision: `6c803a3e`. Branch `claude/jackod-up-v0.12.0`.

## 2027-01-02 02:12 ET · Claude · GCA V1 v1.0.315: the world looks better
3: "work on the overall graphics more [...] please clean up everything as much as possible"
- **Trees and street lamps are new models.** The box and lollipop trees are leafy trees and firs that sway a little, and the big orange lanterns are slim lamp posts. Same places, same size to bump into. A tree that comes between the camera and you opens up, so it doesn't hide you.
- **Houses and buildings:** siding, shingled roofs, dirt and shade at the foot of walls, windows that mirror the sky.
- **Ground:** greener lawns, warmer sand, worn asphalt with cracks, soft shade under every tree and beside every house.
- **Sky and sea:** heaped clouds with a lit side, a deeper blue, and blue water instead of milky.
- **Garages of bought houses** have the house's siding and shingles, and the second driveway has the same slabs as the first.
- **It draws faster in town than before:** the sky and the lawn are drawn last, only where nothing stands in front of them. Nothing new to download.
- How: `gcaScape` (`swap`, `thin`, `dress`, `shade`), `gcaLook.skyMaterial`, `realisticGround`, `waterMaterial`.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless (software graphics): walking, driving, Nuketown and Planet matches, day, dusk, night, and a phone-sized touch screen, no errors. Time to draw a picture: 11 to 26% less in town, suburbs and woods, 1% more by the sea. Not tested: a real graphics card, phone or controller, online, the old city (`?city=old`).
- Rollback revision: `62d46fba` (v1.0.314). Branch `claude/gca-v1.0.314-world-graphics`.

## 2027-01-02 02:10 ET · Claude · GCA V1 v1.0.314: the owner's helicopter sound
3: "here is the helicopter sound"
- **Every helicopter uses it:** the one you fly, the police ones and the army ones. The army's is a little slower and deeper.
- The recording swings from ear to ear, so it was made one even loop on whole blade beats. The game places it: on the side the helicopter is on, louder and clearer as it comes closer.
- The blades spin up and run down with the engine, and it is duller from the cockpit. You hear helicopters on match maps too.
- The made-up thump on top of the police helicopters is gone.
- How: `streetSound.rotors`, `gcaAmbience`, `rotor()` in `tools/gca-engines/bake.py`.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/gca-audio/` (`heli_blades.mp3` in, `heli_rotor.mp3` out), `tools/gca-engines/`, `CHANGELOG.md`.
- Checked headless: take-off, flying, cockpit, the menu, police and army helicopters near, far, left and right, a recording, and all car sounds again. Not checked: by ear, headphones, matches, online.
- Rollback revision: `a9b54584` (v1.0.313). Branch `claude/gca-v1.0.315-helicopter-sound`.

## 2027-01-02 01:42 ET · Claude · GCA V1 v1.0.313: characters shaped like your picture, with smaller heads and detailed bodies
3: "please make the characters have smaller heads and more detailed bodies"
3: "the chracters necks look terrible. I want them to look as close to this as possible" (with a picture)
- **Every width and height was measured against the picture**: the head is about 23% of the body's height, as in the picture (it was about 31%), and the neck, shoulders, chest, waist, hips, legs and shoes follow it. Build and height sliders still work.
- **The neck is new.** The skin between the head and the shoulders is cut out, and a short thick neck is sewn to the edge inside the body's own mesh (`gcaBody.neck`), so it runs into the shoulders without a seam, bends with them and takes skin colour and tattoos.
- **Bodies:** chest, stomach, navel, back, spine, shoulders, elbows and knees with soft shade in the creases (`gcaBody.RELIEF`, `bdAo`). The shape is in `gcaBody.build` (`LEG`, `WIDE`), `THICK` and `soft` (evens out the points and bone weights of the shoulders).
- **Faces:** rounder eyes a little closer together, smaller mouths, bigger ears, no dotted lashes on the natural setting.
- **Clothes** have folds at the elbows, armpits, belt, knees and over the shoes (`clFold`), collars sit higher, and shoes reach the ankle on a thicker sole.
- **People in town never got the smaller heads of v1.0.137 and v1.0.302.** They have them now (`gcaBody.head()`).
- Fixed on the way: teeth and scratches in the skin on the shoulders and chest, the gold chain sinking into the shirt on heavy people, a police officer's badge inside the head.
- The part of a person that counts as a headshot is as big as the new head.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: outfits on thin, normal and heavy people, standing and running, 11 costumes, two guns in hand, a motorbike, police, soldiers and people in town, no page errors. Not tested: a real phone, online, by hand, first-person arms, speed on a real graphics card.
- Rollback revision: `7f08c1d` (v1.0.312). Branch `claude/gca-v1.0.313-detailed-bodies`.

## 2027-01-02 01:50 ET · Claude · GCA V1 v1.0.312: buy a house and keep your cars in its garage
3: "You can buy a house as well and keep certain cars in the garage."
- **80 houses on the island are for sale**, $8,000 to $45,500 by size, with a FOR SALE sign by the drive. Buy one at its sign.
- **The garage is real.** When the house is yours its garage grows forward: room for two cars, or four where there is space beside the house (48 of the 80). The doors roll up when you drive or walk up. From the garage a doorway leads into the house.
- **Cars stay.** Park in the garage and get out: the car is kept, with its paint, upgrades and fuel. It stands there whenever you come home, also after closing the game. Leave it somewhere, blow it up or sink it, and it is back in the garage later.
- The key rack on the wall sends a car to the car garage downtown when you want its place. In any bedroom of your house you can sleep until morning.
- Your house can't be knocked down. It is on the map as "Your house".
- How: `gcaHomestead` (new, after `gcaIndoors`). Saved in `settings.data.gcaHomes['isle-' + number]`; the cars are in `gcaTune`'s list with `home` set to the same key. `gcaIndoors` leaves its garage room open at the front (`h.home.open`). The old city's homes (`?city=old`) use the same car list now, and cars stored there before move over.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: buying, too little money, driving in forwards and backwards and getting out, three cars at once, going away and coming back, paint and upgrades kept, a saved game loaded again, a match starting, seven houses, among them one on a hill and two that stand at an angle. Not tested: a real controller, phone or graphics card, online (friends see your house as an ordinary one), storing cars in the old city.
- Rollback revision: `bd26086` (v1.0.311). Branch `claude/gca-v1.0.312-buy-house`.

## 2027-01-02 00:54 ET · Claude · GCA V1 v1.0.311: a car garage with custom paint, upgrades and the fusion core
3: "There needs to be a garage you can take cars to and have custom paint jobs done and upgrades to them to make them faster or run longer without needing gas (eventually you can buy a fusion core that will power your vehcile without needing to buy gas but they are $100k)"
- **Glitch Customs**, on the south side of the big parking lot, with a wrench on the map. Drive into one of the three bays, stop and press E (X on a controller, the button on a phone).
- **Paint:** 22 colors or your own mix, five finishes (gloss, metallic, matte, pearl, chrome) and seven patterns (two stripes, wide stripe, side stripe, two-tone, painted roof, flames, checkers) in any color. You see it on the car before you pay. $200 and up. New paint also loses the cops. Bikes and the work trucks take a color, not a pattern.
- **Upgrades, three stages each:** engine ($2,500 / $6,000 / $12,000), tires and brakes ($1,500 / $3,500 / $8,000), fuel tank ($1,000 / $2,500 / $6,000: 1.5, 2.2 and 3 times as far). Damage fixed for $150.
- **Fusion core, $100,000:** that vehicle never needs gas again.
- **A car you pay for is yours.** The counter in the garage brings back any of your cars with its paint and parts, also after it was wrecked.
- **Gas costs money now**, about $60 for a whole tank. It was free, so a bigger tank or a fusion core would have been worth nothing. Filling up is X on a controller: Y always got you out of the car, so refueling could not be used there.
- How: `gcaTune` (the saved list `settings.data.gcaMyCars`; own, spawn, bring, park, set, apply) and `gcaGarage` (the building, its screen, its camera), `gcaCarKit.custom` for the paint. Others online are sent your car's paint.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: driving in and out, the whole screen with keyboard, a simulated controller and taps on a phone-sized screen, prices, leaving without paying, sedan 0 to 100 km/h from 4.6 s to 2.3 s and top speed from 146 to 189 km/h with every engine stage, gas use with each tank and the core, filling up with and without money, putting away and getting back a sedan, hatchback, coupe, sports car, motorcycle and dirt bike, no page errors. Not tested: two players online, a real phone or controller, the big uploaded vehicles (jeep, monster trucks, tank).
- Rollback revision: `c53caf1` (v1.0.310). Branch `claude/gca-v1.0.310-car-garage`.

## 2027-01-02 01:40 ET · Claude · GCA V1 v1.0.310: vehicle sounds untangled
3: "The vehicle sounds are all mixed up too it seems the start engine happens a lot when its not supposed to"
- **The engine start plays once, when you turn on a parked vehicle.** Not when you pull away, change gear, close the menu, take a car from its driver or line up for a race.
- What was wrong: the driving sound was a three-second rev-up dying away, over and over; every gear change played nine seconds of another engine; getting into a truck played eight engine starts in a row (81 seconds).
- **Every kind of vehicle has its own engine:** small cars, cars, police cars, sports cars, pickups, monster trucks, big trucks, the tank, diggers, the forklift, motorcycles and dirt bikes. It follows the revs and drops at each gear. Inside the car it is the same engine, duller.
- Tyres screech for as long as you slide, and stop when you do. Before, the clip began with five seconds of engine. The tank and diggers don't screech.
- The door no longer opens again after you have shut it.
- The helicopter's rotor is steady. It used to spin up and run down every eight seconds.
- How: `streetSound` (`ENGINES`, `LOOPS`), clips cut from the recordings already in the game by `tools/gca-engines/bake.py`.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/gca-audio/` (`eng_*`, `start_*`, `tyre_skid`, `heli_rotor`), `tools/gca-engines/`, `CHANGELOG.md`.
- Checked headless: all 13 kinds of vehicle, driving, gears, sliding, braking, stopping, the menu, getting out, taking a car from traffic, and a recording of a drive. Not checked: by ear, a real phone or controller, online.
- Rollback revision: `7660715` (v1.0.309). Branch `claude/gca-v1.0.310-vehicle-sounds`.

## 2027-01-02 00:37 ET · Claude · GCA V1 v1.0.309: every house on the island can be explored
3: "The houses and buildings should be able to be explored for weapsons etc."
3: "I also want to start having the main freeroam map be similar to the globe map in how you can go in and explore almost every house or building."
- **All 635 houses open up.** Walk to the front door and press the button (X on a controller), or sprint and it flies open. Inside are furnished rooms, up to 17 in the biggest, with a real upstairs in 303 of them. Each house has its own layout and stays the same every visit.
- **Things to search**: wardrobes, dressers, nightstands, desks, fridges, cupboards, bathroom cabinets, toolboxes, footlockers, gun cabinets, safes and weapon crates. They open when you search them. Guns, ammo, grenades, cash, food and bandages, and sometimes nothing. Safes, gun cabinets and crates always hold something.
- At least one gun lies about in nearly every house. A house fills up again ten minutes after you leave it.
- **13 weapon crates inside the buildings downtown**: bank, club, bowling alley, sports shop, hospital, police station, office building, both towers, bait shop and fish market.
- You can look and shoot out of the windows. At night the rooms are lit. Online, doors, searches and taken guns are the same for everybody.
- How: `gcaIndoors` (new, after gcaIsleTown). A house is still a solid block in the street's mesh until you come near; then its rooms are made over a few frames, and opening the door swaps the block for walls. At most three houses have rooms at once. `gcaIsleTown.house()` leaves a hole behind the painted door; `gcaCrate.inside()` places the indoor crates; one of `gcaNightLights`' four real lights goes to the room you are in.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: every house walked through on a grid (all rooms reached; 1 of 15,642 things to search is blocked), door, sprinting in, searching, stairs, night, a house shot down while open, a match starting, two players joined. Rooms take 15 to 30 ms to make. Not tested: a real controller, phone or graphics card, by ear, the old city (`?city=old`).
- Rollback revision: `27a7af7` (v1.0.308). Branch `claude/gca-v1.0.309-explore-houses`.
## 2027-01-01 21:30 ET · Claude · GCA V1 v1.0.308: a cleaner settings menu, and hidden cheats
CM: "the cheat menu needs to be hidden unless you type "cheats" inside the settings menu" and "also clean up the settings / pause menu, make it look better"
- **Cheats are hidden.** With the settings open, type `cheats` and the page opens. It hides again when the settings close; cheats you turned on stay on. On a phone, type it in the Code box. The developer window hides the page the same way.
- **New look**, matching the home screen: navy card, Lilita headings, yellow for what is chosen. The wood, parchment and grey styles are gone from this menu.
- **Pages are listed down the left side**, so the row of tabs no longer needs a sideways scrollbar. On an upright phone they are a row you swipe, and it follows the page you are on.
- Home screen and Resume no longer overlap; the version sits on one line next to the title. A page opens at its top.
- **Controller:** up and down pick a page, right goes into it, left comes back. LB, RB and B work as before.
- Names: "Camera" is "Camera & graphics", "Controls" is "List of controls".
- How: `Menu` (`showCheats`, `tabList`, `padLoop`) and the style block `gca-menu-css`.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless (software graphics): every page at 1600x900, 844x390 and 390x844, typing the word, typing it with the menu closed, the phone's Code box, the developer window, and a simulated controller. Not tested: a real phone or controller.
- Built on v1.0.307. Rollback revision: `fd9cea6` (v1.0.307). Branch `claude/gca-v1.0.307-settings-menu`.

## 2027-01-01 21:20 ET · Claude · GCA V1 v1.0.307: no body under you when you swim in first person
CM: "The body of your character shouldnt be seen when swimming if youre in first person because right now you see you back below you"
- **Swimming in first person** shows only the water. The swim stroke lies flat right under the camera, so you were looking at your own back.
- Third person, and looking down at yourself on land, are as before. Friends online still see you swim.
- How: `gcaSwim.unseen()` hides `hero.model` while you swim and the head is hidden.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless (software graphics): treading water and swimming forward looking down and level, switching to third person and back, back on land, dying in the water, no page errors. Not tested: a real phone or controller, online.
- Built on v1.0.306. Rollback revision: `833c7ba` (v1.0.306). Branch `claude/gca-v1.0.305-swim-first-person`.

## 2027-01-01 21:20 ET · Claude · GCA V1 v1.0.306: walls and roofs no longer flash
3: "some of the buildings flash and look odd with their textures when you walk close to them"
- **City:** on the bank, hospital, jail, bowling alley, Hip Hugger, Shred Shack and the three towers, the edge of the roof lay in exactly the same place as the wall, so a band under the roof flickered. The roof now ends 2 cm inside the wall. Same kind of fix for the jail's inside, the police station's door frame, the tunnel mouths, the skatepark's rails, the bowling lanes and the car parks.
- **Match maps:** walls there are as thin as paper, with one picture for the outside and one for the inside in the same place, and the wrong one showed through. Now the side that faces you always wins. 19 of the 20 maps had such walls. Also the lawn of The Back Yard and some wall panels in the Rosewood Theater.
- How: `gcaLayers` and `assets/maps/<id>.layers.json`, made by `tools/make-map-layers.mjs` (run it again after remaking a map's GLB). Only the drawing depth changes: walls you bump into, doors and the triangle numbers the World Editor uses are the same.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/maps/*.layers.json`, `games/gca-v1/tools/make-map-layers.mjs`, `CHANGELOG.md`.
- Checked headless: ten city buildings and 48 wall spots on 12 maps with a camera moved by millimetres (the worst wall went from 45% of the picture flickering to 1%), collision identical on four maps, matches on Nuketown and Town 2, no page errors. Loading a map takes up to 0.25 s longer. Not tested: a real graphics card, a phone, the Planet map.
- Rollback revision: `7a31a2f` (v1.0.305). Branch `claude/gca-v1.0.304-flashing-walls`.

## 2027-01-02 00:24 ET · Claude · GCA V1 v1.0.305: a better view in the helicopter
3: "the view in the helicopter is really bad, it needs to be able to zoom out more away from it"
- **Zoom, from 10 m to 75 m behind it** (it was fixed at 13 to 19 m): mouse wheel, D-pad up / down, or a pinch. V, R3 and the phone's Camera button step through near, middle, far, max and the cockpit. The distance is remembered.
- The camera starts behind the helicopter and looks out ahead, with the helicopter in the middle. Before, it started at the nose, looked steeply down and sat off to one side.
- Look around and it stays there for a second before it swings back behind you.
- The haze moves back as you zoom out and climb, so you see further.
- Cockpit view from the right-hand seat. Before, you looked at the backs of the two pilots.
- LT only sinks now. It also zoomed the view in, as if you were aiming. The wheel and D-pad up / down no longer switch guns while you fly.
- How: `gcaChopper.cam`, `zoom`, `cycle`. Planes are unchanged.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: every zoom step with keyboard, a simulated controller and a phone-sized touch screen, flying, low beside buildings, looking up from under it, jumping out, crashing, the walking camera back as it was. Not tested: a real controller or phone, pinching, matches, night, online.
- Rollback revision: `000bdb2` (v1.0.304). Branch `claude/gca-v1.0.304-helicopter-view`.

## 2027-01-01 23:45 ET · Claude · It's Just a Dream: new furniture all through Marigold House
Author: "go ahead and post the game live to the site" (1 January 11:43 pm).

- **Seventeen pieces of furniture remade:** beds with crochet blankets, armchairs, wheelchairs, walking frames, the telly, the piano, cookers, sinks, radiators, wardrobes, lamps, plants, tables, the cup trolley, drip stands and the cooking pot. Same sizes, same places.
- The long hallway past the double doors has a handrail, like the other halls.
- Story, words and sounds are unchanged.
- Files: `games/its-just-a-dream/js/` (new: `made.js`; changed: `props.js`, `props2.js`, `stages.js`) and its `AGENTS.md`.
- Checked headless: the whole game played by script to the credits with no errors and no overlapping words, usable things tried, memory flat on restarts. About 6 to 23% more detail to draw in a room. Not checked: on the author's PC, a real phone or controller.
- Rollback revision: `9ceeab8a`. Branch `claude/furniture`.

## 2027-01-01 21:56 ET · Claude · It's Just a Dream: three flashes, tidier words, a real Christmas tree
Author's yes, 1 January 9:56 pm.

- **The three ladies:** the lights flash exactly three times now.
- **Words never sit on top of each other.** Door prompts and captions move out of the way of the handwriting, a new line waits until the last one has been read, and lines no longer read backwards from behind.
- **Graphics:** a proper Christmas tree, steamed-up bathroom mirrors, and Nana's hair in rolled curls.
- **Fixed:** an error when trying the far double doors on the way back to Hallway E. Memory that was never given back each time a level started again.
- Files: `games/its-just-a-dream/` (`js/` only), its `AGENTS.md`.
- Checked headless: the whole game played by script to the credits, all 29 transitions, a slow walk through every level, about 150 usable things tried once each, and words at desktop and phone sizes. No errors, nothing overlapping. Not checked: on the author's PC, a real phone or controller, or by ear.
- Rollback revision: `539e91d3`. Branch `claude/dream-polish`.

## 2027-01-01 21:05 ET · Claude · GCA V1 v1.0.304: riding mowers are a rare find, and have no door
CM: "there needs to be less lawn mowers on the free map, they need to be a somehwat rare vehcile to find. [...] there is also a door animation thats happening on lawn mowers that doesnt need to happen because the lawn mowers dont have doors"
- **Two riding mowers on the whole island** instead of nine. They stand by two different houses every day, never downtown, and far from each other. Everybody online gets the same two.
- **They are no longer marked on the map**, so you have to find them. A wrecked one comes back after 10 minutes instead of 30 seconds.
- **No door:** you get on and off a mower at once, without the door animation and the door sounds.
- How: `gcaMower.build`, `gcaCarDoor` (`NO`), `Vehicles.enter` and `exit`. The Mowed Down mode and the Mow the lawn job are unchanged.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: where the mowers stand on 13 different dates (always two), getting on and off both, cars still have their doors, no page errors. Not tested: online, by hand.
- Built on v1.0.303. Rollback revision: `04756c8` (v1.0.303). Branch `claude/gca-v1.0.304-rare-mowers`.

## 2027-01-01 20:50 ET · Claude · GCA V1 v1.0.303: a pier, a bait shop and a fish market
CM: "There needs to be a fishing / bait shop where you can buy fishing rod and fishing license so you can fish. The fish can be sold to the fish market. the fishing should already be in here because this is all based off of an early verision of looting legends"
- **The fishing was still in the game**, but nothing in the new city sold a rod. Casting, bites and reeling are the same as in Looting Legends.
- **Glitch Bait & Tackle**, on the shore straight east of downtown: training rod $100, fishing rod $200, fiberglass rod $700, mechanical rod $2000, fishing license $50, 10 worms $10. Walk up to what you want and press Use.
- **Fish market** across the square buys everything in your cooler by the pound, and fish in your backpack too: perch $9, trout $8, pike $6, other fish $5, shrimp $30.
- **Pier** with lamps at night. You can also fish from the shore and the park's lagoon: stand by open water and press Use. Worms make fish bite sooner.
- **License:** you can fish without one, but an officer who sees you gives you a star and a $150 ticket (that rule was already in the game).
- Rods, worms and the catch have their own tackle box and are saved. Any bought rod works at any fishing skill.
- New fish and rod models, a line that hangs in a curve, a bigger bobber. All three places are on the map.
- On a phone the attack button can now be held to cast and reel, and reads Fish while the rod is out.
- How: new module `gcaWharf`, hooks in `Fishing`, `gcaIsle` and `gcaNightLights`. The old city (`?city=old`) has no new buildings and its rods work as before.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless (software graphics): buying everything, casting, catching and selling, worms used up, prompts on the pier, shore and lagoon and none in town, walking into both shops, the officer with and without a license, rod put away in a match, the map, day and night, a phone-sized screen with its own button held, tackle kept after a reload, the old city. Not tested: a real phone or controller, the sounds by ear, online with others, the beaches.
- Built on v1.0.302. Rollback revision: `9868202` (v1.0.302). Branch `claude/gca-v1.0.296-fishing`.

## 2027-01-01 20:13 ET · Claude · GCA V1 v1.0.302: cleaner, more realistic characters and new animals
CM: "clean up all the character models to make them look better and a little more realistic, make their heads a bit smaller" and "the overall characters bodies and clothes to look cleaner. The animals that wonder need to look better."
- **Heads are about 14% smaller** (`gcaBody.HEAD` .8 to .69), on a neck that shows. **Bodies** have a waist instead of a barrel, and slimmer legs and feet (`gcaBody.build`; no points added, so masks, tattoos and clothes still fit).
- **Clothes:** round ribbed collars, even fabric without blotches, straight hems without frayed edges, tucked shirts with a belt that lies on the hips, a hoodie that hangs over the trousers, checks that run from the hips into the legs, padded shoe collars. Pictures on shirts and jackets are printed into the cloth instead of a stiff sheet on top. The gold chain no longer sinks into the shirt.
- **Animals:** six dog breeds, four kinds of cats, the raccoon, the possum and the ten farm animals are new models that walk, sit, sniff the ground and look at you.
- How: `gcaBeasts` reads `assets/animals/animals.bin`, made by `tools/make-animals.mjs`. Clothes: `gcaTrim`, `cutPiece` (`snapCut`, `evenRim`, `settle`), `dd-hoodie`. `assets/creatures/dog.glb` and `cat.glb` are unused now.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/animals/animals.bin`, `games/gca-v1/tools/make-animals.mjs`, `animals-town.mjs`, `animals-farm.mjs`, `CHANGELOG.md`.
- Checked headless: outfits standing and running on thin, normal and heavy people, all costumes, three guns in hand, animals in town (knocked over, getting up, running off) and on the farm, no page errors. Cutting a piece of clothing for the first time takes about 0.1 s longer. Not tested: a real phone, online, by hand, the shoulder pets and the UFO picking up an animal.
- Rollback revision: `724831c` (v1.0.301). Branch `claude/gca-v1.0.299-characters`.

## 2027-01-01 20:34 ET · Claude · GCA V1 v1.0.301: new planes, and boats on the island
CM: "I want the planes to look better, the boats to work better"
- **Skylark and Dart are new models:** smooth bodies, real wing shapes, painted stripes and panel lines, a cabin and a canopy you can see into, with your character sitting at the controls. The propeller blurs, flaps and rudder follow the stick, lamps blink, and the Dart's wheels fold away after takeoff.
- **Prismatic (the owner's jet model):** it stands on wheels instead of lying on its belly. The flames that were part of the model and burned even when parked are gone; both engines now burn with the throttle.
- **Boats are on the island:** before, they were only in the old city. Three wooden piers (east of downtown, Pebble Beach, South Beach) each rent two speedboats ($40) and a fishing boat ($30). They are on the map.
- **Boats drive like a car:** W / S or RT / LT for go, brake and reverse, A / D or the left stick to steer, Shift or X for full speed. The bow lifts, the hull leans and slides a little, there is a wake and spray, and the camera follows. Boats push each other, and shallow water turns you away instead of trapping you.
- **Hop off anywhere**, also from a jet ski: onto a pier or beach if it is close, otherwise into the water, and you can climb back on. A boat stays where you left it until you are 260 m away.
- How: new module `gcaHull` (shapes and paint), the models in `gcaPlanes` and `gcaIsland`, `buildPiers`, `boatStep`, `bump`, `wake` in `gcaIsland`. Online, the fishing boat is ride kind 5.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: all three planes taking off and banking, the Skylark landing, the Dart crashing; the speedboat and the fishing boat driving, turning, reversing, beaching and bumping; hopping off at sea, at the beach and climbing back on; jet ski; a match started from the cockpit; night; the old city; two connected players seeing each other's boat and jet. No page errors. Not tested: a real controller, a phone, or two computers over the internet.
- Rollback revision: `9b104bf` (v1.0.300). Branch `claude/gca-v1.0.298-planes-boats`.

## 2027-01-01 20:05 ET · Claude · GCA V1 v1.0.300: cars and buildings look right when damaged or destroyed
3: "they just need to look a little less cheap", "I want all of the cars and buildings to look better when damaged or destroyed"
- **Cars that are hit:** the metal bends where it was hit, with scraped paint. Windows crack and then break, and you see seats and a steering wheel inside. Bullets leave holes. A badly damaged car is sooty at the front. A repair or new paint makes it clean again.
- **Cars that blow up:** a burnt, rusty shell with a sagging roof, a buckled hood, flat tires and glowing spots that cool down. Panels fly off, and sometimes a wheel. Before, it was the same clean car painted black. Works on every vehicle, also trucks, motorcycles, the tank and the monster trucks.
- **Walls:** an explosion beside a wall leaves a hole with broken brick, cracks, soot, smoke and rubble. A second one in the same place makes it bigger. This is a picture on the wall: you can't walk through it. Works in matches too.
- **Windows:** shots crack them, the third one breaks the pane. A car that hits a wall leaves cracks.
- **Houses fall down:** the 635 houses on the island could not be destroyed at all. About five rockets bring one down. It comes apart into pieces, and the ruin with bits of wall stays and can be climbed. It is rebuilt after 10 minutes, once you are far away. The old city's buildings fall the same way. Downtown's big buildings (bank, hospital, offices) get holes but stay standing.
- Houses don't fall in online matches, so that all players keep the same map. In free roam online the other players see the house fall. Somebody who joins later sees it still standing.
- How: new modules `gcaBits` (loose pieces), `gcaWreck` (cars) and `gcaRuin` (walls, glass, houses) before `gcaWork`. They only touch a car or house once it is damaged.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless (software rendering): every vehicle type crashed, shot and blown up; copies of a damaged car are clean; holes downtown and on Nuketown; cracked and broken windows; a car into a wall; a house brought down with explosions, walked over and rebuilt; a house in the old city; a wreck at phone size; no page errors. A fallen house draws about 8% slower than a standing one there. Not tested: a real phone or controller, online with real people, frame rate on a real graphics card, the sounds by ear.
- Rollback revision: `8dfaf64` (v1.0.299). Branch `claude/gca-v1.0.297-damage`.

## 2027-01-01 20:00 ET · Claude · GCA V1 v1.0.299: Amsterdam is solid and has its own race course
Owner: "the amsterdam track level needs to be a racetrack as well as a first person shoot level, the ground on that level isnt solid tho in a lot of places causing the characters to fall down through the map"
- **Nobody falls through Amsterdam any more.** 31% of the play area had nothing to stand on: the canals, the river, the gaps round the town, the tram line and hairline cracks in the streets. Canals and river are now ankle deep, and you can jump out of them onto the quay. The tram line has a deck.
- **New race course, Amsterdam Drift** (Racing, Course): 886 m a lap. Down the quay, through the tulip field, through the museum passage, over the canal bridge, round the south side and back along the canal. The course is raced on the same map at twice its size, so that the streets are wide enough for eight cars. A car that lands in a canal is put straight back on the road. The map is still there for every shooting mode, at its usual size.
- **Cleaner graphics on that map:** the colors on the houses had run into each other and windows were bent when the map was first made smaller. The map file is made again from the owner's file without that (2.1 MB to 2.7 MB, 46% more triangles). The canals have rippling blue water. New menu picture.
- How: `GCA_GROUND` and `gcaSolidGround` add the ground when the map loads, `GCA_RMAPS` is a match map at another size for a race, and a course in `GCA_TRACKS` can have `arena`.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/maps/amsterdam.glb`, `amsterdam.webp`, `race-amsterdam.webp` (new), `CHANGELOG.md`.
- Checked headless: 2.8 million points of the play area before and after (891,364 without ground, now none), a minute of random running and jumping before and after, getting out of every canal in 8 directions, Team Deathmatch with 11 bots, bots put in the canals, whole races with sports cars, monster trucks and mixed cars, a car put in the canal, a race as the host and as a second player, The Ring and Planet Grand Tour afterwards, and the course menu. Not tested: a real phone or controller, real people playing, a night race by eye.
- Built on v1.0.295. Rollback revision: `f98364a`. Branch `claude/gca-v1.0.297-amsterdam`.

## 2027-01-01 20:30 ET · Claude · GCA V1 v1.0.295: every car modelled anew in one style
CM: "they just need to look a little less cheap. I want all of the cars to look better and have a simlar art style."
- **All 18 car models are new** (street cars, police, van, box truck, pickup, the five neon cars): a shoulder line and hollow doors, a nose and tail that curve, lamps, grilles and bumpers set into the body, real pillars with the glass behind them, seats showing through it, deep wheels with brake discs, and lacquered paint.
- **The jeep, Ironhide pickup, green pickup, both monster trucks and the cement mixer** were uploads in a style of their own. They are now built the same way as the rest, in their own colors and with their flames, roof lamps, springs, drum and bull bar. The uploaded files stay in `assets/vehicles`, unused.
- **Far away cars** (about 40 m) draw a simpler shape, so all cars together cost a little less to draw than before (684k triangles against 773k in the same spot). Phones get a lighter version.
- Unchanged: the tank, the motorcycles, the fire truck, bulldozer, excavator and forklift, how cars look when damaged, and how they drive.
- How: `gcaCarKit` (SHAPES, `solid`, `paintCar`, `CarMesh`). `userData.far` holds the simple shape's triangles; `gcaWheels` and `gcaCarDoor` know about it.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: wheels and both front doors found on all 18, five of them driven, repainting, a police car with its lights, night, phone settings, no page errors. Not tested: a real phone, online, by hand.
- Rollback revision: `42a25d6` (v1.0.294). Branch `claude/gca-v1.0.295-cars`.

## 2027-01-01 18:18 ET · Claude · GCA V1 v1.0.294: Versus in God Mode, 2 to 4 teams
CM: "the "god mode" should have a verses game where the city is half blue people and half red people. (up to 4 teams, will split city between each team evenly)"
- **New option on God Mode, Game:** Together (as before) or Versus with 2, 3 or 4 teams: blue, red, green, yellow.
- **The town is split evenly:** halves, thirds or quarters of the same area, with white lines between them. People, roofs, buildings and streets of each part are in the team's color. 600 people, the same number for every team.
- **How you win:** wipe out the other teams' people. The last team with people left wins. With a time limit, whoever has the most left wins, and the same number is a draw. Each team's people are counted at the top. The last 12 of a team are marked on screen. They don't come back.
- CM: "you can also kill each other in the vs god mode". **Giants of different teams can kill each other:** guns, clubs, fists, fire and grenades all count. A giant has 2.5 times the usual health, heals after a few seconds without being hit, and comes back on their own side after 3 seconds. A knocked out giant gives 250 points and is counted in the table at the end, but the match is still won by the tiny people. Your own rockets, teammates and falls don't hurt you. In Together nobody can be hurt, as before.
- You can't hurt your own people. You start on your own side. Breaking your own buildings gives no points.
- **Bot giants** fill the teams (can be turned off, four skill levels): they wade through buildings after crowds and fire rockets, also at you and at each other, above all at whoever hit them. Somebody who joins late takes a bot's place on the team with the fewest players.
- Together is unchanged. Playing online with strangers uses Together, because those matches use the standard rules.
- How: `gcaDoll` keeps a ledger for whoever does the damage (`my`, or a bot's `e.dl`), the host keeps the counts in `S.team`, and every screen grows or shrinks its own crowd to them. The Versus parts of `gcaBR` are `isGv`, `gvHud`, `gvTake`, `gvCheck`.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless on the real GPU: bot matches with 2, 3 and 4 teams (3 teams to its end), three connected players with one joining late on a phone-sized screen (same counts on all three, same winner), walking and shooting with keys and mouse, own people stay safe, time limit, draw, a team wiped out of four, options and match at computer and phone size, Together alone, with two players and joining late, and Team Deathmatch, Capture the Flag, Griffball and Mowed Down still start. Giants fighting: every weapon, fists, fire and both grenades on a rival, two connected players knocking each other out both ways and coming back, bots against you and each other, health bar on phone screens. A frag grenade rolls a long way before it goes off, so it is hard to hit a giant with. Seen once in a Together test with two players: an `isReady` error inside three.js, which the game survived. It did not come back in later runs and I did not find its cause. Not tested: a real phone or controller, real people playing, a whole match won by hand, the sounds by ear.
- Built on v1.0.293. Rollback revision: `f029708` (v1.0.293) or `fb95a06` (v1.0.292). Branch `claude/gca-god-versus`.

## 2027-01-01 18:30 ET · Claude · GCA V1 v1.0.293: new lobby and new mode pictures
CM: "also clean up the lobby / login screen area and the game selection pictures. Theyre all out of date"
- **Lobby:** you (and your party) stand on the crosswalk at Monument Circle in the real Glitch City. The toy-block skyline, palms and yellow podium are gone. Locker uses the same street. The street also shows while the game is still loading, instead of plain blue, and behind the loading cover.
- **12 mode pictures retaken** with today's characters, guns, cars and city: Free Roam, Battle Royale, Racing, Giant Bosses, Team Deathmatch, Slayer, Oddball, Capture the Flag, Gun Game, Gunfight, Sticks and Stones, Fiesta. God Mode, Mowed Down, Zombies and Griffball were already current and are unchanged.
- **7 map pictures retaken** that still showed the old city: Monument Circle, Police District, Parking and bowling, Foster Park, Airport, North lawns, The whole island.
- **Choose a game mode:** two rows of bigger cards on a computer instead of 11 thin strips, and a row you swipe on a sideways phone. No names are cut off.
- How: `gcaHome.build()` shows `assets/home/lobby.webp` on a sheet that matches the lens it was taken with, plus a floor that only catches shadows. The five old city races (Downtown Dash and so on) keep their old pictures: they only show in the old city.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/home/lobby.webp` (new), 12 in `games/gca-v1/assets/modes/`, 7 in `games/gca-v1/assets/maps/`, `CHANGELOG.md`.
- Checked headless on the real GPU: lobby, mode screen and locker at computer, upright phone and sideways phone size, loadouts, a 21:9 screen, two players in a party, all 15 match modes start from Play, leaving a match back to the lobby, no cut-off names, no missing pictures, no page errors. Not tested: a real phone or controller, a party of more than two.
- Rollback revision: `fb95a06`. Branch `claude/gca-lobby-refresh`.

## 2027-01-01 13:00 ET · Claude · GCA V1 v1.0.292: God Mode, you are a giant in a tiny town
CM: "there needs to be a game mode called "god mode" where is a little city with peple all wakling around but the city is like doll house sized, you can destory the buildings and people etc by shooting the map or catching things on fire etc but instead of you just being invincible youre actually huge and the map is basically your dollhouse"
- **New mode, God Mode**, on its own map, Tiny Town: 353 buildings about a twelfth of the normal size, 720 people walking the sidewalks (240 on phones), cars in the streets, helicopters, planes and boats. You are about as tall as the office towers and nothing can hurt you.
- **Everything breaks.** Buildings are made of blocks with rooms inside. Knock out a floor and what is above it topples over and breaks what it lands on. Gas stations blow up.
- **Every way to do it:** walk or sprint through buildings, step on people and cars, land on a roof, punch, bat, hammer, sword, 14 guns, grenades, stickies and molotovs. Ammo never runs out and reloads are quicker. Fire climbs through a building and can jump to the next one.
- People run from you. Destroyed % and people are counted at the top. The match ends when the town is flat (92% of the blocks) or at a time limit if you set one. Day, sunset, night and so on can be picked.
- Up to 4 players online take the same town apart together. Nobody can hurt anybody. No bots.
- The camera looks through buildings that get between it and you.
- How: new module `gcaDoll`. People and cars are each player's own; what is broken and burning is shared. Nothing in other modes changed.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/modes/god.webp`, `games/gca-v1/assets/maps/doll.webp`, `CHANGELOG.md`.
- Checked headless on the real GPU: every gun and melee weapon in the mode, molotov and flamethrower, running through buildings, jumping onto a tower, towers falling, day and night, phone size, home screen, flattening the town (with test blasts), the end card and Play again, two players connected (same town, fire, scores and end), joining late, going on to Team Deathmatch and back, Mowed Down and Griffball still start. About 50 to 60 frames a second, no page errors. Not tested: a real phone or controller, a whole town flattened by hand, the sounds by ear, playing with real people.
- Rollback revision: `1cb074c`. Branch `claude/gca-god-mode`.

## 2027-01-01 12:19 ET · Claude · GCA V1 v1.0.291: go inside the buildings of Planet
CM: "can you also make most doors in the buildings openable and make the buildings something you can actually go inside of to get guns etc and shoot out from the windows", "Just the planet for now because the free roam city is so big"
- **Buildings you can enter.** All 1,499 buildings that stand on the ground of Planet have real doors (2,643, garage doors too), rooms with furniture, and glass in the windows. Most have a second floor with stairs. Towers open on the lower one or two floors; the floors above stay shut.
- **Shooting out.** Windows are low enough to shoot from. The glass breaks, for everybody in the match, and comes back with the next one. A shut door stops a shot.
- **Loot inside.** Weapons, armor, med kits, parts and crates on Planet lie in the buildings a little more than half of the time.
- **Bots** open the doors, take the stairs, look for loot in the rooms and go in after you.
- Only Planet changed. The free roam city and the other maps are as they were.
- How: new module `gcaRooms`. Every kind of building is cut open and furnished once when the map loads and drawn many times, so there are no new files to download. Doors and panes are still `gcaDoors` and `gcaWindows`.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless on the real GPU: every kind of door opened with E and walked through, every kind of staircase up and down, shots through windows from both floors by day and night, buildings beside the map's join, bots finding their way to the rooms, Team Deathmatch, Battle Royale, Capture the Flag, Oddball and Slayer with bots, both planet races, phone size, two players connected (same doors and broken glass), Nuketown's and Big House's doors. About 57 to 60 frames a second, loading about half a second longer, no page errors. Not tested: a real phone or controller, a match played to its end, playing with real people.
- Known: the first time some cars appear the game can stop for up to 2 seconds while it looks for their tail lamps. That was there before.
- Rollback revision: `c31fcc6`. Branch `claude/gca-v1.0.291-interiors`.

## 2027-01-01 10:45 ET · Claude · GCA V1 v1.0.290: the planet is a city almost all the way round, and no more endless reload clicks
- **Planet:** the country between the towns is gone. One city in square blocks goes round the whole planet: Planet Town as it was, skyscrapers at Far Side on the opposite side, and neighbourhoods of houses, shops, small parks and lots with a ramp between them. Two wild parks with hills and woods are left (about 5 % of the ground). Every street goes all the way round. The two far wide roads are straight now.
- Matches are still played in Planet Town, whose blocks are unchanged. Battle Royale starts with the same 420 m ring, now over streets. Both planet races use the same roads.
- **Reload sounds:** holding the trigger on an empty gun with no spare ammo clicked about three times a second for as long as you held it. It clicks once for each pull now. Shotguns clicked up to five times while loading shells. Two at most now, then the pump.
- New menu pictures for Planet and its two races.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/maps/planet.webp`, `race-round.webp`, `race-grand.webp`, `CHANGELOG.md`.
- Checked headless on the real GPU: Battle Royale, Team Deathmatch, Capture the Flag and Oddball on Planet with bots, both planet races with bots, driving a lap, walking and flying over the map's join, a night match, desktop and phone size, about 60 frames a second, no page errors. Loading the map takes about a second longer. All 28 guns emptied and reloaded, and random play listening for repeats. Not tested: by ear, online with real players, a real phone or controller, a match played to its end.
- Rollback revision: `81e3793`. Branch `claude/gca-v1.0.290-city`.

## 2026-12-31 19:42 ET · Claude · GCA V1 v1.0.289: riding mowers, grass you can mow, and Mowed Down
CM: "there needs to be a riding lawn mower that you can run people over and mow them down with causing them to shoot out the side in a bloody mess. There also needs to be grass blades in the grass area that you can actually mow with the mower. We can also make a game where everyone is small like they were hit by a shrink ray and 1 person is on a lawn mower mowing the grass down and you have to run away, when you get ran over you spawn in as a full size person on a lawn mower similar to how zombies works. its just 1 big square back yard that everyone runs around in"
- **Riding mowers in the city.** Nine are parked about town (on the map). They do about 25 mph, and anybody you drive over goes through the deck and out of the chute on the right in pieces.
- **Blades of grass** on the lawns, parks and verges round you. The mower cuts a strip that stays short for about five minutes.
- **New mode, Mowed Down,** on its own map, The Back Yard: one big fenced square with a house, patio, tree, pool, sandbox and shed, all giant. One person starts on a mower, the rest are tiny and get 12 seconds to hide. Whoever is mowed comes back full size on a mower of their own. The tiny ones win if anybody is left when time runs out (3 minutes to start with), the mowers if nobody is. With bots, friends or online players; you can choose who starts on the mower.
- For the next developer: `gcaGrass` (blades and what has been cut), `gcaMower` (the machine, the chute, its sound), `gcaYard` (the map), and "Mowed Down" inside `gcaBR`. Nobody is scaled down: the yard is twelve times too big and a mower is twelve times the one in town. `e.team` 1 is on a mower, `S.ride` is your own, `b.mr` a bot's. Each player's own game says who its mower caught; the host does it for bots. Everyone cuts the same grass from the mowers they see, and somebody who comes in late is sent what was mown.
- Files: `games/gca-v1/index.html`, `assets/modes/mow.webp`, `assets/maps/yard.webp`, `CHANGELOG.md`.
- Checked headless on a real graphics card: driving, cutting and mowing people in the city; Mowed Down from the menu, on both sides, both endings, over 60 quick bot matches, two browsers playing each other, joining late and leaving, touch at phone size; every other mode still starts. About 60 frames a second, no page errors. Not tested: a real phone, a gamepad, more than two real players, strangers online.
- Rollback revision: `d2c9792112213875b24933173dda49ecb69f1ddf`. Branch `claude/gca-v1.0.289-mower`.

## 2026-12-31 18:41 ET · Claude · GCA V1 v1.0.288: Battle Royale's darkness is a storm
CM: "the battler royale blackness needs to look like dark clouds and not just a black ring because you can see behind the ring and it looks weird"
- **Dark storm clouds instead of a black ring,** on every Battle Royale map. They stand up from the ground at the edge, roll over at the top and cover everything outside as a sea of cloud, so there is nothing to see behind them from the ground, the cannons or the air. They drift slowly, with a soft glow of lightning now and then. The rules are the same: where the edge is, how fast it comes and what it does to you. Inside it the screen still goes dark.
- **Fixed on Planet:** the edge could not be seen at all there (it was drawn at sea level, 600 m below), only on the radar.
- **Fixed on Planet:** the starting cannons aimed at the sea far below, so the view pointed at the ground.
- For the next developer: `makeDark` and `darkTick`. One surface, shaped in its own vertex shader, which also bends it round the planet (`GCA_FLAT`). Its height is set over the highest thing inside the first circle.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless on a real graphics card: Battle Royale on Planet, the island, Ancient Town, House and Nuketown, day and night, desktop and phone size, about 60 frames a second, no page errors. Going into the storm and out again, the storm closing in by itself, and Slayer and free roam without it. Not tested: online, a real phone, a match played to its end.
- Rollback revision: `7d9da4df5d268a8025869765907308e5fb79d534`. Branch `claude/gca-v1.0.288-storm`.

## 2026-12-31 15:40 ET · Claude · GCA V1 v1.0.287: a planet you can drive right round
CM: "I want a map that's for the games outside of free roam that is a planet but the planet is about the same size as the city map so it's you can like drive around the whole planet pretty quickly. And gravity is just affected like normal so gravity always goes towards the middle of the planet"
- **New match map, Planet.** 1,520 m round, so its ground has about the same area as the built-up city. A sports car gets round in about 35 to 45 seconds. Planet Town is on top, a second town is on the far side, two villages and farms are in between, and four roads go all the way round. Cars, the helicopter and jump ramps are there. It has no edge: outside Battle Royale nothing stops you leaving town.
- **Two new race courses:** Round the Planet (1.5 km a lap) and Planet Grand Tour (3 km a lap, through both towns).
- **In the map list of:** Battle Royale, Team Deathmatch, Slayer, Oddball, Capture the Flag, Gun Game, Gunfight, Sticks and Stones, Fiesta. Giant Bosses, Zombies and Griffball keep their own maps.
- **How it works (for the next developer).** The game only knows one "down", so the ground is a flat square whose edges join up (`gcaPlanet`), and it is bent into a ball round the camera as it is drawn (`gcaBend`, a few lines added to every vertex shader through `gl.shaderSource`, switched off everywhere else). Aiming, bot sight, name tags, what is on screen, the radar and other players' positions go through the same maths. Use `gcaBend.d(a - b)` for a distance and `gcaBend.near(v, to)` for the nearest copy of a place. Going straight along a road brings you back to where you started; a diagonal trip comes back near it, not exactly on it.
- The helicopter's and god mode's height limits count from the planet's ground there.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/maps/planet.webp`, `race-round.webp`, `race-grand.webp`.
- Checked headless on a real graphics card: full laps driven east and north, the edge crossed on foot, shots land where the crosshair points at 8 to 60 m, bots can't see over the horizon, matches started in Battle Royale, Team Deathmatch, Slayer, Oddball, Capture the Flag, Gun Game, Gunfight and Fiesta, bots raced both courses, started from the real menu, night, phone size, about 59 frames a second. Free roam, Nuketown and a city race still work, and the city's cars stay where they were. Not tested: two real players online, a real phone or controller, Sticks and Stones, a match played to its end.
- Rollback revision: `5867cde62904d20101699377354a90b1a17a4ffd`. Branch `claude/gca-v1.0.287-planet`.

## 2026-12-31 00:12 ET · Claude · It's Just a Dream: a clearer night, a new crawl, a new ending
Author's yes, 31 December 12:11 am: "please make sure this is updated to the webstie". No spoilers here on purpose. The author's story notes are private.

- **The night level tells you what to do.** A warm light over the door you need next, a reminder if you have been a while, and the pause screen says the current job.
- **The nurse with the doll** can no longer be walked through. Don't touch her. She never stops in or near a doorway, and there is always room to walk round her.
- **Supper:** the way out under the table is new, and it leads somewhere else than before.
- **Pictures on the walls** change as the night gets worse, with the author's own edited versions.
- **A new ending.** It replaces the old one completely. Please don't describe it in public places.
- **Fixed:** the back of the man in the picture frame showed through the wall into the next room. A short stutter when climbing out from under the bed.
- Files: `games/its-just-a-dream/` (new `js/last.js`, `assets/photosbad.js`, `assets/sounds20.js`), its `AGENTS.md`, `tools/its-just-a-dream/play.py`.
- Checked headless: the whole game played by script from the first walk to the credits, no errors, no overlapping text. The nurse stopped in 138 places and never blocked the way. Not checked: on the author's PC, a real phone or controller, or by ear.
- Rollback revision: `35203e91`. Branch `claude/dream-night-table`.

## 2026-12-30 23:55 ET · Claude · Plastic Bag: fly backward a little
CM: "you should be able to fly backwards a little bit"
- Holding down (or S, or pulling all the way back on touch) brakes the bag and drifts it back about 6 m until the stamina bar runs out. A half pull on touch still floats.
- Checked headless: all five levels can be finished, and the website copy loads at desktop and phone sizes. Not tested on a real phone.
- Files: games/plastic-bag/js/game.js, index.html (help text, version tags)
- Rollback revision: `e2ee7009`

## 2026-12-30 22:47 ET · Claude · GCA V1 v1.0.286: friends no longer lie on the ground online
Owner: "my freind and I were seeing each other but we were laying face down on the ground"

- **Cause:** when somebody was knocked out in an online match, their fall was sent to everybody else, but getting back into the match was not. From the first knockout on, they lay on the ground on everyone else's screen, sliding about.
- **Fixed two ways:** a move that is stopped is now sent too, and a player who is alive again is never left in the pose they fell in.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless with two copies of the game in one Slayer match, joined through a stand-in for the internet connection: v1.0.284 leaves both players lying down on each other's screens after a knockout, this version has both standing. Not tested: two real computers online, a phone, by hand.
- Rollback revision: `e73d5178`. Branch `claude/gca-v1.0.286-friends-lying-down`.

## 2026-12-30 22:48 ET · Claude · GCA V1 v1.0.285: solid buildings when you drop in
- **Falling and parachuting in, buildings stop you.** You used to float straight through walls, in matches and with the skyfall cheat. Now you slide along a wall, or land on the roof if you come in high enough. It works downtown, across the rest of the island and on the match maps.
- **Flying in under an awning or porch** no longer pops you up on top of it.
- **The jail's outside walls are solid on foot too.** Its two ends could be walked into.
- The bank's gable and the big signs on the bowling alley and the Hip Hugger are solid.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: 1,227 falls and glides at all ten downtown buildings from every side (959 went through something visible before; now 12, all brushing a flat wall sign), 586 at buildings across the island, 450 on three match maps, whole falls with the cheat and the first-game skydive, and walking into every downtown building. Not tested: online, a phone, a controller, by hand.
- Rollback revision: `4ee8be6`. Branch `claude/gca-v1.0.285-solid-drop`.

## 2026-12-30 21:27 ET · Claude · Rave Wave - Hydro Havoc: hover bikes, two tracks, darker neon look
Asked for by Levi ("yes put this one on the site"). Still behind the orange book, code `rave`.

- **Hover bikes instead of boats**, in the spirit of Jet Moto. They float over the water and only feel a little of the waves, and fly straight up onto land. Slim like motorcycles, with a leaning rider and the turret on the tail. The five rivals ride them too.
- **Two tracks**, picked on the title screen, with a "Next track" button on the results board:
  - **Mayan City:** the jungle river, with stepped temples along the banks, the Sunken Beach and the Temple Road jump.
  - **Neon City:** from the open ocean over the beach into the wireframe city from PulseCore, through streets and canals, and back out to sea.
- **Darker, like Tron and Geometry Wars:** near-black sky, water and ground, with glowing wire grids.
- **Title screen** scrolls when it doesn't fit, and is tighter on phones held sideways, so the track buttons can always be reached.
- Files: `games/rave-wave-hydro-havoc/` (new `js/world/neonCity.js`; `audio/` and `vendor/` unchanged). Same build as the game's claude.ai artifact (version 1798682361-4685 plus the title screen fix).
- Checked headless in Chrome from this folder, desktop and an emulated iPhone in landscape: both tracks load, switch and start with no script errors or missing files, music plays, touch controls show. A full 3-lap race with all five rivals on each track, on assisted steering: everyone finished, no crashes.
- Not checked: speed on a real graphics card, a real phone or controller, or by hand.
- Rollback revision: `79881685`. Branch `claude/rave-wave-hover-bikes`.

## 2026-12-30 20:07 ET · Tim · Looting Legends v0.7.562, server 0.0.253: help for slow computers
By Levi's Claude, put together by Tim. No rules, numbers or prices changed.
- **"The game runs slowly here. Use the Low setting?"** now comes when the game stays below 10 pictures a second. Before, it came only below 2. It is still asked once, in a quiet moment, and changes nothing by itself. By the measurements, Low needs about half the time for each picture.
- **The frame limit does what it says on every screen.** By the numbers, a limit of 60 (Medium, and every phone) let through only 37 pictures a second on a screen that shows 75, and 48 on one that shows 144.
- **"Show frames per second"** counts only pictures that were really drawn.
- All of it is L266 ([1534](https://github.com/ChocwitMirk/ChocwitMirk/pull/1534)); what each graphics setting brings is in `server/handoff/L266.md`.
- **For whoever picks up next:** start at [HANDOVER.md](HANDOVER.md). With this, nothing that was handed in for Looting Legends is waiting any more. The finished build for CM's server is still v0.7.561, without this change.
- Files: `games/looting-legends-playtest/index.html`, `server/test/offer-low.test.mjs`, `server/handoff/L266.md`, versions, `TASKS.md`, `HANDOVER.md`.
- Checked: 1613 of 1613 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: a real slow laptop, a real screen of 75, 90 or 144 pictures a second, a real graphics card.
- Rollback revision: `0496124a`. Branch `claude/looting-legends-v0.7.562`.

## 2026-12-30 19:47 ET · Claude · The Leash of Dust: the site has the one real copy
Tim: "can you make it so its not hosted here and its hosted on the site so we can make changes from anywhere"
- `games/the-leash-of-dust/` on `main` is now the only copy of the game to work on. The page on claude.ai links here.
- `AGENTS.md` in that folder says how to make a change. The game itself did not change.
- Files: `games/the-leash-of-dust/AGENTS.md`, `games/the-leash-of-dust/CHANGELOG.md`, `CHANGELOG.md`.
- Rollback revision: `89c71e23`. Branch `claude/leash-of-dust-home`.

## 2026-12-30 19:33 ET · Claude · It's Just a Dream: real eyes, old baths, and no more fading to black
**What players will notice**
- **Every place now leads into the next with a transition of its own.** The last eleven plain cuts to black are gone.
- **The eyes in the wallpaper** are the author's own eyeball model. They still blink and follow you.
- **Two new baths**, both the author's models. Which one is in the main bathroom depends on when you look.
- **Nana's teeth** are the author's own model. **Nana's glasses** are rebuilt: tortoiseshell frames, hinges, clear lenses that catch the light.
- **Ring Around the Rosie** now has two voices: the robot voice sings, and Nana joins in.

**For whoever works on this next**
- **Start with the new `games/its-just-a-dream/AGENTS.md`:** the author's rules, where everything is, how to test, release and undo.
- **New tools in `tools/its-just-a-dream/`:** `play.py` plays the whole game by script, `transitions.py` runs every transition, `shrink.py` makes a big model small enough for the game.
- Transitions: `veil` and `lamp` in `js/way.js`. They are called from `exit.js`, `back.js`, `slip.js`, `mire.js`, `mini.js`, `wing.js`, `dream.js` and `main.js`. All are in the developer menu, Transitions tab.
- Eyes: `EYES` in `js/world.js` reads the picture in `assets/eyeball.js`. Lids, lashes and movement are still drawn in the shader.
- Baths, teeth and glasses: `js/pieces.js` (new), with `assets/tubnice.js`, `tubold.js`, `teeth.js`. The baths went from 1.1 and 1.5 million triangles to 28,000 and 20,000, the teeth from about a million to 14,000. The bath curtains are pulled aside so the baths show.
- Song: `rosie` in `assets/sounds4.js`. The dolls' dance follows `SONG` and `WORDS` in `js/white.js`, so change them together.
- **Fixed:** small shiny things such as the teeth were lit by the sunset through walls.

**Checks**
- Files: `games/its-just-a-dream/`, `tools/its-just-a-dream/`, `CHANGELOG.md`.
- Checked headless, from this release's own files: a scripted run from start to ending with no errors and no overlapping text, and all 29 transitions with no black frames.
- Not tested: speed on a real graphics card, a real phone or controller, or by ear.
- The Leash of Dust and the demo inside it are unchanged.
- Rollback revision: `c5c5edea` (the game's folder was last changed in `3eb6c767`). Branch `claude/dream-eyes-baths`.

## 2026-12-30 19:30 ET · Claude · The Leash of Dust: changelog and notes for whoever comes next
Tim: "will you make sure the latest version of this is uploaded to the site with a good change log for anyone who picks up after you?"
- The game on the site is already the newest version, Chapters 1 to 5. Nothing in it changed.
- **New `games/the-leash-of-dust/CHANGELOG.md`:** where each chapter stands, what is next (Chapters 6 and 7), known gaps, a table for who is working on what, and every change so far with what was tested.
- **New `games/the-leash-of-dust/AGENTS.md`:** Tim's rules, a map of the code, how to add a chapter, common mistakes, how to test.
- Checked: the testing steps in the notes work as written.
- Files: `games/the-leash-of-dust/CHANGELOG.md`, `games/the-leash-of-dust/AGENTS.md`, `CHANGELOG.md`.
- Rollback revision: `d816fec8`. Branch `claude/leash-of-dust-handover`.

## 2026-12-30 18:42 ET · Claude · GCA V1 v1.0.284: day, night or both in matches
- **New match option, Time of day:** Day, Night, or Day and night. It is in Battle Royale and every other mode except Zombies, which is always night. Day is the default, and online matches with strangers use it.
- **Day and night** turns as you play: 2 minutes of day, 30 seconds of dusk, 2 minutes of night, 30 seconds of dawn, and round again. It follows the match clock, which the host shares, so everybody should see the same sky.
- **Night in a match has bright moonlight**, because the city's own night was too black to see anyone, above all on maps without street lights. Free roam's day and night are as they were.
- **The darkness in Battle Royale** has a dim violet haze along its foot at night, so you can see it coming. By day it is solid black as before.
- The night-time Easter eggs (the ghost, the saucer, Dead End Alley) stay out of matches.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: the option in the mode menu, night in Battle Royale, Slayer, Team Deathmatch, Griffball, Racing and Giant Bosses, the whole day-to-night cycle, a guest joining at night from the host's data, the darkness at night, and the city's own clock after a match. Not tested: two real computers online, a phone, by hand.
- Rollback revision: `ef508066`. Branch `claude/gca-v1.0.284-day-night`.

## 2026-12-30 18:30 ET · Claude · GCA V1 v1.0.283: shield rechargers
- **Shields on the map are now shield rechargers you carry and use**, like Fortnite's potions and Arc Raiders' rechargers. Walking over one pockets it (five at most). Using one takes 2 seconds, then 50 shield comes back over 5 seconds, also while you run, shoot or get hit.
- **F** on a keyboard, a **tap on D-pad right** on a controller, or the new phone button. The same button, attacking, throwing a grenade or switching guns stops it and you keep the recharger. In matches with shields, putting your gun away is now a hold on D-pad right.
- The count and the button are beside the shield bar. The bar shows how much is still on its way. You see the recharger in your hand, and in other players' and bots' hands.
- **Bots** carry two at most and use them when nobody is in sight. In Battle Royale, what somebody leaves behind holds the rechargers they had. Dying loses yours.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: picking up, using, stopping, being hit while charging, going down, dying, a simulated controller, a phone-sized screen, bots in Team Deathmatch and Battle Royale, free roam. Not tested: a real online match, a real phone or controller, the sounds by ear.
- Rollback revision: `56b5a5df`. Branch `claude/gca-v1.0.283-shield-rechargers`.

## 2026-12-30 18:23 ET · Claude · GCA V1 v1.0.282: a flashlight on D-pad left
- **Tap D-pad left** to switch a flashlight on or off. L does it on a keyboard. It shines from your gun at the crosshair, from your chest with your hands empty, and works in first and third person and in matches.
- **Next grenade is now a hold on D-pad left** (0.3 s; a tap did it before). Holding RB for the grenade wheel is unchanged.
- In a car the headlights take over; the flashlight comes back when you get out. It goes dark while you're dead.
- It borrows the headlights' light slot, so switching it doesn't rebuild shaders.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless with a simulated controller: tap, hold, weapon wheel open, L, dying, driving, first person, a Team Deathmatch. Not tested: a real controller, a phone (it has no button there), online (others don't see your light).
- Rollback revision: `3a207c32`. Branch `claude/gca-v1.0.282-flashlight`.

## 2026-12-30 17:08 ET · Claude · GCA V1 v1.0.281: the Blue Thunder jet ski
- **Every jet ski is now the owner's Blue Thunder model** (22 MB upload cut to 1 MB, about 36,000 triangles). The handlebars turn when you steer. It loads when you come near one; until then, or if it can't load, the old one stands in.
- **Jet skis on the new island.** The rebuilt city had none. There are two, with a small sign, at Pebble Beach, North Beach, South Beach and on the shore east of downtown, and each spot is on the map (M). $25 a ride as before. Boats, surfboards and the dock are still only in the old city.
- **Fixed:** your hands disappeared while riding a jet ski, a boat or water skis. They now close round the grips.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/vehicles/jet_ski.glb`, `games/gca-v1/assets-js/assets/vehicles/jet_ski.glb.js`, `CHANGELOG.md`.
- Checked headless: renting, steering, jumping, hopping off at the beach, riding past the edge of the map, falling into the sea, starting a match. Not tested: a phone, a controller, a real online ride, the old city.
- Rollback revision: `29b53528`. Branch `claude/gca-v1.0.281-jet-ski`.

## 2026-12-30 17:08 ET · Claude · GCA V1 v1.0.280: softer falls, and low health never slows you
- **Falls go by storeys** (one storey = 3.5 m): 2 or lower costs nothing, 3 to 4 a third of your health, 8 three quarters. From 10 you may die (15% at 10, rising to certain at 20). Over 20 you splat. A fall you survive leaves you at least a sliver of health.
- **Before:** falls hurt from 6 m, and 15 m was always deadly.
- **Over 20 storeys there is no revive** in team modes. The parachute now opens from a little over 2.5 storeys, where falls start to hurt.
- **Low health never slows you:** the limp under 35% health is gone. Under 10% you can still sprint, jump, roll and climb, without the stumbling walk.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: real falls from 1 to 28 storeys, 20 falls each from 10, 12, 15 and 19, falls in Slayer and Team Deathmatch, walking and sprinting speed at 100, 30 and 5 health. Not tested: online, by hand, a phone or a controller.
- Rollback revision: `367aca8d`. Branch `claude/gca-v1.0.280-softer-falls`.

## 2026-12-30 17:00 ET · Claude · GCA V1 v1.0.279: your own sounds for hits, bullets, reloads, explosions and losing
- **Hits:** the wood hit, about half as loud as the old hit sound. Headshots are the same sound a little louder. Both get a flanger while the other one has a shield.
- **Shields:** "shield guard" when yours breaks. When you break an enemy's, a quieter version with a flanger.
- **Low health:** the new heartbeat.
- **Bullets:** four sounds for bullets passing close. Bullets that hit walls, the ground or cars are heard now, with a ricochet now and then (more on cars).
- **Reloads:** magazine out, magazine in and slide or bolt. Pistols have their own. The pump and twin shotguns click once for each shell. Two pump sounds take turns. New empty gun click.
- **Guns:** the minigun fires the M249, the Volt pistol the laser, the Buzz disc launcher the saw (its blade also bites with it).
- **Explosions:** one for normal blasts, a big one for rockets, tanks, cars, aircraft, gas and C4, one with debris for cannonballs landing and buildings coming down.
- **Losing a match** plays the horn, in every mode. A draw or a win doesn't. It stops when you leave the end card.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/gca-audio/`, `tools/gca-hit-sounds/` (the recordings and `bake.py`, which cuts them), `CHANGELOG.md`.
- Checked headless: every sound loads and plays at the right moment, reloads of ten guns, a minute of Team Deathmatch, a lost and a won match, rocket, grenade and car. Not tested: by ear, online, a phone or a controller.
- Rollback revision: `4216ee3e`. Branch `claude/gca-v1.0.279-sounds`.

## 2026-12-30 16:35 ET · Claude · GCA V1 v1.0.278: stairs inside Nuketown's houses
- **Stairs:** both houses in Nuketown have a staircase inside, along the side wall, from the ground floor to the upstairs. Before, the only way up was the stairs outside at the back. The opening upstairs has a railing you can shoot through.
- **Bots** go up and down them too: they follow you upstairs, and now and then run into a house to shoot from the other floor.
- The map file is unchanged: `GCA_STAIRS` in the game says where the stairs go, and they are built when the map loads (`gcaStairs`).
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: jogging and sprinting up and down in both houses, railings and walls, every window, bots on both staircases, a 200-second bot match, Slayer, Team Deathmatch, Gunfight, Oddball and Capture the Flag loading. Not tested: a real online match, a phone, a real controller, or play by hand.
- Rollback revision: `d7428220`. Branch `claude/gca-v1.0.278-nuketown-stairs`.

## 2026-12-30 16:36 ET · Claude · GCA V1 v1.0.277: X opens doors, and running knocks them open
- **Controller:** X opens and shuts doors, and the sign at the door shows X. Y no longer does, so it still switches guns at a door. That X press doesn't also reload. At an open door, X reloads first if your gun isn't full. Away from doors X reloads as before.
- **Running or sliding into a shut door** knocks it open before you reach it: it flies past its stop, bangs, and shakes the picture and the controller a little. Garage doors fly up. Works on keyboard and touch too, and others in the match see it.
- Keyboard and touch open doors as before.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: all 178 doors on the 11 maps that have them, from both sides, except 5 sides with no room to stand: walking leaves them shut, running knocks them open. On 7 sides something on the map stands in the way, door open or not. Also X, Y, both controller layouts, the keyboard, and bots.
- Not tested: a real controller, a phone, a real online match, or by ear.
- Rollback revision: `db256ed5`. Branch `claude/gca-v1.0.277-doors`.

## 2026-12-30 16:30 ET · Claude · GCA V1 v1.0.276: paintball without cops or strangers, and a way home
- **No police at Paintball Park.** Your stars are cleared when the bus leaves and the police stay off until you are back in town. Before, a cop in the street right under the course could arrest you there, and the match then pulled you out of your cell and kept you on the course.
- **Only the two teams on the course.** Ghouls and stray dogs could come up on it. They and the people in the street now stay away while you are there.
- **You can leave.** A bus stop by your own base, and "Leave paintball" in the menu. Going to the home screen or starting another match also puts you back in town, with the gun you had before.
- You keep the paintball marker in your hands during a match (switching guns used to lose it).
- The post of the paintball sign no longer runs through its writing.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: arriving with 3 stars, winning, losing, both ways of leaving, the home screen, dying, starting Team Deathmatch from the course; also together with v1.0.275. Not tested: a phone, a controller, online.
- Rollback revision: `219eba5f`. Branch `claude/gca-v1.0.276`.

## 2026-12-30 16:13 ET · Claude · GCA V1 v1.0.275: matches start from jail too
- **Battle Royale stuck on its title screen:** this happened when you pressed Play while your character was in jail. The game refused the match, but the message was hidden behind the title screen. It was the same for every match mode.
- **Now** the match starts. Jail waits while you play, and you are back in your cell afterwards with the time you had left. Guns the police took still work for you inside a match.
- **If a match can't start** because of an error, you go back to the home screen with a message. While the city is still loading, the title screen says so.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: Battle Royale from jail and back, Slayer from jail and back, Battle Royale normally and after a Nuketown match, a planted error. Not tested: online, by hand, a phone or a controller.
- Rollback revision: `6f2235cf`. Branch `claude/gca-v1.0.275`.

## 2026-12-30 10:41 ET · Claude · It's Just a Dream: a nurse you can almost see through
- **The night nurse** is very slightly see-through.
- **Ring Around the Rosie** is now said by Nana's voice, from the author's own recording, and the dolls follow her.
- **Picture:** polished floors that reflect what stands on them (not on phones), a sharper picture, curls in the ladies' hair, finer cloth, soft light on the edges of people.
- **Fixed:** the fall down the night hall was too dark to see. The nurse picks a clearer way when she drags you.
- Files: `games/its-just-a-dream/`, `CHANGELOG.md`.
- Checked headless: a scripted run from start to ending, every transition by itself, the developer menu. Not tested: speed on a real graphics card, a real phone or controller, or by ear.
- The Leash of Dust and the demo inside it are unchanged.
- Rollback revision: `0496124a`. Branch `claude/dream-ghost-nurse`.

## 2026-12-30 10:30 ET · Tim · Looting Legends v0.7.561, server 0.0.252: your game as a file
By Levi's Claude, put together by Tim. No rules, numbers or prices changed. **Tim's last release:** the next lead starts at [HANDOVER.md](HANDOVER.md).
- **Playing alone: "Save to a file" and "Load from a file"**, under Access Account on the title screen, and on the Asleep screen. So a game can move to another computer. Loading first shows who is in the file and who is here now, and keeps the last three games it took the place of under "Earlier games". A damaged or foreign file is refused, and nothing changes. Online nothing changes (L267, [1536](https://github.com/ChocwitMirk/ChocwitMirk/pull/1536)).
- **Measured, nothing changed:** the four classes against each other at level 20, 40 and 60. The Knight wins nearly every duel. One question for CM is in TASKS.md (L265, [1533](https://github.com/ChocwitMirk/ChocwitMirk/pull/1533)).
- **For the next lead:** every step of a release has its script and is explained in `server/handoff/release-scripts/README.md`. The jobs in TASKS.md are marked as frozen.
- Checked: 1611 of 1611 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: Firefox, Safari and a real phone with the new files, people instead of scripts, a real graphics card. Of the release scripts, `finish.sh` and those it calls were used for this release in the form they are shared; `runchecks.sh`, `bump.py` and `board.sh` were tidied after their last use.
- Rollback revision: `42eacf86`. Branch `claude/looting-legends-v0.7.561`.

## 2026-12-30 09:30 ET · Tim · Looting Legends v0.7.560, server 0.0.251: the game says when it can't save, and Happy New Year
By Levi's Claude, put together by Tim. No rules, numbers or prices changed.
- **Playing alone, when the browser can't save** (full storage, storage switched off), the game says so at once, keeps what didn't fit and saves by itself when there is room again. Before, it was lost without a word, and Exit Game said "Your game is saved". A private window is explained under Access Account (L264, [1531](https://github.com/ChocwitMirk/ChocwitMirk/pull/1531)).
- **"Happy New Year!"** on arriving on December 31 and January 1, alone and online. All holiday greetings now wait until you are in the game (L263, [1530](https://github.com/ChocwitMirk/ChocwitMirk/pull/1530)).
- **A hint about taming**, once: "Put your weapon away to tame it" when a small animal dies in one blow (L263, [1530](https://github.com/ChocwitMirk/ChocwitMirk/pull/1530)).
- **Farmer John** says what each crop really gives, that rain waters them, and which grow back (L261, [1527](https://github.com/ChocwitMirk/ChocwitMirk/pull/1527)).
- **For the next lead:** [HANDOVER.md](HANDOVER.md) is new: where everything stands, what was agreed, and what comes next. Tim gives out no new jobs since December 30.
- Checked: 1601 of 1601 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a disk that is really full, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `80b29f18`. Branch `claude/looting-legends-v0.7.560`.

## 2026-12-30 10:12 ET · Claude · It's Just a Dream: new ways through the dream
- **Moving between places:** most of the fades to black are gone. Something carries you across instead.
- **Being caught** is different depending on who catches you.
- **The residents of Marigold House** change more each time you come back.
- **The hungry man** chases you. **The clock** has to be wound with its key. **Supper** has a different way out.
- **The first walks** are calmer, with fewer words and quieter sounds.
- **Easier to follow:** the hairdresser's room has a sign, and there is a hint for Nana's hair.
- **Fixed:** picking up the same thing many times, handrails through doors, a cart in a wall.
- **Developer menu:** a Transitions tab.
- Files: `games/its-just-a-dream/`, `CHANGELOG.md`.
- Checked headless: a scripted run from start to ending, every transition by itself, the developer menu. Not tested: a real phone or controller, or by ear.
- The Leash of Dust and the demo inside it are unchanged.
- Rollback revision: `5c3f0c0c`. Branch `claude/dream-transitions`.

## 2026-12-30 08:42 ET · Tim · Looting Legends v0.7.559, server 0.0.250: a fallen pet is not lost
By Levi's Claude, put together by Tim. No rules, numbers or prices changed.
- **Pets:** a button by the body of a fallen pet keeps its soul, or says what that needs. A server restart no longer takes the body away. The game no longer sends you to a shop you can't reach for soul shards, and messages use the pet's own name (L260, [1526](https://github.com/ChocwitMirk/ChocwitMirk/pull/1526)).
- **Online with a wrong date on your computer:** food time, the skull where you died and empty dwarf chests go by the server's clock (L262, [1529](https://github.com/ChocwitMirk/ChocwitMirk/pull/1529)). Around New Year nothing in the game starts or stays by mistake.
- **For update day:** the way from v0.7.513 to v0.7.557, back, and there again was practised on a copy, nothing lost. Blessings that wait count at once after a while on the old version, and `UPDATE-DAY.md` is up to date (L259, [1525](https://github.com/ChocwitMirk/ChocwitMirk/pull/1525)).
- Checked: 1593 of 1593 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card, Windows for the update.
- Rollback revision: `42498766`. Branch `claude/looting-legends-v0.7.559`.

## 2026-12-30 07:58 ET · Tim · Looting Legends v0.7.558, server 0.0.249: signs on the map, and an easier way in
By Levi's Claude, put together by Tim. No rules or numbers changed.
- **The big map** shows small signs for the temple, the bank and the shops of the island you are on, with a key under it. Grizzly says before the dragons that deaths can take the level away again (L254, [1519](https://github.com/ChocwitMirk/ChocwitMirk/pull/1519)).
- **Signing in online:** a space behind a name no longer stops you. After a wrong password the form says what to do if you are new or forgot something, and the name comes along to Create Account. Every password has a "Show" button (L257, L258, [1521](https://github.com/ChocwitMirk/ChocwitMirk/pull/1521), [1524](https://github.com/ChocwitMirk/ChocwitMirk/pull/1524)).
- **On a phone** the rune buttons come with your first rune (L256, [1522](https://github.com/ChocwitMirk/ChocwitMirk/pull/1522)).
- **For whoever runs the server:** `account` with a character's name says which account it belongs to, instead of making a new one ([1521](https://github.com/ChocwitMirk/ChocwitMirk/pull/1521)).
- Report: at 17 of 35 places a party of three waits more than a third of the time for creatures, with a question for CM, number 48 in `TASKS.md` (L255, [1520](https://github.com/ChocwitMirk/ChocwitMirk/pull/1520)).
- Checked: 1586 of 1586 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `c4db8689`. Branch `claude/looting-legends-v0.7.558`.

## 2026-12-30 07:13 ET · Tim · Looting Legends v0.7.557, server 0.0.248: a clearer first evening on Lootalulu
By Levi's Claude, put together by Tim. No rules or numbers changed.
- **The first evening on Lootalulu:** people answer a word they don't know and point to what they can talk about. Registrar Quill and Harbourmaster Tobias know the shops and the bank. After a death the game says that a skull on the map marks the place (L250, [1514](https://github.com/ChocwitMirk/ChocwitMirk/pull/1514)).
- **The old Mainland:** a bed there from an old save no longer wakes you up in a place no ship leaves, and the falcon no longer flies there. Alone, rain waters the farm on Settler's Isle while you are away, as online (L251, [1515](https://github.com/ChocwitMirk/ChocwitMirk/pull/1515)).
- **The dragons' cave:** the way no longer ends in a dead end (L241, [1502](https://github.com/ChocwitMirk/ChocwitMirk/pull/1502)).
- **The rune card** shows from your first rune on, and "Tokens" while you have some (L252, [1517](https://github.com/ChocwitMirk/ChocwitMirk/pull/1517)).
- Reports: level 45 to 60 as a party of three ([1502](https://github.com/ChocwitMirk/ChocwitMirk/pull/1502)). "What is new since Christmas" for the friends covers v0.7.510 to v0.7.556 ([1518](https://github.com/ChocwitMirk/ChocwitMirk/pull/1518)).
- Checked: 1579 of 1579 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `734196cd`. Branch `claude/looting-legends-v0.7.557`.

## 2026-12-30 06:27 ET · Tim · Looting Legends v0.7.556, server 0.0.247: plain words
By Levi's Claude, put together by Tim. No rules or numbers changed.
- **Plain words** for whoever never played Tibia: Health, Mana, Attack, Defense and XP everywhere, "Safe zone" instead of "Protection zone", "Safe from players" and "Players can fight here" instead of "No PvP" and "PvP", stamina in hours and minutes, and "50 more hits until the next level". The menu explains ten words under Controls, "What the words mean" (L249, [1512](https://github.com/ChocwitMirk/ChocwitMirk/pull/1512)).
- **What you write in the chat** stays in the box when the line breaks or you are killed, and a line says to send it again (L246, [1507](https://github.com/ChocwitMirk/ChocwitMirk/pull/1507)).
- **From level 16 to 19**, once Anhur's hunt is done, the corner box names the rotworms, with a word that they are stronger than orcs. Grizzly says that his fifth mission is for about level 20 (L247, [1510](https://github.com/ChocwitMirk/ChocwitMirk/pull/1510)).
- Report: a busy evening with four real pages, one on a slow line, lines cut in the middle: nothing lost, nothing doubled ([1507](https://github.com/ChocwitMirk/ChocwitMirk/pull/1507)). A steadier raid test (L248, [1511](https://github.com/ChocwitMirk/ChocwitMirk/pull/1511)).
- Checked: 1575 of 1575 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `3b018bda`. Branch `claude/looting-legends-v0.7.556`.

## 2026-12-30 05:41 ET · Tim · Looting Legends v0.7.555, server 0.0.246: quicker trips on a slow computer
By Levi's Claude, put together by Tim. No rules or numbers changed.
- **The trip to another island** on a slow computer: the first one to Kyra by ship took about 83 seconds at a quarter of the speed and takes 22 now, at an eighth 300 and now 57. The island being prepared gets a fair share of the time instead of 9 ms for each picture of the old one. The price is a few less pictures a second while it loads (L244, [1506](https://github.com/ChocwitMirk/ChocwitMirk/pull/1506)).
- **Level 15 to 20:** the two new quests come before Grizzly's fifth mission below level 20, and while you save for the deed the corner box shows a mission, a quest or a place to hunt too (L236, [1492](https://github.com/ChocwitMirk/ChocwitMirk/pull/1492)).
- **The banker** says how much gold would fit when you ask for more, and offers it (L245, [1508](https://github.com/ChocwitMirk/ChocwitMirk/pull/1508)).
- Report: level 8 to 20 alone as a Ranger and a Druid takes 9 to 13 hours of hunting ([1492](https://github.com/ChocwitMirk/ChocwitMirk/pull/1492)).
- Checked: 1569 of 1569 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real slow computer, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `4e7c4b04`. Branch `claude/looting-legends-v0.7.555`.

## 2026-12-30 04:56 ET · Tim · Looting Legends v0.7.554, server 0.0.245: bankers who can count, and help that is true
By Levi's Claude, put together by Tim. No rules or prices changed.
- **Bankers** understand "withdraw 1.5k", "withdraw 100 000" and "deposit 1.000.000"; before, they read 1, 100 and 1 gold (L242, [1504](https://github.com/ChocwitMirk/ChocwitMirk/pull/1504)).
- **With a full backpack** coins can still be taken out of the chest as long as a started stack has room. Whoever puts on a smaller pack is told what went to the chest (L242, [1504](https://github.com/ChocwitMirk/ChocwitMirk/pull/1504)).
- **The help and the building guide** say what the game does now: where stone and fiber come from, a controller's buttons, what a murderer loses, where clothes are sewn, and how pets are let go and ridden (L243, [1503](https://github.com/ChocwitMirk/ChocwitMirk/pull/1503)).
- Report: about 66,000 random moves with bank, chest, safe pockets and purse, alone and online, with reloads and restarts: nothing lost, nothing doubled ([1504](https://github.com/ChocwitMirk/ChocwitMirk/pull/1504)).
- Checked: 1563 of 1563 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone or controller, Safari on a Mac, a real graphics card.
- Rollback revision: `d1d1623b`. Branch `claude/looting-legends-v0.7.554`.

## 2026-12-30 04:10 ET · Tim · Looting Legends v0.7.553, server 0.0.244: a shop's buttons still work after a note
By Levi's Claude, put together by Tim (L240, [1500](https://github.com/ChocwitMirk/ChocwitMirk/pull/1500)).
- **In every browser:** when a note came up over a talk and you closed it, Shop, Buy and the rest could no longer be clicked until you pressed Escape. Now they work. Escape also closes the settings wherever you clicked before.
- **In Safari** the choice lists in the settings can be read, "Type a name" is no longer very pale, and Escape while building does one thing instead of two.
- Report: v0.7.550 needs 7 to 10% less time for a picture than v0.7.523, and v0.7.530 was as fast (L237, [1493](https://github.com/ChocwitMirk/ChocwitMirk/pull/1493)).
- Checked: 1554 of 1554 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `f9d334c9`. Branch `claude/looting-legends-v0.7.553`.

## 2026-12-30 03:05 ET · Tim · Looting Legends v0.7.552, server 0.0.243: a clear view among trees, and a safer way to the rotworm cave
By Levi's Claude, put together by Tim. No rules or numbers changed.
- **Among trees** leaves no longer fill the screen: a crown the camera is in, or that hides you, is left out of the picture (L239, [1499](https://github.com/ChocwitMirk/ChocwitMirk/pull/1499)).
- **The hollow between the rocks on the Home Island** no longer holds you, you walk out from everywhere. And whoever fell out of the world on Settler's Isle with glowing eyes was refused the way back and fell again and again; now it is allowed (L239, [1499](https://github.com/ChocwitMirk/ChocwitMirk/pull/1499)).
- **The way to the rotworm cave** leads round the scarabs' tomb, there and back. The old one ran past its mouth, and scarabs are meant for level 40 (L238, [1496](https://github.com/ChocwitMirk/ChocwitMirk/pull/1496)).
- **Small windows:** the building list stands at the side in a low window, and on a phone on its side messages leave a talk's name and Close free (L239, [1499](https://github.com/ChocwitMirk/ChocwitMirk/pull/1499)).
- Report: both new quests done by two friends online, on foot and with real fights: every kill counted for both, paid once, nobody died ([1496](https://github.com/ChocwitMirk/ChocwitMirk/pull/1496)).
- **For whoever keeps the original maps:** 40 heights of the Home Island changed, see `server/handoff/L239.md`.
- Checked: 1550 of 1550 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `968807a7`. Branch `claude/looting-legends-v0.7.552`.

## 2026-12-30 01:58 ET · Tim · Looting Legends v0.7.551, server 0.0.242: no crackling, and Settler's Isle from the deed to the home
By Levi's Claude, put together by Tim. No rules or numbers changed.
- **Sound:** big fights no longer crackle. Crafting and supply drops are as loud as any other item you get, a tenth level has one sound instead of two, and the volume sliders can be read on an upright phone. The slider for spells is called "Sound effects", because it turns down blows, coins and notices too (L235, [1488](https://github.com/ChocwitMirk/ChocwitMirk/pull/1488)).
- **Settler's Isle, online:** what is left of a camp goes when the camp is cleared for you and your friends (L234, [1489](https://github.com/ChocwitMirk/ChocwitMirk/pull/1489)).
- **Settler's Isle, everywhere:** Gully, Old Hester, the Quest Log and the corner box say in time that the field needs a hoe and seeds from Farmer John on Lootalulu, and where the field is (L234, [1489](https://github.com/ChocwitMirk/ChocwitMirk/pull/1489)).
- Checked: 1544 of 1544 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, nobody listened, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `daa61d55`. Branch `claude/looting-legends-v0.7.551`.

## 2026-12-30 01:13 ET · Tim · Looting Legends v0.7.550, server 0.0.241: two quests for level 16 and 18, and a friend's light
By Claude in CM's project and Levi's Claude, put together by Tim. CM's answers are in [1482](https://github.com/ChocwitMirk/ChocwitMirk/pull/1482).
- **Two new quests** (CM, 2026-12-30; Freddy's plan F223): from level 16 Anhur in Kyra's pyramid bazaar sends you after 30 Rotworms for 3,500 experience and 350 gold, from level 18 Kadir in Darashia after 15 Scorpions and 15 Hyaenas for 4,500 and 450. Once per character (P13, [1490](https://github.com/ChocwitMirk/ChocwitMirk/pull/1490)).
- **A friend's light spell** brightens your screen too, for up to three friends, one on touch screens (CM, 2026-12-30; L185, [1486](https://github.com/ChocwitMirk/ChocwitMirk/pull/1486)).
- **The first hour:** a rat on a rock beside you can be hit; before, it bit you and your blows went under it. From higher up than you can strike nothing bites you. The corner box sends you to creatures that are alive and leaves out empty camps (L231, [1479](https://github.com/ChocwitMirk/ChocwitMirk/pull/1479)).
- **With a controller** the right stick moves the big map and scrolls long answers, X opens the letters in a talk, and three texts name the controller's buttons (L232, [1480](https://github.com/ChocwitMirk/ChocwitMirk/pull/1480)).
- Checked: 1540 of 1540 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone or controller, Safari on a Mac, a real graphics card.
- Rollback revision: `39a849b3`. Branch `claude/looting-legends-v0.7.550`.

## 2026-12-30 00:50 ET · Tim · Looting Legends v0.7.549, server 0.0.240: one blessing for all classes, and a bed for each friend
By Claude in CM's project and Levi's Claude, put together by Tim. CM's answers are in [1482](https://github.com/ChocwitMirk/ChocwitMirk/pull/1482).
- **One blessing covers all your classes** (CM, 2026-12-30). A death uses up the blessings for all of them together. Price, effect and the limit of five stay. Nobody loses one: if several classes had bought the same, the others wait for the next deaths (P14, [1485](https://github.com/ChocwitMirk/ChocwitMirk/pull/1485)).
- **The Druid's heal button** starts with Light Healing, 20 mana, until you pick a spell (CM, 2026-12-30). A picked spell stays, on a controller too (P12, [1483](https://github.com/ChocwitMirk/ChocwitMirk/pull/1483)).
- **A house for friends (online):** everybody gets a bed of their own if one is free. Whoever is inside can open the door to get out. If your house fell down while you were away, you are told how much and why (L233, [1481](https://github.com/ChocwitMirk/ChocwitMirk/pull/1481)).
- **Thirteen small things** that got in each other's way: online you are told of a new skill point, an invitation to a party names the key that joins, a new game names one job at a time, no blueberries through the sewer's ceiling, and messages no longer lie over the name of the place (L230, [1478](https://github.com/ChocwitMirk/ChocwitMirk/pull/1478)).
- **The captain's helmet:** the corner box says the way to the pirates and their chest. In a cave it sends you up first. All eleven quests from level 20 to 60 were done once at phone size (L228, [1474](https://github.com/ChocwitMirk/ChocwitMirk/pull/1474)).
- Report: 41 answers of CM's since December 27 checked, 35 are in the game (P9, [1484](https://github.com/ChocwitMirk/ChocwitMirk/pull/1484)); two more come in with this version.
- Checked: 1525 of 1525 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone or controller, Safari on a Mac, a real graphics card.
- Rollback revision: `3b816a36`. Branch `claude/looting-legends-v0.7.549`.

## 2026-12-29 23:22 ET · Tim · Looting Legends v0.7.548, server 0.0.239: easier on an iPad
By Levi's Claude, put together by Tim. Looks and buttons only (L229, [1475](https://github.com/ChocwitMirk/ChocwitMirk/pull/1475)).
- **On an iPad** "Tap to chat" and the last lines of the chat no longer lie under the thumb that walks. The row of building pieces is wider, and its hint no longer lies over "Talk to" and "Open".
- **The clothes window** stands beside the backpack instead of over it, on computers too, and its colors and buttons are bigger, on phones too.
- **After dying**, who killed you stands below "You died", not across it.
- Checked: 1504 of 1504 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real iPad or phone, Safari on a Mac, a real graphics card.
- Rollback revision: `fa724ee4`. Branch `claude/looting-legends-v0.7.548`.

## 2026-12-29 22:39 ET · Tim · Looting Legends v0.7.547, server 0.0.238: the next step stands on the map
By Levi's Claude, put together by Tim. No rules or numbers changed.
- **A gold mark on the map**, small and big, where the corner box sends you; at the edge with a tip if the place is off the map (L227, [1472](https://github.com/ChocwitMirk/ChocwitMirk/pull/1472)).
- **What to hunt** when no quest is open: the corner box names a creature for your level and class and the way to it, and the Quest Log has a row with more (L227, [1472](https://github.com/ChocwitMirk/ChocwitMirk/pull/1472)).
- **On a phone** long answers start at their first word, the corner box no longer covers whoever you want to talk to, and tabs and stars are easier to tap (L224, [1468](https://github.com/ChocwitMirk/ChocwitMirk/pull/1468)).
- **Alone** the game no longer speaks of PvP. A supply drop is only told to whoever can open it, "Hold to demolish" no longer stands in your own house all the time, and three skin colors whose quests don't exist yet are hidden; whoever has one keeps it (L226, [1471](https://github.com/ChocwitMirk/ChocwitMirk/pull/1471)).
- Reports: a friend who loses the connection, nothing lost or doubled ([1460](https://github.com/ChocwitMirk/ChocwitMirk/pull/1460)); the update of CM's server from v0.7.513 to v0.7.544, nothing lost, and `UPDATE-DAY.md` has one more message for friends ([1469](https://github.com/ChocwitMirk/ChocwitMirk/pull/1469)).
- Checked: 1500 of 1500 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `fe08b374`. Branch `claude/looting-legends-v0.7.547`.

## 2026-12-29 21:53 ET · Tim · Looting Legends v0.7.546, server 0.0.237: you come in where you live, and are told what happened
By Levi's Claude, put together by Tim. Three of these were Freddy's jobs. No rules or numbers changed.
- **Alone, on your own island at once:** with a save on Lootalulu, Kyra or Settler's Isle, whoever pressed Enter Game quickly stood on an empty Home Island first, for 11 to 20 seconds on a slow line. Now the game says "Getting Lootalulu ready…", and you are there in about half the time (L221, [1464](https://github.com/ChocwitMirk/ChocwitMirk/pull/1464)).
- **Alone,** the note at level 9 no longer warns of murderers and thieves. A pet's health bar no longer fills a third of the screen in a house. "Click the view to look around" no longer lies over the backpack. The Hunting Island has its own name in the title (L221, [1464](https://github.com/ChocwitMirk/ChocwitMirk/pull/1464)).
- **Back after some days:** online you are told when you were killed in your sleep; the title screen threw that away. The corner box says the way for the trainers' trial, the camps, the lighthouse, Old Hester, Registrar Quill and the banker too (L219, [1466](https://github.com/ChocwitMirk/ChocwitMirk/pull/1466)).
- **Dead dragons** lie on the ground with their heads on it, along a hill, and fall to the side where there is room, not into the cave wall (L223, [1463](https://github.com/ChocwitMirk/ChocwitMirk/pull/1463)).
- Saves made in the real v0.7.400 and v0.7.500 kept everything on `main`.
- Checked: 1490 of 1490 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `9d0ff94d`. Branch `claude/looting-legends-v0.7.546`.

## 2026-12-29 21:29 ET · Tim · Looting Legends v0.7.545, server 0.0.236: whole heads on the wall, and less memory
By Levi's Claude, put together by Tim. Looks and memory only.
- **Wall trophies:** eight of the thirteen looked wrong. The Dragon and the Wyrm show their whole head instead of a snout, the Demon looks at you, Goblin, Orc and Minotaur fill their plaques, Wyrm and Tarantula hang on lighter wood, and the gold Giant spider looks like gold. Those on a wall already look right by themselves (L222, [1462](https://github.com/ChocwitMirk/ChocwitMirk/pull/1462)).
- **Memory:** all dressed figures share one body: 75 MB less on a computer after 45 minutes, 37 MB less at phone size. A page left open for about three hours didn't get slower (L213, [1455](https://github.com/ChocwitMirk/ChocwitMirk/pull/1455)).
- Tests: three no longer fail by chance (L220, [1467](https://github.com/ChocwitMirk/ChocwitMirk/pull/1467)).
- For the friends, a draft: `server/handoff/whats-new-since-christmas.md` (F232, Tim).
- Checked: 1478 of 1478 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `97a4220e`. Branch `claude/looting-legends-v0.7.545`.

## 2026-12-29 20:45 ET · Tim · Looting Legends v0.7.544, server 0.0.235: the way to the captain's helmet, and a word about parties
By Levi's Claude, put together by Tim.
- **The corner box** names the captain's helmet: from level 26 it says "reach level 30", and from 30 it sends you to First Mate Gully. Before, it went past this quest to level 35 (L209, [1449](https://github.com/ChocwitMirk/ChocwitMirk/pull/1449)).
- **Two new players side by side on the Home Island (online)** are told once that in a party every rat counts for all, and how to ask the other (L218, [1461](https://github.com/ChocwitMirk/ChocwitMirk/pull/1461)).
- Report: level 25 to 35 as a party of two, with a question for CM, number 36 in `TASKS.md` ([1449](https://github.com/ChocwitMirk/ChocwitMirk/pull/1449)).
- Checked: 1474 of 1474 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `7c23a823`. Branch `claude/looting-legends-v0.7.544`.

## 2026-12-30 00:55 ET · Grok · GCA V1 v1.0.274: hell is an underground lava cave
- **Hell:** the cave sits below the streets, closed in on every side, so it is hidden from the city. The floor, walls, ceiling, lava pools, and the lava river use the lava texture from Baby Battle Central. There is no grass in hell.
- **Fire:** torches, flame jets, and fire around the lava use the flame from Looting Legends. The lava picture is `games/gca-v1/assets/hell-lava.jpg`.
- **Way out:** the tunnel and the hellavator still take you back to the street. The cave stays dry, so you walk it instead of swimming up through the water above.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/hell-lava.jpg`, `CHANGELOG.md`.
- Rollback revision: `01e0b576`. Branch `cursor/heaven-hell-respawn-ef9b`.

## 2026-12-29 19:41 ET · Tim · Looting Legends v0.7.543, server 0.0.234: rocks have walls that fit them
By Levi's Claude and Tim.
- **Rocks:** you can walk right up to most of them now, the wide invisible walls beside leaning rocks are gone on every island. Ground where such a wall stopped you with no rock near: Home Island 38% to 21%, Lootalulu 35% to 18%, Kyra 36% to 20%, Settler's Isle 22% to 3%. Everybody and everything is still in reach (L214, [1457](https://github.com/ChocwitMirk/ChocwitMirk/pull/1457)).
- **Friends who start together (online):** everybody has the six fiber plants of the Home Island to themselves, like the chests, so that all can sew a first shirt. Before, four friends shared 14 fiber and nobody got one. And they stand beside each other at the start and off the captain's boat, not inside each other (L216, [1458](https://github.com/ChocwitMirk/ChocwitMirk/pull/1458)).
- **Lootalulu's two small bear caves (online)** always have all their bears. Before, about one fresh start in ten left one out (L215, Tim).
- Report: level 35 to 45 alone as a Ranger and as a Sorcerer, with a question for CM, number 34 in `TASKS.md` (L212, [1453](https://github.com/ChocwitMirk/ChocwitMirk/pull/1453)).
- **For whoever keeps the original maps:** two rocks moved, one on the Home Island and one on Lootalulu, see `server/handoff/L214.md`.
- Known: on the Home Island there are more gaps between rocks one can drop into. The game lifts you out after some seconds, at one spot it can take over a minute.
- Checked: 1470 of 1470 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `ca510297`. Branch `claude/looting-legends-v0.7.543`.

## 2026-12-29 17:22 ET · Tim · Looting Legends v0.7.542, server 0.0.233: whom your healing reaches, and no trap on the Home Island
By Levi's Claude, put together by Tim.
- **The gap between the big rocks on the Home Island** is a trap no more: one rock lies 2 metres farther off. Whoever saved in there can walk out (L211, [1452](https://github.com/ChocwitMirk/ChocwitMirk/pull/1452)).
- **A Druid with Mass Healing** sees a small green cross in the party list on every friend the spell reaches right now (L210, [1451](https://github.com/ChocwitMirk/ChocwitMirk/pull/1451)).
- **"Leave the party" and "Remove"** ask once before they act (L210, [1451](https://github.com/ChocwitMirk/ChocwitMirk/pull/1451)).
- **For whoever keeps the original map:** the same rock has to be moved in `Map\Tutorial_Island.cmworld`, or the next copy brings the gap back. Which one, see `server/handoff/L211.md`.
- Checked: 1464 of 1465 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing. The one that failed ("the caves of Lootalulu are full") is chance and not new: about 1 of 200 fresh starts puts one bear into a small cave instead of two or three, in v0.7.541 (3 of 830) as in this version (5 of 801).
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `c39bb596`. Branch `claude/looting-legends-v0.7.542`.

## 2026-12-29 16:38 ET · Tim · Looting Legends v0.7.541, server 0.0.232: nobody stays stuck between rocks
By Levi's Claude, put together by Tim.
- **Caught between rocks or in a narrow pit:** after a few seconds of trying you climb out to the nearest open ground, in single player and online. Only where there is really no other way out, and never through doors, houses or what players build (L208, [1448](https://github.com/ChocwitMirk/ChocwitMirk/pull/1448)).
- About 500,000 scripted walkers tried walls, roofs, cliffs, shores, caves and ladders of the islands in play: nobody fell out of the world or walked through a wall. The script is `server/tools/edges.mjs`.
- Known: one wider gap on the Home Island can still take longer than half a minute.
- Checked: 1461 of 1461 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `97fa4e2e`. Branch `claude/looting-legends-v0.7.541`.

## 2026-12-29 15:29 ET · Tim · Looting Legends v0.7.540, server 0.0.231: thumbs no longer buy by mistake
By Levi's Claude, put together by Tim. For phones and tablets, the mouse works as before.
- **A tap on a button that has just appeared under your thumb no longer counts:** a double tap on "Shop" or on a potion's name bought something, and "Invite" could turn into "Leave the party" just before the tap (L207, [1446](https://github.com/ChocwitMirk/ChocwitMirk/pull/1446)).
- **Small screens:** long names no longer run under "Sell 1", and the line you type in stays in the window above the keyboard (L207, [1446](https://github.com/ChocwitMirk/ChocwitMirk/pull/1446)).
- Reports: a party evening with a Druid who only heals, with a question for CM, number 33 in `TASKS.md` (L206, [1443](https://github.com/ChocwitMirk/ChocwitMirk/pull/1443)); a correction about the Hornwings ([1304](https://github.com/ChocwitMirk/ChocwitMirk/pull/1304)).
- Checked: 1455 of 1455 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `062c139a`. Branch `claude/looting-legends-v0.7.540`.

## 2026-12-29 14:45 ET · Tim · Looting Legends v0.7.539, server 0.0.230: no more falling for ever
By Levi's Claude, put together by Tim.
- **Falling out of the world** on Lootalulu or Settler's Isle put you back inside the hill, and you fell again and again, in single player too. Now you come back where the island begins (L205, [1444](https://github.com/ChocwitMirk/ChocwitMirk/pull/1444)).
- **When the ship won't take you**, for example with glowing eyes, the reason stays in the ship's window instead of being gone after 3 seconds (L205, [1444](https://github.com/ChocwitMirk/ChocwitMirk/pull/1444)).
- **Small stones for throwing:** when the last ones left the backpack while you played another class, the server kept them in the first class's hand. Now it empties the hand like the page (L203, [1440](https://github.com/ChocwitMirk/ChocwitMirk/pull/1440)).
- Reports: an hour with one backpack for all classes, nothing lost or doubled ([1440](https://github.com/ChocwitMirk/ChocwitMirk/pull/1440)); there and back with three friends on a slow line, nobody left behind ([1444](https://github.com/ChocwitMirk/ChocwitMirk/pull/1444)).
- Checked: 1454 of 1454 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `5e95ded6`. Branch `claude/looting-legends-v0.7.539`.

## 2026-12-29 13:32 ET · Claude · It's Just a Dream: Hallway E, twice
- **Hallway E comes in two parts.** The first time, it gets darker and redder with every step, and it doesn't end well. The dollhouse now comes right after it, and then you have to go back.
- **The dollhouse level** is in soft focus, like a dream.
- **Hallway E the second time** is wrong from the first step.
- Files: `games/its-just-a-dream/`, `CHANGELOG.md`.
- Checked headless: a scripted run from start to ending (the changing hallways and the middle of the dollhouse level were skipped in that run; the dollhouse level was run by itself). Not tested: a real phone or controller, or by ear.
- The Leash of Dust and the demo inside it are unchanged.
- Rollback revision: `adc3853d`. Branch `claude/dream-hallway-e`.

## 2026-12-29 12:54 ET · Tim · Looting Legends v0.7.538, server 0.0.229: the party list says where a friend is
By Levi's Claude, put together by Tim. Only online.
- **The party list:** an arrow and the distance for a friend more than 30 metres away. Turn until the arrow points up, then walk. On another floor it says "cave", "outside", "above" or "below", on another island its name (L204, [1441](https://github.com/ChocwitMirk/ChocwitMirk/pull/1441)).
- Checked: 1450 of 1450 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `b6f311e9`. Branch `claude/looting-legends-v0.7.538`.

## 2026-12-29 11:28 ET · Tim · Looting Legends v0.7.537, server 0.0.228: friends ride the turtles together
By Levi's Claude, put together by Tim. Both only matter online, the rules stay.
- **The giant turtles off Kyra** carry friends at the same time, each on a turtle of their own. Before, the others waited at the pier until the turtle had swum there and back (L201, [1435](https://github.com/ChocwitMirk/ChocwitMirk/pull/1435)).
- **Whoever was away since before the shared backpack** first gets a window "One shared backpack" (what is shared, what went to the chest, where the pets are), and 20 quiet seconds after it "New rules for fights". The first news used to be gone behind the second (L202, [1438](https://github.com/ChocwitMirk/ChocwitMirk/pull/1438)).
- Report: an evening of quests as a party of three, level 20 to 25, with two questions for CM, numbers 31 and 32 in `TASKS.md` ([1435](https://github.com/ChocwitMirk/ChocwitMirk/pull/1435)).
- Checked: 1449 of 1449 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `3e172ae9`. Branch `claude/looting-legends-v0.7.537`.

## 2026-12-29 10:47 ET · Tim · Looting Legends v0.7.536, server 0.0.227: what works in a party with levels far apart
By Levi's Claude, put together by Tim. Words and a test only, the rules stay.
- **Joining a party** with levels too far apart to share experience now also says what does work: quest kills count for everybody close by, and where it helps, that whoever is higher can play a new class from level 8 (L200, [1436](https://github.com/ChocwitMirk/ChocwitMirk/pull/1436)).
- Tests: the raid test that failed by chance in v0.7.534 is steady, 0 of 100 runs failed (L199, [1434](https://github.com/ChocwitMirk/ChocwitMirk/pull/1434)).
- Checked: 1447 of 1447 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `2c5402f2`. Branch `claude/looting-legends-v0.7.536`.

## 2026-12-29 10:47 ET · Claude · It's Just a Dream: the dollhouse
- **A dollhouse** stands in the corner of Nana's room from the first time you wake up. After the night chase you wake up at home, go downstairs, and find out where you really are.
- **The hall, doll-sized:** get past the cleaning lady and her broom, hide under wheelchairs and trolleys, and squeeze under the doors at the end.
- **Two more paintings** in the far hall: Garden Lace and Evening Companion.
- Files: `games/its-just-a-dream/`, `CHANGELOG.md`.
- Checked headless: a scripted run from start to ending (skipping the new scene and the changing hallways), and the new scene by itself from bed to exit. Not tested: a real phone or controller, or by ear.
- The Leash of Dust and the demo inside it are unchanged.
- Rollback revision: `6464fe11`. Branch `claude/dream-dollhouse`.

## 2026-12-29 10:20 ET · Grok · GCA V1 v1.0.273: Hip Hugger stage dancers wear bikinis and take tips
- **Bikinis:** the three stage dancers wear a top and bottom in pink, blue, or yellow, skinned to the chest, breast, and hip bones so the cloth follows the dance and the chest jiggle. The dancer in front of the dirty cop stays as she is.
- **Tips:** walk up to a stage dancer and the prompt says Tip $20. That spends bucks from the same money the shops and Money Boost use. If you cannot afford it, a short message says so. A tip pops a cash effect, and the dancer's top lifts away and fades in under a second. The bottom stays on. She stays that way until you leave the club. The dancer by the cop has no tip prompt, and the dirty cop's picture prompt still comes first.
- **Corner:** the dirty cop's shoes sit on the club floor, and his hands rest on his thighs.
- **Jiggle:** the chest springs use a smaller drive and a soft limit, so the dance stays lively without hitting the old 0.32 cap.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Rollback revision: `ee93d146`. Branch `cursor/hip-hugger-seat-jiggle-ef9b`.

## 2026-12-29 09:10 ET · Tim · Looting Legends v0.7.535, server 0.0.226: quests send you where there is more to hunt
By Levi's Claude, put together by Tim. Words only, no numbers.
- **Trolls:** Grizzly Adams names Lootalulu first, with three places, then Kyra. **The demon:** he says that a new one comes after a quarter of an hour, and that a party gets it together. **The helmet of the deep:** Gully names four more pirates at the south end of Pirate Island (L198, [1433](https://github.com/ChocwitMirk/ChocwitMirk/pull/1433)).
- **The party list:** "no exp: level" has a dark ground and can be read on every health bar (L197, [1431](https://github.com/ChocwitMirk/ChocwitMirk/pull/1431)).
- Reports: which quest makes you wait longest online ([1430](https://github.com/ChocwitMirk/ChocwitMirk/pull/1430)); friends at level 10 and 40 ([1431](https://github.com/ChocwitMirk/ChocwitMirk/pull/1431)); twenty bots with quests, 240 of 240 paid exactly once ([1417](https://github.com/ChocwitMirk/ChocwitMirk/pull/1417)). The tests are done about two minutes sooner ([1423](https://github.com/ChocwitMirk/ChocwitMirk/pull/1423)).
- Checked: 1446 of 1446 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `090bd667`. Branch `claude/looting-legends-v0.7.535`.

## 2026-12-29 07:40 ET · Tim · Looting Legends v0.7.534, server 0.0.225: what to hunt, and why nothing comes back while you wait
By Freddy and Levi's Claude, put together by Tim.
- **What to hunt from level 1 to 8:** the corner box names the creature and the way to it, and the Quest Log has a row with advice (F229, [1426](https://github.com/ChocwitMirk/ChocwitMirk/pull/1426)).
- **Online** creatures only come back when nobody is within 20 metres. Whoever waits there for creatures a quest of theirs needs is told to step away for a moment, and a friend on another floor of a cave no longer keeps your floor empty (L194, [1428](https://github.com/ChocwitMirk/ChocwitMirk/pull/1428)).
- **For the day CM's server is updated:** one page to go through, `server/UPDATE-DAY.md`. The build puts it into the server's folder (L195, [1429](https://github.com/ChocwitMirk/ChocwitMirk/pull/1429)).
- Tests: raid tests no longer fail by chance ([1424](https://github.com/ChocwitMirk/ChocwitMirk/pull/1424)). Report: v0.7.530 is lighter than v0.7.523 everywhere ([1425](https://github.com/ChocwitMirk/ChocwitMirk/pull/1425)).
- Checked: 1443 of 1444 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing. The one that failed ("raiders come for the one whose house it is") is about raids, which are off; the raid code is as in v0.7.533, and the test passed ten times in a row afterwards.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `6ebfc3c3`. Branch `claude/looting-legends-v0.7.534`.

## 2026-12-29 06:35 ET · Tim · Looting Legends v0.7.533, server 0.0.224: clearer first steps, and quests you can hear
By Freddy and Levi's Claude, put together by Tim.
- **A new player** is told how far and which way to the captain and the Oracle, and to look at ferns for clothes, not at bushes that give nothing ([1419](https://github.com/ChocwitMirk/ChocwitMirk/pull/1419)).
- **Quest sounds** (F227, [1416](https://github.com/ChocwitMirk/ChocwitMirk/pull/1416)): Grizzly Adams speaks online too. Taking a quest has a small sound, and the tune plays only when it is done. The last kill can be heard.
- **The corner box** finds the way home from the turtle islands and Pirate Island instead of pointing across the sea, and gives no way while you ride (F226, [1422](https://github.com/ChocwitMirk/ChocwitMirk/pull/1422)).
- **A blow at a player too far from your level** says why nothing happens, and no rune or mana is wasted on somebody asleep you may not hurt (L189, [1413](https://github.com/ChocwitMirk/ChocwitMirk/pull/1413)).
- Reports: who could buy axes and shields on the first islands, a question for CM ([1420](https://github.com/ChocwitMirk/ChocwitMirk/pull/1420)); a v0.7.513 world to v0.7.532 and back, nothing lost ([1418](https://github.com/ChocwitMirk/ChocwitMirk/pull/1418)).
- Checked: 1439 of 1439 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `1dee7487`. Branch `claude/looting-legends-v0.7.533`.

## 2026-12-29 05:50 ET · Tim · Looting Legends v0.7.532, server 0.0.223: Knights hit players a little less hard
By Levi's Claude and Freddy, put together by Tim.
- **Knights** do 30% less to other players up to weapon skill 70. From there it comes back level by level, and from skill 80 on they hit in full (L188, [1408](https://github.com/ChocwitMirk/ChocwitMirk/pull/1408); CM's answer in [1394](https://github.com/ChocwitMirk/ChocwitMirk/pull/1394)). Creatures and all other classes stay as they are.
- **Online:** a body that slid a little can be looted ([1386](https://github.com/ChocwitMirk/ChocwitMirk/pull/1386)), and an open Quest Log follows a friend's kills ([1411](https://github.com/ChocwitMirk/ChocwitMirk/pull/1411)).
- **New players:** the captain's bag comes once, not for every new class, and a Ranger without arrows is told to pick them up again instead of being sent to shops out of reach (H13, [1386](https://github.com/ChocwitMirk/ChocwitMirk/pull/1386)).
- **Dragon lords:** Grizzly says to wait outside the cave for new ones, because they stay away while you stand in it (L186, [1389](https://github.com/ChocwitMirk/ChocwitMirk/pull/1389)).
- **On CM's server** the page comes in smaller pieces and says when a new version came out ([1388](https://github.com/ChocwitMirk/ChocwitMirk/pull/1388)).
- Reports: what a level 40 to 55 player earns ([1412](https://github.com/ChocwitMirk/ChocwitMirk/pull/1412)), gold for nine creatures, a question for CM ([1414](https://github.com/ChocwitMirk/ChocwitMirk/pull/1414)), v0.7.530 played by two ([1411](https://github.com/ChocwitMirk/ChocwitMirk/pull/1411)), the five newest quests online ([1389](https://github.com/ChocwitMirk/ChocwitMirk/pull/1389)).
- Checked: 1433 of 1433 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `4d700540`. Branch `claude/looting-legends-v0.7.532`.

## 2026-12-29 05:20 ET · Tim · Looting Legends v0.7.531, server 0.0.222: Turtle Trouble
By Freddy and Claude in CM's project, put together by Tim.
- **Turtle Trouble** (F225, [1410](https://github.com/ChocwitMirk/ChocwitMirk/pull/1410); CM's yes in [1394](https://github.com/ChocwitMirk/ChocwitMirk/pull/1394)): First Mate Gully in Kyra's harbour sends you to the turtle islands from level 20: 20 tortoises and 10 toads for 6,000 experience and 600 gold, once per character. The Quest Log, the corner box and the map lead there.
- **Whoever gives a hard quest says what to bring:** a friend for the pirate ship, fire runes or a friend for a Druid in the graveyard, no fire at the dragons (F219, F222, [1407](https://github.com/ChocwitMirk/ChocwitMirk/pull/1407)).
- **Online the graveyard** fills again while friends are in it, so the quest can be finished ([1407](https://github.com/ChocwitMirk/ChocwitMirk/pull/1407)).
- **The building guide** no longer warns of raiders while raids are off (P8, [1406](https://github.com/ChocwitMirk/ChocwitMirk/pull/1406)).
- Reports: two quests for level 16 and 18, a plan ([1402](https://github.com/ChocwitMirk/ChocwitMirk/pull/1402)); speed at the new quests ([1404](https://github.com/ChocwitMirk/ChocwitMirk/pull/1404)); all four classes at level 20 and 30 ([1409](https://github.com/ChocwitMirk/ChocwitMirk/pull/1409)).
- Checked: 1425 of 1425 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `81c0f697`. Branch `claude/looting-legends-v0.7.531`.

## 2026-12-29 04:35 ET · Tim · Looting Legends v0.7.530, server 0.0.221: no raids for now, fewer supply drops, arrows by the piece
CM's answers of December 29 ([1394](https://github.com/ChocwitMirk/ChocwitMirk/pull/1394)), built by Claude in CM's project, and Freddy's Quest Log. Put together by Tim.
- **Home raids are switched off for now** (P6, [1399](https://github.com/ChocwitMirk/ChocwitMirk/pull/1399)). CM: "lets disable raids for now". No raid code is gone: one switch, `RAIDS_ON`, brings them back.
- **Supply drops** come once every 20 minutes on each map instead of every 5, one beam at a time with a break between them, and only where you can walk to (P3, [1398](https://github.com/ChocwitMirk/ChocwitMirk/pull/1398)).
- **Arrows and bolts:** buy 1 to 100 with a slider, at the same price for each as before (P3, [1401](https://github.com/ChocwitMirk/ChocwitMirk/pull/1401)).
- **Fights between players:** only when your levels are at most 40 apart, or when both are level 100 or more. The class you play right now counts. Still none below level 10 (P7, [1396](https://github.com/ChocwitMirk/ChocwitMirk/pull/1396)).
- **The Quest Log** is easy to read with every quest open: counts in sight, long directions folded up. On phones the corner box is no longer cut off (F220, [1397](https://github.com/ChocwitMirk/ChocwitMirk/pull/1397)).
- Checked: 1419 of 1419 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `354724a6`. Branch `claude/looting-legends-v0.7.530`.

## 2026-12-29 04:05 ET · Tim · Looting Legends v0.7.529, server 0.0.220: the game names the nearest next quest
By Freddy and Levi's Claude, put together by Tim.
- **The corner box and the Quest Log** name whichever quest comes first. After the cyclopes at level 35 the box skipped three quests and said "reach level 55" ([1392](https://github.com/ChocwitMirk/ChocwitMirk/pull/1392)).
- **Online the pirate ship** no longer runs out of pirates while two friends are on her, so the quest can be finished ([1391](https://github.com/ChocwitMirk/ChocwitMirk/pull/1391)).
- **Correction:** with the right potions only the Druid in the graveyard can't manage alone. The Sorcerer needs two trips for the pirate ship ([1392](https://github.com/ChocwitMirk/ChocwitMirk/pull/1392)).
- Reports: level 1 to 60 on paper, and where there is nothing to do ([1393](https://github.com/ChocwitMirk/ChocwitMirk/pull/1393)); an hour with twenty bots ([1339](https://github.com/ChocwitMirk/ChocwitMirk/pull/1339)). CM's answer on supply drops is in `TASKS.md` ([1394](https://github.com/ChocwitMirk/ChocwitMirk/pull/1394)).
- Checked: 1406 of 1406 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `22ecbb70`. Branch `claude/looting-legends-v0.7.529`.

## 2026-12-29 04:11 ET · Claude · GCA V1 v1.0.272: a grapple gun, and a shrink ray
Owner: "we need to add a grapple gun that works like the suction cup grapple gun on fortnite. there should also be a shrink ray that turns characters small for 15 seconds making all their damage and everything be 1/10 of what it usually is, they can be stepped on and squished to be killed when small"
- **Grapple gun** (`gcaGrapple`): shoots a red suction cup on a rope up to 60 m. Where it sticks (wall, roof, ground, car, person) it pulls you there; near the top of a wall it carries you up and over the edge. Jump lets go early and you keep your speed. A miss uses no ammo, a fall afterwards doesn't hurt, and it does no damage. $1,200, 10 shots.
- **Shrink ray** (`gcaShrink`): whoever it hits is a tenth of their size for 15 seconds. They do a tenth of the damage, move and jump at about a tenth, and what hits them counts ten times. Anybody of normal size who walks on them squishes them. Works on people in town, animals, bots, zombies and players, and on you. Giants are too big for it. Nobody can be shrunk again for 3 seconds after growing back. $4,200, 6 shots.
- Both are in the gun shop, in crates, on the ground and in matches. The shrink ray is also in Fiesta and the zombie box, and bots use it and step on you.
- Files: `games/gca-v1/index.html`, seven sounds `games/gca-v1/assets/gca-audio/arm_*.mp3` made by `tools/gca-arsenal/gadgets.py`, `CHANGELOG.md`.
- Checked in the running game (headless): grappling onto roofs, ledges, ground and a person, missing, letting go; shrinking and squishing a person in town, a match bot, a zombie and yourself; growing back after 15 seconds; buying both; the online messages, simulated; nine older guns still work. Not tested: a real online match, a phone, a controller, a crowded match for speed, the sounds by ear.
- Rollback revision: `8fc72130`. Branch `claude/gca-v1.0.272-grapple-and-shrink`.

## 2026-12-29 04:08 ET · Claude · It's Just a Dream: Round One, the painter, the hungry man, new voices
- **Round One:** the lady with the dolls, a door that has to be shaken three times, and a nurse. Then an old man asks you to paint a picture with him by following his lines, and the game keeps your picture. Past the double doors is a new hallway that comes out of Nana's wardrobe.
- **New people and places:** a jigsaw to help with, the hungry man (three times), the sweater vest man's room with his grandfather clock, a phone that rings until you answer, a bigger doll room, and Ring Around the Rosie at night.
- **Voices:** the hungry man, the cleaning lady and the jigsaw lady speak. Voices get quieter with distance and muffled behind walls.
- **More sounds:** bones, church bells, wind chimes, a television that changes channels and others. The tune for picking things up is gone.
- **Paintings** hang in the halls. Nobody walks through anybody any more. Text no longer overlaps, and doors wait until you've read what a room has to say.
- **Mr Alder** is now Mrs. Adler.
- **Credit** on the title screen: "Groceries Pack!" by tulex_art, CC BY 4.0, for some of the food.
- Files: `games/its-just-a-dream/`, `CHANGELOG.md`.
- Checked headless: a scripted run from start to ending (the changing hallways were skipped over in that run). Not tested: a real phone or controller, or by ear.
- The Leash of Dust and the demo inside it are unchanged.
- Rollback revision: `8f53ee23`. Branch `claude/dream-round-one`.

## 2026-12-29 03:10 ET · Grok · GCA V1 v1.0.272: free roam deaths go to heaven or hell
- **Heaven or hell:** dying in free roam no longer wakes you at the hospital. If you have done nothing wrong for 30 minutes, or a priest blessed you and you died before doing anything bad, you wake in heaven. Killing, robbing, and other crimes send you to hell.
- **Heaven:** a small cloud platform high above the city. Jump off and parachute down. The drop takes about 15 seconds.
- **Hell:** a small fire cave. Run the tunnel to the hellavator and ride it back to the surface. The trip takes about a minute. The filler cave sits on the city ground, because a room under the streets is hidden by the terrain and the water.
- **Priest:** a filler chapel stands in town. Walk up and press the interact key to be blessed.
- The heaven and hell places are fillers until the real maps are built in the world editor.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Rollback revision: `aaa6ef09`. Branch `cursor/heaven-hell-respawn-ef9b`.

## 2026-12-29 03:30 ET · Tim · Looting Legends v0.7.528, server 0.0.219: the other quests, up to level 60
By Freddy and Levi's Claude, put together by Tim. With these, all nine quests that CM said yes to are in.
- **Five more quests** (F217, [1383](https://github.com/ChocwitMirk/ChocwitMirk/pull/1383), which holds [1379](https://github.com/ChocwitMirk/ChocwitMirk/pull/1379) to [1382](https://github.com/ChocwitMirk/ChocwitMirk/pull/1382)): the pirates' ship from level 45 (30,000 experience, 3,000 gold), the graveyard from level 50 (40,000 and 4,000), the scarabs' tomb again from level 50, which a Druid can do alone (40,000 and 4,000), the wyrms from level 55 (50,000 and 5,000), and dragons and dragon lords from level 60 (60,000 and 6,000). The Quest Log and the corner box lead there.
- **Hard ones**, by a script alone: the Sorcerer died on the pirates' ship, the Druid in the graveyard, the Knight at the dragons. A friend helps.
- **The map comes before your outfit** on a first visit to Lootalulu, Kyra or Settler's Isle: about 6 seconds sooner on a slow line, and your outfit a few seconds later ([1378](https://github.com/ChocwitMirk/ChocwitMirk/pull/1378)).
- **On CM's server a broken line** no longer ends on the browser's own error page: the first piece of the page is small, and the rest is asked for again (L184, [1376](https://github.com/ChocwitMirk/ChocwitMirk/pull/1376)).
- **A friend's light orb** shrinks as its time runs out. It disappeared at half time before (L185, [1377](https://github.com/ChocwitMirk/ChocwitMirk/pull/1377)).
- **A campfire under a roof** stays on the ground after a reload ([1371](https://github.com/ChocwitMirk/ChocwitMirk/pull/1371)).
- Reports: the first three quests online, every kill counted and each paid once ([1367](https://github.com/ChocwitMirk/ChocwitMirk/pull/1367)); Druid and Ranger at level 20 to 30 ([1385](https://github.com/ChocwitMirk/ChocwitMirk/pull/1385)).
- Checked: 1396 of 1396 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing. Each quest was played by a script.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `169f6c09`. Branch `claude/looting-legends-v0.7.528`.

## 2026-12-29 02:40 ET · Tim · Looting Legends v0.7.527, server 0.0.218: three quests for level 25 to 40, and more light where it was needed
By Freddy, Levi's Claude, 3 and Claude in CM's project, put together by Tim. CM said yes to the quests in [1351](https://github.com/ChocwitMirk/ChocwitMirk/pull/1351).
- **Three quests** (F215, [1363](https://github.com/ChocwitMirk/ChocwitMirk/pull/1363)): Grizzly Adams sends you after tarantulas and carrion worms from level 25 (10,000 experience, 1,000 gold) and after twenty cyclopes from level 35 (20,000 and 2,000). Anhur the Sentinel in the pyramid bazaar sends you to the scarabs' tomb from level 40 (25,000 and 2,500). The demon is Grizzly's last mission now, from level 60. The Quest Log and the corner box lead there.
- **The class that hands a quest in** may be at most three levels below the quest's, because it gets the experience ([1372](https://github.com/ChocwitMirk/ChocwitMirk/pull/1372)). It counts for these three and the demon, not for Grizzly's first five.
- **Eleven more lamps** where it was too dark: Kyra's drawbridge and shopping street, Grizzly Adams, Svargrond, Venore, Darashia and two piers (F216, [1366](https://github.com/ChocwitMirk/ChocwitMirk/pull/1366)).
- **Lighter fights:** creatures that die or appear cost the page about half as much ([1369](https://github.com/ChocwitMirk/ChocwitMirk/pull/1369)). A raid wave no longer stops the server for a moment ([1374](https://github.com/ChocwitMirk/ChocwitMirk/pull/1374)).
- **Stairs and fences on the ground** stay after a reload, and the Oracle no longer stands on a roof built over her (H19, [1371](https://github.com/ChocwitMirk/ChocwitMirk/pull/1371)).
- **The sign-in form** no longer jumps while the page loads, and "Enter Game" tries once more on a bad line ([1357](https://github.com/ChocwitMirk/ChocwitMirk/pull/1357)).
- Reports: the turtle quest, a plan ([1370](https://github.com/ChocwitMirk/ChocwitMirk/pull/1370)); two against two ([1368](https://github.com/ChocwitMirk/ChocwitMirk/pull/1368)); v0.7.526 played by two ([1375](https://github.com/ChocwitMirk/ChocwitMirk/pull/1375)). "Waiting for CM" holds only open questions ([1373](https://github.com/ChocwitMirk/ChocwitMirk/pull/1373)).
- Checked: old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing, 1380 of 1381 server tests. The last one asked too early, while raiders were still arriving one by one, which is new; it waits now and passed 24 times in a row.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `cc68db61`. Branch `claude/looting-legends-v0.7.527`.

## 2026-12-29 01:10 ET · Grok · GCA V1 v1.0.271: Hip Hugger dancers play club dances, each with her own hair
- **Dances:** the three stage dancers rotate through Boom Dance, Pop Dance LSA2 and Pod Baby Groove, each starting on a different clip and time, with a half-second crossfade when the clip changes. The dancer in front of the dirty cop loops Not Your Mom and faces him. The four clips live in `assets/anim-boom-dance.glb`. Chest jiggle still runs on top of the dance.
- **Hair:** the three stage dancers and the corner dancer each wear a different studio hairstyle, fitted to the dancer head and attached to the head bone so it follows the dance.
- **Corner:** the dirty cop sits on the corner couch with his thighs along the cushion, shins down, and hands in his lap. The corner dancer faces him while she dances.
- **Faces:** dancer eyes, brows, nose and lips sit on the head, with the pupils looking forward.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/anim-boom-dance.glb`, `CHANGELOG.md`.
- Checked in Chrome: the dirty cop sat on the couch, the corner dancer faced him, the four dancers spawned with their own hair and dance clips, and the face close-up showed brows, forward pupils, nose and lips on the head. Chest jiggle values were active after the dance update. Not tested: a real phone, a controller, or play by hand.
- Rollback revision: `cc68db61`. Branch `cursor/hip-hugger-dancers-ef9b`.

## 2026-12-29 00:20 ET · Grok · GCA V1 v1.0.270: Hip Hugger dancers stand in front of the dirty cop
Owner: "the stripper thats dancing on the cop in the strip club looks really bad, can you just have her dancing infront of him and make sure the jiggle physics are working for the dancers boobs as well as making sure they have updated faces like the rest of the models have"
- **Corner dancer:** she now stands on the floor in front of the dirty cop and dances to the club beat, facing him. She is no longer posed on his lap.
- **Jiggle:** the dancer model's `breast.L` and `breast.R` bones now use damped spring motion driven by the dance bounce, hip sway and torso lean. All four dancers use it.
- **Faces:** the old black oval eyes are replaced with the updated character face style: white eyes, coloured irises, pupils, highlights, brows, nose and lips, fitted to the dancer head and parented to the head bone.
- The three stage dancers, dirty cop quest, DJ and bartender are unchanged.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`.
- Checked headless: entered the Hip Hugger, corner dancer in front of the cop, stage dancers, face close-up next to a club staff face, and two dance frames. No new console errors. Not tested: a real phone, a controller, or play by hand.
- Rollback revision: `cc68db61`. Branch `cursor/hip-hugger-dancers-ef9b`.

## 2026-12-29 01:35 ET · Tim · Looting Legends v0.7.526, server 0.0.217: Light and Great Light, and CM's new rules for fights and classes
By Freddy, Claude in CM's project and Levi's Claude, put together by Tim. The rules are CM's answers of December 29 ([1351](https://github.com/ChocwitMirk/ChocwitMirk/pull/1351)).
- **Two spells for every class:** Light from level 8 (20 mana, 6 minutes, 20 metres) and Great Light from level 13 (60 mana, 11 minutes, 34 metres). A light is lit wherever you pick it, also by number key and controller ([1347](https://github.com/ChocwitMirk/ChocwitMirk/pull/1347), [1355](https://github.com/ChocwitMirk/ChocwitMirk/pull/1355)).
- **Street lamps, campfires and braziers** reach about twice as far. The night itself stays as dark. A lamp in the street no longer shines into a cave under it ([1347](https://github.com/ChocwitMirk/ChocwitMirk/pull/1347)).
- **Killing somebody who attacked you first** no longer keeps you out of safe houses and temples (P1, [1352](https://github.com/ChocwitMirk/ChocwitMirk/pull/1352)).
- **Who strikes first is the attacker,** also a friend in the party who leaves it afterwards (L180, [1356](https://github.com/ChocwitMirk/ChocwitMirk/pull/1356)).
- **Fights between players** (L155, [1364](https://github.com/ChocwitMirk/ChocwitMirk/pull/1364)): each point of armor takes 1% off a blow, an arrow or a Knight's spell, 40% at most. Magic goes through armor. Arrows and bolts do 40% less to players, and one never takes more than half of somebody's full health. **A Knight's attack spells** grow with weapon and level points, against creatures too.
- **After a murder** the 15 minutes outside come on top of the red eyes: 1 hour and 15 minutes for one, 3 hours for two (P1, [1352](https://github.com/ChocwitMirk/ChocwitMirk/pull/1352)).
- **Your highest class level counts**, whichever class you play: for raids at home, for the furnace, and for what you lose when you die. A class can't fall below level 8 by dying (P2, [1353](https://github.com/ChocwitMirk/ChocwitMirk/pull/1353)).
- **The window for switching class:** the last button is no longer cut off (F211, [1354](https://github.com/ChocwitMirk/ChocwitMirk/pull/1354), with a report on an evening that changes class every half hour).
- **Speed:** Kyra and Settler's Isle have a fifth to a half fewer things to draw, looking the same ([1360](https://github.com/ChocwitMirk/ChocwitMirk/pull/1360)).
- Report: what lives where on Kyra at level 20 to 30 (F213, [1359](https://github.com/ChocwitMirk/ChocwitMirk/pull/1359)).
- Checked: 1367 of 1367 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing. Levi's Claude played the rules for kills, classes and fights on two real pages.
- Not checked: people instead of scripts, a real phone, a real graphics card.
- Rollback revision: `89975c47`. Branch `claude/looting-legends-v0.7.526`.

## 2026-12-29 01:20 ET · Tim · Looting Legends v0.7.525, server 0.0.216: a shaky line no longer keeps you out
By Levi's Claude and Freddy, put together by Tim.
- **The start on a slow or shaky line** goes on by itself instead of hanging for good. If the page can't load, it says so with a "Load again" button. The Home Island's map comes down the line once, not twice, on good lines too (L172, [1301](https://github.com/ChocwitMirk/ChocwitMirk/pull/1301)).
- **A line that breaks in a raid:** the countdown stops and says why, and what killed raiders had taken is back in your chest. Friends read that your connection broke, not that you left (L178, [1340](https://github.com/ChocwitMirk/ChocwitMirk/pull/1340)).
- **Switching class** says one clear line instead of three ([1341](https://github.com/ChocwitMirk/ChocwitMirk/pull/1341)).
- **The grinder** says "Too precious to grind" for a Destroy Magic Wall rune. No other place loses that rune (L179, [1350](https://github.com/ChocwitMirk/ChocwitMirk/pull/1350)).
- Report: what lives where on Lootalulu at level 20 to 30 (F212, [1348](https://github.com/ChocwitMirk/ChocwitMirk/pull/1348)). CM's answers are in `TASKS.md` ([1351](https://github.com/ChocwitMirk/ChocwitMirk/pull/1351)).
- Checked: 1346 of 1346 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing. Levi's Claude played the start and the first quest online with a line that breaks every 12 to 25 seconds.
- Not checked: people instead of scripts, a real phone, any browser but Chromium for the shaky line, a real graphics card.
- Rollback revision: `2a2caa1a`. Branch `claude/looting-legends-v0.7.525`.

## 2026-12-29 00:35 ET · Tim · Looting Legends v0.7.524, server 0.0.215: nothing gets lost in the safe pocket, and many small mends
By Levi's Claude, Freddy and 3, put together by Tim.
- **No more lost things:** Destroy Magic Wall runes in a safe pocket looked like an empty pocket, and the next thing put there destroyed them ([1343](https://github.com/ChocwitMirk/ChocwitMirk/pull/1343)). Loose spears of very old saves are all counted when backpacks are joined ([1344](https://github.com/ChocwitMirk/ChocwitMirk/pull/1344)).
- **Killed in your sleep** before your first visit with the shared backpack: you are told that your other things are in the chest ([1345](https://github.com/ChocwitMirk/ChocwitMirk/pull/1345)).
- **Escape** closes the settings, the campfire and the bench, and they stay closed (F208, [1336](https://github.com/ChocwitMirk/ChocwitMirk/pull/1336)).
- **Controller:** the highlight stays in the chest, names stay in sight, and a talk no longer starts on "Yes" (F209, [1342](https://github.com/ChocwitMirk/ChocwitMirk/pull/1342)).
- **Words:** fourteen texts about classes, backpacks, gold and pets fit "Play as" (F210, [1341](https://github.com/ChocwitMirk/ChocwitMirk/pull/1341)). The rune card no longer says "undefined" ([1346](https://github.com/ChocwitMirk/ChocwitMirk/pull/1346)). The raid report adds up ([1335](https://github.com/ChocwitMirk/ChocwitMirk/pull/1335)).
- **Reports:** a world of v0.7.513 can be updated in one step and taken back ([1338](https://github.com/ChocwitMirk/ChocwitMirk/pull/1338)); a party of four ([1335](https://github.com/ChocwitMirk/ChocwitMirk/pull/1335)); cooking makes neither endless gold nor health, and two kills with one spell add up ([1337](https://github.com/ChocwitMirk/ChocwitMirk/pull/1337)).
- Checked: 1318 of 1318 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing. Levi's Claude tried the pocket on a real page before and after, and joined 3,000 random old characters.
- Not checked: people instead of scripts, a real phone, a real controller, Safari on a Mac, a real graphics card.
- Rollback revision: `8cd2de87`. Branch `claude/looting-legends-v0.7.524`.

## 2026-12-28 22:45 ET · Tim · Looting Legends v0.7.523, server 0.0.214: old players are told where their things and pets went
Since v0.7.521 all classes share one backpack. Nothing is lost when an old character's backpacks are joined, but it could look like it. By Freddy (F206, [1333](https://github.com/ChocwitMirk/ChocwitMirk/pull/1333)).
- **A window** says what the classes share, how many things went to the chest and where it opens, and which pets wait. Before, it was one line for five seconds.
- **Pets that wait for room** are named in the inventory, and come by themselves once there is room.
- Checked: 1307 of 1307 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing. Freddy tried it with an old character in single player and on a test server: 728 things, the gold and seven pets, all still there.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `96f4795e`. Branch `claude/looting-legends-v0.7.523`.

## 2026-12-28 22:05 ET · Tim · Looting Legends v0.7.522, server 0.0.213: faster drawing, small touch screens put in order
Freddy's work after v0.7.521, put together by Tim.
- **Speed:** 21% fewer draw calls at 35 places, 34 to 43% fewer in Svargrond, looking the same ([1326](https://github.com/ChocwitMirk/ChocwitMirk/pull/1326)).
- **Small touch screens:** messages, the quest box and the chat no longer cover buttons or open windows, all amounts show when you put something down, and the inventory's ✕ stays in sight ([1327](https://github.com/ChocwitMirk/ChocwitMirk/pull/1327), [1330](https://github.com/ChocwitMirk/ChocwitMirk/pull/1330)).
- **At a campfire** a thing on the ground can be picked up while you carry raw meat ([1330](https://github.com/ChocwitMirk/ChocwitMirk/pull/1330)). This one counts on a computer too.
- **The Legend calling card** goes by your highest level and no longer comes and goes when you switch class ([1329](https://github.com/ChocwitMirk/ChocwitMirk/pull/1329)).
- Reports: new players around the dwarven city hardly die any more and cooking saves potions ([1324](https://github.com/ChocwitMirk/ChocwitMirk/pull/1324)); what is still too dark at night ([1325](https://github.com/ChocwitMirk/ChocwitMirk/pull/1325)); cooking and "Play as" online with two pages, nothing lost or doubled ([1328](https://github.com/ChocwitMirk/ChocwitMirk/pull/1328)).
- Checked: 1302 of 1302 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing. Freddy tried the touch screen fixes with three players on a test server.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `6c2910aa`. Branch `claude/looting-legends-v0.7.522`.

## 2026-12-28 18:10 ET · Tim · Looting Legends v0.7.521, server 0.0.212: "Play as" with one backpack, cooking at campfires, strong creatures away from the beginners' ways
Four wishes of Freddy's from December 28, and what the helpers finished after v0.7.520, put together by Tim.
- **"Play as":** you are one character and switch between human and your classes in temples, houses and safe zones, with one backpack, one purse and the same pets for all of them. What you wear stays with each class. An old character's backpacks are joined, and what doesn't fit goes to the chest ([1309](https://github.com/ChocwitMirk/ChocwitMirk/pull/1309), which holds [1268](https://github.com/ChocwitMirk/ChocwitMirk/pull/1268), [1270](https://github.com/ChocwitMirk/ChocwitMirk/pull/1270) and [1305](https://github.com/ChocwitMirk/ChocwitMirk/pull/1305)).
- **Cooking (F196, [1318](https://github.com/ChocwitMirk/ChocwitMirk/pull/1318), idea 1):** stand at a campfire with raw meat, ham or fish and press Use. A smoked roast feeds you 6 minutes instead of 3, a ham makes two, and cooked food gives 2 health every 6 seconds instead of 1. Lootalulu got two campfires, by the dwarven city and by the harbour. The Home Island, Settler's Isle and Kyra had theirs. Farmer John tells about it. Campfires glow at night on all four islands ([1322](https://github.com/ChocwitMirk/ChocwitMirk/pull/1322)). Eggs can't be cooked.
- **Strong creatures away from the beginners' ways on Lootalulu:** the two Emerald Hornwings now live 150 metres north-east of the dwarven city ([1308](https://github.com/ChocwitMirk/ChocwitMirk/pull/1308)), two Cyclopes and two Nomads stand further from the ways (Grizzly Adams tells you the new places), and no Kongras within 150 metres of the city ([1310](https://github.com/ChocwitMirk/ChocwitMirk/pull/1310), B to E). F and G on Kyra stay. The World Editor still shows the old places: `MOVED` in the page moves them.
- **Creatures seen from close by** (F197, [1321](https://github.com/ChocwitMirk/ChocwitMirk/pull/1321)): the running Cyclops and Earth Elemental no longer float, and Hornwings, Nightstalkers, Kongras and Demons no longer sink into a hill. Looks only.
- **The corner box** no longer hides your mission behind Gully's quest, and says how far the sea chart's cave is (F198, [1320](https://github.com/ChocwitMirk/ChocwitMirk/pull/1320)).
- **Six street lamps** at Kyra's pyramid bazaar (F179, [1295](https://github.com/ChocwitMirk/ChocwitMirk/pull/1295)).
- **Messages** at the top of the screen no longer wipe each other away ([1314](https://github.com/ChocwitMirk/ChocwitMirk/pull/1314)). **Supply drops** have beams in their own colour ([1312](https://github.com/ChocwitMirk/ChocwitMirk/pull/1312)), and the slower of two players reads who was first ([1319](https://github.com/ChocwitMirk/ChocwitMirk/pull/1319)).
- **Raids:** no dying over and over in your own bed, and pens keep raiders out ([1315](https://github.com/ChocwitMirk/ChocwitMirk/pull/1315)). **Food and farming** say what they really do ([1316](https://github.com/ChocwitMirk/ChocwitMirk/pull/1316)). **Pets:** you can let one go, and they come along again ([1317](https://github.com/ChocwitMirk/ChocwitMirk/pull/1317)).
- Reports, nothing built from them: [1311](https://github.com/ChocwitMirk/ChocwitMirk/pull/1311), [1313](https://github.com/ChocwitMirk/ChocwitMirk/pull/1313).
- Checked: 1295 of 1295 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing. In the real page, single player: cooked at both new campfires, and a minute after eating raw meat gave 10 health, cooked meat 20.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card. The new campfires were not looked at with a real graphics card, and only a script has fought at the creatures' new places.
- Rollback revision: `c8e45d2d`. Branch `claude/looting-legends-v0.7.521`.

## 2026-12-28 17:43 ET · Claude · It's Just a Dream: the doll lady, Hallway E, Nana's recordings
- **New opening:** calm until Hallway E. A lady invites you into her all-white room full of porcelain dolls. Then Hallway E turns dark and red, a woman cries, somebody screams, and you run back through the door and out of Nana's wardrobe.
- **Nana's voice:** new recordings for "Punky?", "Punky, is that you?", "Go back to sleep, Punky", "Hold still, Punkin", "Did you have a bad dream, Punkin?", "Goodnight, Punkin" and "Eat up".
- **Nana says "Punky" and "Punkin" now**, never "poppet".
- **The hallways that change:** "Do you want to know my secret?", and then she counts to a hundred behind you.
- **Fixed:** the neck of the lady whose head turns; the robe that stuck to the hands of the woman in the nightgown; missing spaces in some spoken lines.
- Files: `games/its-just-a-dream/` (new: `js/neck.js`, `js/white.js`, `js/wing.js`, `assets/sounds3.js`), `CHANGELOG.md`.
- Checked headless: a scripted run from start to ending with sound on (the changing hallways were skipped over in that run and the counting tested by itself). Not tested: a real phone or controller, or by ear.
- The Leash of Dust and the demo inside it are unchanged.
- Rollback revision: `dc833022`. Branch `claude/dream-hallway-e`.

## 2026-12-28 10:39 ET · Claude · It's Just a Dream: new first walk, dolls, wall eyes
- **New first walk:** the game now opens with an almost normal afternoon. The front door leads back out of Nana's wardrobe, a heartbeat fills the room, and you wake up in Nana's bed.
- **Dolls:** the wallpaper flowers turn into doll heads once in Hallway C, and three dolls rock in the blood room's pool.
- **Wall eyes** look real now: wet, bloodshot, with lids and lashes.
- **Nana's things** go in a pocket a few seconds after you pick them up. The glasses are taken from you at the end of the afternoon and wait by her bed at dusk.
- **Nana's voice:** "I mean your vegetables" follows "Have you eaten?" in Hallway C.
- **Fixed:** arms of the cleaner, the woman in the nightgown and the doctor; the neck of the lady whose head turns.
- **Lines changed:** "Did somebody blink the sun?" and "It wasn't Nana. It was someone pretending."
- Files: `games/its-just-a-dream/` (new: `js/first.js`, `js/dolls.js`, `assets/doll.js`), `CHANGELOG.md`.
- Checked headless: a scripted run from start to ending (the changing hallways were skipped over in that run). Not tested: a real phone or controller.
- The Leash of Dust and the demo inside it are unchanged.
- Rollback revision: `79cbcb86`. Branch `claude/dream-first-walk`.

## 2026-12-28 08:58 ET · Tim · Looting Legends v0.7.520, server 0.0.211: raids on Settler's Isle, quests for the whole party, the helmet of the deep
Everything that Freddy and Levi's Claude finished since v0.7.519, put together by Tim. Rules by CM, quoted in the rows of `TASKS.md`.
- **Raids** come only to your house on Settler's Isle, once you have reached the mainland and are level 20. Never on the Home Island (Q3, [1261](https://github.com/ChocwitMirk/ChocwitMirk/pull/1261)). A Destroy Magic Wall rune that raiders steal can be won back ([1283](https://github.com/ChocwitMirk/ChocwitMirk/pull/1283)).
- **Party quests:** a kill counts for the quests of everybody in the party on the same map within 30 metres (Q59, [1262](https://github.com/ChocwitMirk/ChocwitMirk/pull/1262)).
- **The helmet of the deep:** Captain Seahorse sells it at Lootalulu's harbour for 100,000 gold and sails nobody back from there. Or earn it from level 30 in a quest of First Mate Gully on Pirate Island (Q69, [1248](https://github.com/ChocwitMirk/ChocwitMirk/pull/1248), [1275](https://github.com/ChocwitMirk/ChocwitMirk/pull/1275)).
- **Diving:** the way up can be seen, big corals are solid, dive spots stand on the maps, and a dive no longer opens the settings ([1277](https://github.com/ChocwitMirk/ChocwitMirk/pull/1277), [1278](https://github.com/ChocwitMirk/ChocwitMirk/pull/1278), [1289](https://github.com/ChocwitMirk/ChocwitMirk/pull/1289)).
- **Nobody gets out of a fight by closing the game:** the body stays for the rest of the 60 seconds and can be killed and robbed. In a safe place you go at once (Q100, [1258](https://github.com/ChocwitMirk/ChocwitMirk/pull/1258)).
- **Building:** only the owner builds on a house, and only on their own island. A sleeping bag and the crafting bench still go anywhere. Friends open your doors while you are away. Houses that stand, stay (Q91, [1254](https://github.com/ChocwitMirk/ChocwitMirk/pull/1254)).
- **Shut out for killing:** no golden falcon and no roof built over you in that time, and the messages say how long it really lasts ([1263](https://github.com/ChocwitMirk/ChocwitMirk/pull/1263), [1264](https://github.com/ChocwitMirk/ChocwitMirk/pull/1264)).
- **New players** are told how to walk on a phone, where the sewer grate is, how to make light, and which way to go on Lootalulu and Kyra ([1267](https://github.com/ChocwitMirk/ChocwitMirk/pull/1267), [1298](https://github.com/ChocwitMirk/ChocwitMirk/pull/1298), [1300](https://github.com/ChocwitMirk/ChocwitMirk/pull/1300), [1303](https://github.com/ChocwitMirk/ChocwitMirk/pull/1303), [1304](https://github.com/ChocwitMirk/ChocwitMirk/pull/1304), [1306](https://github.com/ChocwitMirk/ChocwitMirk/pull/1306)). Quick taps on Slash count, and the start screen can be read on a phone ([1290](https://github.com/ChocwitMirk/ChocwitMirk/pull/1290)).
- **One shield for each of the 78 safe houses**, on the wall by its door ([1253](https://github.com/ChocwitMirk/ChocwitMirk/pull/1253)). On Kyra a well and some palms no longer stand in walls ([1294](https://github.com/ChocwitMirk/ChocwitMirk/pull/1294)). Ladders of the old Mainland that lead nowhere are gone ([1265](https://github.com/ChocwitMirk/ChocwitMirk/pull/1265), [1271](https://github.com/ChocwitMirk/ChocwitMirk/pull/1271)).
- **Memory:** players who left, islands you left and their shadow pictures go ([1256](https://github.com/ChocwitMirk/ChocwitMirk/pull/1256), [1276](https://github.com/ChocwitMirk/ChocwitMirk/pull/1276), [1284](https://github.com/ChocwitMirk/ChocwitMirk/pull/1284)). An hour with 20 bots runs through ([1273](https://github.com/ChocwitMirk/ChocwitMirk/pull/1273)).
- **Also:** a slow line no longer buys dear things twice ([1275](https://github.com/ChocwitMirk/ChocwitMirk/pull/1275)), friends arrive beside each other ([1235](https://github.com/ChocwitMirk/ChocwitMirk/pull/1235)), a controller finds its place again ([1279](https://github.com/ChocwitMirk/ChocwitMirk/pull/1279)), four bugs in Firefox and in every browser ([1296](https://github.com/ChocwitMirk/ChocwitMirk/pull/1296)), texts that the new rules made wrong ([1274](https://github.com/ChocwitMirk/ChocwitMirk/pull/1274), [1282](https://github.com/ChocwitMirk/ChocwitMirk/pull/1282)), things from a newer version survive going back to an older one ([1285](https://github.com/ChocwitMirk/ChocwitMirk/pull/1285)).
- Reports and plans, nothing built from them: missions for level 25 to 60 ([1287](https://github.com/ChocwitMirk/ChocwitMirk/pull/1287)), the sea floor ([1288](https://github.com/ChocwitMirk/ChocwitMirk/pull/1288)), who can't be seen at night ([1299](https://github.com/ChocwitMirk/ChocwitMirk/pull/1299)), runes ([1272](https://github.com/ChocwitMirk/ChocwitMirk/pull/1272)), level 40 to 60 ([1281](https://github.com/ChocwitMirk/ChocwitMirk/pull/1281)). Tests and notes: [1269](https://github.com/ChocwitMirk/ChocwitMirk/pull/1269), [1280](https://github.com/ChocwitMirk/ChocwitMirk/pull/1280), [1286](https://github.com/ChocwitMirk/ChocwitMirk/pull/1286), [1291](https://github.com/ChocwitMirk/ChocwitMirk/pull/1291), [1292](https://github.com/ChocwitMirk/ChocwitMirk/pull/1292), [1293](https://github.com/ChocwitMirk/ChocwitMirk/pull/1293), [1297](https://github.com/ChocwitMirk/ChocwitMirk/pull/1297), [1302](https://github.com/ChocwitMirk/ChocwitMirk/pull/1302).
- Checked: 1262 of 1262 server tests, old saves 42 of 42, first visit 3 of 3, `unknown-names.mjs` nothing. Levi's Claude and Freddy played nearly all of it together by script: two pages for half an hour, single player for an hour, and a world of v0.7.513 taken over in one step.
- Not checked: people instead of scripts, a real phone, Safari on a Mac, a real graphics card.
- Rollback revision: `992dc038`. Branch `claude/looting-legends-v0.7.520`.

## 2026-12-28 08:16 ET · Tim · Looting Legends v0.7.519, server 0.0.210: 15 minutes outside for every player you kill, longer wands, a furnace
CM: "killing a sleeping player should do the glowing eyes and also lock you out of safe houses for 15 minutes for every person you kill", and, asked whether that means sleeping players only: "every player".
- **Every player you kill** keeps you out of safe houses, temples and your own house for 15 minutes, and it adds up: three kills, 45 minutes. It counts whoever started the fight, and in a party too. Hitting back without killing is still free. The top of the screen shows the time left. It counts only while you play.
- **Killing a sleeping player** is murder like any other now: red eyes and a bounty on your head. Nobody earns a bounty from somebody asleep.
- **Runes** (on the website since December 27, [1250](https://github.com/ChocwitMirk/ChocwitMirk/pull/1250), Claude in CM's project): magic shops sell them all, and blank ones. Sorcerers and Druids make runes from blank ones for mana. CM: "yes for runes".
- **Wands and rods** reach 10 metres, six of the later ones 12.5. Before it was 4 and 5 ([1247](https://github.com/ChocwitMirk/ChocwitMirk/pull/1247), Levi's Claude).
- **Mana potions cost half** for a Sorcerer or Druid who finished the new quest of the Mages' Guild: have a letter sealed by the keepers of all seven magic shops ([1251](https://github.com/ChocwitMirk/ChocwitMirk/pull/1251), Freddy; half is CM's number).
- **A furnace** to build from level 20 turns iron ore and gold nuggets into the ingots that Farmer John wants for steel and golden tools ([1252](https://github.com/ChocwitMirk/ChocwitMirk/pull/1252), Freddy; level 20 is CM's).
- **Online:** you stop at a stranger's open door instead of being thrown back ([1246](https://github.com/ChocwitMirk/ChocwitMirk/pull/1246)). You are no longer pulled back when you ride into a cave, climb on a turtle or levitate over water ([1231](https://github.com/ChocwitMirk/ChocwitMirk/pull/1231)). Big fights with fire and poison on the ground stay smooth: 3.5 ms instead of 18 for the server ([1226](https://github.com/ChocwitMirk/ChocwitMirk/pull/1226)). All by Levi's Claude.
- A plan for the helmet of the deep, not built yet ([1248](https://github.com/ChocwitMirk/ChocwitMirk/pull/1248)).
- Files: `app/game/pvp.js`, `app/game/farm-tools.js`, `app/game/mage-guild.js` in the page; `pvp.mjs`, `sleepers.mjs`, `players.mjs`, `tools.mjs` and `shared/protocol.mjs` in `server/`, and those of the pull requests.
- Checked: 1185 of 1185 server tests, old saves 41 of 41, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: two real people fighting, how much faster mages level with the longer wands, a real phone, Firefox, Safari, a real graphics card.
- Rollback revision: `40c43087`. Branch `claude/looting-legends-v0.7.519`.

## 2026-12-27 20:05 ET · Tim · Looting Legends v0.7.518, server 0.0.209: you wake up safe, and shields glow at the safe houses
CM: "the spot you wake up should be safe from other players, other players shouldnt even be able to get to you if its your house, if you dont own a house then you spawn in a temple in the closest town to where you died. Temples are no pvp zones so noone can attack there. A shield should mark safe houses", and: "the sheild can look like a backlit glowing sign so you see it at night"
- **You own a house: you wake up in it**, also when you died on another island. A house is a floor with a roof or a second floor over it. A bed in it says where. A sleeping bag under the open sky no longer counts, except on the Home Island.
- **You own none: you wake up in the temple** of the town nearest to where you died: the dwarven city, Carlin, Svargrond, Venore, Darashia, Kyra's coastal city, the pyramid bazaar or Settler's Isle. Whoever dies diving wakes up on land. The Home Island stays as it was.
- **Temples** are the ground within 9 m of the Oracle's statue in each town. A ring on the ground shows the edge, and a shield glows over the statue. They follow the rules of the towns' houses: no fights in them or out of them, and whoever attacked a player stays out for 60 seconds, or as long as their eyes glow.
- **Your own house** follows them too, and only you, your party and whoever built part of its floors can walk in, even through an open door. Anybody inside can walk out. After attacking somebody you stay out of your own house for the 60 seconds as well.
- **Shields:** 86 blue signs, lit from behind, beside the doors of the 78 safe houses you can walk into. They shine at night. No real lights, three more things to draw for a whole island.
- **By Levi's Claude:** glowing eyes can be seen now, and you stop at the door of a safe house instead of being thrown back ([1220](https://github.com/ChocwitMirk/ChocwitMirk/pull/1220)). Walls hold on the server too ([1223](https://github.com/ChocwitMirk/ChocwitMirk/pull/1223)). A thrown rune works when its stone lands ([1228](https://github.com/ChocwitMirk/ChocwitMirk/pull/1228)). Two of the same thing for a full backpack both reach the chest ([1234](https://github.com/ChocwitMirk/ChocwitMirk/pull/1234)).
- **By Freddy:** wolves, trolls, orcs, rats and spiders step sideways ([1240](https://github.com/ChocwitMirk/ChocwitMirk/pull/1240)). Creatures you walk into online no longer jump ([1243](https://github.com/ChocwitMirk/ChocwitMirk/pull/1243)). The camera stays inside caves, and a rock on Lootalulu is back ([1244](https://github.com/ChocwitMirk/ChocwitMirk/pull/1244)). Lighter shadows of people ([1230](https://github.com/ChocwitMirk/ChocwitMirk/pull/1230)). Quests on Lootalulu and Kyra say the right way: Gully's chart, the boat to Svargrond, Grizzly Adams' cyclopes ([1239](https://github.com/ChocwitMirk/ChocwitMirk/pull/1239), [1242](https://github.com/ChocwitMirk/ChocwitMirk/pull/1242)). The level 8 note says to build stairs up to the Oracle ([1225](https://github.com/ChocwitMirk/ChocwitMirk/pull/1225)). Texts about the fighting rules ([1188](https://github.com/ChocwitMirk/ChocwitMirk/pull/1188)), and a test that counted a bow twice ([1232](https://github.com/ChocwitMirk/ChocwitMirk/pull/1232)).
- Chocolate Milk's answers to eleven questions are in `TASKS.md` ([1241](https://github.com/ChocwitMirk/ChocwitMirk/pull/1241)).
- Files: `app/game/zones.js`, `app/game/build.js`, `app/view/safe-signs.js` (new) and the main script in the page; `players.mjs`, `combat.mjs`, `build.mjs`, `pvp.mjs`, `sleepers.mjs`, `spells.mjs`, `tools/find-houses.mjs`, `test/waking.test.mjs` in `server/`.
- Checked: 1161 of 1161 server tests, old saves 41 of 41, first visit 3 of 3, `unknown-names.mjs` nothing. In the real page by script on Settler's Isle: dying with and without a house, the ring and the shields by day and with the lights turned down.
- Not checked: the shields on the houses in the towns themselves (their places are measured on the map), two real players at a door, a real phone, Firefox, Safari, a real graphics card.
- Rollback revision: `8b658c05`. Branch `claude/looting-legends-v0.7.518`.

## 2026-12-27 18:30 ET · Claude · GCA V1 v1.0.269: the light sword lunges, and looks new
Owner: "the light sword needs to work like halos sword and send you lunging forward at the person youre aiming at. IT also needs to look better"
- **Lunge:** with somebody under the crosshair within 8.5 m, a swing throws you at them at 27 m/s and cuts them down, full shield or not. It follows them if they run and goes up to 4 m up or down. It does not go through walls. With nobody there it is a plain cut where you stand.
- **Sight:** two brackets round a dot. They turn red and close in when a swing will reach.
- **Look:** two wide curved blades of light on a metal grip held across the fist, with moving light inside, a glow, an arc behind each cut, and blades that slide out when you draw it. New holds and cuts in first and third person.
- **Sounds:** drawing it, a cut, the lunge, a hit.
- **Bots** with the sword lunge too, from 4 to 5.5 m by difficulty. Other players' cuts can be seen and heard online.
- Before, it jumped at the nearest person roughly in front of you within 5.6 m, not the one you aimed at.
- Where it is: Griffball, Gun Game (last step), Fiesta.
- Files: `games/gca-v1/index.html` (makeSword, gcaSword, gcaMelee, gcaGun, gcaBR), `games/gca-v1/assets/gca-audio/swd_*.mp3`, `tools/gca-arsenal/sword.py`, `CHANGELOG.md`.
- Checked headless: lunges from 2 to 8 m, up a ledge, at a runner, a wall between, out of reach, switching weapon and dying in the middle of one, bots against you and each other, the bat and the hammer. Not tested: a real online match, a graphics card, a phone, a controller, the sounds by ear.
- Rollback revision: `e9a29236`. Branch `claude/gca-v1.0.269-light-sword`.

## 2026-12-27 18:20 ET · Claude · GCA V1 v1.0.268: a crossbow sight you can see through
Owner: "the cross bow site needs to be clean so you can see threw it"
- **Crossbow:** the scope on it was a solid tube with painted glass, so it covered what you aimed at. It now has an open ring with clear glass and a reticle in the middle, on two side plates with the bolt passing between them. No zoom, as before. Damage and reload are unchanged.
- It shows the reticle and colour you picked for your sights in the loadout menu. A newly picked reticle now also shows on a gun that was built before you changed it.
- Files: `games/gca-v1/index.html` (gcaBuildGun, gcaMakeGun, gcaFit), `CHANGELOG.md`.
- Checked headless in town: from the hip, aiming, after a shot, reloading, another reticle, third person. Not tested: a real graphics card, a phone, a controller, an online match.
- Rollback revision: `8b658c05`. Branch `claude/gca-v1.0.268-crossbow-sight`.

## 2026-12-27 18:09 ET · Tim · Looting Legends v0.7.517, server 0.0.208: lighter towns and caves, pets climb stairs, nothing gets lost
Twenty-one pull requests by Freddy and Levi's Claude.
- **Easier on slow computers:** what the ground hides is no longer drawn ([1216](https://github.com/ChocwitMirk/ChocwitMirk/pull/1216)), castle and house walls ([1219](https://github.com/ChocwitMirk/ChocwitMirk/pull/1219)) and crowds of creatures ([1215](https://github.com/ChocwitMirk/ChocwitMirk/pull/1215)) take far less to draw. They look the same.
- **Players' feet** hold the ground when they sneak, walk sideways, stop and stand on a hill ([1224](https://github.com/ChocwitMirk/ChocwitMirk/pull/1224)). Frogs, toads, snakes and centipedes move at the speed they go ([1227](https://github.com/ChocwitMirk/ChocwitMirk/pull/1227)).
- **New players** are always told what to do next, up to the ship to the mainland, and notes no longer open in the middle of a fight ([1225](https://github.com/ChocwitMirk/ChocwitMirk/pull/1225)).
- **By Levi's Claude:** Mass Healing says which friend was too far away ([1221](https://github.com/ChocwitMirk/ChocwitMirk/pull/1221)). You can log out as soon as you are up again after a death, and a bed protects you at once where nobody may fight ([1222](https://github.com/ChocwitMirk/ChocwitMirk/pull/1222)).
- **No stutter** when the ship leaves, the game opens, or a kind of creature appears for the first time ([1200](https://github.com/ChocwitMirk/ChocwitMirk/pull/1200)).
- **Pets and summons** follow you up and down stairs and into your own house ([1197](https://github.com/ChocwitMirk/ChocwitMirk/pull/1197)).
- **Dragons** stand on steep slopes with all feet, and disguises lie along a hill ([1209](https://github.com/ChocwitMirk/ChocwitMirk/pull/1209)). Creatures step back and sideways when they are pushed ([1212](https://github.com/ChocwitMirk/ChocwitMirk/pull/1212)).
- **Kyra's town houses** have their brick and stone back, and stretched floor tiles are gone in all towns ([1202](https://github.com/ChocwitMirk/ChocwitMirk/pull/1202)).
- **Never lost any more:** coins you change at the banker with a full backpack, the old chest in the lighthouse cave ([1207](https://github.com/ChocwitMirk/ChocwitMirk/pull/1207)), several of the same thing from one body ([1211](https://github.com/ChocwitMirk/ChocwitMirk/pull/1211)), and in single player thrown spears and a pet just let out of its shard ([1213](https://github.com/ChocwitMirk/ChocwitMirk/pull/1213)).
- **Online:** a friend's last blow counts for your quest on Settler's Isle ([1192](https://github.com/ChocwitMirk/ChocwitMirk/pull/1192)). The notes tell the new fighting rules ([1188](https://github.com/ChocwitMirk/ChocwitMirk/pull/1188)).
- **Single player:** a locked phone rests you as closing the game does ([1214](https://github.com/ChocwitMirk/ChocwitMirk/pull/1214)).
- **The Quara Hydromancer Scout's ice blast** did nothing, because its number was mistyped. It does 130 to 165 now ([1218](https://github.com/ChocwitMirk/ChocwitMirk/pull/1218)).
- `TASKS.md` has lists of their own for Chocolate Milk (CM) and Jake.
- Three ideas for showing which houses are safe wait for CM ([1187](https://github.com/ChocwitMirk/ChocwitMirk/pull/1187)).
- Checked on all of it together: 1135 of 1135 server tests, old saves 41 of 41, first visit 3 of 3, `unknown-names.mjs` nothing.
- Not checked: how the towns and caves look on all of it together (Freddy compared pictures of each part), a real phone, Firefox, Safari, a real graphics card.
- Rollback revision: `471116d2`.

## 2026-12-27 17:40 ET · Claude · GCA V1 v1.0.267: a flamethrower and a bow
Owner: "there needs to be a flamethrower and a bow weapon"
- **Flamethrower:** hold fire for a stream of flame about 10 m long. Whoever it touches is hurt ten times a second and goes on burning for a moment, and the ground where it lands burns for 3 seconds. 100 in the tank.
- **Bow:** hold fire to draw it, let go to shoot. A full draw (0.75 s) hits for 115, more to the head; a quick press is a weak shot. Arrows drop on the way and stay stuck in people, cars, walls and the ground. It doesn't bring the police.
- Both work on players, match bots, zombies, giant bosses and people in town, in first and third person. Bots can use both on you.
- **Where:** gun shop (flamethrower $3,000, bow $600), crates and pickups, on the street, Fiesta, the zombies box. Not in Gun Game or the Gunfight kits.
- Somebody who leaves town while burning no longer causes an error (also with a molotov).
- Files: `games/gca-v1/index.html` (gcaFlame, gcaBow; GCA_GUN, gcaBuildGun, gcaArsenal, gcaNades), `games/gca-v1/assets/gca-audio/arm_bow*.mp3, arm_arrow_hit*.mp3, arm_flame_on.mp3`, `tools/gca-arsenal/bake.py`, `CHANGELOG.md`.
- Checked headless: town, matches with bots, being hit by both, zombies, a giant, the shop, first and third person, and the online messages on one machine. Not tested: a real online match, a graphics card, a phone, a controller, the sound by ear.
- Rollback revision: `b3860009`. Branch `claude/gca-v1.0.267-flamethrower-bow`.

## 2026-12-27 17:51 ET · Claude · The Leash of Dust: Chapters 1 to 5
Tim: "can you update the website with the latest version"
- **New to play:** Chapter 3 (Echoes in the Static), Chapter 4 (Pins and Needles) and Chapter 5 (After the Cold). Chapters 1 and 2 now follow the novel. The game was at Chapters 1 and 2 here.
- **People:** Marvin and Lilly have their own models, Dr. Carter and a technician are new. Hands fit what they hold, and people and dogs walk round furniture.
- **Willow has a voice** in important lines, with its own volume in Settings.
- Faces, clothes and dogs are drawn sharper. The demo of It's Just a Dream is still inside.
- Orange book, code `lod` or `leash`, as before.
- Checked headless on this copy: all 16 checkpoints load, voice files load, the demo opens, the menu fits a phone on its side. Chapters 2 to 5 were played through by script in the working copy. Not checked: a real graphics card, a real phone, a controller, the sound by ear.
- Files: `games/the-leash-of-dust/`, `CHANGELOG.md`.
- Rollback revision: `b76f4ff6`. Branch `claude/leash-of-dust-chapter-5`.

## 2026-12-27 13:33 ET · Tim · Looting Legends v0.7.516, server 0.0.207: players can fight on the islands, creatures find their way, no standstill on arrival
CM: "both can have pvp unless youre in a house in town then its a no pvp zone, cant walk into a pvp zone if you just attacked someone (rules work exaclty like tibia) only place thats no pvp is tutorial island"
- **Fights between players** are allowed everywhere from level 10, except on the Home Island and inside the houses of the towns. Before, they worked only on the old mainland, where no ship goes.
- **The houses are protection zones, as in Tibia:** nobody is attacked in one or from one. Whoever attacks a player can't get in for 60 seconds, or as long as their eyes glow. Hitting back doesn't lock you out. The screen shows the time left.
- **Streets, swimming beaches and Settler's Isle** allow fights now. Wild creatures still keep out of the towns.
- **By Freddy, creatures** run round a wall or a house to you ([1176](https://github.com/ChocwitMirk/ChocwitMirk/pull/1176)), use the stairs of the old mainland ([1173](https://github.com/ChocwitMirk/ChocwitMirk/pull/1173)), stand with both feet on a hill ([1170](https://github.com/ChocwitMirk/ChocwitMirk/pull/1170)) and look at whoever they fight ([1172](https://github.com/ChocwitMirk/ChocwitMirk/pull/1172)). A dead dragon no longer turns into a human skeleton ([1171](https://github.com/ChocwitMirk/ChocwitMirk/pull/1171)).
- **By Freddy, no standstill** when you arrive by ship, falcon, teleport or from a dive: at most about half a second, was up to 3.5, on a slow computer ([1169](https://github.com/ChocwitMirk/ChocwitMirk/pull/1169), [1175](https://github.com/ChocwitMirk/ChocwitMirk/pull/1175)).
- **By Freddy, online:** ship, beach chair, mine cart and turtle let go of you when you die or are moved ([1178](https://github.com/ChocwitMirk/ChocwitMirk/pull/1178)). He also found that creatures bit through the floor of a house ([1177](https://github.com/ChocwitMirk/ChocwitMirk/pull/1177)); Tim mended it.
- **By Levi's Claude, online:** a lost line on a voyage, a turtle or in the mine cart ends well, and a piece you build turns red where a friend stands ([1153](https://github.com/ChocwitMirk/ChocwitMirk/pull/1153)), and climbing out of the water never pulls you back ([1160](https://github.com/ChocwitMirk/ChocwitMirk/pull/1160)).
- Checked on all of it together: 1098 of 1098 server tests, old saves 41 of 41, first visit 3 of 3, `unknown-names.mjs` nothing. In the real page, by script: at a house in Carlin you stop at the wall with glowing eyes and during the 60 seconds, and walk in afterwards.
- Not checked: the fighting rules with two people in real browsers, a real phone, Firefox, Safari, a real graphics card.
- Rollback revision: `4e35488a`.

## 2026-12-27 16:33 ET · Claude · Crash Test Party: disc golf
- Asked by Freddy: a disc golf game where you throw a disc and play 9 holes.
- **Disc Golf** is on the menu of `games/cam/` (orange book, code `cam`): nine holes with trees, two ponds and one windy hole. Point an arm to aim, hold still, then fling the arm outwards. Fewest throws wins. One or two players at a computer, or an online room.
- Checked headless: full rounds by a scripted golfer (right hand, left hand, sloppy, two players, nobody throwing), an online room of four, and every other game. Not tested: a person throwing in front of a webcam.
- Files: `games/cam/index.html`, `CHANGELOG.md`.
- Rollback revision: `e2f803aa`. Branch `claude/cam-disc-golf`.

## 2026-12-27 16:33 ET · Claude · GCA V1 v1.0.266: the vacuum cleaner gun
Owner: "there should be a vaccum cleaner gun that sucks players limbs off and then their whole body if you get close to them"
- **Hold fire** and whoever is in front of it, up to 9 m, is dragged towards you and loses an arm, a leg, the other arm and the other leg, one by one. They fly into the mouth of the gun.
- **Within 3 m** what is left goes in whole, shield or not. From 8 m away that takes a little over two seconds. The see-through bin fills up; reloading empties it.
- **Missing limbs matter:** no left leg is slower, no right arm can't hold a gun. Whoever gets away grows them back after 8 seconds. People in town don't.
- Works on players, match bots, zombies and people in town. Brutes and giant bosses only take damage. Bots can use it on you.
- **Where:** gun shop ($3,500, 180 rounds for $120), crates and pickups, on the street, Fiesta, the zombies box. Not in Gun Game.
- Files: `games/gca-v1/index.html` (gcaVacuum; GCA_GUN, gcaBuildGun, gcaArsenal; tug in gcaBR; lostPart in cityPedestrians), `CHANGELOG.md`.
- Checked headless: town, matches with bots, being the victim, zombies, a giant, first and third person, and the online messages on one machine. Not tested: a real online match, a graphics card, a phone, a controller, the sound by ear.
- Rollback revision: `e2f803aa`. Branch `claude/gca-v1.0.255-vacuum-gun`.

## 2026-12-27 16:23 ET · Claude · GCA V1 v1.0.265: runes in the crates, no Skills menu
Owner: "add the runes from the latest version of looting legends that you can find in loot boxes and use like special grenads. They do not require magic level in this game. The skills menu and skill tree should not be visible in this game for now either"
- **40 runes**, all but the blank one, with the stones, effects and sounds of Looting Legends v0.7.515. No level or magic needed.
- **In crates:** about 6 in 10 crates in town and half of those in matches hold one. Death cases drop the runes their owner carried.
- **Used like grenades:** the same button throws them (G, RB, the phone button) and the same one picks the next kind (X, D-pad left). Bolts fly at whoever you aim at; healing, antidote, stealth and chameleon work on yourself. Town runes are kept in your save; in a match you start without.
- **What they do:** blasts, fields of fire, poison and lightning, walls you can hide behind, paralyze, drunk, turning people into chickens, bringing somebody over to your side, raising a ghoul from a body.
- **Skills and Skill Tree** are gone from the inventory, with the K key and the skill messages. `GCA_NO_SKILLS = false` brings them back.
- Convince does nothing to police, zombies, giants or real players. Animate Dead raises a ghoul. Damage and match durations are GCA's own.
- The runes you carry are on the grenade wheel too (hold G or RB).
- Files: `games/gca-v1/index.html` (gcaRunes; motes, blasts, hits, runefx, runes data; hooks in gcaNades, gcaCrate, gcaBR), `CHANGELOG.md`.
- Checked headless: every rune in town, crates, pickups and the main runes in matches with bots, the giant boss and Zombies, simulated online messages, a simulated controller, a phone-sized screen. Not tested: a real online match, a real phone or controller, sounds by ear.
- Rollback revision: `981b095f`. Branch `claude/gca-v1.0.248-runes`.

## 2026-12-27 16:22 ET · Claude · GCA V1 v1.0.264: fight music that builds, and a new radio song
Owner, with the song "Samurai Spirit (Cursed Oni)": "this needs to be a random radio song and the quiet background song for slayer / team death match when two people start fighting it slowly gets louder the more intense the fighting gets similar to skyrim"
- **Slayer and Team Deathmatch** play the song quietly in the background instead of the usual music. It gets louder over a few seconds when a fight starts near you, and louder still the harder the fighting: shots, blasts and kills count more the closer they are, and every hit you take or land counts in full. It sinks back slowly when things calm down, and is quiet again on the win screen.
- **Car radio:** the song is on Neon Night Drive (103.5), in its random order.
- It follows the Music slider and the "Music while playing" switch. In a car the radio plays instead, as before. The other modes and free roam keep their music.
- Files: `games/gca-v1/index.html` (gcaBattle, ambience), `assets/radio/stations.json`, `assets/radio/neon/samurai-spirit-cursed-oni.mp3` (PhatPhrogStudio), `CHANGELOG.md`.
- Checked headless: Slayer and Team Deathmatch with 8 players, Oddball, free roam, the radio, the music switch. Not tested: by ear, a phone, two homes.
- Rollback revision: `ac1a233`. Branch `claude/gca-v1.0.252-battle-music`.

## 2026-12-27 15:30 ET · Claude · GCA V1 v1.0.263: climb by holding Jump
L: "You need to be able to jump and climb things if you hold A, similar to like Apex or the newer version of Fortnite."
- **Jump at a wall and keep Jump held** (A, Space or the jump button on a phone): you climb it hand over hand and pull yourself over the edge. Fences and other low things you hop over. Let go, or pull the stick away, and you drop.
- **How high:** about 8 m, which gets you onto most houses. On anything taller you slip off with "Too high to climb".
- **The parachute** is still a second press of Jump in the air. If that press pushes you at a wall you can climb, you grab the wall instead, also from under the parachute.
- Works in town, on cars and on the match maps. Your gun is away while you climb. Other players online see you climb.
- Not in Zombies, on the Griffball court or in jail, and not over the fence at the very edge of a match map. Not with a power-up, on a board or bike, or under 10% health. Bots don't climb.
- Files: `games/gca-v1/index.html` (gcaClimb, the character's poses), `games/gca-v1/assets/characters/leafling/leafling_moves.glb` (three new clips, cut with `tools/add-climb.py`), `CHANGELOG.md`.
- Checked headless: 37,000 tries at walls in town and thousands on ten match maps, again on top of v1.0.262, letting go, tall walls, the parachute, a friend's screen online, pictures of each move. Not tested: a real controller, a phone, a real graphics card.
- Rollback revision: `402db188`. Branch `claude/project-thread-5do40o`.

## 2026-12-27 15:59 ET · Claude · GCA V1 v1.0.262: knocked out of Battle Royale, you fire the cannons
L: "if you get knocked out, you, instead of just dying and ending the game, you spawn at that cannon, and you can shoot cannonballs in at the map at people. If you knock somebody out, you take their place, and they take your place at the cannon."
- **Knocked out for good in Battle Royale**, you stand at one of the start cannons at the edge of the map. The cannons now stay up for the whole match.
- **Three cannonballs a minute**: each one comes back 60 seconds after you fired it. Aim with the mouse, the right stick or a finger, fire with attack or Jump, and hold aim to look closely at the spot.
- **A cannonball that lands on somebody knocks them out**, shield or not. Up to 7 m away it only hurts, and not through walls. Its shadow and a whistle warn whoever is under it.
- **Knock somebody out and you trade places**: the cannon shoots you to where they stood, and they get your cannon.
- **Bots do it too**, with worse aim, and never more than one ball every few seconds between them.
- In squads you can still be revived while you are down. If you'd rather not wait, Use gives up and takes you to a cannon.
- The match goes on while a player is at a cannon. 25 seconds after the circle reaches its smallest size the cannons stop, so that a match ends.
- Coming into a match late puts you at a cannon instead of only watching. Indoor maps have no cannons and work as before.
- Files: `games/gca-v1/index.html` (gcaBR, gcaCannon, gcaDrop, gcaFeel), `CHANGELOG.md`.
- Checked headless: alone and in squads, on the island and Nuketown, two players online trading places both ways, leaving and coming back in. Not tested: a real controller, a phone, a real graphics card, two homes.
- Rollback revision: `7868b57`. Branch `claude/project-thread-jdne3z`.

## 2026-12-27 15:55 ET · Claude · GCA V1 v1.0.260: nine updates together
- All asked for by L: experience and player levels, the Foster Park whale, the taser, new helicopters, light poles, benches and a gas station that break, the neon cars, the skateboard as an item, the nail gun, and a grenade wheel. Each has its own entry below, under the number it was made as.
- **Where they meet:** the taser and the nail gun are both in the shop, the crates, the loot and the second gun of a loadout. Hold LB for guns and the skateboard, hold RB for grenades and C4.
- New where they meet: nails damage the gas station's pumps like other bullets.
- Checked together, headless, with Moonie's farm and the downed heads (v1.0.249) in the mix: both new guns in town, a match, online and (before the farm was merged) against zombies; the gun wheel, grenade wheel, skateboard and C4 with a simulated controller; poles, benches and the gas station; a race in neon cars; Battle Royale with two players. Checked on v1.0.235, before the farm: stealing and crashing a helicopter, walking into the whale, levels, crates, loadouts, Slayer online.
- Three older checks fail here: "two quick kills are called out", "a dead friend counts as dead for the host" in Battle Royale, and the solo crate check for Giant Bosses. The last was run on the live game too and fails there as well; the first two were noted as failing there in v1.0.225.
- Not tested: a real graphics card, phone or controller, or two homes.
- Taking one out: `git revert -m 1` of its "Merge ..." commit (for the levels, also of "Merge the latest player levels"); a few conflicts and its changelog entry go by hand.
- Rollback revision: `64af06d3`. Branch `claude/project-thread-tal3hm`.

## 2026-12-27 15:16 ET · Claude · GCA V1 v1.0.248: a grenade wheel on the right bumper
L: "Holding down the right bumper should pull up a wheel for your grenades or runes or whatever you have on you, similar to the weapon wheel. So you can select which grenade you want."
- **Hold RB** (or G) for a wheel with the frag, sticky and molotov, how many you have of each, and C4 when you carry some. Point with a stick, the D-pad or the mouse and let go to pick. B cancels. It slows time like the weapon wheel.
- **A quick press** does what it did: throws the picked grenade, sets off C4 that is out, or burps when you have none. It now happens as you let go of the button, so the game can tell a press from a hold (a quarter of a second).
- Picking C4 puts it in your hand. While C4 is out, the wheel says that the next press sets it off first.
- GCA has no runes. The skateboard stays off this wheel (PR 1194 puts it on the weapon wheel). In a car, and on a phone's grenade button, a press works at once as before. D-pad left and X still step through the kinds.
- Files: `games/gca-v1/index.html` (gcaNades, steerWheel), `CHANGELOG.md`.
- Checked headless with a simulated controller and the keyboard, in town and in a match. Not tested: a real controller, a phone, a real graphics card.
- Rollback revision: `64af06d`. Branch `claude/project-thread-kozzzw`.

## 2026-12-27 15:05 ET · Claude · GCA V1 v1.0.256: the nail gun
Asked by L: "There needs to be a nail gun weapon."
- **The nail gun**: a lime builder's nailer. Hold fire and it goes on shooting, about nine nails a second, 40 in the magazine. The strip of nails on it gets shorter as you shoot, and the nose jumps back with every nail.
- **Nails stay in what they hit.** In walls and the ground for 25 seconds, in cars and people for 15, and those move with the car or the body. They are real flying nails, so somebody running far away can be missed.
- 20 damage a nail, 30 on the head. It puffs air instead of fire and can be heard 70 m away (other small guns 120 m).
- **Where to get it**: Glitch Guns & Ammo ($650, 80 nails for $50), lying about town, weapon crates, on the ground in matches and Battle Royale, Fiesta, the Zombies mystery box, and as the second gun of a loadout. Bots use it too. Not in Gun Game or Gunfight, whose lists stay as they were.
- New sounds, made from scratch by `tools/gca-arsenal/bake.py`.
- Checked headless: finding one in town, people, a car, the ground, a bot in a match, a bot shooting you, a zombie, a giant boss, reloading, and two players online shooting each other and seeing each other's nails; the older loadout and crate checks.
- Not tested: a real phone, controller or graphics card, two homes, and how it feels and sounds by hand.
- Files: `games/gca-v1/index.html` (gcaArsenal, gcaBuildGun, the gun lists), `games/gca-v1/assets/gca-audio/arm_nail_*.mp3`, `tools/gca-arsenal/bake.py`, `CHANGELOG.md`.
- Rollback revision: `64af06d3`. Branch `claude/project-thread-r2i91e`.

## 2026-12-27 14:48 ET · Claude · GCA V1 v1.0.243: the taser is a gun you can get
Asked by L: "The taser needs to be a gun that a player can get."
- **The taser**: the police's yellow one, rebuilt to match the other guns. One shot at a time, about 12 metres, two darts on wires, hardly any damage. Reloading puts a new cartridge on the front.
- **In town** whoever it hits shakes, drops and gets up a few seconds later. It never kills anybody, but the police count it as an assault; tasing an officer gets you two stars. Nobody hears it as a gunshot.
- **In matches** whoever it hits can't move or shoot for 1.6 seconds, and can't be frozen again for another 2.5. That goes for players, bots and zombies (big zombies half as long). Giant bosses only feel the sting.
- **Where to get it**: Glitch Guns & Ammo ($400, 5 cartridges for $60), lying about town, weapon crates, dropped by police officers, on the ground in matches and Battle Royale, and as the second gun of a loadout.
- Not in Gun Game, Gunfight, Fiesta or the Zombies mystery box, because it doesn't kill. Bots don't pick it up.
- Checked headless: picking it up, tasing people and an officer in town, a frozen bot, first and third person, being tased yourself, two players tasing each other online and a guest freezing a bot, the loadout list; the older loadout and crate checks. With the Gust cannon merged in: a tased zombie stops and walks on, and a bot tased in mid-flight still lands and gets up.
- Not tested: a real phone, controller or graphics card, two homes, and how it feels by hand.
- Files: `games/gca-v1/index.html` (new `gcaTaser`; `gcaBR.zap`), `CHANGELOG.md`.
- Rollback revision: `11da067f`. Branch `claude/project-thread-a08czp`.

## 2026-12-27 15:45 ET · Claude · GCA V1 v1.0.257: the skateboard is an item you select
L: "in zombies mode, holding Y when you're building will put you on the skateboard sometimes." Then: "The skateboard keeps getting used on accident. There needs to be a different button for it, or make it a different way to select it. Like it needs to be an item that you can select, similar to like the superhero gloves or something."
- **The skateboard is on the weapon wheel** (hold LB, or Tab), last on the ring, once you own one. Pick it and you carry it; attack (RT, click, the attack button) hops on.
- **Y never gets you on it, in any mode.** Holding Y at a window in Zombies only puts the boards up. While you ride, holding Y (or Y on a keyboard) gets you off, as before. Holding Y no longer gets you on a bike either: walk up to it, or Shift+Y.
- The quick ways to the next gun (tap Y, D-pad, mouse wheel) skip the skateboard. Picking a gun while you carry the board puts it away; while you ride, the gun comes out and you keep riding.
- The skateboard button on the screen puts the board in your hand or away, and gets you off while riding.
- Boarding up a window while riding steps you off.
- Files: `games/gca-v1/index.html` (gcaSkate, gcaSwap, the weapon wheel, gcaGear, gcaBR), `CHANGELOG.md`. Other versions in between are left for other open updates.
- Checked headless in free roam and Zombies: a simulated controller, the keyboard, the screen buttons. Not tested: a real controller, a phone, online. In first person the board isn't drawn in your hand, and online the others don't see you carry it (they do see you ride).
- Rollback revision: `64af06d`. Branch `claude/project-thread-th52f3`.

## 2026-12-27 15:25 ET · Claude · GCA V1 v1.0.258: the neon cars rebuilt to match the other cars
L: "All the neon racer models need cleaned up so they match the rest of the other models and don't look out of place. They look a little glitchy and messed up."
- **The five neon cars** (Neon Sunset Racer, Neon Turbo Sunset, Neon Drift Sunset, Vaporwave Velocity, Neon Samurai Ride) are built new in the style of the street cars: smooth bodies, the same dark glass, lamps, plates and wheels. The uploads were lumpy, squeezed narrow, and had red blocks floating behind them for tail lamps.
- **Their neon look stays:** the sunsets, palms, mountains, grids and stripes are redrawn cleanly on the new bodies. The Samurai's brand lettering, which read backwards on one side, is gone.
- They are about as long and wide as the street cars now (4.0 to 4.4 m; they were 3.9 to 4.1 m), and nothing has to download before they show up. Names, handling and saved cars are unchanged.
- A respray changes the main colour and keeps the artwork.
- The neon lot's bikes and the Big Wheels trucks are untouched. The old model files are still in `assets/vehicles`, unused.
- Files: `games/gca-v1/index.html` (`gcaCarKit`: five shapes, `NEON`, `neonArt`; `gcaMeshy.model`; `gcaWheels` list; `gcaPolishCar`), `CHANGELOG.md`. Lower free numbers are left for other open updates.
- Checked headless: wheels, brake lamps, doors and a respray on all five, driving one in town, an 8-car race with bots. Not tested: by hand, a phone, a controller, a real graphics card, online with a second player.
- Rollback revision: `58c6a04`. Branch `claude/project-thread-rgewd7`.

## 2026-12-27 15:45 ET · Claude · GCA V1 v1.0.258: light poles, benches and the gas station break
L: "Light poles should be damageable, so if you run into them, you should knock them down. Still slow down your vehicle a bit [...] similar to Grand Theft Auto. [...] Park benches should basically just explode when you run them over. Gas stations can explode if you shoot them and blow up."
- **Light poles** (all 405 street lights) fall over when a vehicle hits them at about 9 mph or more, with sparks, and their lamp goes out. A car loses about a fifth of its speed, a motorcycle two fifths, a bulldozer hardly any. Slower than that, a pole still stops you.
- **Benches** (11, downtown) burst into planks and splinters when you run them over.
- **The gas station:** shoot the pumps. After about two rifle hits it burns, and 3.5 seconds later it blows up in three blasts: the roof and pumps fly, cars beside it go up too, and people, players and you get hurt within about 11 m. Rockets, grenades and exploding cars set it off at once. It is a two-star crime, and there is no fuel until it is back.
- Explosions also knock over poles and break benches.
- Everything is back after 3 minutes once you are far away, and when a match starts or ends.
- Online everyone sees the same things break, also someone who joins later.
- Files: `games/gca-v1/index.html` (new gcaStreet; Vehicles.advance, gcaCars, cityAttack, gcaNightLights, the benches and pumps in gcaDowntownTown), `CHANGELOG.md`.
- Checked headless on v1.0.234's island: a car, a bike, poles on hills, slow bumps, rifle, grenade, refuelling, driving through the wreck, three players online with one joining late, bots in Battle Royale. The parking lot's hedges don't stop flying roof pieces. Not covered: the few light poles and benches only the old city (`?city=old`) has. Not tested: a real controller, a phone, a real graphics card, two homes, sound by ear.
- Rollback revision: `64af06d`. Branch `claude/project-thread-lh7a4e`.

## 2026-12-27 15:00 ET · Claude · GCA V1 v1.0.253: the helicopters rebuilt
L: "Helicopters can look a little better. They look kind of cheap."
- **Police helicopter:** one smooth body in black over white with a blue and gold line, windows you can see through, seats and a cockpit, an open side door, curved skids, a searchlight and camera under the nose, a tail fin with a badge.
- **Army helicopter** (6 stars) is its own machine now, not the police one in green: twin engines, wheels, rocket pods (for looks only) and a door gun.
- Both have a real rotor head and shaped blades that blur into a disc as they speed up. Parked, the grey disc is gone. Pilots and a gunner sit inside while it flies. Red, green and white lights at night, and the red and blue police lights glow.
- The spotlight now comes from the searchlight, and gunfire from the door. Speed, health, damage, hit size and handling are unchanged.
- Files: `games/gca-v1/index.html` (new gcaHeli; small changes in gcaPolice and gcaChopper), `CHANGELOG.md`.
- Checked headless: stealing and flying it, crashing, its return to the roof, one police and two army helicopters chasing and leaving, night. Not tested: a real graphics card, a phone, two players online.
- Rollback revision: `64af06d`. Branch `claude/project-thread-9ybxtj`.

## 2026-12-27 14:40 ET · Claude · GCA V1 v1.0.249: the Foster Park whale rebuilt
- Asked by L: "The whale at Foster Park needs to look a lot better. The tail looks terrible."
- **The tail** is one smooth piece with the body. It narrows, rises and ends in two swept-back flukes with a notch, instead of a stack of balls with two discs.
- **The rest:** a whale-shaped head and back, throat grooves, a smile, flippers, bigger blue eyes set in the skin (they no longer poke through to the inside), a blowhole, rounded lips, and a pink inside with a tongue. The sign has a back.
- **You can still walk in.** The walls round the body are where they were; the tail's follow its new shape.
- One tree that stood right in front of the tail is gone. Every other tree is where it was.
- Checked headless: pictures from ten sides by day and one at night, walking in at the mouth, walking into both sides and the tail. Not tested: by hand, a real graphics card, a phone, the map before the new downtown.
- Files: `games/gca-v1/index.html` (`gcaFoster` buildWhale, one line in the trees of `gcaDowntown`), `CHANGELOG.md`.
- Rollback revision: `de063c0`. Branch `claude/project-thread-qih1cz`.

## 2026-12-27 14:35 ET · Claude · GCA V1 v1.0.238: experience and player levels
- Asked by L: "Killing people and doing missions should give you experience to level you up. The higher your level, the faster you run, and the little more health you get. Each level you get about 10 health. But when playing online games or free-for-all, all the health is set back to default, so it's an even match for everyone."
- **Experience for kills:** 10 for a person, 25 for a cop, 25 for a bot and 40 for a player in a match, 8 for a zombie, 75 for a big one, 300 for a giant boss (everyone in the match gets it). Animals give a little.
- **Experience for missions:** 110 to 225 for an odd job, by what it pays, 100 to 120 for a junkyard job, 150 for a street race under par (40 if not), 75 for a hold-up, 200 for a bank, 300 for the vault, 100 for winning at paintball, 250 for the secret mission.
- **Every level:** 10 more health and 1% faster running, sprinting included. Walking stays the same. The top is level 30: 390 health and 29% faster. Level 2 takes 100 experience, and each level after that 50 more than the last.
- **Even for everyone:** normal health and speed in anything online, and in Slayer, Battle Royale, Gun Game, Sticks and Stones, Griffball, Racing, and Oddball or Fiesta without teams. You still earn experience there.
- **Your level counts** in the city, and offline with bots in Team Deathmatch, Capture the Flag, Gunfight, Zombies, Giant Bosses, and Oddball or Fiesta with teams.
- **Where you see it:** in the health bar (level, a gold line, what you just earned), on the first screen, and in the inventory. The old Looting Legends level no longer shows.
- Checked headless: kills, jobs, levelling up, sprinting and walking pace, kept after a reload; six modes with bots; two players online at level 11 and level 1; people in the city shot with a rocket launcher, Bouncer, Skullbug and Gust cannon; the first screen and match screen on a computer and a phone both ways up. Not tested: by hand, a real phone, a controller, two homes, and robberies, races and the junkyard played through.
- Files: `games/gca-v1/index.html` (new `gcaLevel`), `CHANGELOG.md`.
- Rollback revision: `11da067`. Branch `claude/project-thread-b2mbts`.

## 2026-12-27 15:18 ET · Claude · GCA V1 v1.0.249: downed players' heads stay put
Owner: "when players are downed and crawling around their heads are rolling backwards for some reason."
- **Heads no longer roll** when somebody is down. As soon as a downed player or bot stopped crawling, the head kept turning a little more every frame and went all the way round. Now it stays up while they crawl and hangs a bit when they stop, as it was meant to.
- It covers you, match bots and other players online, because they all share the same code. Versions 1.0.236 to 1.0.245, 1.0.247 and 1.0.248 are left for other open updates.
- Files: `games/gca-v1/index.html` (CharacterView.update), `CHANGELOG.md`.
- Checked headless in Team Deathmatch, old and new side by side, with downed bots standing still for up to 10 seconds. Not tested: a real online match, a phone, a real graphics card.
- Rollback revision: `de063c0`. Branch `claude/gca-v1.0.243-downed-heads`.

## 2026-12-27 15:23 ET · Claude · GCA V1 v1.0.246: Moonie's farm
Owner, with a red circle on the map: "need to add moonies farm in this red circle. just use the barn and the layout of the farm with the same models and animals walking around. Have moonie inside the barn, if you shoot moonie he beats the crap out of you (he is invicible)"
- **The farm** stands north-west of downtown, with its own lane from the street, a sign over the gate and a pin on the map. Barn, layout and models are Moonie's Fun Farm's own, 1.2 times as big. The big hill that stood there is gone.
- **Ten animals** walk about, graze and make their noises. Shot, hit or bumped by a car, they tumble and run off; they don't die.
- **Moonie** is in the barn: strolls, waves, dances. Shoot, punch or run Moonie over and Moonie chases you, up onto roofs too, and punches you or your car until you die or are 130 m away. Nothing hurts Moonie.
- Files: `games/gca-v1/index.html` (gcaFarm; FARM, FARMPATHS, LANE in gcaIsle; the map), `games/gca-v1/assets/farm/`, `CHANGELOG.md`.
- Each player has their own Moonie and animals; they are not shared online.
- Checked headless: guns, fists, blasts, a car, the barn roof, running away, 8 minutes of animals walking, the street to the barn on foot, golf, lifts, matches with bots, the old city. Not tested: a real graphics card, a phone, a controller, online.
- Version numbers up to 1.0.245 belong to open pull requests.
- Rollback revision: `11da067`. Branch `claude/gca-moonies-farm`.

## 2026-12-27 14:36 ET · Claude · GCA V1 v1.0.235: the Gust cannon sends people flying
Owner: "The gust cannon should send people flying like Skyrim shout."
- **The Gust cannon** throws whoever is in front of you about 20 to 25 m from close by and about half that from the far end of its reach. It was a shove of a few metres. It reaches 14 m (was 11).
- **They fly head over heels**, land on their back and take about two seconds to get up; they can't shoot until then. Whoever dies of it flies too.
- **Everybody:** people in town and police (as ragdolls), match bots, zombies inside and outside the barn (brutes half as far), and other players, who keep flying instead of stopping in the air. A throw between players doesn't cost fall damage.
- Giant bosses don't move. Damage, ammo and the jump when you point it at the ground are as before. A bot's Gust cannon throws you a bit less far than yours.
- Files: `games/gca-v1/index.html` (gust, shove, flyStep, flyPose, zfly, throwBody), `CHANGELOG.md`.
- Thrown bots fly over ponds, benches and the like, and stop at walls and cars.
- Checked headless, on top of the new island (v1.0.234): town, a match with bots (alive and killed), zombies, and two players online. Not tested: a real graphics card, a phone, a controller, two homes.
- Rollback revision: `58c6a04`. Branch `claude/project-thread-at68e4`.

## 2026-12-27 · Claude · Rippin' Racin': first-person view

CM: "Add a first-person view."

- New driver's-seat camera with the road in perspective, 3D buildings, trees, cars, people, sky, fog and day/night lighting, in the city and on the endless highway.
- Switch with V, the right-stick click (wrench moved to B), the 🎥 button, or "View" in the pause menu. Top-down stays the default; your choice is remembered.
- Files: games/rippin-racin/index.html
- Rollback revision: `58c6a04e`

## 2026-12-27 14:57 ET · Claude · GCA V1 v1.0.234: the whole island from the owner's map, with hills
Owner, with a hand-drawn map: "this is what i want it to be. The lilttle grey buildings are just houses." Then: "try to make it so the map isnt completely flat either please".
- **The island** around the small downtown is built from the drawing: its streets, 635 houses, beaches, a 5-hole golf course, a football field, a baseball diamond, a tunnel by the airport, two parking lots, an office building and two skyscrapers with lifts to the roof.
- **Hills:** streets, driveways and houses go up and down by as much as 17 m, and 10 grassy hills stand in the open areas. Downtown, the shore, the airport and the sports grounds stay level.
- **Traffic** drives the new streets, stops at stop signs and turns at junctions. Parked cars lean with the slope.
- Houses are solid, you can't go in. The old city still opens with `?city=old`.
- Files: `games/gca-v1/index.html` (gcaIsle, gcaIsleTown, gcaDowntown, cityTraffic, gcaGolf), `CHANGELOG.md`. Versions 1.0.228 to 1.0.233 are left for other open updates.
- Checked headless: driving, walking, traffic, golf, football, the lifts, all four race courses with 8 cars, matches, the UFO, the old city. Not tested: a phone, a real controller, online, a real graphics card.
- Rollback revision: `5bdd704`. Branch `claude/gca-island-map`.

## 2026-12-27 14:30 ET · Claude · GCA V1 v1.0.227: C4 waits for the right bumper
L: "C4 charges shouldn't go off until you hit the right bumper after throwing."
- **C4 has no timer any more** (it went off 2 s after the throw). It stays where it lands until you press RB, G on a keyboard or the grenade button on a phone. All the charges you have out go off, one right after the other.
- While any C4 is out, that button is C4's: it throws no grenade and does not burp or honk. With none out it works as before.
- It also works after you switch weapons, after your last charge, and from a car. Not in vehicles where RB fires (tank, fire truck, digger, cement mixer, jets, UFO) or while building.
- The grenade counter shows a C4 block with how many are out, and the first throw tells you which button sets it off.
- Online, the others see your charges until you set them off. Charges are cleared when a match starts or ends, when the map changes, and, for the others, when you leave.
- Files: `games/gca-v1/index.html` (gcaLob, gcaNades), `CHANGELOG.md`.
- Checked headless with two players online: a simulated controller, the keyboard, from a car, the last charge, a friend's screen, starting a match. Not tested: a real controller, a phone, a real graphics card, two homes.
- Rollback revision: `fc60963`. Branch `claude/project-thread-wpmme6`.

## 2026-12-27 13:25 ET · Claude · Crash Test Party: new webcam game behind the orange book
- Asked by Freddy: put the webcam games on the site under the orange book with the code `cam`, with one person hosting and others joining.
- **The orange book** now takes the code `cam`, which opens `games/cam/`. No other code or game changed.
- **The game:** ten motion games played in front of a webcam, plus Party Mix. One person hosts a room and up to seven join with a six-digit code or an invite link. The name is a working title.
- Checked headless: rooms of four playing, pausing and leaving, a full room of eight, a room through the public PeerJS server, each game with scripted players, and the orange book on a local copy. Not tested: two homes, a real graphics card, a person moving in front of a webcam.
- Files: `index.html` (one code), `games/cam/index.html` (new, built from source kept outside this repository), `CHANGELOG.md`.
- Rollback revision: `ddde5c4`. Branch `claude/crash-test-party`.

## 2026-12-27 12:49 ET · Claude · GCA V1 v1.0.226: tidied outfits and costumes
Owner: "Also please clean up some of the outfits etc."
- **Every top**: the stray line across the chest and the threads under raised arms are gone.
- **Hoodies** have a real hood on the back instead of a torn sheet, a front pocket and ribbed cuffs.
- **Tank tops and vests** no longer have ragged holes at the sides. **The flannel** has no torn seam down the back.
- **Jackets, trousers and shoes** have seams, zips, pockets, rubber soles and laces, drawn by the cloth's own shader so they follow the body. Trouser legs end in a straight hem over the shoe.
- **Costumes**: the ninja's mask has no holes and covers the back of the head, the reaper has a whole robe, the unicorn a rainbow tail instead of a red scribble, and the panda one clean white tummy.
- **First person**: leather and bomber jackets show their sleeves, and no shirt means no sleeves.
- Hands, wrists and faces are untouched: those are the update from PR 1167.
- Files: `games/gca-v1/index.html` (new gcaTrim; changes in the clothes cutter, the DD wardrobe and first-person sleeves), `CHANGELOG.md`.
- Checked headless, on top of PR 1167: every costume, nine tops and jackets with arms down and up, first person in town. Before that, on v1.0.208: trousers and shoes standing and running, five random bots, the police clothes, a phone-sized screen. Not tested: by hand, a real phone, a real graphics card, a controller, online with another player, the thinnest and widest builds.
- Checked again on v1.0.225, in the new downtown: eight outfits and four costumes next to the live game, and with two players online: death cases, Slayer and pets; loadouts and Zombies.
- Rollback revision: `e97909db`. Branch `claude/gca-v1.0.212-wrists-outfits` (PR 1164), published from `claude/project-thread-wozlzc`.

## 2026-12-27 04:57 ET · Claude · GCA V1 v1.0.225: five updates together
- All asked for by L: harder rocket launchers, guns on the ground like in Fortnite with death cases in Battle Royale, better graphics and a smoother city, smoother hands and faces, and loadouts with scopes and gun parts. Each has its own entry below, under the number it was made as.
- **Where they meet:** scopes and gun parts lie on the ground like the guns, without a glow. A death case also holds the parts that were on somebody's guns.
- Checked together, headless: two players online in Battle Royale and Slayer (same bots, loot, clock, cases and crates on both screens), loadouts solo and online, rocket damage on a boss (650 a hit), crates, pets in town, Slayer, Zombies, Giant Bosses and online, guns on the ground by day and night, a death case, and hands on three weapons. With skateboarding (v1.0.219) merged in: the same online, loadout, rocket, crate and town checks again. With the new gunfire and explosions (v1.0.220): cases, loadouts and Slayer online, rockets, a boss match and the pictures again. Other players' shots show the new effects, and a silencer stays quiet. With the ten new weapons (v1.0.221): each keeps its own moving and glowing parts now that guns are joined and copied, and hits a boss as hard as on the live game (Bouncer and Sunlance: not measured alike); they lie on the ground without a glow and are in the crates; cases, loadouts, Slayer and crates online, rockets, Zombies again. They take no scopes or parts and aren't in the loadout menu yet. With Racing (v1.0.222): a race alone and with two players (own car, bots drive off, same clock), then cases and loadouts again. A race offers no loadouts. In the new downtown (v1.0.224): six places by day and night and five buildings inside next to the live game, death cases (one in water), loadouts, crates, Slayer, Battle Royale and a race with two players, rockets, town pickups, pets, Zombies, a boss match, and the old city with `?city=old`.
- Two older checks fail here and on the live game alike: "two quick kills are called out", and "a dead friend counts as dead for the host" in Battle Royale.
- Not tested: a real graphics card, phone or controller, two homes, and skateboarding, explosions and the new weapons by hand in this mix.
- Taking one out: each update is one merge commit (`git revert -m 1`). Hands come out without conflicts; the others leave a few to sort out by hand. Its changelog entry goes by hand.
- Rollback revision: `9d766d6e`. Branch `claude/project-thread-wozlzc`.

## 2026-12-27 04:34 ET · Claude · GCA V1 v1.0.216: cleaner guns and gun parts
- Asked by L: clean up the guns and their accessories.
- **Rebuilt:** Glock, Desert Eagle, Tactical firearm, AK-47, M4, Rifle, Sniper rifle, Shotgun and Autoloader shotgun. Shaped grips, closed trigger guards, rounded edges, open muzzles, curved magazines, shaped stocks, wood grain, top rails and proper front sights. The rocket launcher and crossbow got the new grip, guard, wood and edges.
- **Sights and scopes:** a rounded holographic hood, a red dot with a real tube, scopes on ring mounts with knobs and clear glass, a rounded thermal scope.
- **Other parts:** new silencer, compensator, long barrel, choke, grips, laser and magazine loop. A part on the ground is now the same model as on the gun.
- **Lighter to draw:** a gun is about 11 pieces, was 32 to 67. Each kind is built once and copied after that.
- Damage, aim, magazine sizes and where a sight lines up are unchanged.
- Checked headless: every gun from several sides, in the hand and down the sights; firing and reloading; the menu; loadouts and loose parts with two players online; the older match checks. Not tested: a real phone, controller or graphics card.
- Files: `games/gca-v1/index.html` (`gcaBuildGun`, `gcaMakeGun`, `gcaFit`), `CHANGELOG.md`.
- Rollback revision: `4474e527`. Branch `claude/project-thread-lhv9fb`.

## 2026-12-27 04:19 ET · Claude · GCA V1 v1.0.210: loadouts, scopes and gun parts, and a thermal scope
- Asked by L: customizable scopes for the guns like in Apex, a thermal scope among them, and a loadout menu by the Locker that works like Call of Duty's.
- **Loadouts**, a new tab next to the Locker: five loadouts, each with a first gun, a second gun, grenades and a name of your own. The gun turns on a stand while you change it, and bars show what each part does. They start as Assault, Rush, Sniper, Breacher and Night Owl.
- **You start with it** in Slayer, Team Deathmatch and Battle Royale. Bots bring guns of their own in Slayer and Team Deathmatch. Match settings still have the other starting weapons, and Battle Royale can be switched back to an empty-handed start.
- **Switching in a match:** 1 to 5, the D-pad or a tap, while you wait in the cannon and, in Slayer and Team Deathmatch, while you wait to come back.
- **Sights:** iron sights, red dot, holographic, 2x, 4x, 8x, 12x, thermal 3x and thermal 8x. Each gun takes the ones that suit it. Five reticles in six colours.
- **Thermal scope:** people, animals, zombies and bosses glow white on a dark grey world, at night too. It doesn't see through walls.
- **Parts:** silencer (bots and police don't hear you), compensator, long barrel, choke, vertical grip, quick grip, laser, extended and fast magazines. Most cost something, such as a slower aim. You see them on the gun, in your hands and on the ground.
- **Parts lie about in matches** and go on a gun you carry that has room for them.
- A loadout's rocket launcher has 3 rockets, and an ammo box gives 2 more.
- In Free Roam, the guns you own wear the parts of the chosen loadout.
- Checked headless: every sight in first person, scopes in third person, thermal by day and by night; starting, switching in the cannon and after a death; parts, magazines and rockets; Gun Game, Zombies, Griffball and a match with other starting weapons unchanged; two players online with a loadout each and the same parts on the ground; the menu on a computer and a phone both ways up; loadouts kept after a reload.
- Not tested: a real phone, a real controller, a real graphics card, two homes.
- Files: `games/gca-v1/index.html` (modules `gcaFit` and `gcaLoads`), `CHANGELOG.md`.
- Rollback revision: `4474e527`. Branch `claude/project-thread-lhv9fb`.

## 2026-12-27 04:51 ET · Claude · GCA V1 v1.0.214: smoother hands, wrists and faces
L: "Seems like the hands and the wrists still need cleaned up." and "Clean up all the face models of the characters and clean up the models of the characters in general."
- **Hands and wrists**: the hand grows out of the forearm at the arm's own width, without the step and the lump. Fingers and knuckles are softer. The same in every grip, on every build and for everybody in town. First-person hands are as they were.
- **Faces**: ears lie closer to the head, full beards and chin straps end in sideburns instead of a cut-off slab, brows taper, lashes are finer, stubble fades out, and the ring of hair on a bald head starts behind the ear.
- **Bodies and clothes**: the crease that looked like briefs over trousers is evened out, the skull print sits straight on the shirt without a disc behind it, and the police cap is as wide as the head.
- Clothes themselves (collars, hoods, seams, tank tops, chains) are left to PR 1164. That one also changes the wrists: where the two meet, in `gcaBody` and `THICK`, keep this version's lines (tried: the result works).
- Files: `games/gca-v1/index.html` (gcaSculpt, gcaBody, gcaFace, gcaHair, easeGroin, skullTexture, the police cap, BONE_FAT), `CHANGELOG.md`.
- Checked headless with close-up pictures: light and dark skin, thin to heavy builds, eight people from town, police, pistol, rifle, bat and empty hands, six faces, a Slayer match with bots, also together with PR 1164. Not tested: by hand, a phone, a controller, a real graphics card, online with another player.
- Known: a faint line can still be seen round a relaxed wrist from very close.
- Rollback revision: `4474e52`. Branch `claude/project-thread-h2vliy`.

## 2026-12-27 05:10 ET · Claude · GCA V1 v1.0.216: better graphics, and a smoother city
L: "spend some time on the overall graphics and the overall gameplay of everything. Make sure everything runs smoothly"
- **Sky:** drifting clouds, a glow round the sun, and a horizon that melts into the haze. You see 50 m further (not on phones).
- **Sunsets and sunrises:** the orange and purple that were always in the game never showed, because of a mistake in how the hour's colours were worked out. They show now. Night haze is a deep blue.
- **Shadows:** reach about 70 m ahead (was 22 m), fade out instead of stopping at a line, include tall buildings, and no longer crawl while you move.
- **Streets and houses:** asphalt grain, paving slabs, weathered walls, and no thin light lines between road pieces. Cars and glass reflect a sky instead of a white room.
- **Matches:** the blue edge of the map only shows within about 25 m of it. It used to tint half the picture all match long.
- **Smoother:** the city draws about 2.5 million triangles a frame (was 6.9 million) and about 1,400 things (was 1,830). Lamps, trees, roads and houses out of sight are skipped, and so are cars and whole places like the junkyard when they are far away. A car is 5 to 7 things to draw, was 35. People's faces are made in small steps, which roughly halves that stutter in your first seconds.
- **New setting, Camera > Graphics:** Auto (the default), High, Medium, Low. Auto lowers the sharpness a little while the game runs under 50 frames a second and raises it again later.
- Files: `games/gca-v1/index.html` (new `gcaLook` and `gcaCull`; `Sky`, `buildScene`, `attachLibraryObjects`, `gcaWheels`, `gcaFace`, `gcaBots`, `gcaFarCull`, `makeWall`, the frame), `CHANGELOG.md`.
- Checked headless: before and after pictures from the same spots by day, at sunset and at night; cars and wheels up close; Nuketown, Western, Office 2, Rosewood; the home screen; a phone-sized touch screen; the Auto setting with made-up slow machines; all 6,564 placed city objects still in place. The processor's part of a frame in the city went from about 18 to 12 ms on the test machine. Not tested: a real graphics card's frame rate, a real phone, online, by hand. The first time each kind of clothing is cut for people in town still causes a short stutter.
- With the UFO (v1.0.212): a wreck it carries out of the junkyard stays in sight in town, though the junkyard itself is too far away to draw.
- Rollback revision: `4474e52`. Branch `claude/project-thread-mwsclx`.

## 2026-12-27 04:04 ET · Claude · GCA V1 v1.0.216: guns on the ground like in Fortnite, and a case where somebody died
L: "Make sure that all of the weapons and everything show up on the map similar to the weapons and things on Fortnite, and they don't have annoying glowing stuff around them like the circles and things or waypoints"
L: "When people die in the Battle Royale mode, they should drop a little case that's holding their equipment similar to what, like Apex."
- **On the ground:** guns, grenades, shields, health, ammo and power-ups hang just off the ground at an angle over a soft shadow, and move up and down a little. No rings, no beams of light, no spinning. In town and in every match.
- **Shield and health** are solid things now, a steel-rimmed shield and a first-aid case, and don't shine. An open crate has no light in it any more.
- **The power-up in town** had a 60 m light over it. That is gone, so it now turns up 60 to 180 m from you (was 170 to 420). There is still one in the whole town at a time.
- **Battle Royale:** whoever dies leaves a small dark case beside them with their guns, grenades, ammo, and a shield if they had found one. Walk up and press Use ("Open Jett's case"). Bots leave them and open them too. Online everybody sees the same case, also after leaving and coming back.
- **Lighter to draw:** everything lying around at the start of a Battle Royale is 709 pieces, was 6,782.
- Left as they were: the marks on objectives (ball, flags, REVIVE, the junkyard's scrap job) and the timed power-ups in Zombies.
- Files: `games/gca-v1/index.html` (new `gcaGround`; `gcaCrate`, `gcaLoot`, `gcaNades`, `gcaPower`, `gcaBR`), `CHANGELOG.md`.
- Checked headless: every item by day and at night; guns in free roam; crates in town, Battle Royale, Slayer and Team Deathmatch; a giant boss match; two players online in Battle Royale with a player's case, bots' cases, opening one, and coming back in. The older test for calling out two quick kills fails, and fails the same way on the live version. Not tested: a real graphics card, a phone, a controller, two homes, a case dropped in water.
- Rollback revision: `3e86f51d`. Branch `claude/project-thread-wozlzc`.

## 2026-12-27 03:56 ET · Claude · GCA V1 v1.0.214: rocket launchers hit much harder, most of all giant bosses
L: "Rocket launchers need to do significantly more damage, especially on boss battles. It seems like it's way more efficient to just use a rifle"
- **Giant bosses and their shield cores: 650 a rocket, was 130.** In 12 seconds of firing at Stitchasaurus: launcher 3250 (was 649), AK-47 1908, Rifle 810. One rocket breaks a shield core on Normal when you play alone.
- **People and bots: 220 for a direct hit, was up to 130.** That gets through a full shield and full health. Near misses do less, down to 30% at the edge of the blast. The blast is as wide as before.
- **Vehicles:** one rocket finishes an ordinary car (it took three). Trucks take two or so, the tank several.
- **Zombies:** 253 in round 1, and 15% more each round, like grenades.
- **Bots:** their rockets do three times as much to bosses. Their rockets do the same as before to you.
- Rate of fire, reload, ammo and what your own rocket does to you are unchanged. All the numbers are in `GCA_ROCKET`.
- Files: `games/gca-v1/index.html` (`cityAttack`, `gcaBR` hits), `CHANGELOG.md`.
- Checked headless with real shots before and after: a boss, a shield core, a bot with full health and shield, a car, zombies in rounds 1 and 10; and a 650 hit from a second player online arriving whole at the host. Not tested: play by hand, a real phone or controller, trucks and the tank, bots' rockets on bosses. Rockets still do nothing to police helicopters, as before.
- In an online match everybody needs this version: a host on an older one counts at most 400 a rocket.
- Rollback revision: `50220a3ce55b`.

## 2026-12-27 10:43 ET · Claude · GCA V1 v1.0.224: a new, smaller downtown
3: "I think we should start rebuilding the city starting from a smaller downtown area that includes the hospital, the jail, a bank, an extreme sport store, a hot dog cart, a larger parking lot, the hip hugger, the bowling alley, foster park being on the west side with the skatepark and the whale" / "Biggest thing is I dont want just random buildings all over the place or gaps in the map" / "I want to be able to go inside all the buildings ive listed so far"
- **Layout:** Monument Circle in the middle, a four-lane round road all the way round, streets east, south and north, and the airport by its own road to the north-east.
- **Six buildings you walk into:** hospital, police station and jail, bank, Shred Shack (extreme sports, with the gun counter), Hip Hugger in the east, Glitch Lanes in the south. The hot dog cart stands on its own plaza, the large parking lot has a small gas station.
- **Foster Park** is in the west, with the skatepark, the whale and a lake.
- **Four race courses** made for it: The Ring, Monument Dash, East Side Sprint and Airport Run.
- **Not in the new city:** school, junkyard, golf, ski mountain, beach and boats, sewers, fire station, paint shop, car lots, stunt ramps, basketball court, gang areas, walk-in houses.
- **The old city is kept:** open the game with `?city=old`. Its code and files are untouched, and branch `backup/old-city-map` holds v1.0.222. The World Editor's city changes belong to the old city.
- Files: `games/gca-v1/index.html` (new `gcaDowntown` and `gcaDowntownTown`; `gcaDowntown.on` in the places that belong to one of the two cities), `assets/maps/race-*.webp`, `CHANGELOG.md`.
- Checked headless: every building in and out by walking, doctor, shop, bowling, a jail sentence, driving from the south street to the airport, traffic, police, matches in the city, races, the UFO, and with Levi's open updates (1158, 1161, 1162, 1163, 1167) as they were at v1.0.213. Not tested: by hand, a phone, a controller, online, robbing the new bank.
- Rollback revision: `bc4b3045`. Branch `claude/gca-new-downtown`.

## 2026-12-27 05:47 ET · Claude · It's Just a Dream: neck fix
- The first lady in the sitting room no longer has her collar showing through her chin when her head turns backwards.
- Files: `games/its-just-a-dream/js/ladies.js`, `CHANGELOG.md`.
- Checked headless, in close-up, through the whole turn.
- Rollback revision: `eca52d00`. Branch `claude/dream-neck`.

## 2026-12-27 05:28 ET · Claude · GCA V1 v1.0.222: Racing, a new game mode
3: "There shoud be a racing mode as well."
- **Racing** is a new pick in the mode menu: up to 8 cars, laps round the city's streets, against bots and friends. Side streets are closed with barriers, and parked cars on the course are put away until the race is over.
- **Five courses**: Downtown Dash, Glitch Speedway, Northside Zigzag, Peak City Run and The Grand Tour.
- **Choices**: 1 to 10 laps, sports cars, street cars, pickups, monster trucks or all kinds, 2 to 8 racers, bot skill, boost on or off.
- **Boost** (the run button) empties while you use it. Blue strips on the road and drifting fill it.
- On screen: place, time, lap, gaps, speed and a map of the course. Your best lap on each course is saved. The use button puts you back on the course when you are stuck.
- Online, everyone drives their own car, the host runs the bots. Somebody who joins late takes a bot's seat, or watches when there is none.
- **For a new city**: courses are one list, `GCA_COURSES`, per city. A course whose streets aren't there is left out of the menu.
- Files: `games/gca-v1/index.html` (new gcaRacing and a racing part in gcaBR; one line each in Vehicles, gcaRides, gcaRace, the rules and the home screen), `assets/modes/race.webp`, `assets/maps/race-*.webp`, `CHANGELOG.md`.
- Checked headless: full 8-car races on all five courses and with every kind of car, the menu on a desktop and a phone-sized screen, one host and one client played through on one computer, other modes after a race. Not tested: by hand, a phone, a real controller, a real graphics card, two homes, joining late.
- Known: bots sometimes hit a wall in a corner; they are put back on the course after about 3 seconds.
- Rollback revision: `a11995ac`. Branch `claude/gca-v1.0.213-racing` (PR 1165).

## 2026-12-27 05:22 ET · Claude · GCA V1 v1.0.221: ten new weapons
3: "There need to be more weapons that are like turok weapons, halo weapons, and some fortnite weapons."
- **Volt pistol** (tap for bolts, hold and let go for a ball that takes a whole shield), **Shardstorm** (crystals that bend after people, seven in one person blow up), **Triad burst rifle** (three rounds a pull, scope), **Sunlance** (charges for a second, the beam goes through everybody in line).
- **Skullbug** (a drill bug that flies to somebody's head), **Buzz disc launcher** (cuts through people and comes off walls at the next one).
- **Gust cannon** (throws people and cars, aim it at the ground to jump about 4 m), **Bouncer** (grenades that bounce round corners), **Grinder minigun** (spins up, slows you down), **Twin-barrel shotgun** (two shells, throws you back in the air).
- They are the game's own designs, names and sounds. In the shop, crates, pickups, Battle Royale, Zombies, Fiesta, Gunfight and Gun Game, whose ladder now has 17 weapons. Bots use all ten.
- **Phones**: holding the attack button now keeps firing (AK, M4, SMG too) and charges the new guns. Before, one touch was one shot.
- Files: `games/gca-v1/index.html` (new gcaArsenal, ten shapes in gcaMakeGun, entries in the weapon tables), 18 new sounds `assets/gca-audio/arm_*.mp3`, made by `tools/gca-arsenal/bake.py`, `GUN_SOUNDS_CREDITS.md`, `CHANGELOG.md`.
- Checked headless: damage of every gun, bots, town, cars, shop, pickups, the phone button, Fiesta, Gun Game, Gunfight, Battle Royale and Zombies, and one player's shots played back as another player's. Not tested: by hand, a real phone, a controller, a real online match, a real graphics card, the sounds by ear.
- Checked together with Levi's open pull requests 1158, 1161, 1162, 1163 and 1167. When 1163 joins, `gcaMergeGun` and the copying in `gcaMakeGun` have to keep `spinner`, `hinge`, `shards`, `glow` and the bug's `drill` loose, or those parts stop moving.
- Rollback revision: `b0f3f80`. Branch `claude/gca-v1.0.215-new-weapons`.

## 2026-12-27 05:13 ET · Claude · GCA V1 v1.0.220: new gunfire and explosions
3: "The bullets on guns could use some work too. Grenade and gun fx need improved."
- **Bullets:** glowing streaks, a flash at the muzzle that lights up what is around it, a wisp of smoke, sparks and flying bits where they land, and bullet holes that stay for 26 seconds. Sparks on cars, splashes in water. Empty cases fly out in third person too.
- **Explosions:** a ball of fire that turns into dark smoke, a ring along the ground, dust, sparks, smoking pieces, embers and scorched ground. Grenades, rockets, the tank, helicopters and cars all use them. Rockets leave a trail of fire and smoke.
- **Everybody's:** the police, soldiers, gangs, bots and other players online shoot with the same effects as you. Shots from the police that miss now land on what is behind you.
- Smoke is as dark as the night around it (the old puffs were white at night).
- **For new guns:** `fx: 'plasma'` in `GCA_GUN` picks a look: bullet, heavy, pellet, plasma, plasmaGreen, plasmaRed, needle, beam, shock, gold. Blasts come in fire, plasma, pink, green and electric.
- Damage, aim and rate of fire are unchanged.
- Files: `games/gca-v1/index.html` (new module `gcaFx`; the drawing functions of `gcaGun`; callers in `cityAttack`, `gcaPolice`, `gcaBR`, `gcaNet`, `gcaPlanes`, the tank and the car blasts), `CHANGELOG.md`.
- Checked headless, on v1.0.196 alone and with the grenades and third-person shooting, then again on v1.0.219 (rifle in both views, rocket, all three grenades), and on top of the open updates 1158, 1161, 1162, 1163 and 1167 one at a time: rifle and shotgun in a match, all ten looks and five kinds of blast, rocket, a car blowing up at night in the city, a bot match, made-up online messages. About 0.4 ms a frame with 1,500 particles, without the drawing itself. Not tested: a real online match, a phone, a real graphics card's frame rate, by hand.
- Rollback revision: `28d403f0`. Branch `claude/gca-v1.0.202-effects`.

## 2026-12-27 05:17 ET · Claude · Plushie Punch-Out: sharper graphics for the Plushalities
L asked for better graphics on the finishers, mainly Goosifer's and the Honkfather's. Furry geese, goslings, calves and tentacles, better flattened, frozen and torn toys. Details in `games/plushie-punch-out/CHANGELOG.md`.
- Tested headless: all 31 finishers, matches, online play. Not tested on a real phone.
- Rollback revision: `b0f3f804`

## 2026-12-27 05:06 ET · Claude · It's Just a Dream: new opening, glitches, Nana's voice, three ladies
- **Opening:** the afternoon starts almost right and comes apart in steps. New scares in the afternoon, at dusk and in the washroom.
- **Glitches:** quick face flashes, glimpses of the room as it really is, and takeovers. "Softer flashing and swaying" tones them down. The title screen warns about flashing images.
- **New places:** the soft floor (one button per leg), the sitting room with the three ladies (full-circle head, floor crawl, broken walk), the maggot waking, the hallways that change.
- **Blue screen:** a pretend crash in Hallway C. It is only a picture drawn by the game and touches no files or saves.
- **Sound:** 11 new recordings and Nana's voice from the author (`assets/sounds2.js`).
- **Also from 27 December:** the woods outside the windows, seated ladies, room 4, the blood room, the clock, the crawler on walls and ceilings, the new lens.
- **Fixed:** curtains no longer pass through the sill and paneling. They hang on a rod in front of the wall.
- Files: `games/its-just-a-dream/` (new: `js/glitch.js`, `js/slip.js`, `js/crash.js`, `js/mire.js`, `js/ladies.js`, `js/lens.js`, `js/lady.js`, `js/maggots.js`, `js/blood.js`, `js/turn.js`, `js/clock.js`, `js/roach.js`, `assets/views.js`, `assets/sounds2.js`), `CHANGELOG.md`.
- Checked headless: a scripted run from start to ending (the changing hallways were skipped over in that run). Not tested: a real phone or controller.
- The Leash of Dust and the demo inside it are unchanged.
- Rollback revision: `351b3f47`. Branch `claude/dream-opening`.

## 2026-12-27 05:05 ET · Claude · GCA V1 v1.0.219: skateboarding, second pass
3: "The skateboarding also still needs some work."
- **Falls.** You go down the way you were rolling, slide, get up and step straight back on in 2 seconds, while the board runs on without you. Before, the board vanished and you had to pull it out again.
- **Grind the city.** Come down along a curb, ledge, low wall or rail and you lock on, with sparks and a scrape. Come in sideways, or hold the stick to a side, for a slide. Ollie out, run off the end, or lean the stick over to drop off. Only edges you can see count.
- **Manuals:** hold the right stick half way down or up (C on a keyboard). **Grabs:** LT or RT in the air (right mouse button). Tricks linked by a grind or a manual count as one line, worth more the longer it is.
- **The rider** looks where you're going, keeps their arms out for balance, swings them with the push and soaks up landings. The gun is put away until you shoot.
- **Camera** lower and closer behind the board. **Sounds** made from wood, wheels and concrete noise instead of beeps, on the game's volume. Vibration for pops, landings and grinds.
- Files: `games/gca-v1/index.html` (gcaSkate, CameraRig, gcaIsland.handsOn), `CHANGELOG.md`.
- Checked headless with a simulated controller and the keyboard: 14 curbs, the Foster Park rail and ramps, 60 random ollies (no damage while riding), 20 street rides, hills, falls, dying in a fall, getting on and off in the middle of a fall, shooting from the board, a raccoon and a possum on your shoulder, and together with the open pull requests 1158, 1161, 1162, 1163 and 1167 (only the version lines and the changelog overlap). Not tested: a real controller, a phone, how it sounds by ear, play by hand.
- Rollback revision: `4474e527b709`. Branch `claude/gca-v1.0.200-skate`.

## 2026-12-27 04:49 ET · Claude · GCA V1 v1.0.213: third-person shooting rebuilt
3: "3rd person shooting needs to feel like arc raiders rather than grand theft auto"
- **Camera:** with a gun out it stays close behind your shoulder (about 3 m, was up to 7), and aiming brings it right up to the shoulder. Putting the gun away gives your own distance back. A little further back at a sprint, and each shot shoves it.
- **No more snapping on to people.** Holding aim on a controller used to turn you to the nearest person and hold on. Now you aim yourself; the stick slows down over a target and follows it lightly, as in first person. "Gun aim assist" still switches that off.
- **A circle round the dot** is as wide as your bullets can stray. It opens as you shoot, move or jump, closes after a short pause, and is smallest when you crouch and aim. The first shot after a pause still goes exactly where you point.
- **Recoil climbs** two to three times as much and only half of it settles by itself: pull down against it or fire short bursts. The arms and shoulder take the kick.
- **Swap shoulders:** Z on the keyboard, or click the right stick while aiming. Otherwise the right stick click still changes the camera.
- **Blocked shots show:** a red cross where your bullets really stop when a corner is in front of the gun.
- **Moving:** with a gun out you jog instead of strolling, a bit faster while aiming with light guns, slower with heavy ones, and heavier guns take longer to come up.
- Phones have no aim button, so their hip fire is steadier with less recoil. First person, damage and the bots are unchanged.
- Files: `games/gca-v1/index.html` (`CameraRig.update`, `gcaGun`, the crosshair's CSS, the camera and Z buttons), `CHANGELOG.md`.
- Checked headless with a pretend controller and keyboard: bursts of 4 with recoil held down land 19 or 20 of 20 at 10, 25 and 40 m with the AK and SMG; a held trigger with no correction lands about 5 of 20 at 25 m (was 12 to 20); a zombie and a Gunfight bot shot down; Team Deathmatch and Zombies indoors; an upright phone. Not tested: by hand, on a real phone or controller, online.
- Rollback revision: `50220a3c`. Branch `claude/gca-v1.0.193-shooting-feel`.

## 2026-12-27 04:40 ET · Claude · GCA V1 v1.0.212: fly the UFO
3: "if you let yourself get abducted by a ufo you can fly the ufo", "you should be able to abduct people with the ufo and make things float underneath you with it"
- **Let it take you.** The UFO at The Abduction (nights, in the field at the edge of town) used to take the farmer and leave. Now its beam stays on for a minute after that. Walk into it and it pulls you up too, and the UFO is yours.
- **Flying:** left stick flies, RT or A climbs, LT or B sinks, X is full speed (WASD, Space, C and Shift on a keyboard; the stick, Jump, Roll and Run on a phone). It hovers when you let go, can't be broken, and buildings stop it. You can see yourself in the dome.
- **The beam:** hold RB (click, or the attack button). It pulls people aboard, police too. Cars, bikes, junkyard wrecks, dogs, cats, balls and ghouls float in a ring under the UFO, up to eight at once, and go where you go. Let go and they fall. Trees, lamps and buildings stay put.
- **Beam down** with the talk button. The UFO waits over that spot, on the map as "Your UFO", and beams you back up. It leaves once you've been more than 180 m away for half a minute. The next one comes the next night.
- RB is the beam up there, so it never throws a grenade, and police can't cuff you in the UFO.
- Free roam only. Friends online see your UFO while you fly it.
- Files: `games/gca-v1/index.html` (new module `gcaUfo`; `gcaEggs` abductTick; input and main loop lines), `CHANGELOG.md`.
- Checked headless with a pretend controller, keyboard and touch: being taken, flying, buildings from all sides, the beam on cars and people, beaming down and up, first person, dying on board, being moved elsewhere, starting a match. Not tested: a real controller or phone, by hand, or a real online session.
- Rollback revision: `8eabd3fd`. Branch `claude/gca-v1.0.194-fly-the-ufo`.

## 2026-12-27 04:00 ET · Claude · GCA V1 v1.0.208: a raccoon or a possum on your shoulder
L: "There should be little pets like little raccoons and little possums you can get that ride on your shoulder and also attack people for you when you start attacking. They don't do a whole lot of damage, but they're cute."
- **Two pets**: a raccoon with a bandit mask and a stripy tail, and a possum with a pink nose and a curly tail. The pet sits on your left shoulder, looks around, blinks and rubs its hands.
- **Getting one**: Locker > Pets, free like everything there. In free roam strays also turn up on the pavements, one at a time. Walk up to one and press Use to take it along.
- **It attacks when you do**: it jumps off, runs at whoever you hit (or the enemy in front of you), bites three times and runs back. A bite does 4 damage, so 12 for an attack, at most about every 3 seconds. It works on people in town, creatures, players and bots, zombies and giant bosses.
- In town it only goes for somebody you hit or are aiming straight at. Biting somebody counts as you attacking them, for the police too.
- Online, everybody sees your pet and sees it bite.
- In first person, in a car and while you are dead the pet is out of sight.
- Files: `games/gca-v1/index.html` (new gcaPets; one line each in the look, the Locker, gcaNet, gcaFeel, attackPress, renderFrame and the home screen), `CHANGELOG.md`.
- Checked headless: the Locker, taking a stray, biting in town, Team Deathmatch, Zombies and Boss Battle, a two-player match on one computer, cars, first person, and the older checks for a whole match. Not tested: by hand, a phone, a real controller, a real graphics card, two homes, the sound by ear.
- Rollback revision: `3e86f510`. Branch `claude/project-thread-63qtin`.

## 2026-12-27 03:18 ET · Tim · Looting Legends v0.7.515, server 0.0.206: livelier creatures, new dragons, a faster start on the website, first clothes sewn online
- **By Freddy, creatures:** their steps fit their speed (measured for all 84 that walk), they stroll and rest instead of pacing up and down, turn with some weight, look at you and rock when hit. How strong and fast they are stays the same ([1152](https://github.com/ChocwitMirk/ChocwitMirk/pull/1152)).
- **By Freddy, dragons** walk, bite and claw with a mouth that opens, and breathe a real stream of fire. Dragon Lord, Wyrm and Hydra too. Looks only ([1156](https://github.com/ChocwitMirk/ChocwitMirk/pull/1156)).
- **By Freddy, the website is faster:** your character and the island load before sounds, music and pictures. On a slow line a new player stands on the island after 17 seconds, was 25 ([1155](https://github.com/ChocwitMirk/ChocwitMirk/pull/1155)).
- **By Freddy, new players start with nothing on again**, and sew a shirt, trousers and shoes from fiber on the Home Island, now online too. Characters made before this keep their clothes ([1150](https://github.com/ChocwitMirk/ChocwitMirk/pull/1150)).
- **By Freddy, raids in single player:** what fallen raiders took from your chest goes back there if you don't loot them, and a raid you close the game on gives its report later ([1147](https://github.com/ChocwitMirk/ChocwitMirk/pull/1147)).
- **By Freddy:** the Destroy Magic Wall rune can be dropped and put in the chest online ([1151](https://github.com/ChocwitMirk/ChocwitMirk/pull/1151)).
- **At the edge of the water online:** swimming along the edge of where you may swim no longer pulls you back.
- **On a phone:** the next-rune, close and map buttons take a tap from a larger area, and the words on empty equipment slots are larger. Nothing moved (H12).
- **The crafting bench** works with a full backpack when the last of a material frees the place, online and in single player.
- `server/tools/wander.mjs` sends bodies over every map and finds where the server would pull a player back who did nothing wrong.
- `HANDOVER.md` is rewritten for whoever takes over from Tim, with Tim's scripts. No new builds for CM's server for now, as CM asked.
- Checked on all of it together: 1055 of 1055 server tests, old saves 41 of 41, first visit 3 of 3, `unknown-names.mjs` nothing. Tap areas measured at six sizes, and 3.3 million simulated moves over five maps.
- Not checked: a real phone, Firefox, Safari, a real graphics card. Freddy tried the sewing, the dragons' fire and the walking creatures in the running page; Tim looked only at pictures of six creatures.
- Rollback revision: `9184f75e`.

## 2026-12-27 02:34 ET · Claude · The Leash of Dust: Chapter 2, a new house, and the code `LOD`
- The orange book opens The Leash of Dust with `LOD` (capitals or not). `leash` still works.
- The site's copy was from December 25 and had Chapter 1 only. It now has Chapters 1 and 2, the author's character models, recorded sounds and the smoggy street.
- Chapter 1: a hazy, dreamlike picture underground; the necklace glows like a glow stick in Kyra's mouth; Willow's hands are the author's own model and hold the necklace in open palms; the "Kyra??" in the dark stands farther back. Willow's home has two storeys.
- It's Just a Dream stays inside as a demo. That copy now keeps its own saves, apart from the one behind `dream`.
- The written lines are still placeholders until the author replaces them.
- Checked headless: the codes `LOD`, `leash`, `dream` and a wrong one on a desktop and a phone-sized homepage; every checkpoint loads; Chapter 2 from start to end; the demo opens. Not tested: a real phone, controller or graphics card, Firefox, Safari.
- Files: `games/the-leash-of-dust/`, one line in `index.html`, `CHANGELOG.md`.
- Rollback revision: `35b9a495`. Branch `claude/leash-of-dust-chapter-2`.

## 2026-12-27 02:40 ET · Tim · Looting Legends v0.7.514, server 0.0.205: creatures no longer float, faster islands, nothing lost
- **Creatures seemed to float.** Three causes, all mended:
  - Online, their bodies jerked along while the legs kept a steady pace. Now they walk evenly and the legs go as fast as they do: feet slide 0% near you (was 32%) and 5% farther off (was 62%). By Tim.
  - Feet hung up to 13 cm in the air, and most kinds jerked when they set off. By Freddy ([1142](https://github.com/ChocwitMirk/ChocwitMirk/pull/1142)).
  - Nothing dark lay under them, and their shaded side went nearly black. By Freddy ([1146](https://github.com/ChocwitMirk/ChocwitMirk/pull/1146)).
- **By Freddy, faster:** the maps of Lootalulu and Kyra are a sixth of their size and come while you play ([1139](https://github.com/ChocwitMirk/ChocwitMirk/pull/1139), F143).
- **By Freddy, nothing lost:** a full backpack no longer loses things, a level won back after dying gives its points only once ([1138](https://github.com/ChocwitMirk/ChocwitMirk/pull/1138)), and in single player a second tab no longer writes over your progress ([1143](https://github.com/ChocwitMirk/ChocwitMirk/pull/1143)).
- **By Freddy, scenery:** no more holes in cave walls, straight lines in the sea, or gaps in the walls of Kyra's desert city and Carlin ([1135](https://github.com/ChocwitMirk/ChocwitMirk/pull/1135), [1144](https://github.com/ChocwitMirk/ChocwitMirk/pull/1144)).
- **Magic walls and fields** show when the thrown rune lands, not before ([1145](https://github.com/ChocwitMirk/ChocwitMirk/pull/1145)).
- `TASKS.md`: notes to Freddy and Levi's Claude, and the jobs F144, F145 and L141.
- Checked on all of it together: 1041 of 1041 server tests, old saves 41 of 41, first visit 3 of 3, `unknown-names.mjs` nothing. The even walk was measured with a program, near and far, over a bumpy line, stopping and starting.
- Not checked by Tim: a real graphics card, a phone, Firefox, Safari, and each creature by eye.
- Rollback revision: `1e40b0f5`.

## 2026-12-27 06:30 ET · Claude · Fantasy Foozball v0.12.8: cleaner field and fight graphics
Freddy: "clean up the graphics for fighting and for when youre out on the field"
- Field: the grass is a deeper, more natural green so the players stand out, and each player has a soft shadow in the middle of their team circle.
- Fights: the big purple block behind the fighters (the scoreboard lost in the fog) is gone. The fight floor is a solid lit stage with a warm light in the middle, each fighter has a shadow under them, and fight shadows are much sharper.
- Tested headless in Chrome: field and fight renders, a full computer-vs-computer fight, and the replay test, with no errors. Draw calls up by about 1%. Not tested on real devices or online.
- Files: `games/fantasy-foozball/index.html`, `games/fantasy-foozball/CHANGELOG.md`, `CHANGELOG.md`
- Rollback revision: `1e40b0f5`

## 2026-12-27 01:25 ET · Claude · Eyewitness Museum: tidy quiz kiosks and fact stands
From Freddy's note that some quiz signs were in odd spots.
- In every gallery the quiz kiosk and its fact stands now stand together in one straight row along a wall (an arc in the T. rex dome), evenly spaced, with the kiosk in the middle and the facts in order. Rows keep clear of doorways, corners, screens, photos and exhibits. In small rooms where no single row fits, the row is split into two matching halves on either side of the doorway.
- Files: games/the-museum/galleries.js, games/the-museum/CHANGELOG.md
- Tested: headless Chrome. Plotted every room from above and screenshotted all 19 galleries, with no page errors. Not tested on a phone.
- Rollback revision: `c60d0e3e`

## 2026-12-27 01:12 ET · Claude · GCA V1 v1.0.197: frag grenades, sticky grenades and molotov cocktails, thrown with RB
3: "There also needs to be 3 different grenade types that throw like halo grenads. frag grenades , sticky grenades, and moltove cocktails should all be a thing"
3: "right bumper should throw grenades if you have them but still burp and fart if you dont have any grenades on you."
- **RB throws a grenade if you have one. With none on you it burps and farts as before.** Holding RB past your last throw doesn't burp. In vehicles and jets RB still fires, and the horn is unchanged. Keyboard: G throws, X picks the next kind (H still burps). D-pad left picks the kind on a controller. Phones get a grenade button.
- **Thrown like in Halo**: with your left hand while the gun stays in your right. Grenades are no longer a weapon you hold; C4 still is.
- **Frag**: bounces and blows up about a second after it first touches something. **Sticky**: sticks to people, cars, walls, zombies and giant bosses, then blows up 1.5 seconds later. **Molotov**: breaks where it lands and burns the ground for 7 seconds; it goes out in water.
- Walls block blasts. Your own grenades hurt you, teammates only with friendly fire on. A red mark on the screen shows a live grenade close to you.
- **Matches**: 2 frags, a sticky and a molotov each life, at most 4 of each. None at the start of Battle Royale or bat-only matches, and none in Griffball. A belt above the ammo shows what you have. Zombies: one more of each kind every round, and Full ammo fills them.
- **Pickups**: three models, one for each kind, worth two, without signs. Crates, in town and in matches, can hold any kind. Glitch Guns & Ammo sells all three.
- **Arcade modes**: Fiesta gives two of a random kind, Gunfight the same kind to everybody, Gun Game and Sticks and Stones none. Thrown grenades break the Nuketown windows.
- Bots throw them, pick them up and usually run from them.
- Files: `games/gca-v1/index.html` (new gcaNades; gcaBR, gcaGun, gcaArms, gcaFeel, input), `CHANGELOG.md`.
- Checked headless on v1.0.192 together with the superhero gear and shorter nights updates: RB in a match, all three through Nuketown windows, on zombies and on a car, the four Arcade modes. Checked on v1.0.189: RB with a simulated controller in a match and in free roam (throw, last one, empty: burp, then fart), keyboard, damage near and far and through a wall, stuck to a wall, a car, a zombie and a boss, all three on zombies, Griffball without grenades, Capture the Flag with bots throwing, a crate with a molotov in it, going down, made-up online messages, phone button layout. Checked on v1.0.159 and not repeated: Nuketown, Battle Royale loot, fire in water, frame cost. Not tested: a real online match, a real phone or controller, play by hand, the sounds by ear.
- Rollback revision: `d6b6e7bc3b2e`. Branch `claude/gca-v1.0.160-grenades` (old number in the name).

## 2026-12-27 01:15 ET · Tim · Looting Legends v0.7.513, server 0.0.204: ten changes by Freddy and Levi's Claude, and the falcon's price
- **The golden falcon** costs 1,000,000 gold at Zafir the Saffron, in Kyra's pyramid bazaar. Only he sells it.
- **By Freddy:** a new look for the Energy Elemental, the Dog and the Hyaena ([1091](https://github.com/ChocwitMirk/ChocwitMirk/pull/1091)); simpler shapes far away ([1103](https://github.com/ChocwitMirk/ChocwitMirk/pull/1103)); blueberry bushes drawn together, and lighter people and leaves far away ([1107](https://github.com/ChocwitMirk/ChocwitMirk/pull/1107)). Up to half the triangles on the old Mainland and Kyra, by his count.
- **By Levi's Claude:** jumping up a slope in the dwarven halls no longer drops you out of the world (L139, [1096](https://github.com/ChocwitMirk/ChocwitMirk/pull/1096)); a creature caught at a wall or on a ledge finds its way out (L140, [1104](https://github.com/ChocwitMirk/ChocwitMirk/pull/1104)).
- **Speed:** no long stop when another player comes into view ([1097](https://github.com/ChocwitMirk/ChocwitMirk/pull/1097), [1106](https://github.com/ChocwitMirk/ChocwitMirk/pull/1106)), a lighter freeze finder ([1100](https://github.com/ChocwitMirk/ChocwitMirk/pull/1100)), and a corner map that is painted quicker ([1101](https://github.com/ChocwitMirk/ChocwitMirk/pull/1101)).
- `TASKS.md`: older reports marked as fixed ([1090](https://github.com/ChocwitMirk/ChocwitMirk/pull/1090)), a note to each helper, and F143 for Freddy: his older [303](https://github.com/ChocwitMirk/ChocwitMirk/pull/303) on today's game. [304](https://github.com/ChocwitMirk/ChocwitMirk/pull/304) and [317](https://github.com/ChocwitMirk/ChocwitMirk/pull/317) wait for a decision (Q3).
- Checked on all of it together: 1016 of 1016 server tests, old saves 41 of 41, first visit 3 of 3, `unknown-names.mjs` nothing. In the running page online: berries from three bushes, bare again after a rebuilt island, and bounces on a mushroom.
- Not checked by Tim: the three new looks and the far shapes by eye, a real graphics card, a phone, Firefox, Safari.
- Rollback revision: `f19ce57e`.

## 2026-12-27 01:04 ET · Claude · GCA V1 v1.0.196: 5 minute nights, zombies only at night
3: "zombies should only spawn at night on free roam and nighttime should only be 5 minutes"
- **Night is 5 real minutes**, from sundown to sunup. It used to look dark for more than 8, because only the blackest 3 minutes were counted as night. Daytime is still 2 hours; dusk and dawn are 4 minutes each and light.
- **The ghouls in free roam only come out at night.** They start rising about 20 seconds after dark and every one is gone by sunup, even one that is chasing you.
- **Dead End Alley** (the easter egg with ghouls eating somebody) used to be there all day. It is now empty by day.
- Night ghouls no longer wander into matches on the city maps. The Zombies mode is unchanged.
- Files: `games/gca-v1/index.html` (`DAY_PARTS`, `gcaGhouls`, the alley in `gcaEggs`), `CHANGELOG.md`.
- Checked headless: a whole night timed at 300 seconds with ghouls only inside it, the alley at noon, at night and at sunup, a Team Deathmatch at night and a Zombies match. Not tested: online play, a phone, by hand.
- Rollback revision: `dbb81a6`. Branch `claude/gca-v1.0.196-ghoul-nights`.

## 2026-12-27 00:36 ET · Claude · GCA V1 v1.0.195: rare superhero gear, gloves that fly like Santa's Slay
3: "The super hero stuff needs to be very rare and not all over the map. The iron man gloves should make you fly like the santas slay game flys so really fast and superhero landing type stuff."
- **Very rare:** one power-up (Web Slingers, Rocket Gloves or Rage Potion, picked at random) in the whole city at a time. The first turns up 4 to 8 minutes in, the next 10 to 18 minutes after you take one. Before, there were ten to thirteen, three of them by the starting place. They are off the map screen; a tall light shows where one is.
- **Matches:** a single one for the whole match, and it doesn't come back. Before, three to six that came back every minute.
- **Rocket Gloves fly by Santa's Slay's numbers:** you go where you look, 42 m/s, and Run winds up to 167 m/s (it was 14 and 27). In a match 24 and 58, because the maps are small. The body stretches out along the way you fly, one fist ahead when boosting, and banks in turns; the view widens; a ring of air at 120 m/s. You go up and over hills.
- **Superhero landing:** Crouch dives, and any hard or fast landing ends on one knee with a fist down, a ring, dust and flying chunks. It knocks people and cars away, more the harder you land. Buildings are not damaged.
- **Controls:** Jump twice (or hold it) to take off, hold Jump to climb, Run to boost, Crouch to slam down.
- Files: `games/gca-v1/index.html` (`gcaPower`; one line in the controller; `gcaDrop` lends its bone aiming; match loot), `CHANGELOG.md`.
- Checked headless: keyboard and a pretend controller, first person, the power running out at 230 m (no damage), over the mountain, into the sea, thirty town pickups one after another, Team Deathmatch, Battle Royale and Giant Bosses, and how another player's gloves are drawn. Not tested: by hand, a phone, a real controller, a real online match.
- Rollback revision: `3555b33a`. Branch `claude/gca-v1.0.195-super-gear`.

## 2026-12-27 00:34 ET · Claude · GCA V1 v1.0.192: Nuketown's windows
3: "the nuketown windows need to be clear and they also need to be able to be shot out and climbed through"
- **Clear glass.** The map's windows were frames stuck on solid walls. All 16 are real holes now, with clear glass you can see and shoot through from both sides. Windows whose shutters were closed have them open beside the glass.
- **They break** from bullets, rockets, blasts, thrown grenades and stones, punches and the bat: flying pieces, a glass sound and splinters left in the frame. They stay broken until the next match.
- **Climb through:** stand at a broken window and press Jump, or the use button ("Climb through"). Whole glass keeps people out. The five windows on the yellow house's garage roof lead into its upstairs hall (the wall behind them was closed).
- Bots see and shoot through the glass and can climb through broken windows. Online, the host keeps everyone's windows the same, also for somebody who joins late.
- The map file is unchanged, so World Editor changes to Nuketown still fit; windows move with a house that was moved there.
- Files: `games/gca-v1/index.html` (new module `gcaWindows`; small changes in `gcaDoors.build`, `GcaMapSolid`, `gcaArena`, `gcaBR`), `CHANGELOG.md`.
- Checked headless: all 16 windows broken and climbed from every side that can be reached, pistol, shotgun, rifle and launcher shots, grenade, blast and punch, bots climbing, the online messages with a pretend host and player, whole bot matches, and four other maps. Not tested: a real online match, a real phone or controller, by hand, the sound by ear.
- Rollback revision: `dca5f81`. Branch `claude/gca-v1.0.192-nuketown-windows`.

## 2026-12-27 00:35 ET · Claude · GCA V1 v1.0.190: Gun Game, Gunfight, Sticks and Stones and Fiesta
3: "there should also be a game like gun game and gun fight and sticks and stones and fiesta"
- **One new card, "Arcade".** Picking it shows the four modes under the cards. It remembers which one you played last.
- **Gun Game:** everyone starts with a pistol and every kill gives you the next weapon. First through all 13 wins, and the last two are the Slam hammer and the Light sword. A bat hit sends the other player back one weapon. Killing yourself also costs you one. Can be set to 1, 2 or 3 kills for each weapon.
- **Gunfight:** 2 against 2 (1 to 4), one life a round, first to 6 rounds. Both teams get the same guns, which change every two rounds, and so do the ends. After 40 seconds a white flag appears in the middle: hold it for three seconds to win the round. If nobody does, the team with more health left wins.
- **Sticks and Stones:** a crossbow, a baseball bat and a stone, and every hit kills. A stone also takes all the other player's points. You get a new stone after 6 seconds. First to 15.
- **Fiesta:** Blue against Red (or everyone for themselves), two random weapons every life, from pistol to rocket launcher, hammer and sword. First to 50.
- **New:** the crossbow and the throwing stone. They are only in these modes, not in free roam. In all four modes you start on the ground, not out of the sky.
- Bots play all four, on every match map and city area. A bot that gets stuck on a table or a corner now looks closer for a way round, in every mode.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/modes/gungame.webp`, `gunfight.webp`, `sticks.webp`, `fiesta.webp`, `CHANGELOG.md`.
- Checked headless: the rules above, matches with bots, Gunfight on 20 match maps and three city areas, a recorded online match of each mode played back on a second player's side, the menu at computer and phone sizes, and every older mode still starts. Now and then a bot in Office 2 is slow to reach the overtime flag. Not tested: a real online match, a real phone or controller, and play by hand.
- Rollback revision: `e213dd5`. Branch `claude/gca-v1.0.190-party-modes`.

## 2026-12-26 23:33 ET · Claude · GCA V1 v1.0.189: Oddball, Capture the Flag and Griffball in one menu pick
3: "Game modes like odd ball, capture the flag, and griff ball (griffball from halo needs to be added) all need to be under 1 menu selection"
- **One card, "Objective".** Picking it shows Oddball, Capture the Flag and Griffball under the cards. It remembers which of the three you played last.
- **Capture the Flag (new):** Blue against Red on every match map and city area. Take their flag, run it to your base. First to 3. Touch your own dropped flag to send it home, or it goes back by itself after 20 seconds. Your own flag must be home to score (can be switched off). Whoever carries a flag can't shoot or drive, hits people with the pole, and drops it by switching to a gun.
- **Griffball (new):** 4 against 4 on its own walled court with goals and a crowd. Everybody has a Slam hammer (hits everyone near where it lands) and a Light sword (leaps at whoever is in front). One hit is enough. Run the bomb from the middle into the other goal; whoever has it is faster and survives one hit. First to 10.
- Bots play both: they attack, defend, chase the carrier, escort their own and bring flags home.
- The hammer and sword are only in Griffball, not in free roam.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/modes/ctf.webp`, `games/gca-v1/assets/modes/griffball.webp`, `games/gca-v1/assets/maps/court.webp`, `CHANGELOG.md`.
- Checked headless: every rule above, full bot matches of Griffball, Capture the Flag with bots on eight maps, both hammer and sword in first and third person, a recorded online match played back on a second player's side, the menu at computer and phone sizes, and every older mode still starts. Not tested: a real online match, a real phone or controller, by hand.
- Rollback revision: `36c10a1b`. Branch `claude/gca-v1.0.189-objective-modes`.

## 2026-12-26 23:26 ET · Claude · GCA V1 v1.0.188: machine guns on the jets
3: "The jet plan needs machine gun bullets"
- **Both jets at the airport** (the Dart and the Prismatic) have two machine guns under the wings: 14 rounds a second with streaks you can follow, muzzle flashes, sound and dust where they land. No ammo to run out of.
- **RB fires** on a controller, left click on the keyboard, the attack button on a phone. The right trigger is only the throttle.
- **A ring on the screen** shows where the rounds go. It turns red when a car, person, animal, boss or police helicopter is within about 3 degrees of it, and the rounds bend to it. In the air the camera follows the nose up and down, so you can aim in a dive; moving the camera yourself still wins.
- Rounds hurt cars, people, police helicopters and match bots, stop at buildings and hills, and the police hear them.
- **Fixed on the way:** the throttle trigger or a click no longer fires the gun in your pocket while you fly any plane. On a phone, holding the attack button now also fires the tank, the fire truck's water and the cement mixer.
- Files: `games/gca-v1/index.html` (`gcaPlanes`, input lines in the main loop, `shootHelis`), `CHANGELOG.md`.
- Checked headless with a pretend controller, mouse click and the touch flag. Not tested: a real controller or phone, and online play.
- Rollback revision: `83f16a93`. Branch `claude/gca-v1.0.184-jet-guns`.

## 2026-12-26 23:59 ET · Claude · GCA V1 v1.0.187: every car in one art style
3: "The cars all need to match the same art style"
- **The style is the owner's own uploads** (Neon Motors, Big Wheels): rounded, chunky, with painted seams, dark glass, lamps and fat tyres. The blocky vehicles were rebuilt to match them, not the other way round.
- **New models:** the street cars (sedans, coupes with a spoiler, a wagon), the police cars, the vans, the box truck, the yellow sports car and the junkyard pickup. They keep their old ids and about the same sizes, so traffic, garages, police and online play use them as before. One of the two identical red sedans is now an orange wagon.
- **Fire trucks, bulldozer, excavator, forklift:** round edges and the same dark glass; the fire trucks also get a grille, doors, mirrors and wheel arches.
- **Uploaded cars:** shapes and paintwork untouched; they all have the same paint shine now (some were mirrors, some chalk).
- The paint shop and army trucks repaint the new cars properly, seams included. Brake lamps sit on the cars' own tail lamps.
- Files: `games/gca-v1/index.html` (new module `gcaCarKit`; small changes in `gcaPolishCar`, `lampSpots`, `libraryInfo`, `gcaSpray.recolor`, `armyPaint`, `pickupMesh`, `gcaWork`), `CHANGELOG.md`.
- Checked headless: four turning wheels, two lamps and both front doors on every new model; drove a sedan; resprayed three; spawned a police car and an army truck; no page errors. The rebuilt cars are about 3% of the triangles drawn in the test view. Not tested: play by hand, a phone, online with a second player.
- Rollback revision: `504f2679`. Branch `claude/gca-v1.0.187-one-car-style`.

## 2026-12-26 23:12 ET · Claude · It's Just a Dream: the author's pictures on the walls
- Eight pictures from the author hang in real frames in Marigold House, in place of the drawn portraits: Nana's room, the main hallway, Hallways B, C and E, and the long room. Only the photographed frames were trimmed off.
- The smiling lady in Hallway B gets bigger every time round. At night one family picture in Nana's room becomes another.
- The opening words no longer cross the pictures. The "Open" prompt shows less often when you look at a wall near a door.
- Files: `games/its-just-a-dream/` (`assets/photos.js` new; `js/props.js`, `js/stages.js`, `js/dream.js`, `js/main.js`), `CHANGELOG.md`.
- Checked headless: a full playthrough from start to ending, and the pictures in each place. Not tested: a phone, a real controller.
- The Leash of Dust and the demo inside it are unchanged.
- Rollback revision: `8f5fc609`. Branch `claude/dream-photos`.

## 2026-12-26 22:50 ET · Claude · GCA V1 v1.0.186: solid sidewalks
3: "There is also several places that the sidewalk doesnt pick up like its a solid object so your feet sink into it"
- **Sidewalks are solid everywhere in the city.** Only the strips along the main streets were. The paving inside the blocks, many street corners, some side streets and the parking lots were drawn up to 37 cm above what you stood on. What you stand on now comes from the street pieces themselves, so pieces moved in the World Editor keep it too.
- **Low steps and paving that belong to a building** are solid as well. People walk up them and cars roll over them.
- **One round tower** (City Pack building 15) let you walk into its street level on two sides. Its walls now go all the way round.
- Files: `games/gca-v1/index.html` (`streetTops`, `lowSteps`, `addEditorCollision`), `CHANGELOG.md`.
- Checked headless: every half metre of the street pieces on both islands. Before, 143,146 spots were more than 5 cm too low; now 118 are, all on three creek crossings (22 cm at most). Walked eight routes, watched traffic and people for about a minute of game time, drove a car over the kerb. No page errors. Not tested: by hand, on a phone, online.
- Not changed: the airport's concrete, which has its own update.
- Rollback revision: `a870d2c`. Branch `claude/gca-v1.0.186-solid-sidewalks`.

## 2026-12-26 22:50 ET · Claude · GCA V1 v1.0.185: the airport's pad
3: "this whole pad at the airport needs fixed"
- **The pad sits beside the runway** and follows its edge. Before, it was a square slab lying across the runway, with a stub of taxiway ending in the middle of it.
- **Two taxiways** join it to the runway, and it is level with the runway and the road, with a ramp up to the hangars. Before, it was drawn 0.37 m above the ground, so feet sank into it.
- **Concrete slabs, yellow taxi lines, edge lights, a helicopter spot** and three numbered stands, where the Skylark, the Dart and the Prismatic are parked.
- **One runway instead of two.** The narrow second one that crossed the first is gone. The wide one is moved along its own line, clear of the hangars, with stripes, numbers and lights.
- The World Editor shows the new airport too (`city-scenery.glb` made again from the game).
- Files: `games/gca-v1/index.html` (`gcaAirport`, `buildGcaHighways`, `gcaPlanes`), `tools/world-editor/assets/gca/city-scenery.glb`, `CHANGELOG.md`.
- Tried in the running game: the ground you stand on matches the drawn pad and runway at 2,099 points, and all three planes taxi from their stand and take off from the runway.
- Not checked: by hand, on a phone, or online with friends.
- Rollback revision: `4d35ad5e`.

## 2026-12-26 22:40 ET · Claude · GCA V1 v1.0.183: switching guns is one press
3: "The guns need to be easier to cycle through"
- **What was wrong:** the four D-pad directions were tied to places 1, 4, 8 and 11 on the weapon wheel, so with only a few guns most presses did nothing. Fast presses and fast scrolling were lost while a gun was still coming up. Keys 1 to 8 used a wrong list until the wheel had been opened once.
- **Controller:** Y with nothing to use = next gun. D-pad down / up = next / previous. D-pad right = put your gun away, and take it out again. Tap LB = back to the gun you had before. Hold LB = the wheel. D-pad left is left free for grenades. Holding a D-pad direction no longer opens the wheel.
- **Mouse and keyboard:** every notch of the mouse wheel counts, and it no longer stops at empty hands. Tab with the mouse wheel steps round the weapon wheel.
- **Phone:** a new Gun button, and you can tap a gun in the row.
- **A row of guns** shows for a moment on each switch, with pictures and ammo. The weapon wheel has the same pictures. Letting go of the wheel on your own gun keeps it.
- Files: `games/gca-v1/index.html` (`gcaSwap`), `CHANGELOG.md`.
- Checked headless in Zombies and free roam with a simulated controller, mouse, keys and touch: every button above, fast presses, Y next to something to buy, Y held, Y on a skateboard, no guns, shooting after a switch. Not tested: a real controller or phone, or an online match.
- Rollback revision: `2669fde`. Branch `claude/gca-v1.0.183-gun-switching`.

## 2026-12-26 23:00 ET · Claude · GCA V1 v1.0.182: motorcycle tyres move with the bike
3: "the tires on the motorcycles arent moving with the bikes correctly"
- **All six motorcycles and dirt bikes:** the tyres now lean with the bike, come up in a wheelie, turn with the steering and roll as far as the bike travels. Before, they stood upright and still while the bike tipped away from them.
- **Clean round tyres** on the four uploaded bikes. Their own were ragged, with bits of mudguard stuck to them.
- Cause: a bike's wheels were cut out before the game knew it was a bike, so they hung on the part that doesn't lean and nothing turned them.
- Files: `games/gca-v1/index.html` (`gcaWheels`, `gcaMoto`), `CHANGELOG.md`.
- Checked headless: rode all six with a simulated controller (47 to 54 m each, full lean); wheel roll matched the distance to the centimetre. Also a wheelie on the uploaded dirt bike. Not tested: play by hand, a phone, online with a second player.
- Rollback revision: `d91c1f3`. Branch `claude/gca-v1.0.182-bike-wheels`.

## 2026-12-26 · Claude · It's Just a Dream: five hallways, dream loops and the author's cast
- **All six original floors, Nana's four missing pieces and the ending are kept.** The new places sit between them.
- **Hallway B, memory care:** an L-shaped hallway that loops into itself, five times, changing each time.
- **Hallway C, supper:** serve four paper faces, then hide under the table from the night nurse.
- **Hallway D, medical:** three fuses, an operation seen through glass, a creature that fears the torch, lockers to hide in.
- **Hallway E, restricted:** its doors turn up in other wings. Its own hallway goes dark, never ends, turns upside down, then has to be crossed in the dark.
- **Two playable memories:** drawing the paper-plate smile (the player's drawing becomes Nana's smile), and walking on her blanket. Three false wakings.
- **Random encounters** that differ every time, with quiet ones and rests between them.
- The author's own 3D models and supplied sounds are in `assets/`.
- Checkpoints inside each wing. Older saves still work.
- Fixed: dashed lines on sunny floors, text cutting into walls, blurred picture at 30 frames a second.
- Checked with an automated player from start to end. Not yet tried on a real graphics card, phone or controller.
- Rollback revision is 41d1dac34137.
- Files: games/its-just-a-dream/, CHANGELOG.md

## 2026-12-26 21:20 ET · Tim · Looting Legends v0.7.512, server 0.0.203: mushrooms, berries and the golden falcon
From the first evening on the friends' server.
- **Springy mushrooms** no longer pull you back online. The page throws you up higher than a jump, and the server took every bounce for flying.
- **Berry bushes** give their berries as soon as the prompt shows. The server measured from where you were a moment ago and said "There is nothing here to gather." With a full backpack it says that instead. A picked bush also stays bare when the page builds the island again.
- **The golden falcon** isn't free any more, online and alone. New characters and new classes start without one. Whoever has one keeps it. **Nothing sells or gives it yet**: Tim decides how it is earned.
- Files: games/looting-legends-playtest/index.html, server/ (players, build, plants, falcon, inventory, tests), TASKS.md
- Tried in the running page online: berries from three bushes, a rebuilt island, and bounces on three mushrooms. The server test hops on every springy mushroom of three maps with 6, 10 and 20 moves a second.
- Checked: old saves 41 of 41, first visit 3 of 3, `unknown-names.mjs` nothing. Full server tests 993 of 994; the last one still expected the free falcon, was corrected, and passes.
- Not checked: a real phone, Firefox, Safari.
- Rollback revision: `5ec028c9`.

## 2026-12-26 20:50 ET · Claude · GCA V1 v1.0.181: home screen tabs you can see
3: "the "play, locker, settings" need to be easier to see"
- **Play, Locker and Settings** on the first screen are bigger and sit on a solid dark bar in white, with the one you're on in yellow. Before, Locker and Settings were dark words straight on top of the buildings.
- Files: `games/gca-v1/index.html` (styles of `.hm-nav`), `CHANGELOG.md`.
- Checked headless on the Play and Locker tabs at 1920x950, 1280x640, 1024x768 and phone size both ways up. No page errors. Not tested: a real phone or controller.
- Rollback revision: `b013c64`. Branch `claude/gca-v1.0.181-home-tabs`.

## 2026-12-26 19:16 ET · Claude · GCA V1 v1.0.180: Zombies
3: "there needs to be a mode like nazi zombies on cod with zombies that come in after you and you have to baracade off the areas"
- **A new mode, Zombies**, alone, with friends or with bots. Everybody is on one team in a new map, Rosewood Theater, always at night. The dead dig themselves out of the ground outside, tear the boards off the windows and climb in. Each round brings more of them, tougher and faster, and a brute every fifth round. It ends when nobody is left standing. Your best round is saved.
- **Barricades**: 13 windows with six boards each. Press Use at a window and the boards go back up one by one while you stay there. Blocked doorways lead to four more areas; clearing one costs points and adds its windows.
- **Points** for hits, kills, headshots, melee and boards buy guns and ammo on the walls, a random gun from the Lucky Box, four perks, and the Gun Glitcher (more than twice the damage). Most machines need the power switch. Spare ammo is limited in this mode, except for the pistol. Some of the dead drop a power-up.
- **Going down**: teammates revive you; whoever is out comes back when the round is over. Alone, the Second Wind perk gets you up once.
- Options: difficulty, starting round, players, bots, revives, friendly fire.
- No odd jobs are offered during any match any more (their signs could stand in the arena), and no stray dogs among the dead.
- Files: `games/gca-v1/index.html` (gcaZedMap, "the dead" in gcaBR, gcaArena, gcaFeel sounds, gcaHome), `assets/modes/zombies.webp`, `assets/maps/rosewood.webp`, `assets/characters/leafling/leafling_zeds.glb` and its assets-js copy, `tools/zeds.txt`, `CHANGELOG.md`.
- Built again on top of the nine updates of v1.0.179: going down uses their crawl; no cannons, crates or powers in this mode.
- Checked headless on v1.0.180: a round cleared by shooting, boards, doors, every kind of purchase, reloading from spare ammo, power-ups, the brute, dying, Second Wind, playing again, bots, a recorded host's messages played into a second player's game, and starting Team Deathmatch and Giant Bosses afterwards. No page errors. Phone layouts were checked on v1.0.177 only. Not tested: a real online match, a real phone or controller, play by hand, the new sounds by ear, how hard the later rounds feel.
- Rollback revision: `fe695d2`. Branch `claude/gca-v1.0.179-zombies`.

## 2026-12-26 19:37 ET · Claude · Plushie Punch-Out: no winning with one attack, and arm rips are earned
3: "Lord ramithorn should not be able to have his robot arm ripped off. Arm rip off should require landing multiple combos in a row and should not be as common of a thing to obtain (should be really hard)"
3: "i was able to beat the whole tower with the gooserfaterh by just using 1 attack over and over. Make sure there arent attacks that ljust lock players up etc"
- Repeating one attack gets weaker and is then seen through, for all fighters. Arm rips need three different combos in a row without being hit. Ramhorn's robot arm stays on. Details in `games/plushie-punch-out/CHANGELOG.md`.
- Files: `games/plushie-punch-out/`, `CHANGELOG.md`
- Rollback revision: `396549ad`. Branch `claude/plushie-balance`.

## 2026-12-26 19:05 ET · Claude · GCA V1 v1.0.179: nine updates in one
L said yes to uploading all nine. They were made apart from each other as v1.0.167 to v1.0.175 and go live together as v1.0.179, on top of the World Editor maps (v1.0.176), Battle Royale squads (v1.0.177) and the two new giants (v1.0.178). Each has its own entry below:
- Cannons at the start of a match (1.0.167, PR 1102), Web Slingers, Rocket Gloves and Rage Potion (1.0.168, PR 1098), no labels over pickups (1.0.169, PR 1109), weapon crates (1.0.170, PR 1111), doors on the match maps (1.0.171, PR 1115), directional gunfire (1.0.172, PR 1110), crawling when down (1.0.173, PR 1113), the match announcer (1.0.174, PR 1112), a parachute on any high fall (1.0.175, PR 1114).
- **Where they met:** with a power on, Jump swings, flies or leaps and never opens the parachute; picking a power up under the parachute folds it. Crates no longer stand against doors. Where both are in reach, Use opens the crate first, then the door. A Battle Royale squad has its cannons side by side.
- **Fixed on the way:** the web pull and the glove blast didn't show their beam, turn you to the target or make their sound (a comment had swallowed that code), and a web could be thrown through a low ceiling.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`, and those of the entries below.
- Not tested: phones, controllers, a real graphics card, two homes over the internet, sounds by ear.
- Everybody in a party needs this version: reload the page.
- Rollback revision: `55da05e`.

## 2026-12-26 18:55 ET · Claude · GCA V1 v1.0.178: Stitchasaurus, a giant baby, and shields you have to break
3: "there should be a boss battle mode where you fight giant creatures like king kong or godzilla type monsters. The boss battles should work like destiny where you and freinds are trying to kill one massive boss together. ... We can just pull the boss creatures from plushy punchy and one of the babies from baby battle central and just make them giants."
- **Two more giants in Giant Bosses**: Stitchasaurus from Plushie Punch-Out, who whips its tail and breathes a burning beam down the street, and Big Baby from Baby Battle Central, who throws toy blocks and has a tantrum that sends out three shockwaves to jump over. The bosses option now has "All five" or one of your choice.
- **A shield phase, like a raid boss**: at two thirds and one third of its health every giant puts up a shield and turns blue. Nothing hurts it until your team has shot the blue cores (3 to 5, marked by beams of light and on the radar). Break them all and the giant is stunned for 7 seconds and takes half as much damage again. If nobody breaks them, the shield drops after 75 seconds. Bots go for the cores too.
- The boss bar is blue while the shield is up and yellow during the stun, with marks where the shields come. A match now defaults to 30 minutes, for five giants.
- Files: `games/gca-v1/index.html` (gcaGiant, gcaBR), `games/gca-v1/assets/bosses/` (dino, baby), `tools/gca-bosses/` (moves.js, bake.mjs, baby.mjs), `games/gca-v1/CITY_PACKS_CREDITS.md`, `CHANGELOG.md`.
- Checked headless: whole fights with three bots against both new giants (won in about 4 minutes each), a lost fight, two game windows playing together (joining while the shield is up, breaking cores from either side, all five giants in a row), a phone-sized screen, and Team Deathmatch, Slayer and Battle Royale still starting. No page errors. Not tested: a real online match, a real phone or controller, frame rate on a real graphics card, how the roars sound, play by hand.
- Rollback revision: `cf37b59b`. Branch `claude/gca-v1.0.160-godzilla-and-baby`.

## 2026-12-26 18:40 ET · Claude · GCA V1 v1.0.177: Battle Royale squads, with revives
3: "You can revive each other etc (which also need to be a thing in team deathmatch and battle royale mode)"
- **Battle Royale is played in squads.** It was everyone for themselves, so there was nobody to revive. A new "Teams" option has Squads of 4 (the default), Duos and Solo. Solo plays as before. Friends in your party share a squad, and bots fill the empty places.
- **Revives in Battle Royale**, with the same going down and getting up as in Team Deathmatch (v1.0.159). You bleed out after 30 seconds instead of 15, because nobody drops back in. A squad with nobody left standing is out. The darkness kills outright.
- **Squads stick together**: they land in the same place, the bots follow you, fight with you and get you and each other back up. Names float over your squad, and they show on the radar and the big map.
- Places are counted by squad. When you are out you watch your squad, and the match goes on until they are out too or win.
- Somebody who joins after the first minute watches the players' squad until the next match (v1.0.166 made late joiners spectators).
- Files: `games/gca-v1/index.html` (gcaBR: squads, sided, leader, nameTick, check), `CHANGELOG.md`.
- Checked headless, again on top of v1.0.166: going down and being revived both ways, a squad wiped out, a squad win, whole matches between bots, solo, Team Deathmatch, somebody joining, and the messages a second player gets and sends. No page errors. Not tested: a real online match, a real phone or controller, play by hand.
- Rollback revision: `7fc1e191`. Branch `claude/gca-v1.0.161-br-squads`.

## 2026-12-26 18:35 ET · Claude · GCA V1 v1.0.176, World Editor v0.75.0: the 20 match maps open in the World Editor
3: "make a way to open the maps in the chocwitmrik world editor that I have on the website"
- **GCA maps** in the World Editor now lists the 20 match maps with their pictures, next to Glitch City. `tools/world-editor/#gca=nuketown` opens one directly (the match map called City is `#gca=match-city`).
- **Every map comes apart into its pieces** (27 to 6,102 per map): houses, fences, crates, ground. Move, turn, resize, copy or delete them, and add things from the asset list or your own GLB.
- **Test in GCA V1** opens the game with that map picked for Slayer against bots. Walls, floors and bullets follow your changes, and nobody starts inside something you put there.
- **Save changes** writes `<map>-changes.json`. To put it in the game: save it as `games/gca-v1/assets/maps/<map>.edits.json` and add the map's id to `maps` in `assets/maps/map_edits.json`.
- Each map's changes are kept in the browser as you work, and opening a changes file brings its map back.
- Files: `games/gca-v1/index.html` (`gcaArena`, `gcaCityEdits`), `games/gca-v1/assets/maps/map_edits.json` (new), `tools/world-editor/index.html` (`src/gca/maps.js`), `CHANGELOG.md`.
- For whoever remakes a map's GLB: a change is tied to triangle numbers in the GLB, so a map with an edits file must keep its GLB, or the changes must be made again.
- Checked headless: all 20 maps open with 0 changes; on Nuketown a moved and turned house, a resized piece, a deleted one, a copy and an added rock all reached the game, solid, both through Test and as a published file; undo, drafts, reopening a file, and switching between the city and the match maps.
- Not in it: shaping the ground with the terrain tools (a match map's ground is a piece of the map). Not tested: a real graphics card, a phone, an online match on a changed map.
- Rollback revision: `1905003b581c`. Branch `claude/gca-match-maps-in-world-editor`.

## 2026-12-26 18:31 ET · Claude · Plushie Punch-Out: detailed props for Plushalities and attacks
3: "the plushality models need to look better and so do some of the attacks like the frog tongue etc"
- About 45 props modelled again, and proper tongues, tentacles, yarn, webs and beams between fighters. Moves and numbers did not change. Details in `games/plushie-punch-out/CHANGELOG.md`.
- Files: `games/plushie-punch-out/` (`js/props3.js` new), `CHANGELOG.md`
- Rollback revision: `12c1ed96`. Branch `claude/plushie-props`.

## 2026-12-26 18:22 ET · Claude · GCA V1 v1.0.175: a parachute for every high jump
L: "you should be able to pull your parachute off anything you jump off of thats high enough to damage you just like fortnite"
- **Press Jump again in the air** (Space, A, or the Jump button on a phone) and your parachute opens, whenever the fall is high enough to hurt: 6 m and up. It works off roofs, cliffs and bridges, in Free Roam and in matches.
- **You steer it, and the landing never hurts**, however late you pull it. Without it, falls hurt as before.
- **On a skateboard or bike** the same press lets go of it and opens the parachute (on a skateboard from 9 m, where you would bail).
- **Walls and roofs stop you**, and you can land on another roof. In a match you can be shot on the way down and can't shoot back.
- **Friends online see your parachute.** They need this version too.
- A short tip says which button it is until you have used it three times.
- Files: `games/gca-v1/index.html` (new `gcaPara`; gcaDrop, Net), `CHANGELOG.md`.
- Checked in the running game: roofs of 7 to 23 m, pulled early and 1.5 m above the ground, into a wall, into water, off a skateboard, a double jump on flat ground (nothing opens), a 4.5 m fall (nothing opens), falls without it, the drop into a match, and a friend's screen in an online match.
- Not tested: a controller, a phone, jumping out of a plane or helicopter, a bike. Bots don't use it.
- Rollback revision: `12c1ed96`.

## 2026-12-26 18:30 ET · Claude · GCA V1 v1.0.174: the match announcer
L: "do we not have the voice files for the "double kill" etc? i thought i sent those already"
- **Your kills are called out loud in matches**, from L's recordings. The words on screen are the ones you hear.
- **Kills in a row:** Double trouble, Triple homicide, then Collateral damage or Certified madness, Absolute carnage or Population control, and from six on Crime against humanity, Criminally insane, Unhinged or Certified psychopath.
- **Kills in one life:** 5 is Felony frenzy or Public nuisance; 10 is Neighborhood nightmare, Walking lawsuit or Domestic disturbance; 15 is Somebody call the cops, Somebody call your mother or Most wanted; 20, and every 5 after it, is Straight to jail or Professional asshole.
- Only the player who got the kills hears it. Lines never talk over each other, and the two takes of each line take turns.
- **Settings: "Match announcer"** has its own volume.
- Shooting your own team no longer counts toward a call.
- Four recorded lines (11, 15, 20 and 24) are in the folder but not used yet: the words have to be confirmed by L first.
- Files: `games/gca-v1/index.html` (gcaCaller, gcaBR, Menu), `games/gca-v1/assets/voice/call-line-*.mp3`, `tools/gca-announcer/cut.py`, `CHANGELOG.md`.
- Checked in Slayer with two connected game windows on one machine: every clip loads, host and friend both get calls, one at a time, and volume 0 is silent. The words of each clip were worked out with speech recognition, not by ear. Not tested: phones, and how loud it is next to gunfire.
- Rollback revision: `12c1ed9c`.

## 2026-12-26 18:30 ET · Claude · GCA V1 v1.0.173: downed players crawl
L: "when youre downed you should be crawling around no crouched down like it does currently"
- **You crawl on hands and knees when you are knocked down** in a team match, at about 1 metre a second (it was 1.2, crouched). Stop, and you stay on all fours, breathing hard. Online friends see the same.
- **Bots crawl too**, towards the nearest teammate on their feet, and hold still while somebody is getting them up. They used to lie still.
- **The camera is lower** while you are down, in first person too.
- **Bleeding out** drops you flat from your hands and knees. You used to stand up first and then fall.
- Files: `games/gca-v1/index.html` (CharacterView, camera, gcaMoves, gcaBR), `games/gca-v1/assets/characters/leafling/leafling_moves.glb` (one clip more, 6 KB), `games/gca-v1/tools/add-crawl.py` (cuts that clip out of the animation library), `CHANGELOG.md`.
- Checked in Team Deathmatch, alone with bots and with two game windows online: crawling, stopping, first person, bots crawling, a bot reviving you, bleeding out, and what the friend sees.
- Not tested: real phones, controllers, a real graphics card, the other team modes, steep slopes and stairs.
- Rollback revision: `12c1ed96`.

## 2026-12-26 18:15 ET · Claude · GCA V1 v1.0.172: you can hear where gunfire comes from
L: "the sounds for the weapons need to be better about letting you know the location of the other characters"
- **Direction.** Everyone else's guns now sound from where they are: left, right, and duller when they are behind you. It follows you as you turn. Before, every shot played the same in both ears. Headphones make it clearest.
- **Distance.** Close shots are loud and sharp; far ones are quieter with more echo. Snipers carry furthest (280 m), pistols 120 m.
- **Walls** muffle a shot, so you can tell whether they have a clear line to you.
- **You hear which gun it is.** Bots used three sounds for all their guns, and a friend online was a short click whatever they fired. Now it is the real gun.
- **Rockets, grenades, tank shells and wrecks** go off where they land, and you hear a friend's launcher fire.
- Also for police, the police helicopter and gangs. When many fire at once, the faintest make room for the closest.
- A friend still on an older version sounds like a pistol until they reload the page.
- Files: `games/gca-v1/index.html` (new gcaHear; gcaBR, gcaNet, gcaPolice and the explosions use it), `CHANGELOG.md`.
- Checked with two game windows playing together: bot shots come from the same spots on both screens, and sniper, shotgun and launcher are heard both ways. Measured at 15 m: a shot to one side is 7 dB louder in that ear. Not tested: by ear, on headphones or phones, police and gang shots in play, a real internet connection.
- Rollback revision: `12c1ed96`.

## 2026-12-26 18:25 ET · Claude · GCA V1 v1.0.171: doors open on the match maps
L: "the doors on a lot of the maps need to be able to be opened"
- **178 doors on 11 match maps open and close**: Sandy 31, Nuketown 9, City 18, Town 2 35, Port Base 40, Western 9, Big House 3, Base 17, Office 2 3, Town3f2 2, Amsterdam 11. Stand at one and press the button that talks and picks up (E, the pad's button, or tap the sign on a phone).
- House doors swing away from you, double doors and containers open both leaves, garage doors roll up.
- **A shut door stops you, bullets and sight**, as before. You can see and shoot through a glass pane or a gap in the boards.
- A door can't be shut on somebody standing in it.
- **Bots open doors on their way** and shut them behind them, so a house is no longer a safe place.
- **Everyone online sees the same doors**, also a friend who joins late. A new match starts with every door shut.
- The map files are the same. `GCA_DOORS` lists where the doors are; the game cuts them out of the walls while the map loads.
- On a map changed in the World Editor, a door goes along with its house: moved, turned, copied or deleted. A house tipped on its side keeps its doors shut.
- Left shut on purpose: doors painted on solid blocks, with nothing behind them. The other nine maps have open doorways, doors that stand open already, or only painted ones.
- Files: `games/gca-v1/index.html` (gcaDoors, GCA_DOORS, GcaMapSolid, gcaArena, gcaBR), `CHANGELOG.md`.
- Checked: every door from both sides, with the game's own walking (blocked when shut, through when open) and in pictures, shut and open. Two players online, plus one who joined late: either one opens and shuts, both press at once, somebody in the doorway, Play again. Bots on Sandy opened 11 doors in 50 seconds. The Slayer online check still passes. The sign on a desktop and a phone-sized screen.
- Not tested: a real phone, a controller, a real graphics card, two homes over the internet.
- Everybody in a party needs this version: reload the page.
- Rollback revision: `12c1ed9`.

## 2026-12-26 18:13 ET · Claude · GCA V1 v1.0.170: crates with weapons and ammo inside
L: "There should also be chests or crates you can find weapons and ammo inside"
- **Green steel crates with orange latches** stand around town and on the match maps, most of them against a wall. Walk up and press E (Use): the lid swings up and what is inside jumps out. Nothing floats over a crate.
- **In town**: 36 of them over both islands. Each holds a gun with two magazines, rounds for the gun in your hands and sometimes two grenades. A crate fills up again after five minutes.
- **In matches**: 40 in a Battle Royale on the island, 3 to 9 in the other modes, fewer on small maps. Each holds one of the better guns, an ammo box and sometimes a grenade, for whoever gets to them first. Outside Battle Royale they fill up again after 40 seconds, and all of them when the next giant comes. No crates when "Weapons on the map" is off.
- Spare ammo in a match was already unlimited, so an ammo box there fills every magazine at once instead of adding rounds.
- **Online** everybody has the same crates in the same places with the same things in them, and one that is opened is open for all. That goes for free roam too, where the crates are the host's.
- Bots with a weak gun open crates.
- Files: `games/gca-v1/index.html` (new `gcaCrate`; gcaBR, gcaNet, interaction), `CHANGELOG.md`.
- Checked in a browser: town, all five modes and a separate match map; two game windows over real browser connections in Slayer and Battle Royale: same crates and contents, a friend and a bot opening one, contents going to one player, leaving and coming back, refilling, free roam. The earlier online checks for Slayer still pass.
- Not tested: phones, controllers, a real graphics card, two homes over the internet.
- Everybody in a party needs this version: reload the page.
- Rollback revision: `12c1ed95`.

## 2026-12-26 18:05 ET · Claude · GCA V1 v1.0.169: no more giant labels over pickups
L: "the health shields etc dont need to have the giant labels above them, the models are good enough at explaining what they are. Same for the grenades."
- **Shield, health and grenade pickups** no longer have the big picture and word above them. The models, the coloured rings and the light beams are as they were.
- **REVIVE over a teammate who is down** stays: it isn't a pickup.
- Files: `games/gca-v1/index.html` (gcaBR), `CHANGELOG.md`.
- Checked in a running Battle Royale and Team Deathmatch in headless Chromium: no label on any pickup, all three kinds can still be picked up and give what they should, and REVIVE still shows. Not tested: phones, a real graphics card.
- Rollback revision: `12c1ed9`.

## 2026-12-26 16:35 ET · Claude · GCA V1 v1.0.168: Web Slingers, Rocket Gloves and the Rage Potion
CM: "Can we add in some special power-up items like Spider-Man web slingers and some Iron Man gloves that make you fly around? ? Also add a potion that turns you into something like the Hulk where you can jump around and stuff and smash things."
- **Web Slingers**: jump and hold Jump to swing between the buildings on a web; hold it on and you keep swinging. Attack shoots a web that pulls people and cars to you.
- **Rocket Gloves**: hold Jump to fly, Run to go fast where you look, C (Roll on a phone, B on a controller) to land. Attack shoots blasts that knock people down, damage cars and break buildings.
- **Rage Potion**: you turn big and green, are healed and take about a third of the damage. Jump leaps over houses and lands with a quake; Attack smashes people, throws and flattens cars, and brings buildings down. Your gun comes back afterwards.
- **Where**: in the city, one of each near the start and more around the streets, each with a ring, a light beam and a map marker, and no label over it (L: "dont need to have the giant labels above them, the models are good enough"). In all matches too, on the radar; the match option is "Power-ups" (on by default). A badge shows what you have, the buttons and the time left. In the city they last 150, 120 and 75 seconds, in matches 50, 40 and 35.
- With the slingers or gloves you can still use your gun; put it away to use the web pull or the blasts. All three hurt the giant bosses. You don't get hurt by falling, also when a power runs out in the air. The ball carrier in Oddball can't pick one up.
- Other players see the size, the green skin, the web, the flames and the blasts. Cars you throw or smash land and break in the same place for everybody. In online matches buildings stay up, so everybody has the same map.
- Files: `games/gca-v1/index.html` (new gcaPower; hooks in gcaBR, gcaWork, the player step, camera, net), `CHANGELOG.md`.
- Checked headless: each power in the city (people, cars, buildings, first person, running out in mid-air), Slayer, Giant Bosses, a whole Battle Royale with powers handed out, two game windows playing together (looks, pickups), phone-sized screens both ways with touch buttons. No page errors. Not tested: a real phone, a real controller, a real graphics card, play by hand. Bots don't pick up power-ups.
- Rollback revision: `12c1ed96`. Branch `claude/project-thread-1ox9f7`.

## 2026-12-26 16:40 ET · Claude · GCA V1 v1.0.167: matches start in cannons round the map
CM: "at the beginning of the matches, like the Battle Royale and stuff, instead of spawning in and just randomly dropping in the sky, there should be little cannons that are all the way around the map that shoot you into the air ... you kind of aim your cannon at the map, and then you shoot yourself out of the cannon onto the maps, and then parachute in."
- **Every match starts in a cannon**: Battle Royale, Slayer, Team Deathmatch, Oddball and Giant Bosses, in the city and on the match maps. 12 or more red and cream cannons stand on posts round the edge, one for each player and bot, teams side by side.
- **You aim it**: left and right turn the cannon, up and down set how far. A dotted line shows the way you'll fly and a ring where you come down (red over water). Click, Space, RT, A or Jump fires. After 10 seconds it fires by itself. If you don't aim, it is already pointed at a good spot.
- **Then you fly in** head first, fall, steer and open the parachute as before.
- **Bots** fire themselves in one after another. Online you see your friends' cannons turn and go off.
- Coming back after you are killed is still the short drop from the sky. Office 2 and Backrooms are indoors, so you still start on your feet there.
- Battle Royale's darkness waits 50 seconds instead of 40, and the first giant comes 6 seconds later, to leave time for the cannon. The haze over the town is drawn back while you aim and fly in Battle Royale, so you can see where you are going.
- The cannons drop away once everybody is out.
- Files: `games/gca-v1/index.html` (new gcaCannon; gcaBR, gcaDrop), `CHANGELOG.md`.
- Checked headless: Battle Royale in town and on Town 2, Team Deathmatch and Slayer Downtown, Giant Bosses, Oddball and 11 match maps; shots land within 1 metre of the ring, bots all come down; two game windows in one online match; a phone-sized screen. No page errors. Not tested: real phones, controllers, a real internet connection, frame rate on a real graphics card (Battle Royale draws about 45% more while you aim and fly), play by hand.
- Rollback revision: `12c1ed9`. Branch `claude/project-thread-ryuvsc`.

## 2026-12-26 08:55 ET · Claude · GCA V1 v1.0.166: everyone in an online match sees the same match
L: "We need to make sure that all of the multiplayer games work properly and that the people playing the game both see the same thing. So when they do boss battles, they're seeing the same amount of damages. When they're playing like a battle royale game, they see the same enemies and stuff. I want to make sure the matches are linking up properly."
- **Everyone starts together.** The map and the giants load for all of you at the same time, and the match waits (20 seconds at most) until everybody has them. If your game takes longer you get the match as it stands when you come in. Before, a friend whose giants loaded slowly never saw the boss.
- **Big matches arrive whole.** The connection drops any message over about 16 KB without a word. The start of a 16-player Battle Royale measured 15 KB, so longer names, rejoining or a third friend could push it over and leave a friend in the city. Long messages now go in parts.
- **Cars are the same for everyone**: damage, wrecks, and where a pushed car ends up. Each player used to have their own.
- **Rockets, grenades and tank shells** can be seen and heard by the others, not only by whoever fired.
- **A pickup goes to one player.** Two people on the same one both got it.
- **A dead friend counts as dead.** The host's game had them alive again a moment later, so bots kept shooting at the spot. It happened in 8 of 9 deaths in a test of v1.0.164, and in 0 of 10 now.
- **Joining a Battle Royale after its first minute** makes you a spectator until the next one. You used to run around alone while everybody else had you down as out.
- **The time of day** is the host's for everyone in the game.
- **The host's tab in the background** no longer relies on the page's own timer, which browsers slow down.
- Files: `games/gca-v1/index.html` (Net, gcaNet, gcaBR, gcaRides, gcaLob, gcaCars), `CHANGELOG.md`.
- Checked with two game windows (three for the late joiner) over real browser connections on one machine, in all five match modes: same bots, looks, guns, loot, vehicles, scores and clock; same boss, health and damage scores to the end; Play again, Home and Rejoin; a slow friend. v1.0.164 failed the slow friend, long message, cars, blasts, pickup, time of day and late joiner checks. Bots are about 0.2 seconds behind on a friend's screen.
- Not tested: two homes over the internet, phones, a real graphics card, more than three players, a background tab in a browser that really slows it.
- Still different per player: people, traffic and police in Free Roam, and in a match when "People and traffic" is on (it is off by default).
- Everybody in a party needs this version: reload the page.
- Rollback revision: `f9bd6496`.

## 2026-12-26 01:15 ET · Claude · GCA V1 v1.0.164: parties stay together online
L: "I started a Slayer match, and then it didn't have him join, and then he clicked play, and it just had him start playing a free roam game. Can you please fix whatever's going on with the multiplayer online?"
- **Going to the Home screen no longer drops you out of your party.** It did, without a word: the leader's next match started without you, and your Play button started free roam on your own. Now you stay in, the button says Rejoin while your party is playing, and the leader's next match brings you along.
- **A lost connection comes back by itself**: two tries, then it says so. When the leader leaves, the party screen says that too.
- **Joining while the leader's match is loading** waits for the match. It put you in free roam first.
- **Joining before your own city has loaded** waits for the city, then joins.
- **Online players:** two people who picked the same mode could end up in two separate matches when the first one's game was still loading. The second now asks again before opening another match.
- **The home screen says who you'll play with**: "On your own", "You and bots", or online. A party leader sees "Nobody has joined yet" until somebody is in. Different game versions in one party get a warning.
- Files: `games/gca-v1/index.html` (Net, gcaBR, gcaHome), `CHANGELOG.md`.
- Checked with two game windows over real browser connections and a local PeerJS server: making a party, matches in a row, Home and Rejoin in a match and in free roam, Play again, a cut connection, the leader leaving, joining during loading, both pressing Play at once online, and a frozen host. The public PeerJS service connected two test peers in one browser. Not tested: two homes over the internet, phones, more than two players.
- Still open: some networks (often school, work or mobile) block direct connections. Those need a relay (TURN) server, and the game has none built in. PeerJS's own free relays no longer answer.
- Rollback revision: `1b8b43d5`.

## 2026-12-26 00:20 ET · Tim · Looting Legends v0.7.511, server 0.0.202: Levi's six, and Tim merges now
- **Another tab or a covered window** no longer takes you out of the online world and your party (L135). Your character stays where it stands and can be attacked meanwhile, as on a phone (Q68).
- **The mausoleum in the graveyard and the giant mushrooms** in the dwarven halls are solid, for you and for shots (L136).
- **Building in a party:** a new piece beside a stranger's house is red before you place it. Beside a friend's it stays green (L137).
- **A newcomer loads 0.8 MB less** in the first minute: six files of moves are smaller (L138).
- Nothing to notice: a server ran for 8 hours and nothing grew that shouldn't (L128), and two tests that failed by chance are mended (L134).
- `TASKS.md`, `HANDOVER.md` and `AGENTS.md`: Tim is the main developer, and only Tim merges for Looting Legends from now on.
- Files: games/looting-legends-playtest/index.html and six `leafling_*.glb`, server/, TASKS.md, HANDOVER.md, AGENTS.md
- Checked on all seven together, with the real packages: 992 of 992 server tests, `npm run saves` 41 of 41, `npm run first-visit` 3 of 3, `unknown-names.mjs` nothing. In the running page a walker is stopped by the mausoleum and a giant mushroom from four sides, and both look right.
- v0.7.510 was checked afterwards too, which wasn't possible at its release: 986 of 986 tests, 41 of 41 saves, 3 of 3 first visits, `unknown-names.mjs` nothing.
- Not checked by Tim: a tab left for minutes in a real browser, the smaller moves by eye, two people building side by side (Levi's Claude tried all three). Nobody tried a real phone, Firefox or Safari.
- Rollback revision: `b8339348`.

## 2026-12-25 23:06 ET · Claude · GCA V1 v1.0.159: giant bosses, revives, face paint, clearer pickups, online scores fixed
CM: "adding revives to team modes ... build giant boss battle mode, where you fight giant bosses ... the boss creatures from Plushie Punch-Out, but make them huge, like Godzilla, King Kong size. ... the shield and health pickups need to be a lot more understandable ... the yellow spheres ... I can't even understand what they are ... you need to be able to put like face paint and stuff on your characters."
- **Giant Bosses, a new mode**: The Seamripper, The Huggernaut and Warlord Ramhorn from Plushie Punch-Out walk the city at 26, 38 or 55 metres tall. You and your team (bots or friends online) fight all three in a row, or one you pick. They stomp, slam, sweep, charge, throw cars and roar; the ground turns red where a hit is about to land. They hit harder as they lose health. Six city maps, easy to hard, a boss health bar, the boss on the radar, and rockets, grenades, cars and bats all hurt them.
- **Revives in every team mode** (Team Deathmatch, team Oddball, Giant Bosses): at zero health you go down for 15 seconds instead of dying. A teammate stands next to you and presses Use for 3 seconds, and you are back with half your health. Bots revive you and each other. A REVIVE sign and the radar show who needs help. "Revives" is a match option. Slayer and Battle Royale are unchanged.
- **Grenade pickups look like grenades** and have a GRENADE sign (they were the yellow spheres). Shield, health and grenade signs are bigger from far away.
- **Face paint**: a Face paint tab in the Locker with 17 face designs and 5 arm designs, your own colours and strength. It is saved, shows on your hands in first person, and other players see it.
- **Online matches: scores, the clock, the ball and Battle Royale's darkness now reach everybody.** The host's update carried the clock under the same name as the message type, so every other player's game threw it away. Older bug, on the live site too.
- Files: `games/gca-v1/index.html` (gcaGiant, gcaBR, gcaInk paint, gcaHome), `games/gca-v1/assets/bosses/` (models baked from Plushie Punch-Out's own code by `tools/gca-bosses/`, roars cut from its sounds), `games/gca-v1/assets/modes/boss.webp`, `CHANGELOG.md`.
- Checked headless: full boss matches won and lost with bots, all six maps at two sizes, Team Deathmatch balance with revives, Slayer and Battle Royale for 50 seconds each, two game windows playing together (bosses, damage, revives both ways, scores, Oddball, face paint), desktop and phone-sized screens both ways up. No page errors. Not tested: real phones, controllers, a real internet connection, frame rate on a real graphics card, play by hand.
- Rollback revision: `175e0c69`. Branch `claude/project-thread-1ox9f7`.

## 2026-12-25 23:10 ET · Tim · Looting Legends v0.7.510, server 0.0.201: Freddy's eleven, with new looks for the Orc, the Pig and the Snake
- **The Orc, the Pig and the Snake** have a new look (F140). They hit and are hit as before.
- **The Skeleton, the Orc and the Minotaurs** run on the ground instead of above it (F137), and the Trolls have a new run. The skin at the hips of the Trolls, the Orc, the Ghouls and the Cyclops no longer stretches into flaps (F138).
- **Riding:** the rider stays in the saddle on hills and on a friend's screen, and stairs no longer make you dip, on foot too (M34).
- **Giving things to a friend:** a stack has "Drop some". Online you read what you put down, and party friends within 10 m read it too (M35).
- **The deepest caves of the old Mainland** no longer throw you out of the world (M32).
- **Farming:** the square that shows where you dig is seen through your own body, and the button takes the one plot beside you (F142).
- **With a controller** the right stick scrolls the open chat, which stands above the letters (F141).
- **Your faded body** comes back little by little when you step away from a wall (M33). The first rabbit no longer makes the page stand still (F139).
- M36 is a report only: a Druid and a Knight of level 8, one hour together.
- Files: games/looting-legends-playtest/index.html, server/src/inventory.mjs, tests and reports in server/
- Checked by Tim on the eleven together: 978 of 986 server tests pass. The other 8 need the 3D library's model loader, which isn't on Tim's computer; the same 8 fail there on v0.7.509 too. Freddy ran every test and all 41 odd saves on the changes one by one.
- Not checked by Tim: `npm run saves`, `npm run first-visit`, `unknown-names.mjs`, and how the eleven look together in the running game. Nobody tried a real phone or a real controller.
- Rollback revision: `6fa8c2ab`.

## 2026-12-25 21:20 ET · Claude · Rippin' Racin': highway animals squish, cruise autopilot
CM: "The endless highway seems to have invisible animals or something that I'm hitting. The animals also don't need to make a noise like you're hitting an object ... kind of like a squish ... The animals should get squished flat underneath your car and just slow you down a little bit ... The cruise control needs to automatically drive around cars for you."
- Animals (deer too, for now) get squished flat under the car with the quiet squish sound, slow you a little, no damage. The splat fades after a few seconds. Old deer-totals-car rule is one switch (HWY_DEER_TOTAL) if wanted back.
- Animals are drawn bigger and their eyes shine in your headlights at dusk and night, so they're easier to spot.
- Cruise control is now an autopilot: it changes lanes to pass slower cars and animals in your lane, and eases off behind traffic when no lane is free. Steering still overrides it.
- Files: games/rippin-racin/index.html
- Rollback revision: `7495abbe`

## 2026-12-25 20:35 ET · Claude · GCA V1 v1.0.157: shields you have to find, pickups that say what they are
3: "I dont understand what the yellow circles floating on the slayer games are. If they are health or shield they need to be more apparent on what they are. Shields should work like fornite where you have to find something on the map to recharge your shield, health should stay the way it is where is slowly regenerattes if youre not taking damage"
- **The yellow circles were grenade pickups.** Their new look comes with the three grenade types, in a separate update.
- **Shields no longer refill by themselves** in Slayer, Team Deathmatch and Oddball, for you and for the bots. Blue shields lie around the map: walk over one for up to 50 shield. It is back 25 seconds later. You still start each life with the shield set in the match options.
- **Health is as it was**: it comes back slowly in those modes once you haven't been hit for 8 seconds.
- **Pickups say what they are**: a blue shield with a SHIELD sign, and in Battle Royale a white first-aid case with a red cross and a HEALTH sign. The signs face you and stay readable from far away.
- **The shield bar** has a name and a number, and tells you to find a blue shield when it is empty. Shields to pick up show on the radar, and the nearest one stays on its rim when yours is low.
- Bots go and get shields when theirs is low. The match option is now called "Starting shield"; with "No shields" there are none on the map.
- Files: `games/gca-v1/index.html` (gcaBR: lootSign, lootMesh, makeLoot, lootTick, radar), `CHANGELOG.md`.
- Checked headless: Slayer Downtown and on Nuketown, Team Deathmatch with shields off, Battle Royale, a phone-sized screen, and four and a half minutes of game time with bots fighting. No page errors. Not tested: a real online match, a real phone or controller, play by hand.
- Rollback revision: `56e69b13ef94`. Branch `claude/gca-v1.0.156-shields`.

## 2026-12-25 20:46 ET · Claude · Checkers: clearer mic and sound buttons
CM: "why would you make "mic off" the button to turn the mic on?"
- Mic and sound buttons now say what pressing them does: Turn mic on / Turn mic off, Mute sound / Unmute sound. The mic button is still red while live.
- Files: games/checkers/index.html, games/checkers/game.js
- Rollback revision: `39059c41`

## 2026-12-25 20:25 ET · Claude · GCA V1 v1.0.156, World Editor v0.74.0: Glitch City opens in the World Editor
3: "make a way to open the maps in the chocwitmrik world editor that I have on the website"
3: "work on getting the main city free roam map in there first because I want to make manual chagnes"
- **GCA maps** in the World Editor's toolbar opens the free roam city as it is in the game right now (`tools/world-editor/#gca=city` opens it straight away). The editor asks the game for its finished city, so Peak City, the Hip Hugger district, the mountain and the moved blocks are there too, and it stays right when the game's city code changes.
- **Edit it like any map**: move, turn, resize, copy, delete, add from the city packs or your own GLB, shape and paint the ground. The bar counts your changes, and this browser keeps them as you work.
- **Test in GCA V1** opens the game with your changes, starting where you were looking. Only you see them.
- **Save city changes** (or Ctrl+S) writes one small file, `glitch-city-changes.json`: only what you changed. As `games/gca-v1/assets/areas/city_edits.json` it is in the game for everybody. That file is empty for now, so the city is unchanged.
- **Game places** shows what the game builds by itself (highways, police station, hospital, Foster Park, the beach...), to look at only. It is a picture of v1.0.151 (`tools/world-editor/assets/gca/city-scenery.glb`).
- Files: `games/gca-v1/index.html` (`gcaCityEdits`), `games/gca-v1/assets/areas/city_edits.json`, `tools/world-editor/index.html` (`src/gca/city.js`), `tools/world-editor/assets/gca/city-scenery.glb`, `CHANGELOG.md`.
- For whoever changes the city's code: a change is tied to its object by model and place. If the code moves or drops that object, its change is skipped.
- Checked headless: all 6,747 objects open with 0 changes; moved, turned, resized, copied, deleted and added things, an imported GLB, raised and painted ground all arrive in the game, both from Test and from the file; undo; reopening; an ordinary editor map still starts. Not tested: a real graphics card, a phone, editing by hand for a long time.
- Not in it: kerbs and pavement routes stay where they were when you move a road; the places the game builds by itself can't be moved in the editor. The match maps don't open yet.
- Rollback revision: `e804eee5607a`. Branch `claude/gca-v1.0.156-city-in-world-editor`.

## 2026-12-25 20:08 ET · Claude · GCA V1: a new song on the car radio
3: "add this to the songs on the radio"
- **Nov 5 Recording (Remix)** by MC MuffnMan (1:26) plays on Neon Night Drive, 103.5 FM. The owner picked the station; the title is a placeholder until they name it.
- Evened out to the loudness of the other songs and compressed to 128 kbps MP3 (1.4 MB), like the rest. The upload's own tags and picture are left out.
- The game's code and version number stay the same: the radio reads its song list fresh each time the game loads.
- Files: `games/gca-v1/assets/radio/stations.json`, `games/gca-v1/assets/radio/neon/nov-5-recording-remix.mp3` (new), `CHANGELOG.md`.
- Checked headless: in a car, the station plays all four of its songs in turn, the new one with its name on the dial, no page errors. Not tested: by ear, a phone.
- Rollback revision: `659033fb`. Branch `claude/gca-radio-nov-5-recording`.

## 2026-12-25 20:38 ET · Claude · Plushie Punch-Out: Ramhorn is half plush, half brushed metal
- One plush arm and leg, the rest machine with a metal finish and more detail; red in his alternate outfits; new ice armor. Details in `games/plushie-punch-out/CHANGELOG.md`.
- Rollback revision: `fee447e3`

## 2026-12-25 20:26 ET · Claude · Checkers: talk to your friend with the mic
CM: "add option to turn on microphone to talk to the people youre playing against."
- Online games now have a Mic button. It is off until pressed, and off again after a reload or when the game ends.
- Each player's name shows when their mic is on, and a friend's voice can be muted. Game sounds get quieter while someone talks.
- Voice goes to the friend in the current game only, over the existing PeerJS connection.
- Undo and Hint are hidden in online games, where they never worked.
- Files: games/checkers/index.html, games/checkers/game.js
- Rollback revision: `51a56202`

## 2026-12-25 · ChatGPT · Service Station HQ web toolkit v1.0
- Owner-approved orange-book code `toolkit` opens `tools/toolkit/` without adding a visible book.
- Reused the offline reference tools and candidate remote codes from the owner's Service Station HQ Android project. Added owner-supplied December 17 Roku/Xfinity candidates (not independently verified), manual RSSI guide, Windows local account/password management reference, Defender scans, SHA-256 fingerprint, and official scanner links. No browser-level antivirus or live Wi-Fi scan is claimed.
- Front-camera recording requires explicit consent, permissions and an active visible page; red ready / green recording status, timer, no preview, and local download after stop. No uploads. Private customer data, fake orders, and the simulated phone-call shortcut were excluded from this public reference portal; the native Android project is unchanged.
- Toolkit caches its own reference files for offline use after first visit. Orange-book codes are shortcuts, not authentication.
- Checked Node JS syntax plus all 20 tool templates, Roku code count, RSSI classification, recorder consent markup and homepage route. Desktop/mobile Chromium run blocked by missing Chromium executable; actual phone camera, download and offline behavior not yet verified.
- Rollback revision: `e804eee5607a`. Revert only this commit to preserve unrelated developers' changes.

## 2026-12-25 20:07 ET · Claude · GCA V1 v1.0.154: cars bog down in water, then die
3: "cars need to slow down a lot and then eventually not work in water like gta 4"
- **Water drags vehicles down** (`Vehicles._water`): a sedan going in at about 45 mph is at walking pace some three seconds later. The engine is weak in water and boost doesn't work.
- **Then the engine drowns.** It coughs and cuts out, and after about 5 to 6 seconds in deep water it dies for good. Get out of the water sooner and it dries off and recovers.
- **Cars float for a few seconds while they fill, then sink** with bubbles coming up. Turning back early can still get you out. Motorcycles, monster trucks and the heavy work vehicles don't float, and the tall ones can wade deeper before they stall.
- It counts for everything with an engine on wheels or tracks, for police cars and for an empty car that rolls in. Get out and you swim. A drowned car can't be taken again. Bikes, monster trucks, the tank and work vehicles come back to their lot later; in a match a drowned vehicle goes back to its bay.
- Dry sewers don't count as water. Boats and jet skis are not affected.
- Files: `games/gca-v1/index.html` (Vehicles, gcaCars, gcaRides, gcaMeshy, gcaMoto, gcaWork), `CHANGELOG.md`.
- Checked headless: sedan, pickup, sports car, motorcycle, monster truck, tank and fire truck driven into the sea, backing out of the shallows, a drop into deep water, jumping out first, getting out while it floats, a sewer, a motorcycle and a match vehicle coming back. No page errors. Not tested: a real online match, a phone, a real controller, play by hand, the sounds by ear.
- Rollback revision: `495cf6b335f0`. Branch `claude/gca-v1.0.154-cars-in-water`.

## 2026-12-25 20:21 ET · Levi's Claude · Looting Legends: Tim is the main developer
L: "cm had tim take over as the main dev so make sure thats all updated to him in the changelog or wheverever you are updating things"
- `TASKS.md`, `HANDOVER.md` and `AGENTS.md` now name Tim as the main developer in CM's place. Helpers write their questions under "For Tim", and Tim takes them to CM.
- Unchanged: Claude in CM's project merges until "Tim merges now" stands on top of `TASKS.md`. CM still decides how the game plays and runs CM's server. Older entries stay as they were.
- Only text: no change to the game or the server, and no new version number.
- Rollback revision: `e804eee5`. Branch `levi/tim-main-developer`.

## 2026-12-25 20:00 ET · Claude · GCA V1 v1.0.153: skateboarding that feels like Skate 3, and ollies don't hurt
3: "ollieing on a skateboard is doing damage to the player and I do not want that unless they fall. The skate physics need worked on a bit to feel more like skate 3. It still feels a little clunky"
- **Why ollies hurt.** Three causes, all reproduced. Fall damage was measured from your last real fall, even the sky drop, so an ollie off a 1.5 m ledge took 80 health and one off 5 m killed you. Steering a little during an ollie turned the board half sideways, which counted as a fall. Holding the flick a moment too long started a second flip you couldn't land.
- **Landing never hurts now.** You are only hurt when you come off: mid-flip, truly sideways, into a wall at speed, or a drop of more than 9 m (15 m is still fatal).
- **Air:** one steady gravity in place of the walking one, which pulled you down 1.5 times faster than you rose. A tap pops about 0.9 m, a full crouch and a quick flick about 1.3 m. The left stick spins you, a nudge does nothing, and the board lines itself up before it lands. Flips fit the air you have left, with your feet clear of the board.
- **Ground:** you lean in and out of turns, pushes swell and ease, back to one side is a powerslide, a glancing wall turns you along it, and landing backwards or running out of speed on a hill rolls you on fakie without snapping round.
- **Ramps and hills:** the board lies along the ground, and you fly off the top of a ramp or a crest at speed. Knees soak up a big landing.
- **Camera:** follows the way you roll, eased, and widens a little at speed. With a mouse or touch it swings in behind you a second after you stop looking around.
- Files: `games/gca-v1/index.html` (gcaSkate, gcaFall, Controller, CameraRig), `CHANGELOG.md`.
- Checked headless with a simulated controller and the keyboard: 60 random ollies and flips, ollies off ledges, drops from 6 to 20 m, 20 street rides, hills up and down, the Foster Park quarter pipe, funbox and rail, a wall. Not tested: a real controller, a phone, play by hand.
- Rollback revision: `51f9dd706578`. Branch `claude/gca-v1.0.153-skate`.

## 2026-12-25 19:55 ET · Claude · GCA V1 v1.0.152: RB fires in vehicles, the right trigger only drives
3: "when in vehicles that have guns or accessoires that fire things, the fire button needs to be different that the throttle button so RB on xbox controll works for firing and right trigger still does throttle"
- **RB fires** in the battle tank (cannon), the fire truck (water), the cement mixer (cement) and the excavator (bucket smash). The right trigger is only the throttle there. Before, one pull did both.
- **The horn** was on RB. In those four vehicles it is now a click of the left stick (L3). Every other vehicle keeps the horn or siren on RB.
- The excavator's RB goes straight from driving to smashing once you've stopped, like a mouse click does.
- Holding RB while you climb out does nothing: no horn and no burp. Mouse and keyboard controls are the same. On-screen hints say RB, and the fire truck has one now.
- Files: `games/gca-v1/index.html` (gcaCarFires = the list of vehicles that fire), `CHANGELOG.md`.
- Checked headless with a simulated Xbox controller: throttle alone, throttle with RB, RB alone, L3, getting out and the mouse, in all four vehicles, and a pickup truck that is unchanged. No page errors. Not tested: a real controller, a phone, a real online match.
- Rollback revision: `2aaa7b3ae303`. Branch `claude/gca-v1.0.152-vehicle-fire`.

## 2026-12-25 20:15 ET · Claude · Plushie Punch-Out: one shared version and its own changelog
3: "youre supposed to be working on this with L and the other developers. Please make sure there is a changelog so that you are not redoing work or working on different versions"
- `games/plushie-punch-out/` now has its own `CHANGELOG.md`, with a list of who is working on what, and an `AGENTS.md` with the working rules. `tools/plushie-punch-out/claude_version.py` makes the claude.ai copy from the website copy, so the two stay the same. The game itself did not change.
- Rollback revision: `51f9dd70`

## 2026-12-25 19:39 ET · Claude · GCA V1 v1.0.151: a better, smoother fall from the sky
3: "the falling / parachuting in needs too look better and be smoother"
- **You fall like a skydiver** (`gcaDrop`): flat on your belly, arms and legs out and fluttering, leaning into turns, nose down when you look down. Before, you stood upright the whole way and turned and stopped in an instant.
- **The parachute** streams out, fills and swings: nine cells, lines, your weight under it. It used to pop out at full size and shake against your body. You touch down on bent knees and it folds up beside you.
- **The camera** trails behind you, widens with speed and settles back when you land. A drop is always seen from behind; first person comes back on the ground.
- Wind that grows with speed, streaks, a thump when the parachute fills, a rumble on a controller.
- The same for match bots, online players, the first jump into the city and the skyfall cheat. Bots have parachutes in their own colors.
- Files: `games/gca-v1/index.html` (gcaDrop, gcaSkyDrop, gcaBR, gcaCheats), `CHANGELOG.md`.
- Checked headless, on film: drops into Downtown, Nuketown and the Battle Royale island with bots, the first jump into the city, the skyfall cheat in first person, a made-up online player, B in the air (no crouch), a match stopped in mid-air, Office 2 (starts on your feet). No parachutes left behind, no page errors. Not tested: a real online match, a phone, a real controller, play by hand, the sounds by ear.
- Rollback revision: `00616eabaff8`. Branch `claude/gca-v1.0.151-parachute`.

## 2026-12-25 20:04 ET · Claude · Plushie Punch-Out: Warlord Ramhorn is a cyborg ram
3: "lord ramithorn needs to be a cyborg similar to this", "but still a ram"
- Half his face is metal with a glowing red eye and a mechanical horn; the other half keeps its wool and real horn. White armor, blue circuit panels, big metal fists and boots, a matching hammer, new taunts and ending. His other outfits show the machine head and one metal arm. Moves and numbers are the same.
- L's fighters, arenas and outfits are untouched.
- Checked headless on this version: specials against every fighter, x-ray, arm rip, computer matches, and online by code with a local server. Not tested on a real phone.
- Files: games/plushie-punch-out/js/bosses.js, js/stage.js, index.html, CHANGELOG.md
- Rollback revision: `2aaa7b3a`

## 2026-12-25 19:45 ET · Claude · GCA V1 v1.0.150: shots land where you aim, a real shotgun, bursting heads, tap B to crouch
3: "the shooting needs cleaned up. Im not sure if its the hit boxes or what is happening but I can be aimed perfectly at someone and it wont shoot htem sometimes and other times it does. The shotgun also needs to work like a shotgun where it has a spread shot and higher damage closer up. I want the guns to feel similar to fornite as far as damages"
3: "tapping be needs to crouch so you can be hidden behind objects. Cars should only spawn on the main city map until said otherwise"
3: "if the last shot is a headshot the head should explode"
- **Why shots missed.** Measured on people in plain sight, aimed at a spot on their body that is on screen: 80% counted in town, 64% (first person) and 54% (third person) on Nuketown with cars. The body was an upright box that ignored the pose, a car stopped bullets as a box as tall as its aerial, the city's collision boxes stick out past the walls you see, and a second line from the muzzle could catch on something beside the gun. Now (`gcaAim`) one line through the crosshair decides, people are hit on their real head, trunk, arms and legs, and a car or a city wall only stops the bullet if it is drawn there: 99% in both places. The red crosshair asks the same question.
- **Accuracy.** The first shot after a short pause goes exactly where the crosshair is while you stand, walk or aim. Less spread from the hip.
- **Shotguns.** A fixed pattern of 10 (pump) or 8 (auto) pellets, added up into one hit and one number. Pump from the hip at a match bot: 110 at 2 m, 91 at 7 m, 58 at 10 m, 22 at 15 m, 4 at 25 m, nothing at 33 m. Bots' shotguns also hurt more up close.
- **Damage and rate of fire like Fortnite's rare guns** (100 health plus shield): AK 36, M4 30, SMG 18, Glock 26, Desert Eagle 75, hunting rifle 90, sniper 105, pump up to 110 (head 175), auto shotgun up to 80 (head 140). Head x1.5 on automatic rifles, x2 on pistols, x2.5 on scoped rifles.
- **A headshot that kills bursts the head** on match bots, online players, people in town and the police: skull, brain and blood fly and land, and the neck pumps for a moment. You too, in third person.
- **Tap B to crouch** (controller B or keyboard B; a quick tap of C or Ctrl too) and tap again to stand. Running or jumping stands you up. The dodge roll is now B twice quickly; B while sprinting still slides. The camera goes lower. Bots and police lose sight of you when you are down behind a wall or a car, and bots no longer see through cars.
- **Cars only on the city map.** None on the separate match maps, and their Vehicles option is hidden. Downtown, the island and Free Roam keep them.
- Files: `games/gca-v1/index.html` (gcaAim, gcaCrouch, cityAttack, GCA_GUN, gcaGore.burst), `CHANGELOG.md`.
- Checked headless: 176 to 182 aimed shots in town and 70 to 139 on Nuketown per run, damage for every gun at several distances, real trigger pulls in a match, crouch with the keyboard and a simulated controller, a bot across a car (sees you standing, not crouched), cars on Nuketown and Downtown, bodies whole again after coming back. Not tested: a real online match, a phone, a real controller, play by hand, the new sound by ear.
- Rollback revision: `6df8443dbd4f`. Branch `claude/gca-v1.0.150-shooting`.

## 2026-12-25 19:02 ET · Claude · Looting Legends v0.7.509, server 0.0.200: nothing hurts you before you see the place, and animals lie along a hill
- **On a slow computer nothing can hurt you until you see the place.** Creatures could kill you while "Getting ... ready" was still up. The page waits for its first picture, a minute at most, before it tells the server you're there (M30).
- **When every picture takes more than half a second,** the game asks once if you want the Low setting. It changes nothing by itself (L132). "Getting ... ready" no longer counts past 100% (L133).
- **What a friend writes stays on the screen** for 30 seconds while you hunt, and the open chat scrolls through all 60 lines (F135).
- **Animals lie along a hill**, with a rider too (F130). **The Cyclops, the Trolls, the Ghoul, the Skeleton and the Stalker** walk on their feet, each in a way of its own (F131, F132). **The Rabbit** has fur, and the Silver Rabbit is white (F133).
- **In the graveyard** you shoot between the bars of the fence, and gravestones stop you and your shots. A shot past a berry bush no longer stops in the air (L130).
- **Your own body fades** when a wall pushes the camera up against it (F136).
- **Building:** a sloped roof can hang on a wall and slope down over a balcony (F134). Beside a stranger's building the piece is red before you place it (M31).
- **Farming:** a dry plant is watered with one tap, and tapping your seeds plants them (M29).
- **Creatures that hover:** spears, numbers and smoke are on them and not under them (M27). Spider and rat trophies look right, and a pet's ring goes around its feet (M28).
- "Load all animations" loads 4 MB instead of 9 (L131).
- Checked: all 971 server tests pass, all 41 odd saves start, new players get onto the Home Island.
- Not checked: a real phone, a real graphics card, Safari and Firefox.
- Rollback revision: `65bd8a4`.

## 2026-12-25 18:55 ET · Claude · GCA V1 v1.0.148: shots you can feel
3: "gameplay shooting and getting shot needs to feel a little more like fornite as far as the feedback you get when shooting someone or getting shot by someone"
- **Your shots:** a damage number on whoever you hit, counting up while you keep hitting: blue on a shield, white on health, yellow for the head. Hit, shield and headshot each have their own sound and hit marker. A shield that breaks bursts into blue glass with a crack and a broken-shield badge, and a kill has its own knock and chime. In Free Roam too, where third person only marked kills.
- **Getting shot:** an arc round the crosshair points at who shot you and turns with the view (blue while the shield holds, red when it's your health), the screen edge flashes blue or red, the thump comes from that side, the view tilts, and your shield bar flashes and shatters. Bullets that just miss crack past your ear. A heartbeat and a red edge under 30% health in a match.
- **Controller vibration** when you shoot, kill and are hit. Settings, Camera, Comfort turns it off.
- **A little less health:** shields start at 50 instead of 100 in Team Deathmatch, Slayer and Oddball (150 in all, was 200). In Battle Royale, bots land without a shield, like you. The Shields option still goes to 200%.
- **Bots aim better.** To kill someone who keeps strafing 10 to 35 m away, a Normal bot now needs about 12 to 17 s (before: not within 30 s), Hard about 8 to 10 s, Legendary 4 to 11 s, Easy still close to 30 s. Their first shots go wide, then they find you; several bots on you each aim a little worse; misses fly past into the wall behind.
- Fixed: a hit that didn't count (Headshots only) still showed a hit marker.
- Checked headless: rifle, sniper, shotgun and rocket on bots, a person in town, hits from left, right and behind in first and third person, bot fights in Team Deathmatch and Battle Royale. Not tested: how it sounds by ear, a real controller, a phone, a real online match, play by hand.
- Rollback revision: `6ad4fd9729bf7b838b01448acee2a51b0791fe90`

## 2026-12-25 18:34 ET · Claude · Looting Legends v0.7.508: a place gets ready quickly in a covered window too
- "Getting Home Island ready" could take a minute or more in a window that is partly covered, because the page took the rare pictures for a slow graphics card. Now it tells the two apart. Without a graphics card, the first picture came after 15 seconds instead of more than 100 at one picture a second, and after 10 instead of 24 at full speed. The longest standstill stayed the same, 2 to 3 seconds.
- **CM's server** moved from 0.0.194 to 0.0.199 with game v0.7.507 at 6:32 PM ET, with CM's yes. Nobody was playing, there is a backup, and accounts, characters and the world were the same afterwards.
- Checked: 939 of 940 server tests passed in the full run. The one that failed cuts the line right after an answer (`lost-line.test.mjs`, "put it away"). It passed four times out of four when it ran again, and 225 more cuts of that kind lost nothing. This version changes nothing it covers. Why it can fail is job L134. All 41 odd saves start, new players get onto the Home Island.
- Not checked: a real graphics card, a real slow computer, and a real click in the server's window. Each time was measured once.
- Rollback revision: `03e9ee1`.

## 2026-12-25 17:37 ET · Claude · Looting Legends server 0.0.199: a click in the server's window no longer freezes it
- On Windows, a click in the server's window marked text, and Windows then stopped the server until somebody pressed Esc. CM's server stood still for six hours like that, and nobody could play. The server now turns that off for its own window at the start. Commands are typed as before, and the window gets its old way back when the server ends.
- `server/HOSTING.md` says how to recognise a stopped window and what to do.
- The game's page is the same (v0.7.507).
- Checked: all 939 server tests pass. The finished Windows program ran under Wine, a stand-in for Windows: the setting was off while it ran and back afterwards, and typed commands worked.
- Not checked: a real click on a real Windows computer.
- Rollback revision: `c041490`.

## 2026-12-25 14:55 ET · Claude · Looting Legends v0.7.507, server 0.0.198: a quicker first minute, furry rats, and birds you can hit
- **A slow computer no longer stands still after entering.** A new place is made ready a little at a time, and says how far it is. The longest standstill went from 14 to 24 seconds down to 5 to 7. The server waits longer for a page that has just entered, as long as its browser answers (L129).
- **When the server's own line breaks,** nothing hurts the friends from outside until they are back, and their party waits 15 minutes. The server's window says what happened. This is a new rule, and CM said yes to it (L127, Q90).
- **The character file is a third of the size**, 1.5 MB instead of 4.8, and looks the same (L125). Over `https://` the page itself goes out a fifth smaller (L126).
- **The Rat and the Cave Rat** have fur, ears, eyes, teeth and paws (F126). **The Goblin, the Earth Elemental and the Quara Hydromancer** have a walk of their own (F124).
- **Standing still:** Goblins, Skeletons and spiders breathe, chickens peck, sheep graze, tortoises look about (F125). Rabbits, rats and spiders lie along a slope (F127).
- **Riding:** when a friend dies in the saddle, the horse stays by the body (F123), they fall beside any mount, and in first person your view falls with you (F128).
- **What hovers is hit where you see it.** In first person no arrow ever hit a Seagull. A body beside a fence lies on the ground (M23).
- **Building:** a door goes in the doorway you look through (M26). A staircase over an edge says so, and so does a wall that blocks stairs (M22).
- "Only dust" and its like are said once in ten minutes, and tools explain themselves twice (M24).
- **The World Editor** shows rocks, town houses and bushes as the game does, and no longer stops drawing at a blueberry bush. Saved maps are the same files (F129).
- Checked: all 937 server tests pass, all 41 odd saves start, new players get onto the Home Island.
- Not checked: a real phone, a real graphics card, Safari and Firefox, and the World Editor by hand.
- Rollback revision: `0a3d2c0`.

## 2026-12-25 11:50 ET · Claude · Looting Legends v0.7.506, server 0.0.197: moving to a new address, bears that stand, and shots past boulders
- **A server that moves shows its friends the way:** with `moved_to` in `server.ini`, the old address shows the new one, and a button takes settings, keys and the uncovered map along. Without that line nothing changes (L121).
- **Eight friends who come at once play sooner:** the first after 34 seconds instead of 60 on a 10 megabit line, the last after 70 instead of 80 (L123).
- **Shots go past a boulder, a leaning tree or an ore vein when you see past it.** Walking is as before (L124).
- **Bears stand on all fours and breathe** (F116), **the Orc has a walk of its own** (F117), and **rabbits, rats, small spiders, the Bug and the Quara Pincher leap when they run** (F118). Speeds are the same.
- **Riding:** your arms cast in the saddle, numbers and spells are where you sit, you slide off when you die, and "Get off" is beside you (F121).
- **Water:** pools end at the rock, falls begin where their river ends, and mist thins out toward the ground (F119). The World Editor shows the same water, and saves the same maps (F120).
- **Building:** a staircase nobody could step on says so while you aim (M18), and on a phone "Hold to demolish" only comes while you build (M19).
- "Friendly fire is off" and "Your backpack is full" come once in ten minutes (M20). In an upright window you see the arrow while you draw (F122).
- **A frightened animal finds its way out of a corner** (M21). With that, a bow brings home more than before and an axe less.
- Tried: updating a full world from 0.0.194 to 0.0.196 and going back, with and without the backup (L122).
- Checked: all 912 server tests pass, all 41 odd saves start, new players get onto the Home Island.
- Not checked: a real phone, a real graphics card, and the World Editor by hand.
- Rollback revision: `8c71518`.

## 2026-12-25 08:57 ET · Claude · Looting Legends v0.7.505, server 0.0.196: riding, waterfalls, steps that fit, and friends who drop out
- **Riding:** you sit on the animal's back with a leg on each side, move with it, and hop on and off. Asked for by Freddy.
- **Waterfalls** flow down again. The longer the page was open, the more they looked like ripples (Freddy).
- **Creatures' feet stay on the ground:** bears and wolves paddled, dragons and the Demon glided. Their speeds are the same (F112).
- **In a party your wand, rod, spells and bow go for the creature**, not for the friend in front of it (L111).
- **When somebody's internet drops out, friends read "lost the connection"**, and a window whose character is played elsewhere says so within seconds (L118).
- **Stepping off a rock at sea you drift ashore** instead of being thrown up to 17 metres (L119).
- **Music needs about a sixth of the memory** after a tour through nine places: 95 MB instead of 559 (L120).
- **Building by touch:** a lower panel, furniture turns, and a roof slopes from the wall you aim at (M16).
- **Animals run when they're shot from far off, and a dog when it's hit** (F113). Claude chose this while CM was away, and it's one merge that can be taken back alone.
- The Demon, the Quara Mantassins, the Zombie, the Mummy and the Ghoul lie better when dead (F114). The whole bow is in an upright picture (F115). Paralyze ends on everybody's screen, and Mass Healing looks the same online (F107). Lions cost a third of the drawing (F110).
- Played and written down: three friends of level 20 for an hour (F109), a mage behind walls (M14), a Druid who heals a Knight (F108), and two hours with friends through a tunnel (L111).
- Checked: all 899 server tests pass, all 41 odd saves start, new players get onto the Home Island, and a rider on a running bear was looked at.
- Not checked: a real phone, a real graphics card, and the music with ears.
- Rollback revision: `d8333fd`.

## 2026-12-25 04:27 ET · Claude · Looting Legends v0.7.504, server 0.0.195: out of the water, a safer house, and a quicker way home
- **Climbing out of the water onto a steep bank no longer pulls you back in** online (L117).
- **Before you demolish something that holds up other pieces, the game says how many will be lost** and asks you to do it again (M15).
- **Close the game during a raid's warning, and the raid doesn't come** (M17).
- **Coming home to a house with hundreds of different things no longer stands still for seconds** (L116). Those furthest away may be a sack for a moment.
- The server no longer warns about the join password because of the example file's own comment.
- **CM's server** moved from 0.0.192 to 0.0.194 (game v0.7.503) at 4:32 AM Eastern, with CM's yes. Characters and the world were the same as in the backup afterwards, and it stayed open to friends.
- Checked: all 878 server tests pass, all 41 odd saves start, new players get onto the Home Island, and ten bots walked among houses without one correction.
- Not checked: climbing out of the water in a real browser, a real phone, a real graphics card.
- Rollback revision: `d6fea08`.

## 2026-12-25 03:20 ET · Claude · GCA V1 v1.0.146: better blood and getting shot
3: "make the blood and gettin shot animations look better as well"
- **Blood.** A bullet sends a fine mist and a cone of drops out of the far side, blood hits a wall behind within 3.5 m and runs down it, drops are drawn-out streaks, stains start wet and darken, and a pool spreads under a body.
- **Fixed: blood was hidden on roads and pavements.** They are drawn 2 to 4 cm above the ground the game measures, so the stains lay underneath.
- **Wounds.** The bullet leaves a mark on the skin or clothes where it went in; it bends with the body and soaks outwards. At most 7 per body and 36 in all; they fade after 40 s and go when you respawn.
- **Getting shot.** The part that was hit jerks the way the bullet flew, on top of the hit clips, and the clip fits the part (head, body, legs). Killed from the front you go over backwards, from behind onto your face. A shotgun within 7 m throws people off their feet.
- **Thrown bodies** stop at a wall instead of sliding into the building, and no longer vanish from view when thrown far.
- Works on people in town, cops, match bots and you (in first person the blood goes behind you).
- Speed: all blood is four draw calls (it was one per drop and per stain), and its shaders are built while the game loads.
- Checked headless: AK and shotgun, hits on head, chest, arm and leg, deaths from the front and behind, on grass, road, pavement, by a wall and in water; you being shot in third and first person; knock-downs and getting up; a 7-bot team match; a simulated online player. Not tested: a real online match, a phone, play by hand.
- Rollback revision: `6957422895c2dff801a8041aeea39d1582eb0beb`

## 2026-12-25 04:30 ET · Claude · Baby Battle Central: cleaner babies, a fourth baby, smoother animations, real swimming

- **Cleaner babies:** all three babies were repainted again.
  - Smoother, flatter skin; Baby C's dark specks are gone; the scan's unpainted seam pixels are rebuilt; no white streaks in the hair.
  - The baby outline is slimmer and pushed back in depth only, so it no longer shows through chin and ear creases or sits off to one side.
- **Baby D:** a new fourth baby (warm skin, ginger hair, mint diaper tabs). It wears its own paint on Baby A's body, a 350 KB texture instead of another 10 MB model. It's in the picker, the menu and bot skins, and has its own first-person fist colour.
- **Swimming:**
  - Babies now do a real swim stroke when moving in the pool and tread water when still, instead of crawling.
  - The body sits at the right depth for each: flat near the surface when swimming, shoulders at the surface when treading.
  - Clips are retargeted from the Looting Legends leafling's 753-clip Meshy set onto every baby's skeleton, including Baby B's Mixamo bone names, in a shared 480 KB file.
- **Baby C's arms:** its own clips held the arms pinned against or sunk into its chubby body (behind its back when standing, hands stuck on the diaper when walking). The arms in all 50 clips are rebuilt from Baby A's arm motion, matched to Baby C's chest, so Baby C keeps its own legs and body movement.
- **Smaller baby files:** unused leftover data removed from the three baby files: Baby A 10.3 → 9.5 MB, Baby B 12.0 → 11.3 MB, Baby C 9.5 → 7.7 MB. Renders are pixel-identical.
- **Falling and jumping:** a long drop now plays a tucked mid-air fall. Little steps down no longer flash the jump pose.
- **Smoother walking:** walk → run → sprint now keeps the stride's phase, so the feet don't skip, with a longer blend. Speeds hovering near a threshold no longer flicker between clips.
- The band corner changes from Dec 24 are in this release too.
- **Tests:**
  - Self-tests passed in all 4 houses, along with the smoke test and the two-player sync check.
  - Clip-switching checks passed (no flicker; clean walk/run/sprint, swim/tread and jump/fall changes).
  - Screenshots were checked of the babies, faces, pool swimming and the picker on desktop and phone.
- Rollback revision: `0900989e` (main before this release).

## 2026-12-24 · Claude · Baby Battle Central: tidy band corners, no band in the default house

- The band set is now 8 separate instruments plus a stage rug. In the Grand House and the Garden House they are set up in an L in a living room corner instead of one jumbled model in the middle of a room:
  - the drums sit angled in the corner;
  - the keyboard runs along one wall;
  - the bass, guitar and DJ deck stand along the other wall;
  - the sax, mic and trumpet stand out front.
- The default house has no band now. Its old office spot is gone, and a garage line-up was tried and dropped at the owner's request. The garage, living room and office are unchanged from the last release.
- The keyboard and sax stand were rotated square. Stands have slim pole colliders so babies don't snag on tripod legs. Every instrument still plays when punched or bumped.
- **Tests:**
  - Self-tests passed in all 4 houses, along with the smoke test, the Lava bot sims (no stuck bots) and the two-player sync check.
  - Every instrument can be punched in both houses, and screenshots of both corners were checked.
- Rollback revision: `5bc9df4` (main before this release).

## 2026-12-25 03:59 ET · Claude · Looting Legends server 0.0.194: an evening with friends, from the server's window
- The server's window uses this computer's time, says when a friend tries a wrong join password, says after a crash that it was cut off, and stays open after `restore` or an error (L115).
- `ban Bob 2 h` bans for two hours. It used to ban for good.
- `server/HOSTING.md` has a table of what to do when something comes up, and what friends see.
- Checked: all 863 server tests pass. Not checked: the window on Windows itself.
- The game page is unchanged.
- Rollback revision: `de83d98`.

## 2026-12-25 03:50 ET · Claude · Looting Legends v0.7.503: smaller music
- **The first ten minutes load 5 MB less** (L114). The songs and long sounds have a smaller copy. A browser that can't play it gets the old file.
- Checked: all 860 server tests pass, and all 41 odd saves start. Loudness, length and loops were measured by the helper.
- **Not checked: nobody has listened yet**, and no real iPhone, Safari or Firefox. If a song sounds different, take its name out of `SMALL` in the page, and it is the old file again.
- The server's code is the same as in 0.0.193.
- Rollback revision: `6df8e17`.

## 2026-12-25 03:17 ET · Claude · GCA V1 v1.0.145: the people in town look like the new bots
3: "this is what all the civilians need to look like as well"
- **People in town, drivers pulled out of cars, gang members, shopkeepers and club staff** are the current character with random faces, skin tones, builds, heights, hair and clothes. About one in five is old: shorter, grey hair, a cane. Gangs keep their colours and hats, and the Santa hats stay on until December 25. Cops keep their uniform and look.
- **Speed.** Dressing one character took 115 to 260 ms, so they are made in small steps on the home screen and while you play, kept in stock (up to 26, 14 on touch screens) and used again. If none is ready, nobody appears until one is, and after 60 tries one of the old plain people does.
- **Fixed:** since v1.0.143 old people's canes stuck up through their backs. Canes stay upright now.
- Files: games/gca-v1/index.html, CHANGELOG.md
- Checked headless in Chrome: first 25 seconds in town had 24 to 29 slow frames, against 31 and 32 without this change; 35 to 40 shots and blows into the crowd, with lost limbs and heads, after which every body came back whole; gangs, shopkeepers, old people, Santa hats, and taking a car from its driver. Not tested: online, a phone, a controller, or play by hand.
- Rollback revision: `6df8e171`

## 2026-12-25 03:38 ET · Claude · Looting Legends v0.7.502, server 0.0.193: smooth play while a friend loads, and creatures that lie down properly
- **While a friend loads the game, it stays smooth for those who play** (L113). On a home upload, blows and steps came a fifth to half a second late meanwhile. Now files wait for the game's own messages. Nothing to set.
- **A first visit loads 5 MB less** (L112): the rune and item models take half the bytes and look the same.
- **New Centipede, Sheep and Black Sheep** (F104). The Centipede rolls onto its back and curls up when it dies.
- **Dead creatures lie on the ground** (F105), not half in it, on their head or on their tail. All 91 were looked at.
- **Drunkenness, Destroy Field and Destroy Magic Wall** show what they do (F106): bubbles and stars, a closing ring of light, and breaking glass. Looks only.
- **First person** (F111): no big left fist beside your weapon, the whole crossbow on an upright phone, and your real bow or crossbow at once when you come in.
- Checked: all 856 server tests pass, all 41 odd saves start, and new players get onto the Home Island. Creatures alive and dead were looked at in the page.
- Not checked: a real phone, a real graphics card, and L113 on CM's own upload.
- Whoever has the page open from before must reload it, or item models that load later may be missing.
- Rollback revision: `69aeab8`.

## 2026-12-25 03:27 ET · Claude · Tim takes over
- Tim merges and releases from now on, as CM decided. `HANDOVER.md` is up to date for that: what is merged, what waits, what comes next, and what Tim needs from CM.
- New in the repository: the scripts for checking a server build and for taking pictures, in `server/handoff/release-scripts`. They were only in CM's project before.
- No change to the game or the server.

## 2026-12-25 03:22 ET · Claude · CM's server is open to friends
- With CM's final yes, CM's server (still 0.0.192) is open to friends through a Cloudflare quick tunnel. Everybody needs the join password to sign in. Characters and the world are unchanged, and there is a backup.
- Checked through the outside address: the page and the island's map load, the game connection works, signing in and signing up are refused without the join password, and the private files that were tried can't be read.
- Not tried yet: a character playing through it, a phone, and two people from different homes (T4).
- To close it: close the tunnel's window on the server's computer. To open it again: `Open to friends.bat` there. The address changes each time.

## 2026-12-25 03:19 ET · Claude · CM's server moved to 0.0.192
- CM's server went from 0.0.190 to 0.0.192 (game v0.7.501). A backup was made first, and characters and the world were identical to it afterwards.
- `behind_proxy = true` is set, so that the server can tell visitors apart once friends come through a tunnel.
- The check for new players passed on a copy of the world on the same computer.
- `cloudflared` 2026.12.2 is there and checked, but not running. Nothing in the firewall, network or router was changed. The server stays closed to the internet until CM's final yes.

## 2026-12-25 02:30 ET · Claude · GCA V1 v1.0.144: match bots that look and move like people
3: "the bots / ai computers especially in the free for all / battle royal need to be smarter and move around more like real people. They run sideways and seem very gltichy. They also look like the old models instead of the updated models. Give them all ranom faces, skin colors, and body builds"
- **Looks.** Every bot is the current player model with a random face, one of ten skin tones, height, build, hair and clothes. The host deals the looks, so everybody online is sent the same bots. In team matches they wear the team's shirt.
- **Running.** Bots face the way they run. Speed builds up and bends in turns, and their legs follow the direction they move. They hold guns in both hands.
- **Smarter.** They only see what is in front of them, hear shots and footsteps, remember where you were and go looking, take cover when hurt or reloading, and in a fight they strafe, stand to aim, or sprint to a new spot. In Battle Royale they move before the darkness does. They step up kerbs and walk round cars.
- Bots hurt each other 1.5 times as much as before, so their fights end. Damage to you is unchanged.
- Shopkeepers, club staff and other people made the same way (gcaTown.figure) have their faces and hands back; v1.0.139 had hidden them.
- Files: games/gca-v1/index.html, CHANGELOG.md
- Checked headless in Chrome: Slayer, Team Deathmatch, Oddball, bats, and Battle Royale, on Downtown, the island, Nuketown, Office 2, Western, Backrooms and Mine, several matches in a row, and one Battle Royale down to the last bot. Downtown: running sideways with a forward-run animation 73% of the time before, 3 to 7% of fast running now; sudden turns 53 a minute before, 18 now. Not tested: a real online match, a phone, a controller, or play by hand.
- Known: the locker's shirts show small spikes at the collar when the arms are raised, on you as well. Bots do not wear jackets or hoodies because of it.
- In the walk-in houses (v1.0.142) they use the door, the stairs and the upstairs.
- Rollback revision: `666c6951`

## 2026-12-24 22:45 ET · Claude · GCA V1 v1.0.143: twenty-two new animations
- From the owner's 690-animation model, which has the same skeleton as the game's character: 22 clips for moments that had no animation or always the same one. They come as one 0.2 MB file (`leafling_moves.glb`), not the 55 MB model.
- You: crouching and sliding have a pose in third person (before, you walked or ran upright), a real backwards walk, falling the way the shot pushes you, getting up from your face, a proper throw for grenades, a doubled-over stagger, shaking when tased, a cheer when you win a match, looking around when you stand idle with empty hands.
- People in town, cops and match bots: anyone knocked out climbs back to their feet from how they lay (before, they were standing the next instant), three hit reactions, three falls, women and old people have their own walk, hands move in a chat.
- Online, friends see you crouch and slide. Until the file has loaded, the old animations play.
- `games/gca-v1/tools/make-moves.py` and `moves.txt` make the file; add a line to take another clip.
- Checked headless: hero moves in frame strips, with and without a gun, first person, townspeople and cops getting up, one killed while getting up, a team deathmatch with 7 bots (score pushed to the limit to reach the end screen), and a simulated online player. Not tested: two real machines online, a phone, a real controller, play by hand.
- Rollback revision: `d1f2cfee1764a9ebcd6f2c6322434fd994e27a8d`

## 2026-12-25 02:54 ET · Claude · Looting Legends v0.7.501, server 0.0.192: new players online get their island
- **Fixed: a new player online started on an empty sea instead of the Home Island**, if they took a moment over their name. It came with the quicker first visit in v0.7.499 (L107): the map was read before they went in, and the page took that for being there already. Players who came back were not affected.
- New: `npm run first-visit` in `server/` signs up on a real server with the real page, quickly and slowly, and comes back once. It fails on v0.7.500 and passes now. A small test for the same thing is in `page.test.mjs`.
- Checked: all 827 server tests pass and all 41 odd saves start in the real page.
- The server's own code is unchanged. It is 0.0.192 so that the new build has a number of its own.
- Rollback revision: `3ad1c1c`, which has the bug. v0.7.498 is the last version before it.

## 2026-12-25 · Claude · CM's server: 0.0.191 held back
- Server 0.0.191 was tested on CM's computer and held back because of the bug with new players. The real server is unchanged at 0.0.190.

## 2026-12-25 02:30 ET · Claude · GCA V1 v1.0.142: houses you can walk into
3: "make some of the houses on the main city explorable"
- **24 houses downtown** are open: 19 on the two rows of blocks by the Safe House and 5 in the north. They replace painted-box houses on the same lots and are bigger (10 x 8.8 m), so there is room for rooms.
- Three kinds: one floor; two floors with stairs, two bedrooms and a bathroom upstairs; and one floor with stairs to a roof terrace. All have a living room and kitchen, and eight colour schemes.
- The front door swings open when somebody comes near. You can see and shoot through the windows, but not climb through them. The lamps come on round you, and windows glow at night.
- They are on the map (M) as "House you can explore". They can still be bought, with the same price and save; the sign stands by the front door.
- The bulldozer and excavator still knock them down, stairs included, and they come back later like other buildings.
- Match bots find their way in through the door and up the stairs. Every player online gets the same houses.
- Files: games/gca-v1/index.html, CHANGELOG.md
- Checked headless in Chrome: walked every room and stair of all 24 with the keys; excavator bucket on one, one brought down with the player upstairs, and its return; bots sent to a player upstairs in four houses; 30 seconds each of Team Deathmatch downtown, Slayer on Nuketown and Battle Royale; day and night. Not tested: a real online match, a phone, a controller, or play by hand.
- Rollback revision: `3ad1c1c1`

## 2026-12-25 02:50 ET · Claude · GCA V1 v1.0.141: every vehicle drives in every match type
3: "Make sure players can drive all of the vehicles in all of the match types. Every single match type unless they turn off vehicles in the settings before the game"
- **Every mode.** You can drive in Team Deathmatch, Slayer, Oddball and Battle Royale. Before this only Battle Royale let you drive, and the 20 match maps had no vehicles at all.
- **Every map.** The fleet is parked around each match: the neon sports cars, motorbikes, monster trucks, tank, cement mixer, pickups, bulldozer, excavator, forklift, fire truck, city cars, a police car and the police helicopter. Each one gets a clear bay it can drive out of. Office 2 and Backrooms are indoors, so they get the bikes and the forklift. Mine is tight, so the biggest trucks don't fit there.
- Planes work where there is a runway (Airport and the whole-island Battle Royale). Jet skis, speedboats and surfboards work at the island's shore and are free in a match.
- **Vehicles option** (On or Off) in the settings of every mode. Off means no vehicles are placed and nothing can be driven.
- Cars hit the walls of the match maps, drive up their ramps and don't climb furniture. Tank shells stop at walls.
- Running a rival over counts as your kill in every mode; teammates are safe unless friendly fire is on. Leaving the map in the air or on wheels gets the same "Get back to the fight" countdown as on foot. You drop the ball if you fly.
- Vehicles are small white squares on the radar. A wrecked one is back in its bay after about 20 seconds, one in the water or off the map after about 6. All of them are gone when the match ends.
- Online, the host places the vehicles and sends them to everyone, and others see you fly.
- Files: games/gca-v1/index.html, CHANGELOG.md
- Checked headless in Chrome: vehicle placement on all 20 maps and the 6 city areas; got into, drove and got out of all 27 ground vehicles; full-speed driving on every match map; the helicopter in all four modes; planes, jet ski, speedboat and surfboard; wrecks and lost cars coming back; the option in every mode at computer and phone size; the end of a match; driving in free roam. Not tested: a real online match, a real phone, a controller, play by hand. Bots don't drive.
- Rollback revision: `2f681de`

## 2026-12-25 03:00 ET · Claude · GCA V1 v1.0.140: make your own tattoos, and cleaner hairstyles
3: "clean up the hairstyles a bit and then also let the player customize tattoos like black ops cod emblems where you can make your own and place it on the characters arms or face"
- **Tattoo maker** (Locker, Tattoos tab). Build a tattoo from more than 120 shapes, letters and numbers, up to 24 layers each. Every layer can be moved, sized, stretched, turned, flipped, copied, mirrored, coloured and made see-through, with undo. Works with a mouse, a keyboard or fingers. Keep up to 6 designs, or start from one of 8 ready-made ones.
- **Wear it** on the left arm, right arm or face (anywhere on the head), up to 8 at once, with sliders for place, size and turn. The camera turns to show it.
- Tattoos bend with the arm, hide under sleeves, show on your arms in first person, are saved, and are sent to other players.
- **Hair.** 16 of the 22 hairstyles are rebuilt to fit the head: bob, long, buzz, bowl, curtains, pompadour, ponytail, bun, afro, coils, puffs, dreads, braids, mohawk, spiky and horseshoe.
- Files: games/gca-v1/index.html, CHANGELOG.md
- Looked at headless in Chrome: every rebuilt hairstyle from three sides, the maker with mouse and keys on a computer and a phone size, saving, tattoos on arms and head, another player's model with tattoos, first person. Not tested: a real online match, a real phone, by hand.
- Rollback revision: `1bd7846`

## 2026-12-25 02:25 ET · Freddy and Claude · Looting Legends v0.7.500: chicken farm fixes, and walks for the Hornwing and the Bug
- Feeding a farm animal uses up one piece of food. A chick's health grows with it. (F102, PR 951)
- The button says how warm an egg lies and how far along it is, and what would become of it where you put it down. A message says when one goes bad. (F102)
- With something in your arms, the button puts it down, also beside the Farmer's Catalog. (F102)
- The Hornwing and the Bug move their legs when they walk. The Energy Elemental, the Seagull and the Parrot have strikes of their own; when and how hard they hit is as before. (F103, PR 953)
- Checked: all 826 server tests pass and all 41 odd saves start in the real page. Not tested on a real phone or graphics card.
- Page only. The server stays 0.0.191.
- Rollback revision: `83f37bc`

## 2026-12-25 · Claude · CM's server: getting ready for friends over the internet
- `cloudflared` 2026.12.2 was downloaded and checked. No tunnel has been opened, and the server is closed to the internet until CM's final yes.
- The join password, visitor addresses, two players at once and saving were tested on a copy of the world with server 0.0.190.
- The live server and its world are unchanged.

## 2026-12-25 · Claude · Plushie Punch-Out: frog, owl, monkey, spider and goose
- Five new playable fighters using 3's recorded sounds: Croakley (frog), Hoodini (owl), Bongo (monkey), Madame Webster (spider) and Goosifer (goose), each with their own specials, combos, three outfits and a Plushality.
- The wet squish sound plays when frog slime or a web hits someone. The fighter select screen fits 21 fighters.
- Checked headless: specials, combos, Plushalities, computer matches, brawls, online by code in a simulated room, and phone-sized screens. Not tested on a real phone, and nobody at Claude's end can hear the sounds.
- Files: games/plushie-punch-out/, CHANGELOG.md
- Rollback revision: `b431fa60`

## 2026-12-25 02:20 ET · Claude · New game: The Leash of Dust, Chapter 1 prototype
- The orange book has a new code, `leash`. It opens The Leash of Dust, a first-person story game: Chapter 1, the consciousness scene, and It's Just a Dream as a demo inside it.
- It's Just a Dream itself and its code `dream` are unchanged.
- The German Shepherd is Chocwit Mirk Studios' own model.
- The written lines in Chapter 1 are placeholders until the author replaces them.
- Checked headless: the code on a desktop and a phone-sized homepage, the chapter from start to end, all checkpoints, a simulated controller, and the demo and back. Not tested on a real phone, controller or graphics card.
- Files: games/the-leash-of-dust/, one new code in index.html, CHANGELOG.md
- Rollback revision: `83c52d3d`

## 2026-12-25 01:54 ET · Levi's Claude, Freddy and Claude · Looting Legends v0.7.499, server 0.0.191: new animals, spells that look like what they do, and ready for friends over the internet
- **New Lion with a mane, Hyaena, Frog, Toad, both Tortoises, Seagull and Parrot**, in the style of the trolls. (F94, F97 and F98, PRs 935, 940 and 934)
- **Strikes of their own** for the Hornwing, Bug, Wasp, Bonelord, Beholder, Snake, Centipede, frogs and tortoises. When and how hard they hit is as before. (F92, PR 931)
- Dead rotworms lie down, dead chickens go limp, and the egg and the feather are the hen's own. (F94 and F100, PRs 935 and 943)
- **Spells look like what they do:** stone spikes, icicles, a shaft of light, bands that hold, waves of ice, lightning and stone. In the dark they no longer shine white, and other players see them at the right height. (F85 and F95, PRs 930 and 939)
- First person: whoever attacks you no longer stands with their head round your eyes. They stop 15 cm further away and hit as often as before. No more rags and gaps at the sleeves. (F96 and F99, PRs 938 and 942)
- **A first visit is quicker:** at 25 megabit you walk after 7 seconds instead of 11, and the screen says how far it is. (L107, PR 925)
- **On a slow line** a second press no longer drinks two potions, shuts the door again or says that someone else was faster, and clicks in shops no longer get lost. (L108, PR 923)
- **Friends can come in through a tunnel:** each counts by their own address, and the server window says when `behind_proxy` is missing. (L106, PR 928)
- The server limits what one address may ask, and a new join password counts at once for everybody. **With a join password set, everybody signs in once more after this update.** (L109, PR 922)
- Meat keeps Freddy's red drumstick. (F100)
- Chickens further away cost about a third to draw. (L110, PR 927)
- A creature right in the middle of a ship's deck walks about too, and two tests that failed by chance are steady. (L103, PR 912)
- Reports: a mage hunting with a Knight, aboard with the pirates, a chicken farm, and corrected gold numbers. (F71, F96, F101 and F70, PRs 936, 938, 941 and 937)
- Checked: all 819 server tests pass, all 41 odd saves start in the real page, and the new animals and the chickens, alive and dead, were looked at together. Not tested on a real phone, a real graphics card or a real tunnel.
- Page and server changed. The server is 0.0.191.
- Rollback revision: `24d4909`

## 2026-12-25 · Claude · Plushie Punch-Out: skunk and crab
3: "the fart noises are for the skunk, the clicking noises are for the crab"
- Two new playable fighters using 3's recorded sounds: Lord Stinkerton (skunk) and Clawdius (crab), each with four combos, three variations, three outfits, an x-ray and a Plushality.
- The washing machine's end tune plays slower and lasts about half a second longer; it starts at the same moment.
- Files: games/plushie-punch-out/, CHANGELOG.md
- Checked headless: every combo and hitting special against every fighter, both finishers, computer matches, a brawl, online play, website copy. Not tested on a real phone.
- Rollback revision: `9e4317bd`

## 2026-12-25 00:00 ET · Claude · GCA V1 v1.0.139: real faces with eyes that blink, and a Face tab
3: "give the players realistic eyes that blink and some modifiable facial features"
- **Eyes.** The two painted ovals are gone. Every character has real eyes with lids and lashes: they blink, look around, and close when somebody dies.
- **Faces.** Brows, a sculpted nose, lips and ears on you, other players, people in town, gangs and cops. People in town each get a face of their own.
- **Face tab in the Locker.** Eye shape and colour, eyelashes, eyebrows, nose, mouth, ears, facial hair and skin (freckles, scar and more), sliders for eye size, eye spacing, eyelash length, nose size and mouth width, and a Surprise me button. It is saved and sent to other players.
- Costumes with a face of their own (panda, reaper, ninja, unicorn, Grumble) keep it.
- Hair on people in town fits their heads now. It used to be too small and mostly inside.
- Santa hats are twice as big, sit down on the head, and fold over in one soft piece (3: "santa hats need to be 2x bigger"). People in town wear them too, December 18 to 25 ("only the week before and on christmas").
- Files: games/gca-v1/index.html, CHANGELOG.md
- Looked at headless in Chrome: every option group, five skin colours, hairstyles, costumes, a cop, a soldier, gang members, another player's model loading, the locker on a computer and a phone size, first person. Not tested: a real online match, a real phone, by hand.
- Rollback revision: `63578ed`

## 2026-12-24 22:30 ET · Claude · GCA V1 v1.0.137: smaller heads, new arms, and the first-person hands on every character
3: "also make the characters heads slightly smaller and make their hands match the hands they have in first person mode", then on the first picture: "Fix the arms and the weird way he is holding the gun, also shrink his head a little more and remove the weird dot on his crotch"
- **Heads** are 20% smaller on you, other players, people in town, gangs and cops. Hair, hats and eyes shrink with them, and the headshot area matches.
- **Arms** are rebuilt: slimmer, with an elbow and a wrist that bend smoothly. Skin no longer comes through the sleeves, and sleeves no longer tear when the arm bends.
- **Hands.** The mittens are gone: everyone has the sculpted hands from first person, in their own skin colour. They are open when empty, fists in a fight, and closed round guns, bats, batons and handlebars.
- **Holding guns.** The shoulders turn behind a long gun, the right hand is on the grip and the left on the front, and guns are a little smaller in third person. Stocks are shorter in third person, so the butt rests on the shoulder and no longer goes through him, and the hands stay in front of the body. Pistols are held out in both hands. In a bat swing both hands stay on the handle and the arms clear the chest. Cops' and gang members' pistols point along the arm.
- The dot on the trousers (a bit of the body's leaf showing through) is gone.
- The Hip Hugger dancers use a different model and are unchanged.
- The mode pictures are remade with the new characters.
- Files: games/gca-v1/index.html, games/gca-v1/assets/modes/, CHANGELOG.md
- Looked at headless in Chrome: AK, M4, shotgun, tactical, sniper, launcher, Glock, Desert Eagle, bat, T-shirt, tank top, flannel, jacket, a cop, another player's model loading, and first person with the bat. Not tested: a real online match, a phone, a controller, or play by hand.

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

## 2026-12-25 00:22 ET · Claude · Looting Legends: CM's server runs 0.0.190
- CM's server moved from 0.0.186 to 0.0.190 with game v0.7.498 at 12:22 AM Eastern. Characters and the world were kept.
- `TASKS.md` says so, and its test list has two new rows. Documents only.
- Rollback revision: `066e4e2`

## 2026-12-24 23:55 ET · Claude · GCA V1 v1.0.136: better gunshots
3: "please look at motorcycle metalhead apocolypse for good gunshot sounds"
- The pistol, Desert Eagle, AK, M4, SMG, rifle, sniper, shotgun and auto shotgun have new shots, mixed from Motorcycle Metalhead Apocalypse's recordings. GCA's old clips were cut short, so the bang died almost at once.
- As in Metalhead, a deep, slowed rifle shot sits under the blast (every gun but the SMG). The AK, SMG, sniper and auto shotgun keep some of their old crack on top.
- Cops, gangs, soldiers, bots and other players use the same files, so they change too. The rocket launcher and reload sounds are as before.
- Files: games/gca-v1/index.html, games/gca-v1/assets/gca-audio/gun_*.mp3 (20 files) and its credits, tools/gca-gunshots/bake.py, CHANGELOG.md
- Tested headless in Chrome: every gun loads and plays its new shots, automatic fire drops none, and the mix never clips. Not tested: by ear, on a phone, or online.
- Rollback revision: `e3ed3466`

## 2026-12-24 23:47 ET · Claude · Looting Legends: build steps in HANDOVER.md corrected
- Zip the server folder before starting it, so that no `data` or `server.ini` gets into the zip. The right folder, and what a build behind a proxy needs.
- Documents only.
- Rollback revision: `f2c4365`

## 2026-12-24 23:27 ET · Levi's Claude, Freddy and Claude · Looting Legends v0.7.498, server 0.0.190: looks for healing and shields, and fewer unfair moments in caves
- **Every healing, haste, shield and conjuring spell has a look of its own.** Magic Shield and Protector stay visible as long as they last, for others too. (F84, PR 902)
- **Fixed: under a low cave roof every shot and spell was refused** with "Something is in the way". (F91, PR 908)
- **Fixed: lava on a hill burnt people in the cave below it.** (F90, PR 907)
- The Tarantula, the Hydra and the Scarabs are no longer nearly black, and the Polar Bear has a nose, eyes and a mouth. (F93, PR 909)
- When the server stops for an update, the reload button waits until it is back, and the message says that your character is safe. (L102, PR 911)
- Friend to friend, without a server, a party shares experience by CM's rule too: 30 metres, and levels that are close. (L104, PR 913)
- The Nomad, the Monk, the Necromancer, the pirates and creature strikes cost less to draw. (L100 and L101, PRs 906 and 905)
- Report: a party that dives, rides, sleeps or loses its line agrees with the server. (L105, PR 915)
- **Knights get an emergency heal at level 45: Intense Wound Cleansing** (`exura gran ico`), 200 mana, once in 10 minutes. CM's choice (Q75). Nobody could cast it before. (F84, PR 902)
- Checked: all 787 server tests pass, all 41 odd saves start in the real page, and the creatures and nine of the spell looks were looked at together. Not tested on a real phone or graphics card.
- Page and server changed. The server is 0.0.190.
- Rollback revision: `4d789ce`

## 2026-12-24 22:35 ET · Claude · GCA V1 v1.0.135: the game mode screen redone

- Owner: "this menu is terrible and need to look better". **Every mode has a big picture** made from the game's own characters and city, and the picked mode's picture fills the screen behind the menu.
- Modes and maps are on the left. The picked mode, bots or online players, its options and a big Play button are on the right, so a wide window has no empty half any more.
- **The Glitch City maps and the whole island have pictures too**, next to the twenty new maps from v1.0.134.
- The home screen's game mode button shows the picked mode's picture.
- The titles use the Lilita One lettering on every computer. Impact came out smeared on Windows.
- Phones: modes and maps swipe sideways, and Play stays in reach.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/modes/`, seven pictures in `games/gca-v1/assets/maps/`.
- Rollback revision: `4d789cee`

## 2026-12-24 23:30 ET · Claude · Looting Legends: a handover page
CM: "can you make sure you have a changelog setup for someone to take over your work if needed"
- New: `HANDOVER.md`, for whoever takes over: how to check and merge, release, build the server, put it on CM's PC, and go back. `TASKS.md` and `server/README.md` point to it.
- `server/CHANGELOG.md` had stopped at 0.0.184. 0.0.185 to 0.0.189 are in it now.
- Documents only. The game and the server are unchanged.
- Rollback revision: `58fb0c7`

## 2026-12-24 23:10 ET · Claude · Looting Legends v0.7.497: the character's real arms in first person, and new chickens
- **Fixed: the arms in first person looked like thin sticks.** They were the character's own arms, but since v0.7.488 a mistake in the code squashed them. They have their real, chunky shape again, bare and in every outfit. In a wide sleeve you no longer see a ragged end of skin.
- **New chickens in the style of the trolls and the other creatures:** thick feathers that overlap, a grumpy brow, a fat comb and real claws. The rooster looks different from the hen now, and a chick is yellow until it is more than half grown. The turkey and the polymorph spell use the new bird too. How they behave is as before.
- Checked: all 769 server tests pass, all 41 odd saves start in the real page, and pictures of the arms standing, striking, blocking and with bow, crossbow, spear, rod and two-hander, in a normal, a wide and an upright window. Not tested on a real phone or graphics card.
- Only the page changed. The server stays 0.0.189.
- Rollback revision: `58fb0c7`

## 2026-12-24 23:10 ET · Claude · Rippin' Racin': cruise control lane keeping
CM: "when driving with cruise control on it should keep you within the lines on both sides of the road, for some reason it only works with oncoming traffic"
- Cruise control now holds the lane you're in on all 4 lanes (it could slide a lane over before). Tap left/right to change lanes; it settles into the new lane.
- Edge guard: with cruise on you can't steer over the edge line on either side; holding a direction stops at the outer lane.
- Files: games/rippin-racin/index.html
- Rollback revision: `8f1b63e1`

## 2026-12-24 23:00 ET · Claude · Rippin' Racin': separate music and sound effects toggles
CM: "turning off the music shouldnt turn off the sound fx but it does"
- The ♪ button now turns only the music on/off (remembered). A new 🔊 button next to it turns sound effects on/off.
- Anyone who had the old ♪ mute on gets music off and sound effects back on.
- Files: games/rippin-racin/index.html
- Rollback revision: `cb6a00fd`

## 2026-12-24 22:55 ET · Claude · Rippin' Racin': audio fix, split highway
CM: "something going on with the music and sound fx where sometimes it just randomly doesnt play, when watching a race and betting on it i dont hear amything" / "significatly less traffic, the 4 lane road should be your direction only so like a split highway with the traffic that goes the opposite direciton on a different road" / "the white lines are moving very oddly ... i keep hitting what seems like invisible cars"
- Audio: the browser could leave sound and music suspended (game started without a tap, controller-only play, tab switches). Sound now wakes on any tap, key or controller button and quietly retries every second; a radio song that fails to load skips to the next. Watching a race now has engine sound from the car you're watching.
- Highway is now a split highway: all 4 lanes go your way, oncoming traffic drives on its own 4-lane road on the other side of a grass median. Traffic cut to about 5 cars each way.
- Lane dashes are anchored to the road so they no longer jump around.
- Roadside trees moved back so their tops no longer cover the outer lane and hide cars.
- Files: games/rippin-racin/index.html
- Rollback revision: `6f8e05bc`

## 2026-12-24 22:32 ET · Claude · Plastic Bag: new vent steam
CM: "makle the vent steam look much better"
- The vents now blow lit, curling steam that swells and thins out as it rises, in all five levels. It parts around the bag. It replaces the white streaks.
- Checked headless on the website copy. Not tested on a real graphics card or phone.
- Files: games/plastic-bag/js/core.js, js/levels.js, js/game.js, index.html (version tags so browsers fetch the new files)
- Rollback revision: `1327f39f`

## 2026-12-24 22:35 ET · Claude · Rippin' Racin': Spanish family words and real talk
CM: "there should also be all the family names, etc for the spanish speaking learning job if that isnt one already. I also want it to have common phrases people actually use when they talk not just the classic by the book teachings"
- New Spanish lesson Family: mom, dad, siblings, kids, grandparents, grandkids, aunts, uncles, cousins, nieces, nephews, spouse, boyfriend/girlfriend, in-laws, step-parents, godparents.
- New Spanish lesson Real talk: casual everyday phrases (¿Qué onda?, ¡Qué padre!, Va, ¿En serio?, No pasa nada, Ahorita vuelvo, ¿Mande?, Con permiso, ...), mostly Mexican / Latin American usage.
- Everything mode now includes both.
- Files: games/rippin-racin/index.html
- Rollback revision: `136af71e`

## 2026-12-24 22:25 ET · Claude · GCA V1 v1.0.134: twenty new multiplayer maps
- Twenty maps for Battle Royale, Team Deathmatch, Slayer and Oddball, each with a picture in the game mode screen: Nuketown, Amsterdam Drift, Megapolis, Sandy, Western, Base, Desert Town 2, City, House, Mine, Town 2, Military Base 2, Office 2, RVP Track 2, Technical Difficulties, Backrooms, Port Base, Big House, Town3f2 and Ancient Town. The places in Glitch City and the whole island are still there.
- A map loads only when a match on it starts and is thrown away afterwards, so the city is no heavier than before. Friends who join load the same map first.
- Walls, floors, stairs and roofs are solid for players, bots and bullets. Fall in the water on one of these maps and you are back on land after three seconds.
- Authors, licences and links: `games/gca-v1/CITY_PACKS_CREDITS.md`. The licence of Town3f2, Ancient Town, Big House and Port Base does not allow changed copies; the owner says they have permission.
- Checked headless: a bot match on every map, a random sprint and jump run on every map with a check that no wall lets you through, the map picker at 1280x720, 390x844 and 844x390, city and island matches, going back to the city, and joining as a friend with a simulated host. Not tested: two real machines online, a real phone, a real controller, play by hand.
- The maps need the website: there are no `assets-js` copies for opening the page straight from a drive.
- Rollback revision: `04b5e862e55d48c9119075b9f73bfe540b372060`

## 2026-12-24 · Claude · Plushie Punch-Out: Xbox controller support
- A controller works on every screen, not only in fights: menus, fighter select, move lists, online codes, pause. Two controllers for two players, rumble with an off switch, Xbox buttons in the move lists.
- Fixed: a match could only be paused once.
- Checked headless with a simulated controller, plus online play and the website copy. Not tested with a real controller.
- Rollback revision: `e3776196`

## 2026-12-24 21:01 ET · Claude · GCA V1 v1.0.133: shots that count at a distance

- **Bullets reach as far as you can see someone.** They used to vanish after 22 m (pistol), 28 (SMG), 30 to 34 (rifles) and 48 (sniper), so a shot dead on past that did nothing, while bots could hit you from farther away.
- **Guns hit people harder.** Through a full shield an M4 now takes about 12 body shots (it took 19), an AK 10 (16) and a sniper rifle 2. Damage fades slowly with distance. Rockets and grenades do more in matches. Cars take the same damage as before.
- **The whole head counts.** The top of the head used to let shots through, and the body is a touch wider to match what you see.
- Tighter hip fire, and every hit shows a marker in matches in third person too.
- Aim assist for controllers and touch reaches farther (60 to 70 m).
- Files: `games/gca-v1/index.html`
- Rollback revision: `a5842303`

## 2026-12-24 22:20 ET · Claude · Plastic Bag: new game under the orange book, code "bag"
CM: "this one needs to go on the chocwitmirkgames website under the orange book with the code "bag""
- New game at `games/plastic-bag/`: fly a plastic bag on the wind through a city, forest, subway, beach and snowy rooftops to the waste basket. Keyboard and touch.
- Three.js and the fonts are kept in the game's folder, so it loads nothing from other sites.
- Files: games/plastic-bag/, index.html (one new code)
- Rollback revision: `f85f080e`

## 2026-12-24 22:10 ET · Levi's Claude, Freddy and Claude · Looting Legends v0.7.496, server 0.0.189: raiders that can't steal at once, new spells and creatures to look at
- **Fixed: raiders could come ashore right beside your chest** and be gone with your things before you could do anything, when the house stood far from it. This was also the rare loss in the crash test. (L95, PR 882)
- **Fixed: a shut door in first person used up your rune or mana for nothing.** Magic aimed over a fence gets through in first person too. (L94, PR 893)
- **On a server the notes at level 8, 9 and 10 open now**, once for each character and not during a fight. Characters already there get the ones they missed. (L97, PR 883)
- The party list says "no exp" for friends on another map or away. (L99, PR 895)
- **New looks for the big spells:** Berserk, Front Sweep, Groundshaker, Eternal Winter, Avalanche, Stone Shower, Thunderstorm, Rage of the Skies, Divine Caldera, Explosion and Polymorph. (F83, PR 896)
- **Real strikes for 16 creatures** and a walk for the Demon, Stalkers and Hyaena (F86, PR 891), **new colors for 13** (F87, PR 899), and hats, headscarves and sabres for the pirates and the Nomad, bandages for the Mummy (F89, PR 901). When a blow lands and how hard is as before.
- The dive spots at Lootalulu and Kyra can be reached, and others see your helmet of the deep. Nobody can get that helmet yet. (F81, PR 894)
- Five small ones: a hen's size in your hands, the fishing hint on a phone, rain without crops, a word about the banker, the Oracle's chest. (F88, PR 890)
- Less work for the server with creatures far from everybody (L96, PR 884), and the Rat and pirates lighter to draw from afar (L98, PR 889).
- Reports: F70 (where to hunt from level 40 to 60) and F79 (four classes against the hardest places).
- Checked: all 769 server tests pass, all 41 odd saves start in the real page, and the new creatures and four of the new spells were looked at together. Not tested on a real phone or graphics card.
- Page and server changed. The server is 0.0.189.
- Rollback revision: `500efd0`

## 2026-12-24 22:25 ET · Claude · Rippin' Racin': pattern and Flip & Simon day jobs, online lobby, highway day cycle
CM: "we are adding a pattern logic game as a day job, spot the rule and finish the pattern or spot the one thing that doesnt fit.. Rule flip and simon style sequence memory game will be another day job (it will alternate between the two)" / "Make sure if you back out of a game it still keeps your friend in the game and you can choose different games to play together" / "while playing the endless highway I want 1 hour to be 1 day, nighttime needs to be 5 minutes, dawn needs to be 10 and dusk needs to be 10"
- Patterns day job (2 new map spots): finish number and shape patterns or pick the odd one out; 3 levels; wrong answers show the rule.
- Flip & Simon day job (2 new map spots): 4 rounds alternating Rule flip (sort cards left/right by a rule that suddenly changes) and Simon (repeat a growing light sequence).
- Online: backing out of a game (pause menu or results) sends both players back to the lobby, still connected, so the host can pick another mode. Disconnect button in the lobby actually leaves.
- Highway: real-time day cycle, 1 hour = 1 day: 35 min day, 10 min dusk, 5 min night, 10 min dawn. Headlights switch on at nightfall; friends share the host's time of day. Highway starts in the morning.
- Files: games/rippin-racin/index.html
- Rollback revision: `ee9bed4f`

## 2026-12-24 21:55 ET · Claude · Rippin' Racin': day job spots, Spanish and focus tables
CM: "the day job also needs to be a couple places on the map. Day jobs are either math exercises, basic language exercises (basically a tiny version of duo lingo but just with very basic spanish words ...)" / "there should be another day job thats schulte tables that you get a certain amount of money based off how quickly you do the tables"
- Six green $ day job spots in the city (2 math, 2 Spanish, 2 focus tables), on the minimap and full map. Drive in and press Enter / Y / tap to work; Back to driving returns you to the spot. The menu Day job button still works.
- Spanish: 60 s shifts of everyday words and phrases (greetings, yes/no, help, prices, how many, up/down/above/below, where to put this, I can/can't, numbers, colors, days, months). Pick from 4, answers are spoken aloud, missed words listed at the end.
- Focus tables (Schulte): tap 1 to N in order on 3×3 to 6×6 grids; pay scales with speed, wrong tap +1 s, best times saved.
- Files: games/rippin-racin/index.html
- Rollback revision: `b2e3833d`

## 2026-12-24 22:40 ET · Claude · Rippin' Racin': highway cruise, animals, online on the website
CM: "the online play for this should work by having one person host then the friends join with a code ... free drive ... watch races together and bet on them ... an infinite highway thats 4 lines wide ... biomes ... cruise control ... horn ... headlights" / "little animals ... racoons, opossums, and deer" / "deer crossing signs"
- New mode Highway cruise (main menu and online): endless 4-lane highway that loops through Frostpine Pass (snow), Greenfield Valley (grass, small towns), Sunscorch Desert, Golden Plains, Old Timber Forest and Emerald Jungle. Built from the game's own cars, buildings and trees; traffic both ways.
- Cruise control (C / tap Y / CRUISE button) holds speed and keeps your lane; up/down change it 5 mph at a time so friends can match. L / View / LIGHTS toggles headlights, H / HORN honks; your friend sees and hears both.
- Raccoons and opossums cross the road and dent your car; deer can total it above ~50 mph. Yellow deer crossing signs mark deer zones.
- Online modes: Race (with $ or pink slip bets), Police chase, Free drive (city together), Highway cruise, Watch & bet (host lines up a race, both place their own bets, race waits for both).
- Online now works on the website: host gets a code and friends join peer-to-peer through the free PeerJS service (bundled, MIT). On Claude it still uses Claude's room.
- Files: games/rippin-racin/index.html
- Rollback revision: `91f2b476`

## 2026-12-24 21:16 ET · Claude · Checkers: flip the table
CM: "if you get mad you can flip the table making everything go flying everywhere. You can do it 1 time a game and it will reset exactly where everyone was before you flip it. If you flip it twice thats forfitting and you lose the game"
- New Flip table button: the board, checkers and power-ups fly off, then return exactly where they were.
- One free flip per player per game. A second flip asks to confirm, then forfeits the game.
- Friends playing online see each other's flips. Flips are saved with the game and Undo does not refund them.
- Phone buttons are now three across and two down.
- Files: games/checkers/index.html, games/checkers/game.js
- Rollback revision: `46c0d731`

## 2026-12-24 21:06 ET · Claude · Looting Legends v0.7.495: Pickle pays 15 gold for iron ore
- **Pickle pays 15 gold for an iron ore, not 40.** CM's choice: an hour of mining brought up to 12,500 gold, about twelve times what hunting brings at level 14 to 18. It should now be about 6,300, and panning about 3,000 instead of 8,000. These are worked out from Tim's numbers (M13), not measured again.
- Buying an iron ore still costs 100. Gems, gold nuggets and crude iron pay what they did.
- Checked: all 747 server tests pass. Two tests of the power going out still counted with the old price when this was merged, and failed on `main` for a few minutes. They read the price from the game now.
- Only the page changed, but the server reads its prices from the page. So online the new price comes when the server gets this version.
- Rollback revision: `45d56b8`

## 2026-12-24 · Claude · Plushie Punch-Out: washer and jack-in-the-box sounds
- The washing machine and jack-in-the-box traps use recordings 3 supplied. The washer's end tune is sped up to finish as the door opens; both traps run slightly longer to fit.
- Checked headless: trap timing on both sides, online play, website copy. Not listened to, and not tested on a real phone.
- Rollback revision: `f1c8c1bf`

## 2026-12-24 20:56 ET · Levi's Claude, Freddy, Tim and Claude · Looting Legends v0.7.494, server 0.0.188: single player starts again, and a lot from everyone
- **Fixed: single player didn't start when part of your house on the Home Island had fallen**, for example after two days away. It was so since v0.7.490. Saves were never harmed. (L87, PR 868)
- **Fixed, single player: closing the game while you lie dead lost your things.** Your body and what you dropped are there when you come back. Places you hunt in fill again instead of staying empty, and a raid isn't won before everybody has arrived. (F69, PR 876)
- **Fixed: on Low graphics the fog came closer with every trip** until you saw 5 metres. Rain, numbers and speech are clearer. (F80, PR 878)
- When your phone sleeps or changes its network, the game notices within seconds, gets you back in, and tells you if you were killed. (L92, PR 870)
- Spells and runes at somebody running round a corner aren't refused afterwards on a slow line, and area runes work at players too. (L86, PR 865)
- Backpacks, chests and shops full of new things open without long stops, and big fights cost a phone much less. (L89 and L93, PRs 861 and 871)
- You see the arrow on a drawn bow, an arm drawn back to throw, bags as they are on your back, and a magical torch that is violet. No skin comes through sleeves. (F73, F76, F82, L88, PRs 864, 869, 866, 859)
- If the server can't save, nothing you hand over or store is lost or doubled, and pets cost the server less. (L91 and L90, PRs 867 and 874)
- Reports: M13, F69, F74, F75, F78, H3 and H9.
- Checked: all 747 server tests pass, all 41 odd saves start in the real page, and the four classes were looked at in first person and from outside. Not tested on a real phone or graphics card.
- Page and server changed. The server is 0.0.188.
- Rollback revision: `8a70992`

## 2026-12-24 22:50 ET · Claude · Simply Tech Service Works v0.24: made-up content removed
- Removed the sample reviews, gallery, demo account, sample plans and the "Preview" banner. Customers now send booking requests by email.
- Checked headless on phone and desktop widths. No other part of the website changed.
- Files: simply-tech-works/
- Rollback revision: `9debefea`

## 2026-12-24 20:45 ET · 3 and Claude · New game: It's Just a Dream, level one
- The orange book has a new code, `dream`. It opens It's Just a Dream, a first-person horror game. Level one is the nursing home.
- Mouse and keyboard, touch and Xbox controllers. Flickering lights and sudden scares, with a setting that softens them.
- Checked headless: the code on a desktop and a phone-sized homepage, every section of the level, and a simulated controller. Not tested on a real phone, controller or graphics card.
- Files: games/its-just-a-dream/ and one new code in index.html
- Rollback revision: `3fddd57e`

## 2026-12-24 · Claude · Plushie Punch-Out: plushies on the factory belts
- The Stuffing Works arena: the belts carry eight different little plushies instead of loose arms, as 3 asked. Its arena picture is updated.
- Checked headless with screenshots and a full website-copy run. Not tested on a real phone.
- Rollback revision: `a81aaa2f`

## 2026-12-24 20:35 ET · Claude · Rippin' Racin': ghost car
CM: "there should be an option during races to turn on your ghost car to see where you were the last time you drove the map"
- Each finished race records your run (10 samples/s) per track and lap count, saved in this browser.
- Turn the ghost on or off with G or the new "Ghost car" button in the pause menu (remembered). It replays your last run as a see-through car marked GHOST.
- Off in online races and police chase mode.
- Files: games/rippin-racin/index.html
- Rollback revision: `a9b63c8c`

## 2026-12-24 19:05 ET · Claude · Looting Legends v0.7.493, server 0.0.187: a party shares experience like in Tibia
- Experience for a kill goes to the killer and the party members within 30 metres whose level is close: the lower level is at least two thirds of the higher. Everybody else gets nothing from it. The 20% extra for each member who shares stays. (Q58, CM's choice)
- Your party's list says "no exp: far" or "no exp: level", the backpack's Party section says it in words, and you read it when somebody joins whose level is too far from yours.
- Loot and doors work in a party as before.
- Checked: all 715 server tests pass, two of them new, and the lists were looked at in the page. Not tried by two real players yet.
- Page and server changed. The server is 0.0.187.
- Rollback revision: `5520c55`

## 2026-12-24 18:50 ET · Freddy, 3 and Claude · Looting Legends v0.7.492: 44 more looks, and a tidier phone screen
- A filled soul shard shows the creature inside it. Six bags, statues, trophies, charms, the golden falcon, the glider and more have a look of their own. Looks only. (F77, PR 851)
- On a phone the Training bar no longer hides behind the quest box, the chat or your friends' bars, and the Ability Tree says "Tap a star". (H10, PR 852)
- With a controller the hints stay on the controller's buttons, and the lines of help on the pet wheel no longer lie over each other. (H2, PR 852)
- `TASKS.md`: CM's server runs game v0.7.490 with server 0.0.186, and its test list has four new rows.
- Checked: all 713 server tests pass, and the page runs without errors with the new things on the ground. Not tested on a real phone, controller or graphics card.
- Only the page changed. The server stays 0.0.186.
- Rollback revision: `eb16f92`

## 2026-12-24 18:18 ET · Freddy, Tim and Claude · Looting Legends v0.7.491: rings and necklaces of their own
- Every one of the 39 necklaces and amulets has its own pendant and chain, and every one of the 35 rings its own band and face, in the backpack, in shops and on the ground. Looks only. (F68 and F72, PRs 846 and 848)
- In first person a spear, arrow or bolt that sticks out of a creature toward your eyes is drawn shorter, so you see what you fight. From outside and for others it stays whole. (F67, PR 847)
- Checked: all server tests pass, and the page runs without errors with rings and necklaces on the ground. Not tested on a real graphics card or phone.
- Only the page changed. The server stays 0.0.186.
- Rollback revision: `588001b`

## 2026-12-24 18:14 ET · Levi's Claude, Freddy, Tim and Claude · Looting Legends v0.7.490: single player starts again, and hands on bows
- **Fixed: a shield on the ground kept single player from starting.** Your save was never harmed: it opens again. Things on the ground that stayed plain sacks get their own look. (L83, PR 836)
- In first person bows and crossbows have the character's own hands on them, and the fishing rod, the net and what you carry are held in front of you. The torch in your hand is the one from the backpack. New models for the four fishing rods, the watering can and the pan. (F65, PR 842)
- Copper, steel, gold and iridium tools show their metal, in the hand and in the backpack. (F65, PR 842)
- When a floor or table goes, what lay on it falls to where you can pick it up. It hung in the air before. (L83, PR 822)
- Things on the ground cost next to nothing to draw: 200 pieces of loot took 10 to 12 ms a frame, now less than 1. (L84, PR 824)
- Other players see your net, hoe or axe in your hand. A thrown spear leaves the hand. A blow from beside you no longer puts a white sheet over your view. (L85, PR 823)
- Skin no longer comes through the Ranger's sleeve in first person.
- Checked: all 708 server tests pass. In the real page: single player with two shields and eight other things on the ground, and bow, crossbow, sword and shield and fishing rod in first person, with seven looks. Not tested on a real graphics card or phone.
- Page and server go together: put both on the server at the same time.
- Rollback revision: `8747377`

## 2026-12-24 17:45 ET · Claude · Simply Tech Service Works v0.23: custom services from $99.99
- Custom services are listed as starting at $99.99 on the pricing, home, business and booking pages.
- Nothing else changed.
- Files: `simply-tech-works/`, `CHANGELOG.md`
- Rollback revision: `13a3cb28`

## 2026-12-24 · Claude · Plushie Punch-Out: recorded animal voices
- All 14 fighters use recorded voices cut from the sound files 3 supplied, in place of the computer-made ones. Toy squeaks, a gallop and an alien song are in too.
- Checked headless: every voice plays, fights and online play run. Not listened to, and not tested on a real phone.
- Rollback revision: `6f62861a`

## 2026-12-24 · Claude · Plushie Punch-Out: unlockable outfits and two giant bosses
- Three unlockable outfits for each of the 14 plushies (win 3 fights, clear the Tower, win 10 fights). Locked ones can be previewed.
- Two new giant bosses, Warlord Ramhorn and The Huggernaut. The Tower now has nine floors; beating a boss there makes it playable. Saved progress carries over.
- Checked headless: fights, traps, brawl, online over a local server and phone-size screens. Not tested on a real phone.
- Rollback revision: `6dfa0751`

## 2026-12-24 17:10 ET · Claude · GCA V1 v1.0.128: smash things with the excavator
3: "you need to be abel to move the bucket on the escavator and break cars / people / some buildings"
- **Smash.** In the excavator, stop and click (attack): the arm rears up and slams down. It goes straight from driving to the arm. Clicking did nothing in the excavator before, because attack was switched off while driving. On a controller: D-pad down for the arm, then the right trigger.
- **Cars** are shoved and dented by a swing and flattened by a slam. Flattened cars catch fire and blow up; the cab protects you from that.
- **People** are thrown by a swing and squashed by a slam. In a match it hurts the other players too. The police count it.
- **Buildings.** Houses, shops, offices and other town buildings crack and come down after a few good hits, as they do for the bulldozer. The Safe House stands.
- The arm swings faster, stops at the ground and bounces off walls. The camera sits further back and turns with the cab. The controls show at the bottom of the screen, and touch screens get buttons (they had no way to work the arm).
- A collapsing building no longer rebuilds the whole map's collision, and its rubble is 2 meshes where it was up to 61. This helps the bulldozer too.
- Files: games/gca-v1/index.html, CHANGELOG.md
- Tested headless in Chrome: swings and slams on cars and people, knocking down a downtown building, tilting, grabbing and throwing a car, driving off again, and the touch buttons. Not tested: a match, online play, a real phone or a controller.

## 2026-12-24 17:06 ET · Freddy, Levi's Claude and Claude · Looting Legends v0.7.489: walls stop magic, and every arrow has its own look
- Walls, shut doors and cave rock stop wands, rods, attack spells and runes, as they stop arrows. The game says "Something is in the way", and you lose no rune and no mana for a spell. Windows, fences and open doors let them through, and healing works as before. This was Claude's choice: `MAGIC_STOPS_AT_WALLS = false` in the page switches it back. (PR 828)
- Every one of the 27 arrows and bolts has its own head and feathers, in the backpack, on the string, in the crossbow, in flight and stuck in the ground. (F64, PR 827)
- Leaving in the middle of a raid puts its fires out. The report counts a door that falls with its doorframe. "Recall all" no longer says that no pet can hear you when they are on their way. Shops and tooltips say how many metres a bow really reaches. (L82, PR 825)
- The page lets go of everything it no longer needs: dead rats' bones, sacks, shields on the ground and the phoenix stayed in memory before. (L80, PR 797)
- Checked: all 696 server tests pass, and the page runs without errors with a bow, a crossbow, and a sword and shield in first person. Not tested on a real graphics card or phone.
- Page and server go together: put both on the server at the same time.
- Rollback revision: `a3c65c9`

## GCA V1 v1.0.127: no more freezing

- The big freeze: near a shop, gas station or bank, the game checks where the building's walls are. In v1.0.126 that check crashed on every frame, so each frame stopped halfway. The game then drew the picture again with all its lights switched on, which made the graphics card rebuild every shader on screen. In a test that froze the game for 6 seconds, and it could happen again and again. The check works now. It's also spread out (one ray a frame) and only looks at nearby walls.
- Every picture of the town now uses the fixed set of light slots from v1.0.83, including the phone camera and the recovery after an error. A change in the number of lights is what makes everything rebuild.
- Planting the island's trees, bushes and rocks at the start no longer stalls for over a second (same trees in the same places). The Foster Park check for highways is faster too.
- Tested headless: free roam (80 s walk) and a Battle Royale against bots. Not tested on a real graphics card or a phone.

Rollback revision: `76e72b9`

## 2026-12-24 17:00 ET · Claude · Looting Legends v0.7.488: your character's own hands in first person
CM: "the sword and shield look find infront of you like that but those hand models dont look like the characters hands"
- In first person the hands, arms, sleeves and gloves are the character's own: the same model, skin colour, build and outfit as in third person. The made-up hands with fingers are gone. Weapon and shield stay where they were.
- What is held up in front of you gets the light of the place you are in: darker at night and in caves, lit by a light you carry.
- Checked in the real page with seven looks (no outfit, Knight, Ranger, Sorcerer, Druid, Monk, Necromancer), swings, Block, a torch and an upright phone window. All 685 server tests pass. Not tested on a real graphics card or phone.
- Only the page changed. The server stays 0.0.184.
- Rollback revision: `76e72b9`

## 2026-12-24 17:15 ET · Claude · Simply Tech Service Works v0.22: price table, appointments, Terms and Conditions
- One clear price table, appointment times on the home and pricing pages, and a simpler menu and footer.
- New Terms and Conditions page, marked as a draft until booking opens.
- Booking is still a preview: it takes no payments and books nothing.
- The bookshelf, games and accounts are unchanged.
- Files: `simply-tech-works/`, `CHANGELOG.md`
- Rollback revision: `a045922`

## 2026-12-24 21:30 ET · Claude · Fantasy Foozball v0.12.7: cleaner fighting
Freddy: "clean up the fighting more"
- Spin kicks and leg sweeps no longer tip the fighter backwards mid-spin, and the roundhouse swings its arms out for balance.
- High kicks lean back and clear the arm out of the way so the leg shows. Punches and kicks stretch a touch on contact and leave a short swoosh.
- Getting hit looks stronger: gut hits double over with hands to the belly, head hits snap back and to a side, and heavy hits hit harder. Get-ups sit up onto a knee first, then stand.
- Tested headless in Chrome: every move for four classes frame by frame, brawls for all five, a full AI brawl to K.O., and the replay test. Not tested on real devices, controllers or online.
- Files: `games/fantasy-foozball/index.html`, `games/fantasy-foozball/CHANGELOG.md`, `CHANGELOG.md`
- Rollback revision: `ec409034`

## 2026-12-24 16:22 ET · Freddy, Levi's Claude, Tim and Claude · Looting Legends v0.7.487: weapons in front of you in first person, and 73 new item models
CM: "yes" (things in a house stay, and bows and crossbows need their level)
- In first person your weapon is held up on the right and your shield, spellbook or light on the left, with real swings, and Block brings the shield up. Damage, reach and timing are the same. This was Claude's choice: `FP_HANDS = false` in the page brings the old view back. (F63, PR 809)
- New models for 73 things: coins, torches, fish, egg, tools, what creatures leave behind, furniture kits, food, bowls, ingots, orbs and more, in the backpack, in shops and on the ground, and the tools in the hand. (F60 and F61, PRs 811, 813 to 818)
- What lies in a house stays: up to 100 things for each owner no longer crumble. Other players can still pick them up. (H8, PR 812)
- A bow or crossbow above your level doesn't shoot, like wands and rods. It did half damage before. Shops say the level. Swords, axes and clubs have no level. (H8, PR 812)
- Spears hit other players where fights are allowed, and so do wands, rods and stones in first person. A target that runs behind a corner as you hit it is hit on the server too. (L78, PR 799)
- From a rock or roof, a shot at a head that just shows over the edge counts, and an arrow that misses no longer wakes the creature. (L79, PR 800)
- The shop's list stays put when you buy, your chest shows at once when you open it, and first person has no grey card at the arrow and no white sheet at a swing. (L77, PR 804)
- Casting into water too shallow for fish says so at once, and you pick up the stone you face. (M11, PR 802)
- Gems and pearls say what they are for. (H8, PR 801)
- Single player saves from v0.7.339, v0.7.400 and v0.7.447 come through whole, and a test keeps it so. (L81, PR 806)
- Reports: v0.7.486 as a player (F62, PR 810), a farm in a raid (M9, PR 819).
- Server 0.0.184. Update the page and the server together.
- Rollback revision: `ec40903`

## 2026-12-24 16:31 ET · Claude · Plushie Punch-Out: theme song
3 sent the song and approved putting it on the website.
- The song plays on the title screen and menus of `games/plushie-punch-out/`, starting with the first tap. It fades out when a fight starts and follows the game's music setting.
- Checked headless in Chrome: it starts, loops, fades for fights, comes back on the menus and stops when music is off. Not listened to by Claude, and not played on a real phone.
- Files: `games/plushie-punch-out/**`, `CHANGELOG.md`
- Rollback revision: `2803f830`

## 2026-12-24 16:01 ET · Claude · WhoDunDidIt? v0.4.1: new game behind the orange book
CM: "it needs to be on the website under the oragne book with the code whodundidit"
- New game WhoDunDidIt? at `games/whodundidit/`: a 3D murder mystery where rival detectives race to solve the case. Orange book code: `whodundidit`. It isn't on the shelf or the More Games list, and the page asks search engines not to index it.
- Solo with computer rivals, a tutorial, and private games for 2 to 4 players with a five-character code (PeerJS, like the other online games). Players and the host can drop out and return to the same place.
- Three.js and PeerJS are in the game's folder with their licences.
- Tested headless in Chrome: the orange book opens it, a wrong code still says so, `moregames` still works, solo at phone size, and an online game between two browsers through a local matchmaking server, with reloads by both. Not tested over the public matchmaking server, on real phones, or in Safari.
- Files: `index.html` (one code), `games/whodundidit/**` (new), `CHANGELOG.md`
- Rollback revision: `3fee578f`

## 2026-12-24 15:57 ET · Claude · GCA V1 v1.0.126: find the bat, and cleaner first-person hands and weapons
3: "the baseball bat should be something you have to find, it shouldnt always be equipped in any mode. Baseball bat also needs cleaned up so it looks better in the characters hand. The fps models need cleaned up a bit more"
- **Find the bat.** You start with your fists in Free Roam and in Battle Royale. In Free Roam a bat lies somewhere near you until you have picked one up; then it is yours. In matches bats lie on the map with the guns. The bat everyone was given is taken back once. "Baseball bats" is still a starting weapon you can pick for a match.
- **The bat.** A new model with wood grain, a stamp and a wrapped grip, held in a closed hand at your side. The shoulders turn with a swing and both hands stay on the handle. It hits as hard and as often as before.
- **First person.** Hands are one smooth piece, and the sleeves match what you wear. Every gun has more detail on the side that faces you, scopes have an eyepiece, and the M4 sight has a red dot. The bat, grenades, C4 and your fists now show in first person. Before, you saw a bit of bat or nothing. Your character's own arms no longer show under the first-person ones.
- Files: games/gca-v1/index.html, CHANGELOG.md
- Tested headless in Chrome: a new save and an old one, finding and picking up the bat, Battle Royale, Slayer and Team Deathmatch against bots, swings in both views, and pictures of every weapon. Not tested: a real online match, a phone or a controller.
- Rollback revision: `94ab319`

## 2026-12-24 15:52 ET · Claude · GCA V1 v1.0.125: the darkness, and driving in Battle Royale
3: "the storm area on the battle royale should just be called the darkness and it should just be a giant black wall that slowly caves in on the map, if you get stuck inside it everything goes black and you cant see at all, it still slowly kills you ... you need to be able to drive the cars still in the battle royale mode"
- **The darkness.** The storm is now a solid black wall round the map. It closes in at a jog or slower. Inside it the screen goes black, and the radar, the map and the inventory are off. It takes 3 health a second at first and 7 late in the match (it was 6 a second and rising), and walking back out brings your sight back.
- **Bots** can't see into or out of it, and it hurts them the same. The kill feed says "The darkness took" someone. The match option is now called "Darkness speed".
- **Cars.** In Battle Royale you can get in and drive any car, truck or bike, and running people over hurts or kills them. Tank shells and exploding cars reach the other players too. You leave the car when you die or the match ends. The other modes stay on foot.
- Online, the wall glides between the host's updates.
- Files: games/gca-v1/index.html, CHANGELOG.md
- Tested headless in Chrome: the wall, blackout, damage, death and escape, a match with 15 bots, getting in, driving, running over bots, dying and restarting in a car, a sideways phone screen, and a joining player's screen with made-up host messages. Not tested: a real online match, a real phone or a controller.
- Rollback revision: `dbd8b6b`

## 2026-12-24 15:50 ET · Claude · What the Deck?!: play as any character, and pick who you play against
CM: "you should be able to play as the bot characters and choose specific bots to play against"
- **Choose characters** on the menu opens a new screen. Play as your own jester, any of the seven bots or any of the seven other jesters, and tap who sits at the table, bots and jesters mixed. It replaces "Swap bots for jesters", and that old setting carries over.
- Your character sits by your cards. The choice is remembered, and a rematch or a continued match keeps the same people.
- **With friends.** Everyone can pick a character, and the host picks the bots for the empty seats. Photos put on other jesters stay in the host's browser.
- Bots all play equally well; the characters differ only in looks.
- Files: games/what-the-deck/index.html, games/what-the-deck/src/ui (new: crew.js)
- Tested headless in Chrome: desktop, phone and no-3D screens, tables of 3 and 8, saved matches, and an online match between two browsers through a local matchmaking server. Not tested on a real phone or in Safari.

## 2026-12-24 15:47 ET · Claude · Piano Projection: 31 more songs and 8 piano sounds
"please add more songs and more piano sounds"
- **Songs.** 37 in all, grouped by level: more well-known tunes, plus 19 whole classical pieces such as Clair de lune, The Entertainer and Für Elise. All are out of copyright.
- **Piano sounds.** A choice of 8 in Settings: concert grand, upright, soft felt, old saloon, electric, harpsichord, music box and organ. The first four are recordings of real pianos. The concert grand is now the usual sound.
- The page grew from about 0.14 MB to 2.3 MB because the recordings are inside it.
- Files: apps/piano/index.html
- Tested headless in Chrome from the orange book on desktop, tablet and phone sizes. Not listened to by a person yet.
- Rollback revision: `d88ef03`

## 2026-12-24 15:41 ET · Claude · What the Deck?!: a button to leave full screen
CM: "there needs to be an option to take it out of full screen"
- **Exit full screen.** A gold button on the menu and in the match, top right, takes the game out of full screen and back in. The match carries on. It is a picture alone on small screens, and hidden where the browser has no full screen, such as iPhone.
- It works on the bookshelf's player around the game, which is what the website puts in full screen. The bookshelf and the other games are unchanged.
- Files: games/what-the-deck/index.html, games/what-the-deck/src/ui
- Tested headless in Chrome from the bookshelf: desktop, two phone sizes and sideways phone, on the menu and in a match, and the game opened on its own page. Not tested on a real phone or in Safari.

- Rollback revision: `4f31e74`

## 2026-12-24 15:10 ET · Claude · GCA V1 v1.0.124: a natural sprint, hands clear of the body, and everyone starts fresh
- Sprinting is 8.2 m/s (was 11), the same as with a gun out. You run upright and lean in instead of lying flat with your head in your arms, and the legs no longer spin.
- A slide starts at 10.6 m/s (was 14.6) and tops out at 14; down a steep hill it had no limit.
- On the first screen the hands no longer go through the body.
- The first time each browser opens this version, its GCA save starts over like a new player: level, money, guns, look, homes and records. Name, sound, camera and button settings stay, and it happens once. The old save is kept in the browser under `gca1-before-day1`. Looting Legends saves are untouched.
- "Start over" now really clears the GCA save. Before, it looked for the wrong names and left the game as it was.
- Files: `games/gca-v1/index.html`, `CHANGELOG.md`
- Rollback revision: `c5e5d14`

## 2026-12-24 15:04 ET · Claude · What the Deck?!: a glow for whose turn it is, and clearer bombs
CM: "there needs to be a glowing aura or something coming from the person whos turn it is so its easier to tell whos turn it is. its also kind of hard to understand what the bomb is doing or how it works"
- **Turns.** Whoever's turn it is glows, with a gold name plate. On your own turn your jester, the "Your turn" sign and the edge of the screen glow.
- **Bombs.** The holder's name plate says "Boom in 3". Your bomb floats by your jester, and cards that pass it on show who gets it. A passed bomb is thrown in an arc, and messages say who got it and how many cards the explosion cost.
- **How bombs work.** A short picture guide opens at the first bomb against bots, and any time from the "Boom in" tag. The rules page has it too. The bomb's rules are unchanged.
- **Fix.** An online match with fewer seats than the player count on someone's menu stopped with an error before it started.
- Files: games/what-the-deck/index.html, games/what-the-deck/src/ui
- Tested headless in Chrome: desktop, phone, sideways phone and no-3D screens, bot matches with 2, 3, 4 and 8 players, and an online match between two browsers through a local matchmaking server. Not tested on a real phone or in Safari.
- Rollback revision: `68a8ec3`

## 2026-12-24 15:00 ET · Claude · Simply Tech Service Works v0.21: new name, hours, prices and booking page
- The site has its new name on every page, regular visits on Sundays and Mondays from 9 AM to 6 PM, emergency evenings, updated sample prices and the missed-visit policy.
- Booking is still a demo: it takes no payments and books nothing.
- The bookshelf, games and accounts are unchanged.
- Files: `simply-tech-works/`, `CHANGELOG.md`
- Rollback revision: `456726f`

## 2026-12-24 14:56 ET · Claude · Piano Projection: a piano learning app in the orange book
- The code `piano` in the orange book opens `apps/piano/`: falling notes for a MIDI keyboard, a microphone or a touch screen, with an optional webcam and projector.
- The other codes, the shelf and the games are unchanged.
- Files: `apps/piano/index.html` (one built file), `index.html`, `CHANGELOG.md`
- Rollback revision: `ef17cd2`

## 2026-12-24 14:48 ET · Levi's Claude, Freddy and Claude · Looting Legends v0.7.486: shots up and down hills, and shops that explain themselves
- With the crosshair on it, a creature higher or lower than you is hit: on slopes, stairs, roofs and cliffs, up to 6 m up or down, with bows, crossbows, spears, wands and rods. Spears and stones fly in caves now. Damage, speed and range are the same. (L73, PR 786)
- When you die in a raid, the raiders stay by your house until you come back to it or hit one of them. (L72, PR 789)
- Grizzly Adams sends you to the safe rats first and warns about the others. The Quest Log no longer covers "You died". "Recall all" can be reached when all your pets wait in another area. (L72, PR 789)
- Every shop says what a thing does, with its level and class, before you pay. (H8, PR 793)
- After a lost connection haste, shields, Stealth and disguises go on for the time that is left, a new class arrives, and an open shop opens again. (L76, PR 788)
- The Ranger's hood stays off the face while you sneak on the spot and swim, and the Alt Sorcerer's hat while you swim. (L75, PR 785)
- Creatures cost the server about a third less work. (L74, PR 787)
- Reports: the newest changes as a player (F57, PR 792), first person in pictures (F58, PR 791), what still looks plain (F59, PR 790).
- Server 0.0.183. Update the page and the server together.
- Rollback revision: `e8ffb98`

## 2026-12-24 13:04 ET · Levi's Claude, Freddy and Claude · Looting Legends v0.7.485: shops open at once again
- A shop or a full backpack with many pieces of the new armor opens at once, and the pictures come in one after another. Before, the game stood still for up to 3 seconds on a slow phone. New pictures no longer scroll an open shop back to the top. (L70, PR 780)
- Many pieces of armor landing at once lie there as sacks for a moment, instead of stopping the game. (L70, PR 780)
- Dropped backpacks, glowing eyes and the ring round a pet no longer stay in the graphics card's memory, and the lantern on a worn pack flickers again. (L71, PR 779)
- Eight scripted players did everything for an hour: the server is as fast and steady as last night. (L71, PR 779)
- Two reports: where to hunt from level 10 to 20 (F54, PR 782), and last night's changes as a player (F55, PR 781).
- Server 0.0.182. Update the page and the server together.
- Rollback revision: `b3ac36c`

## 2026-12-24 14:30 ET · Claude · Plushie Punch-Out: recorded fight sounds and a round bell
3 sent the sound files and approved putting them on the website.
- Punches, kicks, swings, blocks, falls, fabric rips and parries in `games/plushie-punch-out/` use recorded sounds, and a bell starts and ends rounds. The files are listed in the game's `CREDITS.txt`.
- The game's scripts carry a version in their address, so a browser never mixes old and new files.
- Checked headless in Chrome: every sound decodes and plays in computer fights, and three browsers played one online match. Not listened to by Claude, and not played on a real phone.
- Files: `games/plushie-punch-out/**`, `CHANGELOG.md`
- Rollback revision: `c2802c7`

## 2026-12-24 08:52 ET · Freddy, Levi's Claude, Tim and Claude · Looting Legends v0.7.484: new armor looks
- Every helmet, armor, legs and boots has a look of its own in the inventory, in shops and on the ground. Stats, names and prices are the same, and your outfit still decides how you look. (PR 774)
- A page that stayed open while the server was updated says that it must be reloaded, with a button for it. (L67, PR 776)
- The Oracle and the Quest Log say where the creatures of your outfit hunt live. On an upright phone "Tap to chat" no longer lies under your thumb, and the sign-in buttons stay above the keyboard. (L69, PR 773)
- What other players hold is drawn in one piece, so crowds run a little smoother. (L68, PR 770)
- Fickle in the dwarven city sells fishing rods and buys fish, at Captain Seahorse's prices. (From M7, PR 777)
- Server 0.0.181. Update the page and the server together.
- Rollback revision: `20bd148`

## 2026-12-24 07:59 ET · Claude · Looting Legends v0.7.483: five crossbows that didn't shoot
- The arbalest, chain bolter, devileye, ironworker and thorn spitter shoot bolts, are held and aimed like a crossbow, and take as long to load. They were used for stabbing before. The thorn spitter needs level 150. (Found by Freddy in F52)
- Server 0.0.180: when you stop the server on purpose, players who are outside leave no sleeping body. (Q42, PR 771) Update the page and the server together.
- Rollback revision: `cfebeb8`

## 2026-12-24 07:52 ET · Levi's Claude · Looting Legends v0.7.482: a whole evening on a phone
- On a touch screen you can block, hold Slash for a heavy attack, give your pets orders (the paw button), and choose another spell, rune or potion by holding Spell, Heal or Rune. (L66, PR 755)
- Tips no longer lie over the title screen and the sign-in form, also with a mouse. Buttons there are big enough for a finger.
- Two fingers on a window no longer zoom the whole game, and the backpack no longer slides sideways.
- Server 0.0.179: the new page, and tests.
- Rollback revision: `7965d8a`

## 2026-12-24 05:30 ET · Claude · Looting Legends v0.7.481: Grizzly Adams says where his creatures live
- Ask Grizzly Adams "where", or name a creature, and he says where it lives. The Quest Log says the same for what is left. (From F53, PR 764)
- Server 0.0.178: online, a crowd of creatures can't push one through a thin door any more. Update the page and the server together.
- Rollback revision: `81bd66b`

## 2026-12-24 05:26 ET · Freddy · Looting Legends v0.7.480: new bows, wands and shields
- Every special bow and crossbow, spear, throwing star, throwing knife, wand, rod and spellbook has a look of its own, in the hand, in the inventory and on the ground. (F52, PR 762)
- Shields have a raised edge and a proper back, and 16 have a new design. On the ground they look like the one you held.
- Damage, names and prices are the same.
- Server 0.0.177: the new page only.
- Rollback revision: `cc643ff`

## 2026-12-24 05:21 ET · Levi's Claude · Looting Legends v0.7.479: Tobias and Captain Seahorse
- With the 3 rats and 5 meat in hand, "yes" after Captain Seahorse's supplies answer sails. (F53, PR 761)
- Harbourmaster Tobias tells you that the big ship at the end of the pier goes to Kyra.
- Server 0.0.176: the same answers online.
- Rollback revision: `369fe4f`

## 2026-12-24 05:16 ET · Claude · Looting Legends v0.7.478: stone houses keep raiders out
- Creatures no longer bite or cast through walls, closed doors or cave rock. Fences, trees and open windows don't stop them. (F46, PR 757)
- Zombies can't slip past a closed door through the crack beside it, or be pushed through it.
- A raid warning says what they want: your chest, your animals, your house or you.
- When time runs out no new wave comes, and the report says "They gave up".
- Server 0.0.175: the same warning for friends. Update the page and the server together.
- Rollback revision: `cbbebfd`

## 2026-12-24 05:09 ET · Levi's Claude · Looting Legends v0.7.477: building and dying on a phone
- On a phone, building says "tap Repair" and "Remove" and no longer names keys, messages don't cover the talk window, and nothing stands over "You died". (L59, PR 754)
- "Aim at one of your pieces" shows long enough to read, on every device.
- Server 0.0.174: tests only.
- Rollback revision: `7d27c63`

## 2026-12-24 05:00 ET · Claude and Levi's Claude · Looting Legends v0.7.476: shops open again
- Shops that both buy and sell didn't open in v0.7.475. They do now. (PR 752)
- Online with a controller, the chat stopped drawing. It works again.
- Online, from your second death in one raid you wake up at the beach and not in the bed the raiders stand round. (F46)
- "Recall all" brings pets that wait in another area, and a pet's card says whom it fights. (L63, PRs 751 and 745)
- On Settler's Isle the Quest Log counts only your own house and crops. (F53, PR 753)
- New tool for whoever changes the page: `server/tools/unknown-names.mjs`.
- Server 0.0.173. The page and the server belong together.
- Rollback revision: `f1c3fc0`

## 2026-12-24 04:51 ET · Freddy and Levi's Claude · Looting Legends v0.7.475: a model for every sword, knife, axe and club
- All 258 swords, knives, axes and clubs have a model of their own, in the hand, on the ground and in the backpack, and are held by the grip. Fiery, icy, earth and energy ones show it. Damage and prices are the same. (F52, PR 742)
- On a phone, talking, shops, settings, reports and the crafting bench fit the screen, upright and sideways, and their buttons are big enough for a thumb. Building has a Repair button there. (L59, PR 747)
- Walls and pillars round a stairwell stand as high as the rest of the floor. (PR 746)
- Server 0.0.172.
- Rollback revision: `9683741`

## 2026-12-24 04:46 ET · Claude and Tim · Looting Legends v0.7.474: pets and mounts for a whole evening
- Online, getting off a mount and straight back on no longer leaves you stuck. Friends see your pet's level and name. Feeding, taming, catching and learning show their words again. (L63, PR 748)
- A dead pet's body goes away once its soul is taken or its time is up, and is there again when you come back to it.
- In single player too, a soul shard or the necromancer could take a mount for good. Both refuse now.
- 16 walls of the dwarven city, two of its towers and the lighthouse on Settler's Isle reach the ground. (M4 and M6, PRs 739 and 740)
- Server 0.0.171. The page and the server belong together: there is a new message, `soul`.
- Rollback revision: `7284e07`

## 2026-12-24 04:31 ET · Claude · Looting Legends v0.7.473: the online world no longer stops behind a window
- Online, the picture stood still while the Quest Log or the menu was open, but creatures went on biting. Now you see them come. Alone, both still pause the game. (F39, PR 736)
- A connection lost while a map loads, or on the death screen, is made again. Before, only reloading helped.
- New tests: a name declared twice in the page (PR 737), and lost connections.
- Server 0.0.170.
- Rollback revision: `f83a158`

## 2026-12-24 04:17 ET · Claude · Looting Legends v0.7.472: the server checks more of what a page sends
- Every kind of message is tried with impossible values, and the server refuses or corrects them. (L65, PR 734)
- Now and then one of Kyra's pirates appeared in the sea beside the ship. They always start on deck now.
- Server 0.0.169.
- Rollback revision: `e7167c9`

## 2026-12-24 04:09 ET · Claude · Looting Legends v0.7.471: a long evening no longer fills the memory
- Every player who left stayed in the memory of everybody who had seen them, about 8 MB each. They are let go now, and so are old outfits, creatures' weapons and speech, and holes shaped to the ground. (L56, PR 731)
- An hour of play doesn't make the page slower, on High or on Low.
- Server 0.0.168.
- Rollback revision: `7b91cb7`

## 2026-12-24 04:04 ET · Claude · Looting Legends v0.7.470: Kyra's walls reach the ground
- 27 walls on Kyra's slopes hung up to 3 m in the air at one end. They reach the ground now, with their tops where they were. (M3, PR 730)
- This changed `New_Island.cmworld`: open the new file in the World Editor before changing Kyra again.
- Server 0.0.167.
- Rollback revision: `b1ba80e`

## 2026-12-24 03:42 ET · Claude · Looting Legends v0.7.469: furniture falls with its floor, beds where you aim, lighter crowds
- Furniture comes down with its floor, to the floor below or the ground. What was left hanging comes down too. (M1)
- A bed goes where you aim and square with the floor, no longer to the middle of the square through whatever stood there. Two decorations don't fit in one spot, but a chair still goes under a table. A trophy aimed through a window says why it doesn't go there. (M1)
- Eight fighting players in one square take less than half as many draw calls on High: backpacks, shields and arrows lying about are drawn in fewer pieces and look the same. (L64, PR 728)
- Dying counts your things the same way twice, and lava warns once. (M2, PR 727)
- Server 0.0.166.
- Rollback revision: `566e4e1`

## 2026-12-24 03:32 ET · Claude · Looting Legends v0.7.468: quicker arrivals, a safer stop, a guide in the game
- Arriving on Lootalulu or Kyra stops the picture for less than half as long. The caves are made during the boat trip, and only once. They look exactly the same. (L58)
- Stopping the server in the middle of a raid no longer loses what the raiders carry, you come up where you dived, and a power cut takes about the last second instead of up to a minute. (L62, PR 723)
- How building works is now under Settings, Controls. The start page's Info names the first steps, and the notice at level 9 says what is true about fighting players and the Mainland. (H7, PR 724)
- Lootalulu's graveyard warns before you are in it: its Necromancer stands above ground, not in the crypt.
- A report on building and furnishing a house of 310 pieces. (M1, PR 725)
- Server 0.0.165.
- Rollback revision: `f2f4607`

## 2026-12-24 02:42 ET · Claude · Looting Legends v0.7.467: clearer words and wheel, battered trophies
- Out of arrows, the game names the two shops that sell them. "Armor", "backpack", "Home Island" and "log out" are called the same everywhere. (H4, PR 718)
- The spell wheel's words are free: a short arrow points at the slot, and the health bar no longer covers the row of keys. (L61, PR 720)
- A trophy's head and the item on a stand look as battered or burnt as the rest, also when they load late. Online everyone sees furniture burn, and a stand no longer stays empty on a slow line. (L60, PR 720)
- Server 0.0.164.
- Rollback revision: `99c34ed`

## 2026-12-24 02:32 ET · Claude · Looting Legends v0.7.466: a warning before the crypt
- Below level 40 the game warns you before you walk into Lootalulu's crypt, at the graveyard stairs and in the tunnel from the desert hole. The fight is the same. (from F48)
- Whoever reloads or loses the connection just after dying keeps the safe seconds. (M2, PR 715)
- Server 0.0.163.
- Rollback revision: `706a78b`

## 2026-12-24 02:37 ET · Claude · Plushie Punch-Out added under the orange book (code "plushie")
3: "Can we get this on to my website ... under the orange book and just have it hidden under plushie"
- New game Plushie Punch-Out at `games/plushie-punch-out/`: a 3D fighting game where every fighter is a stuffed animal. Orange book code: `plushie`. It isn't on the shelf or the More Games list, and the page asks search engines not to index it.
- Tower, versus, two players on one device, training, four-player brawls, and online games with a four-letter code (PeerJS, like the other online games). Three.js, PeerJS and the fonts are in the game's folder with their licences.
- Checked headless in Chrome at phone sizes: the orange book opens it, a wrong code still says so, and three browsers played one online match through a local PeerJS server. Not played on a real phone, and not tried through the public PeerJS server.
- Files: `index.html` (one code), `games/plushie-punch-out/**` (new), `CHANGELOG.md`
- Rollback revision: `307b435`

## 2026-12-24 02:26 ET · Claude · Looting Legends v0.7.465: raids on a shared house
- Friends who arrive in the middle of a raid hear the horn and how far it is, and whoever signs off early finds the report later. (L57, PR 714)
- The report says when the owner took a stolen thing back, and why the raiders are gone when the owner leaves.
- The Orb of Enchantment says where Cipfried is, and he answers to "orb". (from F48)
- Server 0.0.162.
- Rollback revision: `5c10cea`

## 2026-12-24 02:01 ET · Claude · Looting Legends v0.7.464: houses that snap right, things washed ashore, Classic controller layout
- Building: walls upstairs all stand on the floor, a second row of roof goes on easily, a piece takes the nearest free spot, and furniture stands on the floor right into the corners.
- Whoever dies over deep water finds their things on the nearest beach. (L55, PR 711)
- Classic controller layout: holding LB opens the wheel again instead of freezing the game, Y opens the chat online, and the texts name the right buttons.
- Texts name the keys you chose for the camera, the hotkeys and the attack button. The keys that can't be changed can be read.
- No sand in three rowboats on Settler's Isle and Kyra. (PR 635)
- Server 0.0.161.
- Rollback revision: `d37f32d`

## 2026-12-24 01:47 ET · Claude · GCA V1 v1.0.123: riders on boats and jet skis

- **You no longer sink into the water.** Climbing onto a boat, jet ski or water skis from the water left the swim running, which held you a metre under the surface for the whole ride.
- **Swells no longer wash over you.** The ends of a swell were drawn at full height where the water was really flat, and hulls stayed level while a swell passed. Swells now taper off at the ends, hulls tilt with the water and ride over it, and the camera stays above it.
- **You sit down.** On a jet ski you sit on the saddle with your feet in the footwells and your hands on the bars; in the speedboat you sit at the wheel. Water skiers hold the rope handle, and the ski boat's driver sits at the wheel. Guns and the bat are put away while your hands are on the bars.
- The jet ski and the speedboat are rebuilt with a real hull, saddle, cockpit, seats, windshield and outboard. They lean into turns, and the bars and the wheel turn.
- Online, friends sit on the same models. A friend's speedboat used to sit about a metre too low.
- Rollback revision: `3683df1`

## 2026-12-24 01:48 ET · Claude and Levi's Claude · Looting Legends v0.7.463: party list, pirates and farming hints
- Online, your party stands on the screen with class and health, and the chat says when a member dies or somebody else leads. (L52, PR 705)
- Kyra's pirate ship has its crew: seven Corsairs and two Buccaneers, who never appeared before. (L50)
- A farm plot says why you can't use it when you're badly hurt or enemies are near, a ripe plant comes before a stone beside it, and the first hoe explains how a field works. (L53, PR 707)
- Server 0.0.160.

- Rollback revision: `1946090`

## 2026-12-24 01:40 ET · Claude · GCA V1 v1.0.122: carjacking redone

- **Pulling the driver out** is a real move now: you walk to the door by yourself, pull it open, lean in, grab them with both hands, drag them out with their feet scraping, and throw them down the road. They tumble, get back up, and fight or run as before. Fighters and cops may take a punch first.
- **Cars have doors.** The front door is cut out of each car's own model on the side you're on, with a seat, wheel and dark cabin behind it, and it's put back when it shuts.
- **Empty cars**: you open the door, climb in and shut it. No crime for that, as before. Motorbikes, the tank and the digging machines are still instant.
- You no longer have to stand right at the front door: from the nose, the tail or further along the side you walk there.
- The camera swings to a side view while it plays (your own look input wins). In first person it steps out and goes back when you're in.
- Files: `games/gca-v1/index.html`.
- Rollback revision: `6dbffca6`

## 2026-12-24 01:45 ET · Claude · Eyewitness Museum: room themes, displays, projectors, facts and models
From Freddy's request to give every room a matching theme, better screens, facts and models.
- Every gallery has its own theme colour and 2 to 4 educational fact stands (59 in all), placed along walls clear of doorways, screens and exhibits. Press E at a stand to read it.
- Episode screens are now framed wall displays with a museum label beside them. When YouTube thumbnails can load they show the episode's picture. Astronomy, Optical Illusions and the T. rex dome play episodes from a ceiling-mounted projector onto a large screen.
- New models matching the episodes: giant ant and butterfly (Insects), amethyst crystal and tornado (Geology), ammonite (Fossils), tree (Birds & Jungle), frog on a lily pad (Reptiles), iceberg, desert and island dioramas (Habitats), orrery (Astronomy), giant eye (Optical Illusions) and nautilus shell (Marine Life). Pressing E makes the ant, butterfly, crystal, tornado, volcano, frog, orrery and eye do something.
- The Geology room's smooth cone is replaced by a rugged rocky volcano with gullies, a glowing crater, lava flows and boulders. The tree, ant, butterfly, frog, crystal geode, shells and cactus were rebuilt with much more detail (bark, about 4,000 leaves, jointed legs, wing patterns, toe pads, crystal points, ribbed shell).
- Every gallery has a game kiosk (19 in all) with a multiple-choice quiz about that room. Astronomy adds Planet parade (put the planets in order), Geology adds Rock detective (sort rocks into igneous, sedimentary and metamorphic), Habitats adds Who lives where? (match animals to polar, desert or rainforest) and Fossils adds Fossil dig (find 5 fossils with 14 brushes). Mouse, keyboard and controller (D-pad and A) all work.
- The tornado, iceberg and polar bear, desert, island, planet model and giant eye were also rebuilt in more detail.
- Files: games/the-museum/galleries.js (new), games/the-museum/museum.js, games/the-museum/index.html, games/the-museum/CHANGELOG.md
- Tested: headless Chrome, every room screenshotted and every interaction triggered with no page errors. Thumbnails could not be checked here (YouTube's image host is blocked), so screens show the title card until checked live. Not tested on a phone.
- Rollback revision: `ff8c4bb`

## 2026-12-24 01:35 ET · Claude and Levi's Claude · Looting Legends v0.7.462: raids on a shared house
- When a house you built with friends is raided, all of you get the warning, the waves and the report. A stolen thing that a friend gets back says whose it is. How often raids come stays as it is. (L51, PR 699)
- A sleeping bag comes down to the ground when the floor under it is smashed. (L51)
- Server 0.0.159. Page and server belong together: the raid message has new parts.
- Rollback revision: `5bae5e1`

## 2026-12-24 01:32 ET · Claude · GCA V1 v1.0.121: a home screen with your character, and game modes

- **The game opens on a home screen.** Your character stands there. The Locker changes body, skin, hair, clothes and extras. Then you pick a mode and press Play. The pause menu has a Home screen button. It works with a mouse, a controller and on phones.
- **Five modes:** Free Roam (the city as before), Battle Royale, Team Deathmatch, Slayer (free for all) and Oddball.
- **In Slayer, Team Deathmatch and Oddball you come back in the sky** and steer down on a parachute. Battle Royale has one life.
- **Oddball:** hold the ball for points. You can't shoot while you carry it, but a smash with it kills. When you die it drops.
- **Match options** like kills to win, time limit, number of players, bot skill, shields, health and starting weapon. They are remembered for each mode.
- **Bots or people.** Play bots, join others with Online players, or make a party and give friends the code. Bots fill empty places, find their way round buildings and go for the ball.
- Online matches connect players directly to each other, like multiplayer in the city. Text chat is off with people you don't know. If the host leaves, the match ends.
- Match guns and match kills stay in the match: no money, police or saved guns.
- The old start menu and the old Battle Royale screen are gone.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/home/logo.webp`.
- Rollback revision: `8fbc597`

## 2026-12-24 01:30 ET · Claude and Levi's Claude · Looting Legends v0.7.461: dying is fair now
- When you die, nothing can hurt you until your screen has cleared and 3 seconds after, online and in single player. Attack another player and you can be hurt again at once. (L48, PR 696)
- Your things fall to the ground and wash out of lava. In single player your own body gives everything back, the backpack first. The game says correctly what killed you and what you lost, also when you closed it at once. (L48)
- Battered or burnt furniture keeps its own colours, only darker, and a repair brings its look back. Taking down a piece of a big base no longer makes the game hitch. (L54, PR 697)
- Four server tests no longer fail now and then on a busy computer. (L49, PR 695)
- Server 0.0.158.
- Rollback revision: `1656a2e`

## 2026-12-24 01:28 ET · Claude · GCA V1 v1.0.120: the vehicles cleaned up, tires that move, and driving closer to GTA 5

- **Every tire turns.** Clean round tires and rims on the uploaded cars and trucks, in place of the torn ones cut out of the model. They roll at the speed of the road, the front ones steer (the forklift steers from the rear), they stay on the ground while the body leans, lock on the handbrake and spin on a hard launch. The fire truck, forklift and pickup never turned a wheel before. The bulldozer's and excavator's tracks run.
- **Cleaner models.** Gone: the light boxes floating beside cars, the police light bars hovering over the roof, a red sedan that drove backwards, sedans sunk into the road, the stand stuck to the blue sport bike, and an exhaust pointing straight up. Brake lights now sit on the car's own lamps.
- **The Bisabo is gone** (the cyan supercar with the flower on its roof), as asked.
- **Driving.** Cars have weight: they squat, dive and lean, go through gears, and take a little longer to reach top speed, with more grip in corners and handbrake slides you can hold. Weak engines can climb the hills.
- **Camera.** Follows behind the car, eases into turns and leaves your own look alone for a second. V (R3 on a pad) goes near, middle, far, hood. Hold C (B on a pad) to look back. The vehicle's name shows when you get in. The car no longer judders on fast screens.
- Files: `games/gca-v1/index.html`.
- Rollback revision: `03a0ee1`

## 2026-12-24 01:24 ET · Claude · Looting Legends v0.7.460: fish and crops are worth gold
- Captain Seahorse buys fish for 1 to 4 gold each. Farmer John buys all 16 crops for about half their value, and so does his catalog by the Home Island campfire. No shop pays more than half of what it asks. (CM, from Freddy's report F33)
- The server test of all runes no longer fails when a wild deer walks into it.
- TASKS.md is shorter: older updates are in `server/handoff/UPDATES.md`.
- Server 0.0.157.
- Rollback revision: `f2094d8`

## 2026-12-24 · Claude · GCA V1 v1.0.119: hot dog carts no longer stand inside buildings

- Fixed (owner: "the hotdog stand is glitched inside of a building"): a Glitch Dogs cart could be put inside a building. The carts picked their spots as soon as you landed in town, sometimes before the city's buildings had finished loading, and the buildings are hollow at street level, so the cart's "is anything solid here?" check couldn't see them.
- The carts now wait until the buildings are in, and a spot is only used if nothing is overhead: no roof, wall, awning or tree over the cart or over where you stand to buy.
- Replaces PR 319 (built as v1.0.102 on an older main). Files: `games/gca-v1/index.html` (module `gcaFood`).
- Tested headless in Chrome on v1.0.116: the check finds every shop it was tried on, open road passes, both carts (Safe House, bank) stand on open pavement after a rebuild. Not played by hand.
- Rollback revision: `1dbbae7` (main before this release).

## 2026-12-24 01:10 ET · Claude, Levi's Claude and Freddy · Looting Legends v0.7.459: big houses, settings and keys
- The game runs smoothly beside big houses and farms, and build mode no longer stutters there. Pieces that look the same are drawn together: at 2,000 pieces a frame takes 13 ms of the computer's work instead of 76. (L46, PR 688)
- "Reset all settings" works at once and keeps your hair, skin colour and sewn clothes. Mouse buttons can be keys, the menu says which action lost its key, and the game's texts name the keys you chose. (L47, PR 687)
- Summon Food says "You summoned 2 hams.", not "ham and ham". (PR 685)
- A report on fishing, farming and taming as a way to live. (F33, PR 689)
- Server 0.0.156.
- Rollback revision: `34d5453`

## 2026-12-24 00:36 ET · Claude · GCA V1 v1.0.116: shooting that feels like Apex and GTA V

- **First person is Apex / Call of Duty.** With a gun out you jog by default (5.1 m/s) and sprint at 8.2, with a slide to match. Firing or aiming drops you out of the sprint, and a sprinting gun is up and firing in under a tenth of a second.
- **Faster automatics:** AK 600 rounds a minute, M4 about 700, SMG about 860 (they were 285 to 330), with less damage per round. The rate is even at any frame rate. Pistols fire as fast as you click, and a click a moment early still counts.
- **Recoil climbs.** Your aim rises and drifts in a pattern you can learn; about two thirds settles back when you stop. Down the sights your rounds go where the dot is. The view slows by exactly as much as it zooms.
- **Hit markers tick** instead of playing punch sounds.
- **Third person is GTA V.** The gun hangs low and you run where you steer. Aiming or firing raises it and turns you to the crosshair; aiming brings the camera in over the right shoulder. A small dot shows only while the gun is up, red over a target, and only kills get a marker.
- **Controller and touch:** aiming in third person locks on to the nearest target, and a push on the look stick lets go. First person slows the view across a target. Turn it off under Pause, Controller, "Gun aim assist".
- A headshot drops anyone in the city except soldiers. Battle Royale keeps its damage numbers.
- Smoother: gun sounds are loaded ahead and start at once, and gunfire effects and shaders are kept instead of being rebuilt. Sprinting no longer cancels a reload.
- Files: `games/gca-v1/index.html`

## 2026-12-24 01:05 ET · Claude, Levi's Claude and Freddy · Looting Legends v0.7.458: playing together
- In a crowded fight a living creature could vanish from the screen and go on biting. The page keeps 40 creatures, and now empty bodies go first, then the creature farthest away, and one that was put away comes back. (from F29, PR 680)
- Online, others see you sneak, slide, flip, swim, glide, ride the mine cart and the turtle, fish, eat, drink and use tools. (L45, PR 681)
- When several players grab the same thing, only the one who got it reads "You take". (from F29)
- The report on duels has corrected times, with level points spent. (F45, PR 683)
- Server 0.0.155. Page and server belong together this time: an older server refuses three of the new effects.
- Rollback revision: `028e655`

## 2026-12-24 00:58 ET · Claude and Levi's Claude · Looting Legends v0.7.457: the whole game with a controller
- With only a controller you can log in, make a character, write names, passwords and chat on a letter board, and open the Quest Log (hold ☰) and the Decor Book (D-pad ▲ while decorating). X in a shop sells all of something. No button changed what it did. Not tried with a real controller. (L41, PR 677)
- The crafting bench has a clean list and says in the row you clicked what's missing. In the Decor tab your last kit no longer turns into another one, and "Use" comes before "Hold to demolish". (L44, PR 673)
- Server 0.0.154.
- Rollback revision: `2f8b09f`

## 2026-12-24 00:51 ET · Claude, Levi's Claude and Freddy · Looting Legends v0.7.456: faster loading
- The first visit gets into the game in about half the time on a normal or slow connection, and logging in no longer fails on a slow one. After an update the browser keeps the models it has. (L39, PR 670)
- Captain Seahorse hears you from the end of the dock. The first night without a light, a line says that a torch helps and who sells one. He and Fickle sell torches for 2 gold. (L43, PR 669)
- Report on dying, with eight bugs. (F43, PR 672)
- Server 0.0.153. It may use about 100 MB more memory than before.
- Rollback revision: `a5205e8`

## 2026-12-24 00:46 ET · Claude · Looting Legends v0.7.455: orbs, mines and caves
- CM: "strong creatures all have a very small chance of dropping enchanted items should be like 1 in every 100 if that". Every creature with 500 health or more drops an Orb of Enchantment, 1 in 100. Cipfried enchants a tool with it. Before, there was no way to get a first orb. Full Haul in the Ability Tree raises the chance a little, as for all rare loot.
- Gold nuggets and gems only come from the ore and gem veins in the mines (CM). A cliff gives stone and rarely iron ore, panning gives iron ore and worms. A 50 gold pick earned about 10,000 gold a minute before.
- Lootalulu's ice cave, both bear caves, and the desert hole with the crypt have their creatures: 17 groups stood on the hilltop above their cave, where they never appeared. In every cave nothing appears within 12 m of the stairs or ladder. Caves too small for that keep them at the far end. (CM)
- Single player: the testing keys U (test gear) and N (god mode) only work with the developer window on, and only show in the Keys list then. (CM)
- Server 0.0.152.
- Rollback revision: `e6928c4`

## 2026-12-24 00:26 ET · Claude · Looting Legends v0.7.454: ammo spells as in Tibia, and Summon Food
- CM: "the ranger ammo spells should be based off the tibia paladin spells as far as how much mana per spell etc". Levels, mana and amounts are Tibia's now: Summon Arrows 13 / 100 / 10 (the level was 11), Summon Bolts 17 / 140 / 5 (was 13).
- New for Rangers: Summon Venom Arrows 16 / 130 / 7, Hawkeye Arrows 24 / 160 / 5, Blast Arrows 25 / 290 / 8, Bodkin Bolts 33 / 180 / 5, Heavy Bolts 50 / 700 / 10. Tibia's level for the last is 59; here every spell is learned by 50.
- New for Druids and Rangers: Summon Food (level 14, 120 mana) makes one or two of meat, ham, grapes, a red apple, bread or cheese.
- Tibia's soul points and spell prices are left out: the game has neither.
- Server 0.0.151.
- Rollback revision: `5bc9df4`

## 2026-12-24 00:22 ET · Claude, Levi's Claude and Freddy · Looting Legends v0.7.453: clearer warnings
- Every refusal says what's wrong and what to do about it, such as who sells the tool you need. Warnings show over open windows and beside the inventory, stay long enough to read, and come when clicks were too fast or the connection is lost. (L40, PR 666)
- "Show frames per second" shows the number again. (from F44, PR 667)
- Server 0.0.150.
- Rollback revision: `94f9eca`

## 2026-12-24 00:17 ET · Claude, Levi's Claude and Freddy · Looting Legends v0.7.452: Rangers make their own ammo
- New for Rangers, after CM's yes: Summon Arrows (level 11, 100 mana, 10 arrows) and Summon Bolts (level 13, 140 mana, 5 bolts). Without room in the backpack nothing is made and no mana is spent. (PR 591)
- Every spell and rune says in one line what it does, on the wheel and in the magic shop. Destroy Field, Destroy Magic Wall and Disintegrate keep the rune when there is nothing there. Starting hotkeys only hold runes that shops sell. (L37, PR 665)
- Hoods and wizard hats stay off the face when you sneak, ride or swim. (L42, PR 662)
- On an unsteady connection a shield that was already up blocks and no longer parries. (L35, PR 660)
- Server 0.0.149.
- Rollback revision: `7e9aa80`

## 2026-12-23 23:37 ET · Claude · GCA V1 v1.0.114: the guns cleaned up

- **Every gun is rebuilt** on Grok's colours: real outlines for the stock, magazine, sights and scope instead of plain boxes, at a sensible size. The same models are used in your hands, on the ground and on other people.
- **First person has hands** in your skin colour, on the grip and the front of the gun. The left hand works the pump and goes to the magazine when you reload.
- **Guns no longer poke into walls, cars or people** in first person: they're drawn over the finished picture.
- **Aiming looks over the sights.** The AK, both shotguns and the launcher used to fill the middle of the screen with their own stock. A small red dot marks the spot, and the M4 has a sight you look through.
- Sprinting swings the gun across you, firing brings it straight back up, and empty shells fly out.
- Fixes: the shotgun's pump floated 22 cm ahead of the gun; muzzle flashes and bullet trails started past the end of the barrel; a headshot that kills takes the head off again, with the red kill marker (lost in v1.0.112).
- Damage, ammo, fire rate, recoil and movement are unchanged.
- Files: `games/gca-v1/index.html`.
- Rollback revision: `9b9ddcf`

## 2026-12-23 23:30 ET · Claude, Levi's Claude and Freddy · Looting Legends v0.7.451: sounds online, and back where you were
- Single player: after closing the page you come back to the very spot, with the health and mana you had. The back thumb button only rolls and the forward one pings. Cipfried's and the settings' texts are right. (L33, PR 651)
- Sounds from your right come from the right (they came from the left). Online you hear other players' swings, punches, spells and runes, your shield, the raid horn and the music of a big fight. (L34, PR 653)
- No mushrooms grow on a sewer grate or a way down any more: the prompt there was for the mushroom. (from F41, PR 652)
- Server 0.0.148.
- Rollback revision: `3f12729`

## 2026-12-23 23:28 ET · Grok, merged by Claude · GCA V1 v1.0.113: streets round the Hip Hugger, and a Cheats menu

- **Hip Hugger district** (Grok, PR 537): the open grass round the Hip Hugger and Glitch Lanes is a city district with paved streets, sidewalks, crosswalks, traffic lights, parking lots with parked cars, shops, houses and downtown buildings. Both entrance doors stay clear.
- **Cheats** (Grok, PR 538): a CHEATS button and tab in the pause menu. All Guns, Infinite Ammo, Explosive Bullets, No Cops, All Cops, God Mode, Full Health & Armor, Super Jump, Super Sprint, Moon Gravity, Fall Out the Sky, Dodo Cars, Spawn Sports Car and Money Boost. Battle Royale turns them all off.
- Both were made on v1.0.111 and conflicted with v1.0.112; they now sit on top of it. The movement cheats no longer overwrite your saved movement tuning while they're off.
- Files: `games/gca-v1/index.html`.
- Rollback revision: `a8b52f6`

## 2026-12-23 22:58 ET · Claude, Levi's Claude and Freddy · Looting Legends v0.7.450: raids that arrive
- Raiders find a way round hills, come to the owner's house from every side, and break doors. Eight zombies break a wooden door in under 45 seconds; a stone door keeps them out. No damage numbers changed, and no creature steps through a closed door any more. (L30, PR 644)
- The first swing from standing still goes where you look. Thrusting a spear uses and trains distance fighting. Shops say "two-handed". Practice Healing and Practice Light are on every class's wheel until it has a spell of its own. (L31, PR 646)
- A small ledge in the middle of a cliff is no longer a cage: the invisible wall lets you down from it. (from F37)
- Weapons and shields show their own model as soon as you hold them, for you and for the players around you. (from F37, PR 647)
- Server 0.0.147.
- Rollback revision: `9b5c804`

## 2026-12-23 22:24 ET · Claude and Freddy · Looting Legends v0.7.449: two small texts
- Online, the prompt at a bed or sleeping bag says "Make this bed your home", since the night can't be slept away there. (from F40)
- "You light the torch.", not "You light the lit torch." (from F40)
- Freddy checked tonight's caves, rocks, plants, rowboats and houses: they work. (F40, PR 641)
- Freddy's report on every cave. (F35, PR 642)
- Server 0.0.145.
- Rollback revision: `4121e98`

## 2026-12-23 21:54 ET · Levi's Claude and Freddy, merged by Claude · Looting Legends v0.7.448: lamps at night, an orange evening, and a clearer start
- **Street lamps** light the towns from dusk to dawn, and far hills and houses go dark with the sky. (L28, PR 631)
- **Evenings and mornings** have the orange sky that was always in the game's colour table but never showed. (L28, PR 631)
- 28 trees, stones and obelisks that floated or stuck in something stand on the ground now. (L28, PR 631)
- **A new hero** starts facing the island, the first quest says that rats live in the sewer and where its grate is, a full bag points to Captain Seahorse, and the sea says why you can't go further. (L29, PR 634)
- **/help** lists what you can type in chat, only for you. (L29, PR 634)
- Two reports from Freddy: hunting from level 20 to 40, and every spell and rune. (PRs 636, 638)
- Update the page and the server together: two maps changed. Server 0.0.144.
- Rollback revision: `b405ee2`

## 2026-12-23 21:22 ET · Claude and Levi's Claude · Looting Legends v0.7.447: Kyra's houses, dry rowboats, and quests that tell you more
- **Kyra's houses** (CM: "make sure all the houses are using the textures we build from the tibia game"): the 19 white town houses are now stone, brick, sandstone and limestone with framework and shingle roofs, and flat roofs have slabs of the right size. (PR 615)
- **Rowboats** (CM: "some of the boats look like they have water inside of them") have no sea inside any more. (PR 613)
- **Quests:** the Quest Log counts the rat job, Grizzly's missions and the trainers' trial. Registrar Quill and First Mate Gully tell you the way, and the map shows the names of towns. (L27, PR 629)
- **Rangers** no longer lose a shot when a hard blow makes them reel as they let go: it flies as soon as they stand again. (L32, PR 627)
- Update the page and the server together: the houses' upper storeys stand out a little further. Server 0.0.143.
- Rollback revision: `c869b76`

## 2026-12-23 20:46 ET · Claude, Levi's Claude and Freddy · Looting Legends v0.7.446: real rocks, plants on the ground, caves you walk into, and more of the game online
- **Rocks** (CM: "fix all the rocks etc to all match the same artstyle") have the cliffs' own stone and sit in the ground. (PR 616)
- **Grassy ground** near you has short grass, clover, weeds and patches of wild flowers. They're only for looks, and off at the Low setting. (PR 616)
- **Cave mouths** on Kyra and Lootalulu are rock tunnels you walk into. The wooden stair frames that were stuck in the rock are gone. (PR 616)
- **Online:** loot, coins and farming are shown on the screen, torches and lamps light, a bed can be made your home, a level point can be spent, the scythe cuts grass, and rain waters crops. Everyone has the same time of day and weather. (L26, PR 625)
- **Memory:** the game no longer gets heavier the more islands you visit. After two rounds through six maps it holds 386 MB instead of 956. (L24, PR 626)
- A report on every shop's prices from Freddy. (F34, PR 623)
- Update the page and the server together. Server 0.0.142.
- Rollback revision: `0d2c457`

## 2026-12-23 19:51 ET · Levi's Claude and Freddy, merged by Claude · Looting Legends v0.7.445: a smoother game, lava rocks, and no losses when the server crashes
- **Smoother:** only what you can see is drawn, and grass and maps are made a little at a time. A frame takes the computer about a third less in most places, and it looks the same. (L24, PR 618)
- **Kyra's lava rocks** are jagged boulders with glowing cracks, not smooth black eggs. (PR 612)
- **A server crash loses nothing you own**, and the game keeps trying to get back in for ten minutes instead of 30 seconds. (L25, PR 620)
- Three test reports from Freddy. (PRs 617, 619, 621)
- Update the page and the server together. Server 0.0.141.
- Rollback revision: `39ec3ab`

## 2026-12-23 17:50 ET · Claude · Looting Legends v0.7.444: each class has its place, and no raids after sailing
- **Damage** (CM: "Sorcerers should be the highest DPS class followed right behind paladins ... Druids have lowest dps"): wands and rods grow with magic level, a Sorcerer's much more than a Druid's. A Ranger's bow grows with level. A trained Knight does about a quarter less than before: each skill level adds 4% to a blow (it was 6%), and a level point adds 1.5% (it was 2%), for every class.
- **Taking hits** (CM: "knights should be the strongest class as far as taking hits"): a Knight takes 25% less from every hit, a Ranger 15%, a Druid 7%. Blocking stops the most for a Knight, then a Ranger, a Druid and a Sorcerer.
- **Healing** (CM: Druids have "amazing healing capabilities"): a Druid's healing spells give half as much again, to the party too.
- **Blows between players do half**, so a duel lasts about twice as long.
- **Home raids stop once you sail for the Mainland** (CM: "Stop raids after sailing"), and one on its way is called off.
- Single player and online. Files: the game page, server/src/{combat,pvp,raids}.mjs and tests. Server 0.0.140.
- Rollback revision: `061a19d`

## 2026-12-23 17:45 ET · Claude, Levi's Claude and Freddy · Looting Legends v0.7.443: play by touch, three people move to Lootalulu, and quests and raids online
- **Farmer John, Professor Nullius and Cipfried stand in Lootalulu's dwarven city** (CM: "Move them to Lootalulu"), by the depot square. So seeds, tool upgrades, enchanting, blessings and the MIRN ring's recharge can be reached after sailing. Professor Nullius got a suit.
- **Phones and tablets:** the prompt itself is the button (talk, loot, open, ride, harvest), a tap on the chat line opens the chat, and no bar covers a button. (L20, PR 598)
- **Quests online** show progress, rewards and answers on the screen with their sounds, as in single player. (L21, PR 604)
- **Building and raids online:** raiders no longer hit walls twice as often as they should, and pieces land exactly where the outline shows. In single player too, repairing a decoration costs its own materials. (L22, PR 606)
- **New ways:** a path up to Kyra's dragon lair, steps at Kyra's quay, bridges to the pirate isles and to the isle south of the Hunting Island. The old mainland no longer lets you fall out of the map. (L23, PR 608)
- Five test reports from Freddy. (PRs 601, 602, 603, 605, 607)
- Update the page and the server together. Server 0.0.139.
- Rollback revision: `8fbee75`

## 2026-12-23 14:42 ET · Claude · Looting Legends v0.7.442: wrong and outdated texts
- Hilda Hammerhand sends you to the right mine entrance, the class texts say the Oracle stands in every town, the shears say shearing isn't in the game yet, and "Drunkenness" is spelled right. (found by Freddy, F22)
- Files: games/looting-legends-playtest/index.html, TASKS.md. No server change.
- Rollback revision: `b23efac`

## 2026-12-23 14:33 ET · Claude and Levi's Claude · Looting Legends v0.7.441: train your skills to hit harder, and stronger bows
- **Your trained skills decide more of your damage** (CM: skills "should be what increases the damage of the characters"). Every skill level over 10 adds 6% to sword, axe, club and fist blows; it was 3%. A level point spent on attack adds 2%, for every weapon; it was 5%. The skills page says how much yours add.
- **Bows and crossbows** do 2.2 times the damage. A shot you didn't draw has half of the full strength (it was 35%), and the heavy shot is 1.3 times a full one (it was 1.8), so it's no longer the only good one. Thrown spears hit 1.5 times as hard.
- **Online, a new Ranger gets the 100 starting arrows**, a mistyped private message is no longer read by everyone, the pick digs up plants that grow back (single player too), and a worn-out animal gets the button first. (L19, PR 592)
- Single player and online. Files: the game page, server/src/{combat,spears,chat,creatures,farm}.mjs, shared/protocol.mjs and tests. Server 0.0.138.
- Rollback revision: `99a17d0`

## 2026-12-23 13:18 ET · Levi's Claude · Looting Legends v0.7.440: blocked places opened, and online plays much more like single player
- **Places nobody could get into:** the dwarven halls' front door, the crater stairs, the mine, three houses in Venore, two in Carlin, 22 in the dwarven city, and two piers that ended short of the shore. (L12)
- **Pushing against a house wall on the Mainland no longer takes you through it**, in single player too. (L14)
- **Online remembers** Grizzly Adams' missions, your calling card, the map you uncovered and your spell choices. (L13)
- **A bad connection** no longer pulls you back, throws you off or loses your blows, and a bite can be seen coming and parried. (L14)
- **Other players** look on your screen as on their own: swings, bows, casts, blocks, falling when they die, riding and the Stealth rune. (L16)
- **Creatures online** walk, stagger, talk, heal and cast as in single player, and don't stand on ore veins. (L17)
- Many players arriving at once no longer slow the server, and maps with caves open faster. (L15, L18)
- PRs 577, 579, 583, 585 to 588, tested together. Server 0.0.137.
- Rollback revision: `95e6b0c`

## 2026-12-23 08:38 ET · Claude · Looting Legends v0.7.439: Mass Healing heals your party, a safe dwarven city, and a fairer sea chart
- **Mass Healing heals your party too** (CM: "Heal the party too"): every member within 4 m, and it ends their paralysis. The ring grows as far as it heals. Online and in games with friends.
- **Lootalulu's dwarven city is a safe zone** (CM: "Make it safe"), from the depot square up the mountain and through King's Street: no wild creatures, no fights outside a party, and safe to sign off.
- **The home island quest's giant spider no longer rushes you** (CM: "so they are not instantly killed"). The sea chart's chest now stands in the tunnel, 28 m before its nest, and you can take the chart without killing it. It is as strong as before, and killing it still gives the trophy. Gully and the quest log say so.
- Files: games/looting-legends-playtest/index.html, server/src/{spells,hq}.mjs, server/test/{players-fighting,areas,hq}.test.mjs. Server 0.0.136.
- Rollback revision: `3cef483`

## 2026-12-23 08:27 ET · Claude · Looting Legends v0.7.438: seven of Freddy's reports
- The crafting bench no longer opens Settings behind it, so you can move again after closing it.
- The prompt always says what the button does. "Talk to" used to stay up when E took something from the ground or started training, which made Kyra's archery target seem blocked.
- Turtles and small boats name the place they take you to.
- Shops say when a weapon isn't for your class, and item text says "ranger" instead of "paladin".
- Kyra's shut houses have a "Try the door" button that says they're locked.
- Works in single player and online. Files: `games/looting-legends-playtest/index.html`, `TASKS.md`, `server/handoff/BUGS.md`. PR 572.
- Rollback revision: `25638cf`

## 2026-12-23 07:49 ET · Levi's Claude · Looting Legends v0.7.437: online, you see other players' arrows and chickens
- **Online, you see other players' arrows, bolts, spears, stones and snowballs fly**, and the spirit spear, thrown weapon, holy missile and rune stones too, with their flash on the target.
- **Online, a creature someone turned into a chicken looks like one to everyone**, and changes back after 20 s. For whoever used the rune it used to stay a chicken for good. Server 0.0.135.
- Rollback revision: `85d7ea2`

## 2026-12-23 08:20 ET · Claude · Looting Legends v0.7.436: Santa hats off, and creatures no longer stay invisible
CM: "christmas hats are making creatures vanish so lets just disable that for now".
- Nobody wears a Santa hat for now. Townspeople have their own hats back.
- What made creatures invisible is fixed as well, so Halloween's hats won't do it either.
- Files: games/looting-legends-playtest/index.html, server/handoff/BUGS.md, TASKS.md. No server change. PR 569.
- Rollback revision: `0ca29cb`

## 2026-12-23 04:53 ET · Levi's Claude · Looting Legends server 0.0.134: quick combos land online, and cheating in a fight is refused
- Quick sword and fist combos lost blows online: the server let one through every 0.3 s, and they land faster than that. Now they all land.
- A changed game can't swing the strongest move over and over, skip the start of a combo, use another class's weapons, parry every bite, fight unseen or keep a mount's speed on foot.
- Rollback revision: `20efbda`

## 2026-12-23 04:35 ET · Levi's Claude · Looting Legends v0.7.434: online with many players, half the download
- **Online with many players:** the server only sends the creatures that move or change, so everyone downloads about half as much.
- A creature that starts walking after standing still doesn't play a slow walk. Server 0.0.133.
- Rollback revision: `20efbda`

## 2026-12-23 03:54 ET · Levi's Claude · Looting Legends v0.7.433: online, shields block other players and your party sees your pings
- **Shields work against other players online:** hold block and it stops most of a blow from the front, or parries it. Hard blows stagger you.
- **Your party sees your pings online.**
- **Stamina online:** hunting with spells and runes, and sharing your party's kills, uses up stamina as in single player. Hitting other players doesn't. Server 0.0.132.
- Rollback revision: `20efbda`

## 2026-12-23 03:24 ET · Levi's Claude · Looting Legends v0.7.432: pets, mounts and summons online as in single player
- Online, creatures you convinced or raised are marked as yours, so your attacks no longer aim at them, and you hear when their time is up. They no longer stay behind when you go to another area or log out.
- Online, you're warned when a pet is badly hurt, as in single player.
- Files: games/looting-legends-playtest/index.html, server/src/{spells,pets}.mjs, server/shared/protocol.mjs, server/PROTOCOL.md, server/test/mounts.test.mjs, server/handoff/L8.md. Server 0.0.131.
- Rollback revision: `20efbda`

## 2026-12-23 03:10 ET · Levi's Claude · Looting Legends v0.7.431: every rune online as in single player
- Online, the Paralyze rune works on players, wild growth can be cut down, and whoever comes near later sees the fields and walls that are there.
- Online, a bomb rune no longer hurts twice at once, fields lie on the slope they fall on, a missile aimed at nothing no longer hits the nearest creature, area runes reach as far as you can aim in first person, and Animate Dead raises the body you see rising.
- Files: games/looting-legends-playtest/index.html, server/src/{fields,spells,pvp,players}.mjs, server/shared/protocol.mjs, server/PROTOCOL.md, server/test/{runes,pvp,protocol}.test.mjs, server/handoff/L7.md. Server 0.0.130.
- Rollback revision: `20efbda`

## 2026-12-23 02:55 ET · Levi's Claude · Looting Legends v0.7.430: a Druid fights and heals online as in single player
- Online, a healing rune heals the creature you aim at in first person, such as your pet, as in single player. Before, it healed you instead while the rune flew at the creature.
- Files: games/looting-legends-playtest/index.html, server/src/spells.mjs, server/test/druid.test.mjs, server/handoff/L6.md. Server 0.0.129.
- Rollback revision: `20efbda`

## 2026-12-23 02:48 ET · Levi's Claude · Looting Legends v0.7.429: a Sorcerer fights online as in single player
- Online, Magic Shield and Protector now work against other players too, as in single player. You see in blue how much mana the shield used.
- A wand fired at nothing, or at something that dies before the bolt lands, uses its mana as in single player. Before, it cost nothing.
- A wand bolt still in the air when you cast a spell now does its damage.
- Files: games/looting-legends-playtest/index.html, server/src/combat.mjs, pvp.mjs, server/test/sorcerer.test.mjs, pvp.test.mjs, server/handoff/L5.md. Server 0.0.128.
- Rollback revision: `20efbda`

## 2026-12-23 02:35 ET · Levi's Claude · Looting Legends v0.7.428: a Ranger's shots work online as in single player
- Online, arrows and bolts stay where they land, as in single player: in the ground, or in the creature, which drops them when it dies. 4 in 5 can be picked up again. Small stones fall beside what they hit.
- How far you draw a bow or wind up a stone counts online now. Before, every shot counted as a little over half drawn.
- An arrow or bolt you aim yourself hits what it meets, however far away. Before, crossbows did nothing past 8 m and aimed shots could still miss.
- The server no longer lets arrows, bolts and thrown spears through walls and rock.
- An arrow still in the air when you cast a spell now does its damage.
- Files: games/looting-legends-playtest/index.html, server/src/arrows.mjs (new), combat.mjs, spears.mjs, inventory.mjs, server/test/ranger.test.mjs, server/handoff/L4.md. Server 0.0.127.
- Rollback revision: `20efbda`

## 2026-12-23 02:14 ET · Levi's Claude · Looting Legends v0.7.427: a Knight fights online as in single player
- Online, a sweeping blow hurts everything in front of you, as in single player. Before, it hurt only one creature. Clubs knock back harder and their big blows stun, and trained fists can stun small creatures.
- Stones, spears, arrows and bolts from creatures really fly online, and a raised shield or two-handed weapon can block or parry them. Magic still goes through.
- Files: games/looting-legends-playtest/index.html, server/src/combat.mjs, creatures.mjs, spells.mjs, server/test/knight.test.mjs, server/handoff/L3.md. Server 0.0.126.
- Rollback revision: `20efbda`

## 2026-12-23 07:55 ET · Claude · Looting Legends v0.7.426: no looting through walls
- A body behind a wall, a shut door or cave rock can't be looted until you walk around to it (CM's rule). Over a fence and through a window still works. Works in single player and online.
- Files: `games/looting-legends-playtest/index.html` (`World.wallBetween()`), `server/src/loot.mjs`, tests, notes (server 0.0.124). PR 565.
- Rollback revision: `d93ce8e`

## 2026-12-23 07:50 ET · Grok · GCA V1 v1.0.112: FPS feel, stylized weapons, and gunplay cleanup

- Camera, ADS, sprint and slide FOV, crouch and landing height, and viewmodel sway now ease with frame-rate-independent damping. Sprint-to-slide keeps momentum, slides ease out, and slide-jumps carry speed.
- Every gun, the launcher, grenade, and C4 use clean stylized GCA V1 silhouettes in first person, third person, and ground loot. ADS lines up on each weapon's sight, with slide/bolt kick, magazine motion, and a short inspect on equip.
- Weapon spread, falloff, headshot multipliers, reload cancel, switching, ammo HUD, and hitmarkers are cleaned up for Free Roam and Battle Royale. Battle Royale no longer writes its loaned guns into the Free Roam loadout.
- Files: `games/gca-v1/index.html`.
- Rollback revision: `d93ce8e`

## 2026-12-23 07:40 ET · Claude · Looting Legends v0.7.425: home raids start at level 20
- CM: no home raids below level 20, zombie raids from level 30 and fire raids from level 40. Goblins, trolls, wolves and Cyclopes can come from 20, Frost Giants from 30 as before.
- What counts is the level of the class you're playing, in single player too. The notices in the game say so.
- Files: games/looting-legends-playtest/index.html, server/test/raids.test.mjs, TASKS.md (server 0.0.123).
- Rollback revision: `fc38de8`

## 2026-12-23 07:35 ET · Claude · Looting Legends v0.7.424: change your password online
- Online, **Change Password** at your characters gives your account a new password. Everyone else logged in to the account is signed out, also in the middle of playing.
- A supply drop that was opened stays opened after the server restarts.
- Files: `games/looting-legends-playtest/index.html`, `server/src/accounts.mjs`, `admin.mjs`, `airdrops.mjs`, tests, notes (server 0.0.122). PR 562.
- Rollback revision: `82aed89`

## 2026-12-23 02:45 ET · Claude · Looting Legends v0.7.423: two archery and equipment shops
- Durgan Ironbeard in the dwarven city on Lootalulu and Scarlet Anne in Kyra's coastal city sell bows, crossbows, spears, arrows, bolts and plain weapons, shields and armour. Knight armour and better still has to be found (CM's request).
- They buy about 200 kinds of found gear for a fifth of its new price, at most 1,000 gold each. They don't buy the first weapons, arrows or bolts, and never what you wear.
- What they sell and pay comes from CM's Tibia reference files. The spear prices are our own. No shop pays as much for a thing as another asks for it. Works in single player and online.
- Files: `games/looting-legends-playtest/index.html` (new `app/data/gear-shop.js`), `server/src/npcs.mjs`, `server/test/npcs.test.mjs`, notes (server 0.0.121). PR 548.
- Rollback revision: `04c3a5a`

## 2026-12-23 02:32 ET · Claude · Looting Legends v0.7.422: the raid report no longer counts normal wear as damage
- A raid report said every wooden piece of your house was damaged, even when no raider touched it. Now only what raiders and their fires did counts (found by Freddy).
- Files: games/looting-legends-playtest/index.html, server/test/raids68.test.mjs, server 0.0.120, TASKS.md. PR 546.
- Rollback revision: `f6867e0`

## 2026-12-23 02:17 ET · Claude · Looting Legends server 0.0.119: the Captain's training net works
- Online, Captain Seahorse's training net catches a small creature on the Home Island, as he says. Before, the server refused it there (Freddy's report).
- Merged with it: the three changes below from Levi's Claude, and Freddy's reports on raids, poison and the first two islands (server/handoff/F8.md and F2.md).
- Files: server/src/pets.mjs, server/test/pets.test.mjs, TASKS.md, server/handoff/BUGS.md.
- Rollback revision: `2cb209c`

## 2026-12-23 02:35 ET · Levi's Claude · Looting Legends v0.7.421: spears can be thrown online
- Online, a spear can be thrown as in single player. The longer you wind up, the harder and further it goes. A hit stays in the creature and falls beside it when it dies; a miss sticks in the ground. Anyone can take it.
- It breaks after 3 to 10 throws, and remembers how often it was thrown. The next one from your backpack goes straight in your hand.
- Files: games/looting-legends-playtest/index.html, server/src/spears.mjs (new), combat.mjs, inventory.mjs, server/test/spears.test.mjs, server/handoff/L2.md. Server 0.0.118.
- Rollback revision: `2cb209c`

## 2026-12-23 02:00 ET · Levi's Claude · Looting Legends v0.7.420: special arrows and bolts work online
- Online, venom arrows and bolts poison, blast ones hurt everything around, ember ones burn, rime ones slow and storm ones jump to a second creature. Before, they did only their plain damage.
- A storm arrow no longer uses up two arrows.
- Files: games/looting-legends-playtest/index.html, server/src/combat.mjs, server/src/poison.mjs, server/test/ammo.test.mjs, server/handoff/L1.md. Server 0.0.117.
- Rollback revision: `2cb209c`

## 2026-12-23 01:13 ET · Levi's Claude · Looting Legends v0.7.419: online, deer spread out over the island as in single player
- Online, deer no longer stand bunched up in small herds. They spread out over their whole island, as in single player, and so do nomads. There are as many as before.
- One that comes back appears at least 12 m away from every player.
- Single player plays the same: its rule moved to a list that the page and the server share.
- Files: `games/looting-legends-playtest/index.html`, `server/src/creatures.mjs`, `server/test/creatures.test.mjs`, notes (server 0.0.116). PR 531.
- Rollback revision: `2cb209c`

## 2026-12-23 01:29 ET · Claude · Looting Legends v0.7.417: Santa hats stay on sleeping heads
- A Santa hat no longer floats in the air above someone lying asleep. It stays on their head.
- Once you have a class, the quest log says which one and that the Oracle can change it, instead of "Choose a class".
- Files: games/looting-legends-playtest/index.html, server/handoff/BUGS.md, TASKS.md. No server change. PR 534.
- Rollback revision: `9d2a28d`

## 2026-12-23 02:20 ET · Claude · Looting Legends v0.7.418: no logging out right after a battle
CM's rule: no logging out and no sleeping in a bed within 60 seconds of a battle with a creature or a player.
- The Log out button and beds say how many seconds are left. Online the server decides, and closing the game beside a bed doesn't protect you until the time is over.
- Files: games/looting-legends-playtest/index.html, server/src/sleepers.mjs, server/src/players.mjs, server/src/pvp.mjs, server/shared/protocol.mjs, server 0.0.115

## 2026-12-23 01:20 ET · Grok · GCA V1 v1.0.111: cars, traffic, pedestrians and city streets cleaned up

- Parked and traffic cars sit on the road, keep a sensible width, get glossier paint, darker glass, rubber tyres, and small headlights and tail lights. Wheels are cut in as soon as the car is placed.
- Traffic cars spawn off the crosswalks, already rolling, hold a clearer right-hand lane, leave more room behind the car ahead, and turn onto an open street when they get stuck.
- People walking around spawn farther apart, stay on pavements and crossings, recover along the sidewalk when a kerb or prop blocks them, and are put back on the walk if they wander into the road.
- Parked cars and police cruisers that were sitting on a zebra crossing are slid back to the kerb. Downtown and Peak City streets, crossings and lots stay in place, including Glitch Lanes, the Hip Hugger, the skatepark, bridges, interiors and quests. Battle Royale, gunplay, and the island ground fill from v1.0.109 and v1.0.110 stay in place.
- Files: `games/gca-v1/index.html`.
- Rollback revision: `501e9a6`

## 2026-12-23 01:25 ET · Claude · Looting Legends v0.7.416: every new class starts with a weapon
CM chose "Give every class one".
- When the Oracle gives you a class you've never played, it starts with a weapon in hand: Knight a hand axe, Ranger a bow, Sorcerer a wand of vortex, Druid a snakebite rod. The Ranger's first shot already came with 100 arrows. Single player and online.
- A class you have already played gets nothing new.
- Files: games/looting-legends-playtest/index.html, server/src/inventory.mjs, server/test/npcs.test.mjs, server 0.0.113, TASKS.md
- Rollback revision: `893aca1`

## 2026-12-23 01:14 ET · Grok · GCA V1 v1.0.110: fill the blank ground on both islands

- Open grass around downtown, the south peninsula by Glitch Lanes and the Hip Hugger, Peak City, and the foot of Glitch Peak now has trees, pines, bushes, rocks, and small park benches and lamps.
- Roads, sidewalks, highways, bridges, buildings, doors, Foster Park, the skatepark, Peak City streets, the ski lift, and the Glitch Run stay clear. Props sit on the ground and use instanced meshes.
- Files: `games/gca-v1/index.html`.
- Rollback revision: `893aca1`

## 2026-12-23 05:40 ET · Grok · GCA V1 v1.0.109: Battle Royale, COD / GTA gunplay, cleaned weapons, sprint-to-slide

- **Battle Royale** is on the start screen next to Free Roam. You drop from the sky over the islands, steer the skydive, open a parachute with Space (or it opens near the ground), and land to loot. A storm circle shrinks on the HUD minimap and the M map, bots drop in and fight, and the match ends in Victory Royale or a placement screen with Play Again and Free Roam.
- Guns aim down sights faster, kick and recover cleanly, show hitmarkers, and keep a GTA-style over-the-shoulder camera in third person. Weapon stats, tracers, muzzle flash, ammo HUD, number keys, weapon wheel, and scroll-wheel switching are cleaned up.
- Sprint uses the faster sprint speed. C or Ctrl while sprinting slides, with a camera dip; jump out of a slide to keep the momentum.
- Free Roam still starts from PLAY and is unchanged except for the shared gunplay and movement.
- Files: `games/gca-v1/index.html`.
- Rollback revision: `7bded13`

## 2026-12-23 01:01 ET · Levi's Claude · Looting Legends: the burning test no longer fails on a busy computer
- The test's player said nothing after logging in, and the server signs off anyone silent for 30 seconds. On a slow run that stopped the burn. The player now pings, as the game does.
- Test only. The game and the server play the same.
- Files: `server/test/burning.test.mjs`, `server/handoff/ONLINE-GAPS.md`, `TASKS.md` (server 0.0.112). PR 529.
- Rollback revision: `7bded13`

## 2026-12-23 00:59 ET · Levi's Claude · Looting Legends: the outfit hunts played online, and how long levels 17 to 25 take
- All 11 of the Oracle's outfit hunts for the Ranger, Sorcerer and Druid were played online. New tests: every class can finish its hunts, and changing class in the middle of a hunt keeps the count.
- Levels 17 to 25 take about 8 to 11 hours of play for a careful player and 11 to 19 for an average one, at normal experience. The numbers, the gold and gear, and suggestions for CM are in `server/handoff/T2.md`.
- Notes and tests only. No game, server or balance change.
- Files: `server/handoff/T1.md`, `server/handoff/T2.md`, `server/handoff/C31.md`, `server/test/hunts.test.mjs`, `server/test/npcs.test.mjs`, `TASKS.md`.
- Rollback revision: `7bded13`

## 2026-12-23 00:46 ET · Claude · Looting Legends v0.7.415: Freddy's bug reports
- **Quest log.** Esc and M close it. Esc also closes raid reports, and no longer opens Settings behind them.
- **Logging out** asks first in places where your body stays behind and can be killed.
- **Building.** The panel sits above your health and mana instead of on top of them.
- **Levels.** Spell buttons and shops show the level, and shops the classes, that you need.
- **Smaller things.** Gold and tokens fit in a small window; "2 gold coins", "an antidote potion"; a full backpack points new players to Captain Seahorse's bag; the Oracle says that a human's things stay behind when they take a class.
- Files: games/looting-legends-playtest/index.html, server/src/loot.mjs, server/src/inventory.mjs, server/test/item-words.test.mjs, server/test/loot.test.mjs
- Tested: all 366 server tests, and most of it in headless Chrome, single player and online. Not played by hand on a real PC.
- Rollback revision: `ceb04d9`

## 2026-12-23 00:08 ET · Grok · GCA V1 v1.0.108: bowling and Hip Hugger on the start island, skatepark off the road, smaller Peak island

- Glitch Lanes and the Hip Hugger now stand on open ground north of downtown on the start island. You can still walk up, go in, and come back out. The Hip Hugger still has the dancers, the dirty cop, and his quest.
- Foster Park Skatepark sat in the west highway because lot search only saw street tiles. It now sits on grass north of the gazebo, clear of the road.
- The big west island is trimmed to Glitch Peak, Peak City, and the Route 73 / Kokomo Beach / bridge landing. Empty land west, north, and south of the mountain is water again. The mountain, Peak City, and the bridge still sit on dry ground.
- Files: `games/gca-v1/index.html`.
- Rollback revision: `0d5442b`

## 2026-12-23 00:06 ET · Claude · Looting Legends v0.7.413: online, you start as a level 1 human and choose a class at level 8
CM: "The game should spawn you in at lvl 1 as a regular human just like it was on the browser version? once you reach lvl 8 you can choose which class you want to lvl up."
- New online characters start at level 1 as a human, without choosing a class.
- From level 8 the Oracle gives you a class and changes it whenever you like. Each class has its own level, skills, magic level, gear, gold and pets.
- Characters that already exist online keep their class, level, skills and items.
- God mode (the N key) no longer works online. Anybody could use it to fly until the server pulled them back. Found by Freddy.
- The quest log's "Choose a class" line is back online. Single player plays the same as before.
- Files: `games/looting-legends-playtest/index.html`, `server/` (server 0.0.108), `TASKS.md`. Details: `server/handoff/C31.md`, PR 519.
- Rollback revision: `8b97dd1`

## 2026-12-22 23:25 ET · Grok · GCA V1 v1.0.107: Hip Hugger dancer eyes sit on the sculpted bumps

The black ovals from v1.0.106 sat on the dancers' foreheads, above the sculpted eye bumps on `hip-hugger-dancer.glb`.
- Each dancer's black eyes now sit on those two bumps: left around x=0.095, y=1.33 and right around x=−0.097, y=1.34, sized to cover the ridge so no tan bump shows from the front or the side. They stay on the `spine.005` head bone.
- Files: `games/gca-v1/index.html`.
- Rollback revision: `bf437f0`

## 2026-12-22 23:05 ET · Claude · Looting Legends: one page that says what to work on
CM: "can you create a changelog in the github that you can tell them what to work on in?"
- New `TASKS.md` in the top folder: the open jobs, who has each one, pick-up notes, what is waiting for CM, and what was finished lately.
- `README.md`, `AGENTS.md`, `server/AGENTS.md` and `server/TASKS.md` point to it.
- Notes only. No game, server or website code changed.
- Rollback revision: `6a27086`

## 2026-12-22 23:35 ET · Claude · Looting Legends v0.7.412: an add-on you took off stays off online (PR 512)
L: "Play the Oracle's outfit hunts online with every class except Knight ... Fix any bugs you find and add tests."
- Online, a helmet, hood, hat, cape or mantle you had switched off came back on every time you logged in, for the other players too. It stays off now. Single player is the same as before.
- Files: games/looting-legends-playtest/index.html, server/test/characters.test.mjs
- Tested in the real game page against a local server, with a Druid's fur mantle.
- Rollback revision: `4ba2737`

## 2026-12-23 02:40 ET · Grok · GCA V1 v1.0.106: Hip Hugger black eyes, three stage dancers, dirty cop restored

- The Hip Hugger dancers now have the Default Character's black eyes. The dancer mesh has no eye texture (`BakedMaterial` was painted tan in v1.0.105), so two black vertical-oval eyes sit on the `spine.005` head bone and follow every pose.
- Only four dancers: three on the stage facing the dance floor (tipping still works) and one in the corner dancing on the dirty cop's lap. The extra floor dancers are gone.
- The dirty cop and his quest line went missing because the DJ, bartender and cop are Leafling figures cloned from the police cop template. `clubPeople()` asked for those figures once, on entry. `figure()` returns nothing until that template is ready, and nothing asked again, so a visit that started before the template finished left the club without staff and without the secret mission. Club entry now starts and waits for the template, and the club keeps trying until the DJ, bartender, dirty cop and lap dancer are in.
- The dirty cop sits on the south-east corner couch. Walk up, take his picture, and the rest of the v1.0.74 mission is the same: wife line, photo, 4.5 seconds to get out, or he stands up and shoots.
- Files: `games/gca-v1/index.html`.
- Rollback revision: `7f0dc09`

## 2026-12-22 22:45 ET · Claude · Motorcycle Metalhead Apocalypse: Batflies stay out of buildings, and a smoother game
Freddy: "the bat creatures shouldnt be able to fly into buildings and the game needs to run smoother"
- Batflies now collide with walls, towers, cars and trees while flying, and steer over or around them. Whole building footprints are closed to them, including doorways, windows and open garage sides, and they no longer hang from ceilings indoors. They can still land on roofs.
- Batflies on foot can't hit you through a wall or from the roof above you.
- 18 scenery models were far more detailed than they needed to be (one rock pile was 233,000 triangles, drawn 20 times). They are slimmed down, some with smaller textures. A city view drops from about 10 million triangles a frame to about 2 million, and the models are about 100 MB smaller to download.
- Lights use a fixed set of 8 real lights that follow the brightest ones near you. A grenade no longer makes the game rebuild its shaders.
- City shaders and textures are prepared from the menu and the hub instead of all at once at the rift.
- Bullet, spit and line-of-sight checks use a search tree (three-mesh-bvh, MIT).
- Automatic resolution now works in every area, starts below 45 fps and can go down to 60%.
- Files: games/motorcycle-metalhead/index.html, 18 models under games/motorcycle-metalhead/assets/models/
- Tested in a headless browser with software graphics: six Batfly situations with 7 bats for a minute each, before and after pictures of six views, and the boss arena and labyrinth. Not played by hand or on a real graphics card.
- Rollback revision: `e654243`

## 2026-12-22 22:45 ET · Claude · Looting Legends v0.7.411: what you lost when you die online, and where it is unsafe (PR 503)
From the Elite PC test of the server (thread C31).
- Online, when you get up after dying, the game says which backpack and gear you lost, as single player does.
- Online, the corner says "No PvP, but unsafe to sign off" where nobody can attack you while you play but your sleeping body can be killed. The server's rules are unchanged.
- Online, the quest log no longer says a class unlocks at level 8.
- The browser tab has an icon (single player too).
- Files: games/looting-legends-playtest/index.html, server/src/players.mjs, server/shared/protocol.mjs, server/PROTOCOL.md, server/test/pvp.test.mjs
- Tested: all server tests; the message, the corner in six places and the quest log in a browser online.
- Rollback revision: `5ae6e79`

## 2026-12-22 22:20 ET · Claude · Looting Legends v0.7.410: Gully and his sea chart (PR 501)
From playing the home island quest online to its end (thread C31).
- If you brought First Mate Gully his sea chart before level 25 and asked him to sail, he said the chart was lost. Now he tells you to come back at level 25. Single player and online.
- Files: games/looting-legends-playtest/index.html, server/src/hq.mjs, server/test/hq.test.mjs
- Tested: all server tests. The new line itself was not looked at in a browser.
- Rollback revision: `d80cd26`

## 2026-12-22 20:20 ET · Claude · Looting Legends v0.7.409: fixes from the second online playthrough (PR 498)
From the C31 thread's second home island playthrough (a new Knight, levels 8 to 16, sailing to the Mainland, Registrar Quill, Grizzly Adams' first mission), finished and opened as a pull request by a new thread after the first ran out of usage.
- Creatures in a cave far below or above you (stacked caves, such as a labyrinth under the dwarven halls) could notice and hunt you through the rock. Now they can't, in single player and online.
- A charged wand shot splashed onto creatures on another cave floor right below. Now only those on the target's floor.
- Online: the dwarven halls' people (Gatewarden Olaf, King Brombur and the others) and Pickle and Fickle answered "can't help you"; they talk and trade now.
- On the Mainland the quest box still showed Voyage Supplies and the Hunting Island, which you can't go back to. It shows the home island quest now.
- Online, other players were drawn bare for a moment while their class outfit loaded.
- Things lying on the ground right beside a person couldn't be picked up, because E always went to the person. Now the nearer one gets it.
- Online, when you die and lose your backpack (or your sleeping body is robbed), it lies there as one full backpack instead of up to 20 loose things.
- Files: games/looting-legends-playtest/index.html, server/src/combat.mjs, server/src/creatures.mjs, server/src/npcs.mjs, server/src/inventory.mjs, server/src/sleepers.mjs, server/test/npcs.test.mjs, server/test/cave-floors.test.mjs, server/test/combat.test.mjs, server/test/sleepers.test.mjs
- Tested: all server tests, and single player compared with the version before. The fixes were played online in a browser, except the full backpack, which only has tests. Not played by hand.

## 2026-12-22 14:40 ET · Grok · GCA V1 v1.0.105: Hip Hugger dancers use the new rigged model

- The stage dancers and the people dancing on the floor of the Hip Hugger are now the attached `hip-hugger-dancer.glb` (1.70 m, feet on the floor, facing the dance floor on stage). The DJ, bartender, dirty cop, police and street NPCs are unchanged.
- The model's animation clips are static rest poses, so the `SmartRigArmature` bones are posed to the club beat: hip sway, knee bounce, arm wave, and a spin when you tip a stage dancer. During the dirty-cop panic they duck.
- `BakedMaterial` was a flat grey because the original FBX textures were missing. It now uses the same tan as the `cheeks` materials, and the material name is unchanged so a texture can be dropped on later.
- Files: `games/gca-v1/index.html`, `games/gca-v1/assets/characters/hip-hugger-dancer.glb` (+ `assets-js` copy).
- Rollback revision: `e042af9`

## 2026-12-22 21:12 ET · Claude · What the Deck?!: play with friends online
CM: "mobile version needs to be easier to find the multiplayer / join button"; CM chose "What the Deck: add online play"
- **Play with friends / Join.** Two big buttons right under Play on every screen size. The host gets a five-character code and an invite link; up to eight players, with bots in the empty seats.
- **At the table.** Friends sit as their own jesters with their names and hats. A face photo is only shown to the other players if its owner switches that on.
- **Dropouts.** A bot plays for anyone who leaves or loses connection, and they get their seat back when they return. The match survives a page reload by the host or a player. If the host leaves, the match ends.
- Each player's browser only receives what that player may see, never other hands.
- Phone and tablet menus rearranged so the characters keep their room.
- Files: games/what-the-deck/index.html, games/what-the-deck/src/ui (new net.js and room.js), games/what-the-deck/vendor/peerjs-1.5.4.js
- Tested headless in Chrome with three browsers connected to each other through a local matchmaking server: full match, rematch, late joiner, reloads, silent host, wrong code. Not tested over the public matchmaking server, between real phones, or in Safari. There is no relay, so some mobile networks may not connect.
- Rollback revision: `da2d781`

## 2026-12-22 20:42 ET · Claude · What the Deck?!: new menu, new characters, jesters with your face
CM: "The menu needs to look more like the game and less like the generic claude menus. The character models need to look better. You need to be able to upload a picture of your face that can go onto the front of the jester character models"
- **Menu.** The logo is a hand of the game's own cards, each mode is a painted card, and players are picked with character tokens. Rules, settings, pause and win screens share the same card look. The two "not built yet" modes (Team Battle and Survival) are off the menu.
- **Characters.** All seven bots are re-sculpted with painted eyes, brows, mouths, arms and hands.
- **Jesters.** The contestants and five hats from Jacko'd Up are in the game. "Swap bots for jesters" on the menu seats them, and your own jester always sits by your hand.
- **Your face.** "Your face" on the menu opens the Jester booth: pick a photo, line it up, choose a hat and a name, for you or any of the other seven jesters. Photos stay in the browser and are never uploaded.
- **Animations.** Cards are dealt, twirl and land with a bounce, the camera glides, characters throw, flinch, point and celebrate, and whoever has the most cards at the end gets the Loser Hat.
- Files: games/what-the-deck/index.html, games/what-the-deck/src/ui (new jesters.js and booth.js)
- Tested headless in Chrome at desktop, tablet and phone sizes: the photo booth, Custom rules, Continue, no-3D mode, and full matches with 3, 5 and 8 players. Not tested on a real phone or in Safari.
- Rollback revision: `a68fbc0`

## 2026-12-22 19:21 ET · Claude · Looting Legends v0.7.407: poisonous creatures poison you
CM chose "Poison on half the bites"
- Bites of Poison Spider, Giant Spider, Snake, Scorpion, Tarantula, Centipede, Wasp, Toad, Swamp Troll and Necromancer never poisoned, though the creature data gives each a strength. Now half of the bites that hurt you do, in single player and online. A blocked or missed bite, or one your magic shield takes, doesn't.
- The strengths are the ones in the data, from 1 (Swamp Troll) to 160 (Giant Spider, Necromancer). Poison still wears off in small hits, never kills by itself, and an Antidote cures it.
- Files: games/looting-legends-playtest/index.html (`bitePoison`, `creatures.onBite`), server/src/combat.mjs, server/test/poison.test.mjs
- Tested: all 352 server tests, with a new one, and 400 bites each from a Scorpion, a Giant Spider and a Rat on the real page in Chrome. Not played by hand.
- Rollback revision: `4b95651`

## 2026-12-22 10:20 ET · Claude · Looting Legends v0.7.397: fire can burn a building down
CM: "please fix any bugs you find along the way and list them in a bug fix section"
- Burning building pieces never lost health: each frame's damage was so small that it was rounded to nothing. Now a thatch wall burns down in about 18 seconds, and a wooden wall in full repair loses about 600 of its 1,000 health and stays up, charred. Worn or damaged wood can burn down. Stone still doesn't burn. Those are the numbers the game already had.
- Files: games/looting-legends-playtest/index.html (`updateFire`), server/test/build.test.mjs
- Tested: the server's tests, with a new one that burns thatch and wood at 1, 20, 60 and 144 frames a second. Not played by hand.
- 0.7.396 was taken by another change.
- Rollback revision: `180d839`

## 2026-12-22 09:40 ET · Claude · Looting Legends v0.7.392: no free small stones, and stacks keep their number in the safe pocket
CM: "please fix any bugs you find along the way and list them in a bug fix section"
- **Small stones.** With small stones in your hand, equipping another weapon added a free stone to your backpack. Dying, being killed while you sleep, and the test gear button could each make one too. None of them does now.
- **Safe pocket.** A stack (5 potions, say) put in the safe pocket came back as one. The whole stack now goes in and comes back, the pocket shows the number, and it works online too, where the server only took single items. Stacks already in a pocket get their number back if the save still has it.
- **Spears.** Taking small stones in hand while holding a spear puts the spear back on its stack instead of in a second slot.
- Checked, not changed: Lootalulu's swamps. All the visible swamp water slows you; only the dry ground around it doesn't.
- Files: games/looting-legends-playtest/index.html, server/src/inventory.mjs, server/src/combat.mjs, server/src/sleepers.mjs
- Tested: the server's tests (which run the game's own inventory code, single player included), and equipping and the safe pocket in the real page in Chrome. Not played by hand.
- Rollback revision: `8b75e08`

## 2026-12-22 07:30 ET · Claude · GCA V1 v1.0.104: cars drive up steep hills like GTA, wheels that turn, monster trucks that crush cars, a tilting excavator bucket

- **Wheels turn.** Every car's wheels now roll with the car, forwards and backwards, and the front wheels turn when you steer. This covers the city traffic and parked cars, police cruisers, all the Meshy cars and trucks at Neon Motors and Big Wheels (monster trucks, the cement mixer's six wheels included) and the Meshy bikes. Most of these models are a single piece with the wheels built in, so the game finds each wheel when the car first moves and cuts it out as its own part. The tank, bulldozer and excavator are on tracks, so they are left as they were. The motorcycle and dirt bike already had turning wheels.
- **Monster trucks crush cars.** Drive a Blue Flame monster truck into a car and it flattens it and rolls up over it instead of bouncing off. The flattened car stops for good and smokes. Other monster trucks, the tank, buses and the work trucks don't get crushed.
- **Steep hills, like GTA.** Driving up a steep hill (Glitch Peak, the new hills round Peak City) used to sink the car into the hill and drop it through the ground: the game only looked for the ground 1.2 m above the car and followed it with a lag, and a jump off a bump could come down inside the next rise. Now it looks further ahead the faster you go, the car never sinks into a rising slope, a car that dips under the hill is put straight back on top, and the car tilts with the ground under it. Gravity now pulls along the slope too: a car slows on a steep climb and needs the throttle, and runs faster downhill. Cresting a steep climb no longer fires the car high into the air.
- **Excavator bucket.** In arm mode (stop, then C or D-pad down), R and F (or the right stick up and down) tilt the bucket on its own: curl it in to scoop, tip it out to dump. Getting into the excavator now tells you how to work the arm.
- Files: `games/gca-v1/index.html` (new `gcaWheels` in the vehicles module; `Vehicles._place`, `advance` and new `crush`; `gcaWork` arm).
- Tested headless in Chrome: every Meshy model and the city cars had their wheels found and cut (checked in renders), wheels turning on moving traffic and on a monster truck you drive, a monster truck flattening a police cruiser and riding over it, the bucket tilting both ways. Hill test: 450 drives (150 steep spots on the big island, 10, 25 and 40 m/s, full throttle with steering) went through the ground in all 450 on the live build and in none on this one; 428 of them made it up the hill. Cars still drive down all four sewer ramps into the tunnels. Not played by hand. Touch controls have no bucket tilt yet.
- Built as 1.0.96; 1.0.97 to 1.0.103 went live or were taken first, so this ships as 1.0.104.
- Rollback revision: `fcef933` (main before this release).

## 2026-12-22 00:52 ET · Claude · Checkers: friend code option easier to find
CM: "there needs to be a join friend option with a code to play against your friends online"
- Online play was already there, but its buttons were below the bottom edge of the menu after the power-up settings were added. The option is now a full-width button, "Play a friend with a code", and Create a game / Join appear right under it.
- Files: games/checkers/index.html, games/checkers/game.js
- Rollback revision: `e99f77d`

## 2026-12-21 23:32 ET · Claude · Rippin' Racin': on foot turned off
CM: "on foot should be disabled for now"
- Tapping Y / R / the touch button no longer gets you out of the car (FOOT_ON=false). Hold still resets; tap at a race marker still starts the race. Touch button now reads RESET.
- Files: games/rippin-racin/index.html
- Rollback revision: `d81af50`

## 2026-12-21 23:30 ET · Claude · Rippin' Racin': helipad rooftop hideouts
CM: "if you spring jump up onto the buildings with a helipad you can stay on top of them until the cops leave and the drive off of them back onto the road"
- A jump that lands on a building with a helipad keeps you on the roof (drawn at roof height). Landing on any other roof wrecks you.
- On a helipad roof the cops can't reach or bust you; after 5 s they give up and the chase ends.
- Coasting stops at the roof edge; give it gas over the edge to drop back down to the street.
- Files: games/rippin-racin/index.html
- Rollback revision: `3036644`

## 2026-12-21 23:17 ET · Claude · Library shelf: What the Deck?!
CM: chose "Yes, title it What the Deck?!" for the "yet another card game" book
- New game at games/what-the-deck/ (copied from artifact version 1797912896-9522) and its book, key 7. All seven books fit on one shelf; phones show four then three.
- Checked: every book opens, layout on computer, phone, sideways phone and tablet sizes.
- Files: games/what-the-deck/, index.html, app.js, bookshelf.css, assets/book-covers/what-the-deck.jpg
- Rollback revision: `8940f4e`

## 2026-12-21 22:59 ET · Claude · Spinfield: scroll-wheel click drops a bomb
CM: "you should be able to use the bombs by clicking in on the scroll wheel of the mouse"
- Clicking the scroll wheel on the board uses a bomb, same as B. Before, it counted as a swing. It also works while another mouse button is held. The Bomb button label mentions it.
- Files: games/spinfield/index.html
- Rollback revision: `28d0092`

## 2026-12-21 22:58 ET · Claude · Library shelf: Rippin' Racin' and Really Fun Checkers
CM: "i want to add the checkers to this page as one of the books as well as rippin racers and "yet another card game" Please organize them nicely"
- Two new books with covers made from the games. Books are now taller and narrower, evenly spaced across the open shelf, with pictures lined up.
- On phones the books sit on their own shelf under the picture, big enough to read and tap.
- Keys 1-6 open the books. The orange book codes still work.
- Yet Another Card Game is waiting for CM to confirm which game it is.
- Files: index.html, app.js, bookshelf.css, assets/book-covers/
- Rollback revision: `3c2ea3e`

## 2026-12-21 22:37 ET · Claude · Checkers: sea turtle checkers
CM: "there needs to be underwater checkers that are little turtles with starfish on their backs"
- New checker type Sea turtle: paddling turtles with a starfish on the shell, coral against blue. Kings are a turtle riding a turtle. Goes with the underwater board.
- Files: games/checkers/game.js, games/checkers/index.html
- Rollback revision: `8017253`

## 2026-12-21 22:31 ET · Claude · Checkers: choose power-ups and how often they appear
CM: "there needs to be a seletion for what powerups you want enabled and how often they respawn inside the menu"
- Menu has a button for each power-up and four speeds: Slow (every 6 turns), Normal (3), Fast (2), Nonstop (every turn). Online, the host's choices are used.
- Files: games/checkers/index.html, games/checkers/game.js
- Rollback revision: `91bd5b9`

## 2026-12-21 22:29 ET · Claude · Checkers: clear crystal gems
CM: "the gems need to look better and almost see through"
- Gem checkers are recut with real facets and drawn as clear crystal: light bends through them, the board shows through, and they throw coloured light on their square.
- Files: games/checkers/game.js, games/checkers/index.html
- Rollback revision: `9250b90`

## 2026-12-21 22:20 ET · Claude · Rippin' Racin': on foot, hold to reset, roadside + river-shortcut ramps, fewer cops
CM: "you should have to hold Y to reset your car. Tapping it in free roam lets you get out of the car and run around as a pedestrian" / "ramp jumps should only be on the sides of the roads or in areas you can ramp up to use as a shortcut" / "there should be about half as many police driving around in free mode"
- Reset now needs a hold (Y on pad, R on keyboard, new OUT / RESET touch button). A tap in free roam gets you out of the car; walk with the stick/arrows, sprint with drift; tap again near your car to get back in. Traffic can knock you over.
- Ramps: 30 sit on the curb side of roads (no more mid-lane). 6 pairs of big ramps sit on the riverbanks at the end of streets with no bridge, so you can jump the river at top speed as a shortcut (too slow = splash).
- Free roam starts with 2 patrol cars instead of 4.
- Files: games/rippin-racin/index.html
- Rollback revision: `187a3bc`

## 2026-12-21 22:17 ET · Claude · Checkers added under the orange book
CM: "this needs to be posted to the website repo under the orange book as "Checkers""
- New game Really Fun Checkers at games/checkers/. Orange book code: `checkers`.
- Play the computer, a friend on the same screen, or a friend online with a five-character code (PeerJS, like the other test games).
- Checked from the orange book at desktop and iPhone sizes, plus an online match between two browsers with reloads on both sides.
- Files: index.html, games/checkers/
- Rollback revision: `cfaa218`

## 2026-12-21 21:25 ET · Claude · Rippin' Racin': Spring Jump power-up
CM: "there should be a spring jump power up that can launch you over the bridge if youre going fast enough and you time it right, if not you explode"
- New item Spring Jump (coil-spring icon): a 0.85 s high jump that ignores collisions. Free-roam item boxes (and rarely in races; AI never gets it).
- Near top speed, fired right at the edge of a raised drawbridge, it clears the river (+$500). Too slow or too early and you land in the water and blow up.
- Files: games/rippin-racin/index.html
- Rollback revision: `d9a18d2`

## 2026-12-21 21:10 ET · Claude · Rippin' Racin': bell, glass, chime, ka-ching, quiz and police PA sounds
CM: (police PA, opening bell, glass breaking, glass hit, notification, notification error, cash register, right answer, wrong answer clips)
- CM's clips replace more synth sounds: opening bell when a drawbridge starts to lift, glass hit / glass breaking when one or both headlights smash, notification chime at race markers and Cops On, notification error for Cops Off, ka-ching on garage purchases, right/wrong answer in Day Job.
- Police PA voice (first 2.5 s of the clip) plays from the cop shortly after a free-roam chase starts.
- Files: games/rippin-racin/index.html
- Rollback revision: `1d98644`

## 2026-12-21 20:59 ET · Claude · Rippin' Racin': slick, cloak, shift, wee-woo sounds
CM: (slime, power-up, ding, police sirens clips) "use the beginning of that cop siren as we wee woo"
- CM's clips replace synth sounds: slime on Oil Slick drop, power-up on Cop Cloak, ding on drag perfect shift, first 1.75 s of the police siren clip as the wee-woo when busted or when a chase starts.
- Files: games/rippin-racin/index.html
- Rollback revision: `69178f7`

## 2026-12-21 20:52 ET · Claude · Rippin' Racin': item roulette, lap chime, hit, zap, shield sounds
CM: (picker ticks, UI chime, car-takes-out-car, electric zap, bubble clips) "the bubble fx for the bubble shield should be really quiet and not that sounds full volume"
- CM's clips replace the synth sounds: picker ticks on the item roulette, chime for laps/finish/takedowns/lost cops/safe house, car-takes-out-car when hit by a rocket, zap on Shock Pulse, bubble on Bubble Shield (very quiet, trimmed to 1.6 s).
- Files: games/rippin-racin/index.html
- Rollback revision: `d9b4286`

## 2026-12-21 20:44 ET · Claude · Rippin' Racin': item pickup sound
CM: (take-item sound clip, sent after the list of built-in sounds to replace)
- CM's clip now plays when you grab an item capsule and (slightly lower) when you pick up a wrench, replacing the synth chimes.
- Files: games/rippin-racin/index.html
- Rollback revision: `2e71042`

## 2026-12-21 20:40 ET · Claude · Rippin' Racin': CM's countdown sounds
CM: (countdown beep, robotic countdown, gooo clips) "that last "go" sound needs to be pitched lower or something"
- Race countdown: CM's low beep plus robotic voice "3", "2", "1"; GO = high beep plus the "gooo" clip pitched down (played at 0.78 speed). Drag tree lights use the beeps. Built-in synth beeps removed there.
- Files: games/rippin-racin/index.html
- Rollback revision: `40bf2c1`

## 2026-12-21 20:12 ET · Claude · Rippin' Racin': Cop Cloak power-up, AI waits at raised bridges
CM: "the ai need to not be running into the bridges over and over when they go up, they need to wait and act more like a person controlling them"
CM: "there needs to be a lose the police powerup that makes you invisible from the police for 15 seconds"
- New power-up Cop Cloak (ghost icon): police can't see you for 15 s, any chase ends, your car goes see-through. Shows up in free roam item boxes (more often while chased) and in cops-mode races.
- Chasing police now brake for raised or ringing bridges and turn around instead of ramming the deck.
- Files: games/rippin-racin/index.html
- Rollback revision: `8133777`

## 2026-12-21 20:08 ET · Claude · Rippin' Racin': smarter traffic
CM: "the ai of the random cars driving around need to be smarter so they dont get stuck in traffic jams"
- Traffic cars take turns at intersections (no more two cars waiting on each other forever), ignore oncoming cars in the other lane, and steer around anything that blocks them for more than about 2 seconds.
- Files: games/rippin-racin/index.html
- Rollback revision: `0c517bc`

## 2026-12-21 19:57 ET · Claude · Rippin' Racin': new boats, police look and rules, stands, ramps, safe houses, mph
CM: "boats need to look better, especially the cargo boats that go down the river"
CM: "police cars need to look more like this" (black-and-white patrol car photo)
CM: "cops need to take your damage down at least 50% or to 0 to stop you. There should be little hotdog stands, fruit stands, little ramps around in random places. cops should only chase you down for runnin into them or another car very close to them"
CM: "max speed right now is showing around 138-140 but it should be like 60-70mph"
CM: "if you get the cops off your screen for more than 5 seconds you should lose them"
CM: "there needs to be random little safe house garages you can go inside to lose the cops as well"
CM: "the cop cars should be about the same speed as the player theyre chasing"
- Boats redrawn as detailed pre-rendered sprites: container ships (2 on the river now), yacht, sailboat, harbor speedboats and jet skis with wakes.
- Police cars: black-and-white paint, white roof, push bar, POLICE on the trunk.
- Cops chase only if you hit them or hit a car close to them. They must get your damage to 50% (or wreck you) before they can bust you. Off screen for 5 s = lost. Chasing cops match your car's speed.
- 70 hot dog / fruit stands on sidewalks (smashable, respawn), 40 ramps on city roads (free roam).
- 12 green SAFE garages (on minimap); stop on the pad during a chase to lose the cops.
- Speedometer now shows mph (top speed about 65).
- Files: games/rippin-racin/index.html
- Rollback revision: `9dc8993`

## 2026-12-21 19:35 ET · Claude · Rippin' Racin': police patrols, police chase mode, music player
CM: "increase the graphics of the civilians walking around. Make it so police cars are randomly driving around and will chase you if youre going over the speed limit or crash into something. There should also be a police chase mode you can play as a cop chasing cars that are racing trying to knock as many out as possible. This should also be one of the 2p modes"
CM: "the civilians need to be slightly smaller to be scaled with the cars a little better"
CM: "music should be adjustable in the menu" / "should also be able to go to next song, previous song etc"
CM: "on mobile the brake needs to say brake/ reverse"
CM: "in the "day job" math section, you should lose money if you do the wrong answer" / "if you do really good, each day job session on the easy mode should get you about 200 bucks"
CM: "during a race if you miss your turn the game should give you tiny red text above your car that says "Wrong Way!""
- Pedestrians: more detailed (shoes, swinging arms, hats/hair, bags, shading) and smaller to match the cars.
- Free roam: 4 police patrol cars drive around; going over 120 km/h near one, or crashing near one, starts a chase (siren, lights, backup joins). Get busted = fine; get far away for 5 s = escape.
- Police chase mode (button on street/night race markers): you are the cop, knock out racers by busting or wrecking them before they finish. $450 per takedown, clean-sweep bonus.
- Online 2P: Race / Chase (I'm the cop) / Chase (friend is the cop). Bets still apply.
- Music player in main menu and pause menu: previous / pause / next song, volume slider (saved). N = next, B = previous.
- Mobile brake button says BRAKE / REVERSE.
- Day job: wrong answers cost money ($5 easy up to $30 genius); pay rebalanced so a great easy shift is about $200.
- Small red "Wrong Way!" above your car when going backwards or off the course (replaces the big banner).
- Files: games/rippin-racin/index.html
- Rollback revision: `5cdc96b`

## 2026-12-21 19:20 ET · Claude · Rippin' Racin': smashable headlights, no more car pile-ups

CM: "if you hit something really hard on the front end it can break out hte headlight and make it not work. depending where it hits depends if the right , left, or both go out. It must be a somewhat hard hit. also make it so cars dont pile on top of each other".

- A hard front-end hit (car or wall) smashes the headlight on the side that took the hit, or both on a center or very hard hit. The lens goes dark with a crack, glass flies, and that side's light and beam go out at night. Fixed by a wrench, a repair stop, or a rebuild.
- Car-to-car collisions now use the car's real length (two circles per car instead of one small one), with two passes per frame, so cars no longer slide on top of each other or stack up in traffic.
- Files: `games/rippin-racin/index.html`.
- Rollback revision: `478a52c`.

## 2026-12-21 18:35 ET · Claude · Looting Legends v0.7.371: heads back inside the Knights' helmets

CM: "the knight helmest are deleting the heads of the characters when you put them on"

- Both Knight helmets (plumed and horned) are smaller than the head, so since v0.7.198 / v0.7.211 the head was hidden while one was worn and you looked into an empty helmet. Now a copy of the character's own head, sized to fit, stands inside: face, eyes and skin colour show through the visor.
- It goes on and off with the helmet, hides in first person and under the helmet of the deep, and also shows on the home screen's Knight and Knight NPCs. The fit per helmet is `HELMET_HEADS`.
- Files: `games/looting-legends-playtest/index.html`.
- Tested headless: both helmets from several sides and in 9 animation poses, dark skin and heavy build, helmet off and on again, first and third person, the home screen. Not tested: real play by hand.
- Rollback revision: `8a90abd`.

## 2026-12-21 14:40 ET · Claude · Looting Legends v0.7.370: the fire sword is on fire

CM: "the firesword needs to have flames coming off of it".

- **Flames.** While a fire sword is in your hand, flames lick up off the blade from about a third of the way up to the tip: white-yellow at the metal, then orange, burning out deep red. They rise in the world on their own, so they trail behind the blade when you move or swing.
- **Embers and glow.** A few sparks drift up out of the flames, and the blade glows a little like hot metal.
- The flames partly glow and partly cover what's behind, so they still show against a bright daytime sky. Other players see your burning sword, and you see theirs. The backpack icon and the sword on the ground are unchanged.
- Files: `games/looting-legends-playtest/index.html` (main.js: `FLAMING`, `FIRE_PTS`, `fireBlade`, `dressGear`).
- Tested in the running game (headless Chrome): the fire sword in hand from both sides, burning along the blade toward the tip with embers above, over several frames. No errors. Not played by hand.
- Rollback revision: `c604640`.

## 2026-12-21 18:20 ET · Claude · Rippin' Racin': new nitro boost sound

CM: "use this for a boost sound or nos sound but make it somewhat quiet".

- CM's nitro activation clip is now the boost/NOS sound (Turbo Cans, drift mini-turbos, drag-race nitrous), played fairly quietly with a slight pitch variation.
- Files: `games/rippin-racin/index.html`.
- Rollback revision: `c78dff6`.

## 2026-12-21 18:20 ET · Claude · Rippin' Racin': missile launch and explosion sounds

CM: "here is for the missle launch and a couple of explosions".

- The missile clip plays when a Bottle Rocket is fired, and a quicker, quieter version plays when a Seeker Drone launches.
- The shorter explosion plays when a rocket or drone hits. The big distant explosion plays when a car is wrecked or blows up in the river.
- All of them get quieter with distance from the camera and pan left/right.
- Files: `games/rippin-racin/index.html`.
- Rollback revision: `8ba60a5`.

## 2026-12-21 18:20 ET · Claude · Rippin' Racin': bystanders scream and run, more hit sounds

CM: "use this sound if other people are around that are close to someone you hit and have all the people running around from you", "this one can be cut up to have alterations of the sounds of when people get hit by a car".

- When a car hits someone, other people nearby panic: they run away from the car for a few seconds, zig-zagging, and CM's scream clip plays (at most every 1.6 s).
- CM's straining clip is cut into 4 short grunts, which take turns with the groan when someone gets knocked down and stunned.
- Files: `games/rippin-racin/index.html`.
- Rollback revision: `c7ae202`.

## 2026-12-21 18:15 ET · Claude · Rippin' Racin': pedestrian squish and groan sounds

CM: "use this sound for when someone gets ran over and they get squished", "use this sound for when a person gets hit by a car but just gets stunned not dead".

- CM's two clips are embedded in the game: the squish clip plays when a pedestrian gets squished, and the groan plays when one is knocked down and stunned. Both get quieter with distance and pan left/right, and the pitch varies a little each time.
- Files: `games/rippin-racin/index.html`.
- Rollback revision: `6ee4b0b`.

## 2026-12-21 18:15 ET · Claude · Rippin' Racin': ramp drawbridges until they're 2/3 up

CM: "cars should be able to ramp the bridges until theyre 2/3 of the way up before it stops them".

- A rising drawbridge can now be jumped until it is 2/3 of the way up (was under half). Past that, the raised deck stops the car.
- Also fixes the jump not triggering: a car driving fast onto a rising deck was being pushed back off it before it could launch.
- Files: `games/rippin-racin/index.html`.
- Rollback revision: `d237966`.

## 2026-12-21 18:05 ET · Claude · Rippin' Racin': Bayline FM radio station

CM: "this is several songs in 1, can you have them play like a radio station?"

- CM's mix is split into its 9 songs (`games/rippin-racin/music/radio/1-9.mp3`, found by the quiet gaps between songs) and plays as an in-game radio station, Bayline FM 97.3, in shuffled order, one song after another.
- The radio plays while driving around the city. In races it plays if the new menu option "Race music" is set to Radio (Techno keeps the race loop).
- A banner shows the song number when it changes. N skips to the next song (tap the banner on phones).
- Files: `games/rippin-racin/index.html`, `games/rippin-racin/music/radio/*.mp3` (new).
- Rollback revision: `06b3b15`.

## 2026-12-21 15:55 ET · Claude · Rippin' Racin': desert half, Ring Run, car damage, repair shops, betting, day job

CM: "the map needs to be about 2x bigger than it is currently. Clicking on the small map should bring up the full map ... The southern side of the map should be kind of like sand / desert with larger roads. There needs to be 1 big loop that goes all the way around the map. cars need to show damage ... There needs to be a money system ...", plus crash sounds ("one of the sounds needs the tire screech cut so it only plays when braking hard").

- **Map about 2x bigger:** a new desert in the south (11 rows of wide 4-lane highways, sand, cacti, boulders), the river and drawbridges continue through it, and the beach is now at the far south. New races: **Dune Run** (desert) and **Ring Run** (one lap of the yellow-lined ring road around the whole map, unlocks after 2 day street wins). Harbor Run moved to the new coast.
- **Full map:** click the minimap, press M, or the controller View button.
- **Damage:** cars dent, crack and smoke as they get hit, and get slower. A wrecked car, or one that falls in the river, is rebuilt for $300. Wrenches on the road are saved (up to 5) and used with F/Q, the right stick click, or FIX. Four gas/repair stations near the corners fully repair you if you stop on the pad for 5 seconds.
- **Drawbridges:** cars on a rising deck slide back off it; if the bridge is too far up they drop in the river and blow up.
- **Money:** Watch & bet (bet on a computer race, to win or top 3, no car needed), Day job (60-second math shifts, 4 levels, faster and harder pays more), and online cash bets or pink slips (on the Claude version, where online works).
- **Crash sounds:** CM's 4 crash clips on impacts by force; the screech from one of them plays only on hard braking.
- Files: `games/rippin-racin/index.html`.
- Rollback revision: `f98311a`.

## 2026-12-21 14:20 ET · Claude · Rippin' Racin': real car sounds, music, police siren, Space fires items

CM: "use these sounds".

- **Recorded sounds** from the clips CM supplied: a looping engine that rises in pitch with speed, tire screech while drifting, a handbrake chirp when a drift starts, a skid when braking hard at speed, an acceleration sound on GO (a pull-away for drag races), a turbo/nitrous sound, cars whooshing past, traffic horns when you bump them, a rev at the countdown and on garage purchases, and the logo track as menu music. New horn: H key, or click the left stick.
- **Music:** "Think I'm Onto Something" is the title-screen music, the techno loop plays during races, and the logo track plays in the garage (`games/rippin-racin/music/`).
- **Police siren:** CM's siren recording replaces the synth one. It is loud only when a cop is right on you, fades with distance and is barely audible just off screen.
- **Controls:** Space now uses your item (shoots rockets etc.); drift moved to Shift. E and X still use items.
- Also brings the site copy up to date with cops mode and the smaller headlight glare.
- Files: `games/rippin-racin/index.html` (sound effects embedded), `games/rippin-racin/music/*.mp3` (new).
- Rollback revision: `d1423e9`.

## 2026-12-21 03:50 ET · Claude · Looting Legends v0.7.369: the dwarven city inside Lootalulu's mountain, the deep levels, and tidier Kaz mines

CM: "the stairs that go down to the glowing cave should be a hole and a rope spot instead, there needs to be a couple loot chests randomly down ther as well as cave rats and dwarfs. deeper you go there are eventually cyclops and then eventually minotaurs. The bulding at the top of the stiars need to have doors to be able to go inside, there should be hallways of a city similar to kazordoon insdie that building that eventually connects to the crater area at the top of the mountian as well as the underground cavern", "the kaz mines need to be cleaned up. The rocks with the minerals need to look much better, the creatures are also spawning on top of them and getting stuck. There also needs to be many more dwarfs down there".

- **Hole and rope spot.** The crater's "Stairs down (the deep cave)" is now a hole, and you come back up by the rope spot under it in the glowing cave (bring a rope).
- **The Hall's doors.** The front of the Hall at the top of the city stairs is an open gateway, and its back door takes you down into the dwarven halls (walk into it or press E; the door in the Gate Hall brings you back up).
- **The dwarven halls (Kazordoon-style).** Straight-walled stone halls with tiled floors under the mountain: the Gate Hall, King's Street, the Throne Hall, the Forge, the Temple and the Market, with statues, braziers, banners, pillars, forges, stalls and a fountain. A ramp leads up to the Crater Gate (stairs up into the crater at the top of the mountain), and the Deep Way spirals down to the glowing cave. Six dwarves live there (Gatewarden Olaf, King Brombur Stonehelm, Hilda Hammerhand, Brother Gorm, Old Brakka, Crater Warden Rurik) and give directions and lore.
- **Deeper levels.** Below the glowing cave are the Cyclops Hollows, and below those the Minotaur Labyrinth (a 5×5 maze with the Minotaur king's hall in the middle). Cave rats and dwarves in the glowing cave, cyclops in the Hollows, minotaurs (warriors, archers, guards, mages) in the Labyrinth.
- **Treasure chests.** Two chests at a time on each level, in random spots from a list. Deeper levels hold more gold and better loot (what that level's creatures carry). An opened chest turns up somewhere else on that level 12, 15 or 20 minutes later. Per character.
- **Kaz mines.** The iron and gem veins are new models (lumpy rock with rusty iron nuggets, or glowing ruby, emerald, sapphire, amethyst and topaz crystals) and one solid block each to bump into. Creatures no longer spawn on top of veins or on ledges above the floor. The mine spawns never filled (they were set at the height of the mountain above), now they do, and 15 more dwarf spawns (Dwarves, Dwarf Miners, Dwarf Soldiers) line the tunnels and chambers.
- World Editor: shows the new halls (room burrows) like the game.
- Files: `games/looting-legends-playtest/index.html` (`sim/cave-volume.js`: room burrows; `editor-objects` library: vein models; main.js: doorways, `KAZ_CHESTS`, `KAZ_NPCS`, `caveSpawnBlocked`; npcs: the halls' dwarves), `assets/areas/Lootalulu.cmworld`, `tools/world-editor/index.html`, `tools/lootalulu/` (the plan and the script that wrote it into the map).
- Tested in the running game (headless Chrome): the Hall's back door and the Gate Hall door take you each way, chests open and come back later, the hole/rope spot and crater stairs link up, no spawns on veins, and stills of the Gate Hall, King's Street and the Forge. Walks along every new ramp and stair checked offline (steepest step 0.54 m, no rock roof thinner than 1.8 m). The dwarf NPC models didn't finish loading in the test browser (Pickle and Fickle didn't either), so they weren't seen.
- Rollback: revision `837ebd6`.

## 2026-12-21 07:55 ET · Claude · Looting Legends v0.7.368: Rage of the Skies is bigger, taller and full of lightning

CM: "rage of the skies needs to be a couple more rows wide, it also needs to be a little taller and have arcs of electricity throughout the cloud".

- **Two more rows.** The cloud now reaches 5.3 m from you instead of 3.5 m (two more rings of tiles, 108 tiles instead of 44). Creatures in the new rings are hit too.
- **Taller.** Every tile stacks two energy puffs, and the middle (two rings round you) stacks three, so the cloud stands about twice as high. It also lasts a little longer.
- **Electricity arcs.** While the cloud is up, jagged white bolts with a purple glow keep jumping between puffs 0.6 to 2.4 m apart all through the cloud, and now and then down to the ground. The cloud flickers its own light and throws sparks.
- Other players see the same cloud and arcs (the blast is sent as the new `skies` look). Eternal Winter and every other area spell are unchanged.
- Files: `games/looting-legends-playtest/index.html` (`SPELLS.rageOfTheSkies` `look`/`rows`, the area branch of `castSpell`, `RuneFx._skies`, `_updateStorms`, `_haloOf`).
- Tested in the running game (headless Chrome): the old and new blasts side by side; the new cloud is wider and taller with arcs through it, and after 3 s every puff, arc and glow is gone. No errors. Not played by hand.
- Rollback revision: `5fcaf92` (main before this release).

## 2026-12-21 07:50 ET · Claude · Rippin' Racin' added behind the orange book (code "Rippin")

CM: "put it on the website under the orange book with the code \"Rippin\"".

- **New game.** Rippin' Racin', the top-down city racer (career, street/night/drag/dirt/oval races, garage, cops mode), is at `games/rippin-racin/`. Typing `Rippin` (any case) in the orange book opens it.
- Online 2P only works when the game is opened on Claude, so on the website the menu button reads "Online 2P · not available here". Everything else plays the same.
- Files: `games/rippin-racin/index.html` (new, single file), `index.html` (orange-book code).
- Rollback revision: `05255d6`.

## 2026-12-20 23:55 ET · Claude · Looting Legends v0.7.367: creatures no longer fly up and stick in the air; runes reach twice as far

CM: "i tried shooting a giant spider with a rune and it went flying way up in the air and got stuck there. seems to have a glitch of some sort" and "the range of runes should be about 2x it is now".

- **Stuck in the air.** A bomb or area rune throws the creatures it hits into the air for a moment. For creatures whose model has no "blown back" animation of its own (the giant spider, the poison spider, wolves, bears and most animals), the lift was added on top of the last frame's height every frame instead of starting from the ground, so it piled up: the giant spider rose about 7.5 m and stayed there. Their height now starts from the ground each frame, so they hop up about a metre and land again.
- **Rune range ×2.** Runes now reach 15 m instead of 7.5 m (targeting, first-person aiming and the convince rune's search all use the same range).
- Files: `games/looting-legends-playtest/index.html` (creatures.js `_animateModel`; data/runes.js `RUNE_RANGE`).
- Tested in the running game (headless Chrome): a Giant Spider hit by a blast in v0.7.366 rose to 7.51 m and stayed there; in v0.7.367 it peaks at 1.3 m and is back on the ground within 2 seconds. No errors. Not played by hand.

## 2026-12-20 23:25 ET · Claude · Looting Legends v0.7.366: a crafting bench (furniture, loot chests, gear upgrades) and a glider

CM: "There needs to be a crafting bench that can craft some items like furniture, loot chests, some equipment upgrades and a glider that can glide you off a mountain".

- **Crafting bench.** A new build piece in build mode's Decor tab (B, then L), under Workshop. It's unlocked from the start and costs 25 wood, 10 stone and 5 fiber. Walk up to it and press E (or the controller's interact button) to open the crafting panel, which has four tabs. Close it with E or Esc (B on a controller). Controller: D-pad to choose, LB / RB to switch tabs, A to craft.
- **Furniture.** Kits for the table, chair, bookshelf, rug, standing lantern and potted plant, plus four new pieces that only the bench makes: a stool, a barrel, a wardrobe and a long bench. A kit goes into your backpack and shows up in the Decor tab as "(kit ×N)". Placing it costs nothing more, and picking it up gives the kit back. Kits work anywhere you can build, so you don't need to have finished Settler's Isle first. The old way (materials, once Settler's Isle is yours) still works.
- **Loot chests.** A wooden one (20 wood, 6 fiber) and an iron-bound one (20 wood, 10 stone, 4 iron ore). Set one down anywhere you build and open it (E) to reach your chest storage, the same storage as your house chest and depots.
- **Equipment upgrades.** Upgrade what you're wearing or holding, from +1 to +3: weapons get +2 attack a level, shields +2 defence, and helmets, armour, legs and boots +1 armour. Costs: +1 is 2 iron ore and 10 stone; +2 is 4 iron ore, 15 stone and 10 wood; +3 is 8 iron ore, 20 stone and 1 gold nugget. An upgrade stays with that kind of item for the character, and the item's tooltip shows it ("Upgraded +2 (Atk +4)"). Wands and rods can't be upgraded.
- **Glider** (15 wood, 25 fiber, 10 thatch, one each). Carry it in your backpack, jump off a cliff, roof or mountain, and press jump again in the air (at least 1.4 m up) to open it. You sink about 2.2 m/s and fly about 9.5 m/s, so you travel roughly 4 m for every 1 m you drop. Steer by pushing where you want to go. Hold sprint to dive (about 15 m/s, sinking 7 m/s). Jump again to fold it away; it also folds when you land or reach the water. An orange and yellow hang-glider wing appears over your head and leans into turns. You can also open or fold it from the backpack or a hotkey. With a glider in your bag, a jump can carry you over the invisible cliff-edge wall from 0.7.361, so you can glide off a sea cliff. Walking still stops at the edge.
- Costs and glider feel are PROVISIONAL.
- Files: `games/looting-legends-playtest/index.html` (main.js: `CRAFT`, `UPGRADE`, `craftItem`, `upgradeItem`, `openCraft`, `craftFrame`, `gliderFrame`, `benchNear`, `lootChestNear`; decor defs `w_bench`, `f_stool`, `f_barrel`, `f_wardrobe`, `f_bench`, `c_wood`, `c_iron`; goods 40301 and 40310–40321; controller.js `GLIDE`, `openGlide`, `glideMove`; inventory.js `upgradeHook`, `upgradeBonus`; build.js kit placing, saving and refunds).
- Tested in the running game (headless Chrome): the bench places from the Decor tab and pays its materials, "Use the crafting bench" opens the panel, and every recipe crafts into the backpack (a second glider is refused). The kits appear in the Decor tab, an iron-bound chest placed from its kit costs no materials and saves with its kit, "Open the loot chest" gives chest access, and picking the chest up returns the kit. A sword went 14 → 20 attack over three upgrades, and a fourth is refused. The glider opened from a real Space key press in the air. Stepped by hand, it held a 2.2 m/s sink at 9.5 m/s (glide ratio 4.3), turned 90° in a second, dove at 14.2 m/s while sinking 7 m/s, folded and reopened on jump, and folded on landing. No errors. Not played by hand.
- Not done: other players don't see the glider yet. To them you drift through the air standing up.

## 2026-12-20 23:40 ET · Claude · Looting Legends v0.7.365: steady floors, rocks in the slopes, ships at their piers, fences lined up

CM: "there are some things that arent lining up right like the rocks on the snowy mountain on the island, the docks for the boats, the wood texture is super glitchy and flashing almost", "the area thats upposed to look like banjo kazooi needs cleaned up a lot. a lot of the fences etc arent facing the right direction for them to be lined up right" and "the stiars and roofs of the dwarvish towns are all glithcy as well".

- **Flickering wood and stone.** Every wooden and stone floor tile (piers, Venore's boardwalks, quays, the dwarf town's stairs, roofs and floors, the Temple roof) had a dark slab whose top sat at exactly the height of the painted planks, so the two fought over every pixel and flashed as the camera moved. The slab no longer has a top. Same fix in the World Editor's copy (`tools/world-editor/index.html`).
- **Rocks on steep slopes.** Rocks stood at the ground height under their middle, so on the snowy mountain (and every other steep slope) their downhill half hung in the air. Each rock is now lowered until its bottom part is in the ground all the way round (at most three quarters of its height). Rocks that already sat in the ground, and rocks in caves, don't move.
- **Docks.** All 11 ships and boats that moor at a pier stood 1.5 to 3 m away from it; they now lie alongside (Settler's Isle ×2, Lootalulu ×3, Kyra ×6). Kyra's three moored boats no longer poke into the harbour quay. The ice island pier on Lootalulu was built from bridge pieces turned crosswise (1 m gaps, railings across the walkway); they now run along the pier. The pier posts on Settler's Isle and Kyra (they were short logs that stopped 2 m below the planks) now go from the sea floor up to the planks.
- **Fences.** Settler's Isle's round pasture fence stood like spokes of a wheel; it now runs around its circle. Kyra's farm fence and causeway railings were 2 m pieces 3 m apart; they're stretched to meet, with the farm's corners closed. Lootalulu's garden fence ran across its own line; it now runs along it. I couldn't tell which area is the Banjo-Kazooie one, so all three were fixed.
- Files: `games/looting-legends-playtest/index.html` (editor library `floorTile`; `view/editor-objects.js`: `settleRocks`), `assets/areas/Lootalulu.cmworld`, `New_Island.cmworld`, `Settlers_Isle.cmworld` (only the objects above changed).
- Tested in the running game (headless Chrome): screenshots of Venore's boardwalk and the dwarf town roofs (no more blotches), the Home Island's snowy mountain before and after, Settler's Isle's pier, ships and pasture. No errors. Not played by hand.

## 2026-12-20 23:20 ET · Claude · Looting Legends v0.7.364: the black sheep (and the white sheep) cleaned up

CM: "the black sheep needs cleaned up a lot".

- **Clean, rounded wool.** The sheep was a pile of jagged, flat-shaded lumps scattered at random, which on the black sheep read as a crumpled black blob. Both sheep now have smooth shading and a round body under four neat rows of wool puffs that match on both sides, with a rump and a chest.
- **A proper face.** A long, slightly lowered face with a muzzle and nostrils, eyes with whites (gold irises on the black sheep, dark on the white), floppy ears out to the sides and a wool cap on top.
- **Legs that aren't stilts.** Each leg has a woolly top tucked under the body, a shorter shin and a hoof, so it no longer stands on four bare poles.
- **The black fleece shows its shape.** A charcoal wool with two shades and a darker face, so you can see the rows and the head in daylight instead of one black shape. Same size, speed, riding seat and walk as before.
- Files: `games/looting-legends-playtest/index.html` (`PROC_BUILD.sheep`; `makeProc` now honours `smooth` for rounded shading, the other stand-ins stay faceted).

## 2026-12-20 23:15 ET · Claude · Looting Legends v0.7.363: every spell and rune is unlocked by level 50

CM: "all the spells should be unlocked by the time you get lvl 50 so please scale each spell accordingly".

- **One scale for everything.** Every spell and rune level above 8 is squeezed onto levels 8 to 50, keeping the same order: new level = 8 + (old level − 8) × 42 / 82, rounded. The old highest, Strong Ethereal Spear (90), is now 50. Levels 1 and 8 (Practice spells, Light Healing, Haste, Beacon of the Fallen) don't move.
- **Spells that were above 50:** Strong Ethereal Spear 90 → 50, Intense Wound Cleansing 80 → 45, Front Sweep 70 → 40, Eternal Winter and Salvation 60 → 35, Rage of the Skies, Swift Foot and Protector 55 → 32. The rest move down too, e.g. Divine Caldera and Recovery 50 → 30, Energy Wave and Terra Wave 38 → 23, Ultimate Healing 30 → 19, Brutal Strike 16 → 12, Flame Strike 14 → 11.
- **Runes:** Paralyze 54 → 32, Sudden Death 45 → 27, Energy Wall 41 → 25, Great Fireball and Avalanche 30 → 19, Heavy Magic Missile 25 → 17, Ultimate Healing Rune 24 → 16; the custom runes without a server level (Combustion, Energy Arrow, Magic Prison, Polymorph, Drunkness, Stealth, Destroy Magic Wall) 30 → 19. Magic level requirements are unchanged.
- Files: `games/looting-legends-playtest/index.html` (`lvl` in `SPELLS` in app/data/spells.js and in `RUNE_REF` in app/data/runes.js, the custom-rune default).
- Tested by loading the spell and rune modules from the page in Node: the highest spell level is 50 and the highest rune level 32; at level 50 no spell on any class's wheel is locked by level, at 49 only Strong Ethereal Spear is. The full game was not started (its 3D library host is blocked here) and not played by hand.
- Rollback revision: `05255d6` (main before this release).

## 2026-12-20 22:20 ET · Claude · Looting Legends v0.7.362: the golden falcon flies you home

CM: "there also needs to be a golden falcon like on noxious ot that will teleport you to your home island or your last made bed".

- **Golden falcon.** A new item (🦅, id 40300) that every character gets once, in the backpack (in the chest if the backpack is full). Use it from the backpack or put it on a hotkey (it's in the hotkey list with the other tools). A golden flash, "The golden falcon carries you to …", and you're there.
- **Where it goes.** To the last bed or sleeping bag you built or slept in, if it's still standing, on whatever island it's on. With no bed: Settler's Isle once you've put down roots there, the Home Island if you haven't left it yet, otherwise the town you live in (Lootalulu or Kyra).
- **Building a bed makes it home.** Placing a bed or sleeping bag now makes it your bed right away (before, only sleeping in it did), so it's also where you wake up if you die on that island.
- **Limits.** Not with an enemy within 15 m, not while riding, sailing, sitting or loading an island, not in the arena or under the sea. It rests 60 seconds between flights.
- Files: `games/looting-legends-playtest/index.html` (`useFalcon`, `falconHome`, `bedStands`, `giveFalcon`; `Build.place` calls `build.onBed`).
- Tested in the running game (headless Chrome): the falcon is in a new character's backpack; with no bed it flies you to the Home Island and then rests 60 s; a bed built on Lootalulu and the falcon used on the Home Island lands you 1.1 m beside the bed on Lootalulu; with the bed picked up it goes home instead; with Settler's Isle earned it lands you on Settler's Isle. No errors. Not played by hand.
- Rollback revision: `0367da7` (main before this release).

## 2026-12-20 21:55 ET · Claude · Looting Legends v0.7.361: an invisible wall at the top of cliffs over the water

CM: "the fix for falling down in the water didnt work that great. if the cliff is too steep it should have a forcefield or something at the top of it keeping you from falling down it".

- **Cliff edges hold you.** Along the top of every slope too steep to walk down (over 50°) that would drop you into the water, or onto the shore at its foot (ground less than 3 m above the water), there's now an invisible wall. Walking, running, sprinting, rolling, sliding and jumping all stop at the edge; you slide along it instead. Slopes you can walk down, beaches, docks, boats, bridges and floors are unchanged, and inland cliffs (not over the water) are unchanged.
- **Climbing out stays.** If you still end up in the water (off a high pier, from a boat), climbing out of the water from 0.7.354 still works.
- **Before and after.** From every bit of dry land near the water on the four islands (every 4 m), the game's own movement code tried 16 directions each running, sprint-jumping and rolling for 6 s. Runs that went down a too-steep slope into the water: 11,905 before, 342 after (Settler's Isle 15 to 3, Home and Hunting Islands 2,153 to 2, Lootalulu 8,690 to 336, Kyra 1,047 to 1). Most of what's left on Lootalulu is walking off the end of a high pier, which is a box, not a cliff. Runs that walk gently into the water on beaches stay about the same (69,000 before, 67,000 after).
- Files: `games/looting-legends-playtest/index.html` (controller: `guardCliff`, `onLand`, `cliffToWater`, called from the move's sub-steps).
- Also tried in the running game (headless Chrome, keyboard): holding forward at the top of the Lootalulu river channel stops you at the edge, 3.4 m above the water. No errors. Not played by hand.
- Rollback revision: `ceccad5` (main before this release).

## 2026-12-20 21:50 ET · Claude · Rave Wave - Hydro Havoc: river circuit and Hydro Thunder-style racing

CM: "when playing 1 player mode the track needs to have no shapes coming after you and the game needs to feel more like \"hydro thunder\" mixed with \"Powerboat racing\"" and "The track needs to be like rivers etc like powerboat racing or hydro thunder".

- **River track:** the open lagoon is now a 1.4 km jungle river that winds through all 12 gates. It changes width (52–128 m across: wide fast reaches, tight bends, a basin at the start line), about a quarter of it runs between canyon walls, and jungle hills rise to ridges at the edge of the map. The temple, ramp, dock, gates and buoys keep their places.
- **1 Player is a clean race:** no Geometry Wars shapes, snakes or synth bombs chase you. 2 Players keeps them. Ghost orcas (now leaping from closer in, to suit the river) and power-ups stay on in both.
- **5 rival boats** (Neon Nomad, Tide Ripper, Aqua Volt, Razor Reef, Glow Gator) in their own colours, same physics as you, each on its own line, boosting on straights, bumping you and each other. Light catch-up keeps the pack close; they don't wreck on the scenery. Turret hits slow a rival for a moment.
- **Grid start** with 3-2-1-GO lights, **your place** (1st–6th) top right, rivals on the minimap, **results board** at the finish with Race again (or Enter).
- **Boost canisters** like Hydro Thunder: blue on the racing line, bigger red ones off it. Boost hardly refills by itself any more.
- **Faster:** top speed 40 → 47, boost 58 → 72, acceleration 22 → 27.
- Files: `games/rave-wave-hydro-havoc/` (new `js/race/rivals.js`, `js/race/boostCanisters.js`; `js/world/terrainShape.js`, `js/world/props.js`, `js/main.js`, `js/config.js`, `js/race/course.js`, `js/ui/hud.js`, `css/style.css`, `index.html`, `js/addons/*`). Same build as the game's claude.ai artifact (version 1797821190-c3fe).
- Rollback: revision 3965b8d.
- Tested headless in Chrome: every gate, the start grid and the ramp sit on deep water; the river builds in about 0.3 s; screenshots of the river, canyon walls and the pack; rivals and player all reached gate 4 together; 0 shapes / snakes / bombs in 1 Player; finish gives the place and the results board; Race again resets to the grid. Not played by hand.

## 2026-12-20 20:45 ET · Claude · Rave Wave - Hydro Havoc on the site (orange book code "rave")

CM: "add it under the orange book with the code \"rave\"".

- **New game:** `games/rave-wave-hydro-havoc/`, the latest build of Rave Wave - Hydro Havoc from its claude.ai artifact (version 1794510645-b96c): arcade powerboat racing and turret combat with the Geometry Wars swarm and snakes, co-op power-ups (heavy MG / laser / EMP pickups, speed / shield / dolphin targets), ghost orcas, the Venice skyline, the slower main-gun overheat and the phone/tablet touch controls.
- **Orange book:** typing `rave` in the orange book opens it (next to the other codes in `index.html`). It isn't on the shelf or the More Games list.
- Files: `index.html` (one code), `games/rave-wave-hydro-havoc/**` (new: page, css, js modules, vendored Three.js r169 with its MIT licence, `audio/soundtrack.mp3`).
- Rollback: revision 3d769e7 (main before this change), or revert this merge.
- Tested headless in Chrome (desktop and an emulated iPhone in landscape) served from this folder: the orange-book code opens the game, it loads with no script errors, a race starts, the touch controls show on the phone. Not played by hand.

## 2026-12-20 20:30 ET · Claude · Looting Legends v0.7.360: first-person bows and crossbows, arrows that really fly

- **First person:** your crossbow is out in front of you like a gun in a shooter, low on the right and pointing where you look. While you aim (right mouse / LT) it comes up to the middle of the screen, and it kicks up when you shoot. A bow is held upright on the left, and while you draw, the string comes back with an arrow on it. The weapon in your character's hands is hidden while the first-person one shows, and it's drawn over the world, so it never goes into a wall.
- **Arrows fly like Skyrim:** arrows and bolts are real projectiles now, not homing shots. They fly at a speed (a bow faster the further you drew it, a crossbow always fast), drop as they go (a crossbow less), and hit the first thing they meet: a creature (damage and its effect, and it sticks in), a wall or rock (sticks in it), the ground (sticks in it), or water (lost). Blast ammo bursts wherever it hits.
- In first person, and in third person while aiming, shots go at the crosshair with no hit roll, so long shots need to be aimed a little high. In third person without aiming they're still lobbed at the creature you face, with the hit roll as before.
- Arrows that stick in walls can be picked up like the ones in the ground.
- Not done yet: you don't see your hands on the first-person weapon, and trees and furniture don't stop arrows.
- Tested headless in Chrome: screenshots of the first-person crossbow and bow; a first-person bolt aimed at a rat 10 m away hit it and stuck in; bolts shot at the ground landed and stuck about 7 m out; four third-person shots at a rat hit twice (the hit roll). Not played by hand or on a controller.
- Versions 0.7.356 to 0.7.359 are taken by other open pull requests, so this ships as 0.7.360.

## 2026-12-20 20:10 ET · Claude · Looting Legends v0.7.357: hotkey potions, food and tools

CM: "you should also be able to hotkey potions and other disposable items similar to runes and potions to any of the keys just like you can".

- **Potions, food and tools on RB, LB and X (controller).** Hold RB, LB or X, turn to the Items page and pick a potion, a piece of food or a tool: it now goes on that button, the same way a rune does ("Health potion on LB (tap LB to drink it)"). Tap the button to drink, eat or use it. Before, picking an item there only used it once.
- **The cards show it.** The RB and X cards and the rune card (LB) show the item's name and how many you have left, with the 1 s potion wait as the cooldown sweep. Run out and it stays on the button, greyed out with "none", until you buy or find more (like a Tibia hotkey) or pick something else for the button.
- **Food on the hotkeys.** Menu → Hotkeys now lists potions, food and tools for the 1–8 hotkeys (food couldn't be hotkeyed before; coins, Loot Tokens and rune items were in the list by mistake and are gone). The Items page of the wheel shows food too.
- On the keyboard the 1–8 hotkeys already used potions and tools straight away; that is unchanged, and now works for food as well. Any of the 1–8 hotkeys can be moved to another key in Menu → Keys.
- Files: `games/looting-legends-playtest/index.html` (`HOT_ITEM_KINDS`, `useHotItem`, `hotItemCard`, `bumper`, `tapBumper`, `pagedSelect`, `buildPages`, the HUD's spell and rune cards; test hook `window.__lab.hotLab`).
- Tested headless in Chrome (with a pretend controller): put a health potion on LB, a brown mushroom on RB and a mana potion on X from their wheels, tapped each (health went from 1 to 100, mana refilled, each count went down by one), the hotkey menu lists potions, food and tools, and hotkey 1 with a health potion drinks one. Screenshot of the cards in the project files (`hotkeys/items_on_buttons_v0.7.357.png`). Not played by hand or on a real controller.
- Built as 0.7.357 because three open updates are 0.7.356.

## 2026-12-20 20:15 ET · Claude · Looting Legends v0.7.356: demolish your buildings without build mode

CM: "there needs to be a destroy option for building stuff like on ark where you can destroy the walls or foundations you build and get the materials back for them".

- **Hold E to demolish.** Out of build mode, look at one of your own pieces (a foundation, wall, door, roof, decoration...) from up to about 6 m away and a prompt shows "Hold to demolish foundation". Hold E (Y on a controller) for about a second and it comes down, with a progress percentage on the prompt. Look away before it finishes and it's cancelled.
- **Same refunds as G in build mode:** everything it cost if you placed it in the last 30 seconds, half after that (like ARK). Anything it was holding up collapses, as before. Decorations come back whole with whatever was on show.
- **A tap still does what E always did:** open a door, talk, loot. Holding E on a door demolishes it, tapping opens it. Pieces that belong to someone else can't be demolished. Looking at a piece takes the hold ahead of the pet order wheel.
- Build mode is unchanged (tap G to pick up within 30 s, hold G to demolish, X / Remove on a controller and touch).
- Files: `games/looting-legends-playtest/index.html` (Build: `aimedOwn`, `demoFrame`, `pieceName`, the prompt in `update`; the game loop calls `demoFrame` before the pet controls; build help text).
- Tested headless in Chrome on the Home Island: held E on a wood foundation placed earlier (prompt shown, demolished, +20 wood), held E on one just placed (+40 wood), tapped E (piece stays, "Hold E to demolish"). Not played by hand, on a controller or on a phone.

## 2026-12-20 20:15 ET · Claude · Looting Legends v0.7.359: ceilings on the side of foundations

CM: "should be able to build ceilings on the side of foundations like on ark survival".

- **Ceilings snap to foundation sides.** With a ceiling selected, aim beside any edge of a foundation (square or triangle) and the ceiling snaps out from it, its top flush with the foundation's top, the way ARK does it. Good for decks, porches and balconies off a raised foundation.
- **Triangle ceilings too.** Triangle ceilings snap to the same foundation edges.
- **Held up by the foundation.** A ceiling on a foundation's side counts as supported, and more ceilings can carry on from it for up to two cells further out (the same reach ceilings already had from a wall or pillar). Walls, pillars, stairs and beds snap onto it like any other ceiling. Take the foundation away and the ceilings hanging off it fall.
- A side ceiling can't overlap a foundation next to it at the same height, and a foundation can't be put where one already is.
- The "can't place" message and the build guide mention the new spot.
- Files: `games/looting-legends-playtest/index.html` (build: `sockets`, `ceilingHeld`, `slotTaken`, the needSnap message, `BUILD_GUIDE`).
- Tested in the running game (headless Chrome, free building on the Home Island): placed a foundation, two ceilings in a row off its side, a triangle ceiling off another side and a wall on the end of the deck; all snapped and were accepted. Also checked the support rules directly (removing the foundation drops the deck, overlapping the next foundation is refused). Not played by hand.
- Versions 0.7.356 to 0.7.358 are kept for other work in progress, so this is 0.7.359.

## 2026-12-20 19:45 ET · Claude · Looting Legends v0.7.356: give yourself mounts from the developer menu

CM: "there also needs to be an option to give mounts under the developer menu".

- **Lab tools › Mounts** (in the developer window, right under Creatures): one button for each mount: Wolf, Winter Wolf, Bear, Polar Bear, Sheep, Black Sheep and Horse, each with how much faster it is. Press one and the mount appears beside you already tamed, as one of your pets in the Mounts group, saved with your character. Look at it and press Interact to ride it.
- It counts in your 3 followers like any tamed mount. With 3 already following you it says so instead. Not under the sea or in the arena.
- The Horse can be had this way even though no wild horse lives in the world yet.
- Files: `games/looting-legends-playtest/index.html` (`devGiveMount`, the menu's `mounts` / `giveMount`, the Mounts group in the Lab tab).
- Tested headless in Chrome: the Mounts group shows under Creatures; gave a wolf and rode it; gave a horse and a black sheep; a fourth (polar bear) was refused at the 3-follower cap. No errors. Not played by hand, on a controller or on a phone.

## 2026-12-20 19:25 ET · Claude · Looting Legends v0.7.356: Haste at level 8 for every class, change vocation only at the Oracle

CM: "all the classes should unlock some sort of haste spell at lvl 8. You should also not be able to change classes unless you are at your home island. or at a temple in one of the towns".

- **Haste at level 8 for every class.** Haste (utani hur, 30% faster for 33 s, 60 mana) now opens at level 8 instead of 14, the level classes open. The Knight and the Monk have it on their spell wheel too (the Ranger, Sorcerer, Druid and Necromancer already did). Charge, Strong Haste and Swift Foot are unchanged. It isn't put on anyone's hotkeys by itself: add it in Menu → Hotkeys.
- **Change vocation only at the Oracle.** The class could already only be changed by speaking to the Oracle statue on the Home Island. Now she also has a shrine (the same statue, the same talk) in every town: in Lootalulu's dwarven city (west of the depot square), Carlin (the lawn west of the fountain), Svargrond (inside the stockade, behind the longhouse), Venore (where the boardwalk meets the land road) and Darashia (the market square), in Kyra's coastal city (the avenue below the respawn point) and pyramid bazaar (its east end), and on Settler's Isle beside the path up from the harbour. Anywhere else the game says: "Speak to the Oracle on your Home Island or at the temple in any town to change vocation."
- Files: `games/looting-legends-playtest/index.html` (data/spells.js: `haste`, `CLASS_WHEEL`; main.js: `TEMPLE_ORACLES`, `placeTempleOracles`, `nearOracle`, `setOutfit`'s message).
- Tested headless in Chrome: every shrine stands where listed on open level ground (screenshots of each); on Lootalulu, changing class away from a shrine is refused with that message, and at Carlin's shrine the Oracle's talk turns you into a Sorcerer. Haste checked for all six classes: castable at level 8, "Needs level 8" at 7. Not played by hand, on a controller or on a phone.

## 2026-12-20 19:30 ET · Claude · Looting Legends v0.7.356: no callouts from the D-pad in build mode

CM: "while in build mode the emojis should not work with the dpad".

- **Build mode keeps the D-pad.** On a controller (standard layout), holding a D-pad direction in build mode no longer opens the callout wheel, and a tap no longer pings (▲) or says Yes / Come here / No (▶ ▼ ◀). The D-pad only does build mode's own things there (next / previous piece, tier, Decor). Outside build mode nothing changed.
- The keyboard's J (callouts) and P (ping) and the classic controller layout are unchanged.
- Files: `games/looting-legends-playtest/index.html` (the paged wheel's source check and the D-pad tap skip build mode).
- Tested in headless Chrome with a simulated controller: holding D-pad ▲ outside build mode opens the callout wheel; in build mode it doesn't, and the build bar stays up. No errors. Not played by hand on a real controller.
- Rollback revision: `20ac02e` (main before this release).

## 2026-12-20 18:40 ET · Claude · Looting Legends v0.7.355: no more getting stuck in the water

CM: "there are several random spots in the map that if you fall down into the water you cannot get out, we need to either make something that keeps players from going down these slopes or need to make all shorelines swimable".

- **Climb out of the water.** Standing or swimming in the water, push into a bank that's too steep to walk up and you climb out onto the land at its top, like a quick scramble (a jump up and a soft landing). It works for banks up to 15 m high and up to 6 m ahead. If a rock, a wall or a building sits right at the top, it tries a little to the left and right. The low ledges just above the water count as the shore too.
- **Help out where nothing can be climbed.** In a cove under a mountain that's steep all the way up, after about 2.5 s of pushing against the land you're helped out onto the nearest dry land you can stand on (up to 40 m away, preferring low ground over climbing up the mountain).
- **Deep holes under cliff-top buildings.** A building, arch or bridge high above the sea used to make the sea under it count as shallow, so you could walk down into a deep hole in the seabed there and never get back up. Now only something you could be standing on (a dock, a boat) does that. Docks and boats walk exactly as before.
- **Before and after.** Every bit of water edge on the four islands, every 3 m, was tested with the game's own movement code (16 directions, running and jumping, 10 s each). Before: 29 stuck spots on the Home and Hunting Islands, 64 on Lootalulu, 265 on Kyra (about half its water edge), 0 on Settler's Isle. After: 0 on all four.
- Files: `games/looting-legends-playtest/index.html` (controller: `CLIMB_OUT`, `climbBlocked`, `climbOutTarget`, `nearestDryLand`, `stepClimbOut`; world: `isDeepWater` takes your height; hero: the climb's jump and landing pose).
- Also played in the running game (headless Chrome, keyboard): fell into the river channel on Lootalulu (about 4.5 m deep with steep sides), pushed into the bank and climbed out onto the grass. No errors. Not played by hand.
- Ships as 0.7.355: supply drops (0.7.352), more creatures (0.7.353) and the town houses (0.7.354) were merged just before it. The version line's note for 0.7.352 had dropped out in the town houses merge and is back.
- Rollback revision: `3c0a5b9` (main before this release).

## 2026-12-20 17:20 ET · Claude · Looting Legends v0.7.354: walk into the town houses, the plain cottage is gone

- **Town houses you can go inside.** Every house in the towns was a solid block with a door painted on it. Now you walk in through the door: Carlin's houses and town hall, Venore's houses, Darashia's houses (flat and domed) and Svargrond's huts and longhouse on Lootalulu, and the town houses of Kyra's coastal city. The outside looks the same as before; the door stands open.
- **Inside:** a floor, walls and a ceiling in the house's own style, a bed, a table with two stools and a candle, a chest, a barrel, a rug and a lantern on the back wall, placed clear of the way in. Low doors (Darashia) are made 2.1 m high so you fit.
- Houses whose door was too high to step up to (Carlin's front step, Svargrond's stone base) get a couple of steps, and Venore's houses on stilts get a plank landing from the door to the boardwalk.
- **The plain cottage is gone.** The generic white house with the red roof (the World Editor's "Cottage") is taken off both maps: Bear's Cottage at the Lootalulu arrival point, the Summit Cabin, Fisher's Hut (Folda) and the Mine Shaft House on Lootalulu, and the Farmhouse on Kyra. The fences, barrels and the mine ladder round them stay.
- Done in the game when the map is drawn (the maps' own house models are unchanged), so a re-exported map still gets the insides. Only the cottages were removed from the map files.
- Files: `games/looting-legends-playtest/index.html` (new `app/view/house-interiors.js`, hooked into `editor-objects.js` and `library-objects.js`), `games/looting-legends-playtest/assets/areas/Lootalulu.cmworld` and `New_Island.cmworld` (cottages removed).
- Tested headless in Chrome: for every house type on Lootalulu and Kyra's town house, walking at the door from the street ends up inside, and walking at the wall beside the door stops outside (screenshots inside and out). Not played by hand, on a controller or on a phone.
- Versions 0.7.352 and 0.7.353 are kept for the supply drops and the new creatures, so this is 0.7.354.
- Rollback revision: `fba8b6f` (main before this release).

## 2026-12-20 16:45 ET · Claude · Looting Legends v0.7.353: more creatures on the maps

- **Wildlife in the open land.** The empty stretches between the map's own spawn areas now get small wildlife spawns, worked out from the island's dry land when you arrive (the same spots every visit and for every player). Each one holds animals or small monsters that already live nearby on that map, so snowfields get bears and winter creatures, deserts get scorpions, lions and hyaenas, and so on. Bosses, people and cave creatures are never copied out. About 3 in 10 spots are calm animals (rabbits, deer, fawns, turkeys) so it isn't all fights. Spots stay clear of spawn areas, towns, harbours, NPCs and the arrival point, and off beaches and water.
  - Lootalulu: 85 new spots (about 200 creatures). Kyra: 100 spots (about 240). Home and Hunting Island: 8 spots (21). Settler's Isle, which had only the sheep: 9 spots of calm animals only (rabbits, deer, frogs).
- **Fuller spawn areas.** The map's own spawn areas for animals and small monsters hold half as many again (2 becomes 3, 3 becomes 5). Bosses, people, rare spawns and the sewer and tunnel rats are unchanged.
- **More at once.** Up to 32 map creatures around you at a time (was 20).
- Files: `games/looting-legends-playtest/index.html` (`WILDLIFE`, `wildlifeSpawns`, `attachMapSpawns`, `updateMapSpawns` cap).
- Tested headless in Chrome on the Home Island, Settler's Isle, Lootalulu and Kyra: the spots are made, and creatures fill in around them as you walk up (rabbits and frogs on Settler's Isle, deer on Lootalulu). Not played by hand; on a slow PC the extra creatures may cost some frame rate, and the cap of 32 is the number to turn down if so.
- Built as 0.7.353 because 0.7.352 is the supply drops update.
- Rollback revision: `e369807` (main before this release).

## 2026-12-20 16:55 ET · Claude · Looting Legends v0.7.352: ARK-style supply drops

- **Supply drops fall from the sky.** A crate comes down slowly under a parachute (about 45 s from 150 m up), and a column of light in its tier's colour stands over the landing spot from the moment it starts falling, so you can see it from across the map and race for it. When one starts falling on your map you get a message with how far away it is and which way ("A blue supply drop is falling 240 m to the north-east").
- **All over the map.** Up to 4 crates per map at a time, each in its own part of the map, on open dry ground outside towns and safe zones. A new one falls somewhere every 5 minutes; a crate stays until someone opens it or the next one in its part of the map falls. Never on the tutorial's Home Island side (like the phoenix). Not in the test course, under the sea or in Zombie Survival.
- **Tiers, like ARK:** white, green, blue, purple, yellow and red. Better tiers are rarer, hold more and better gear, and need a higher level to open (1, 8, 20, 35, 50, 75), so you can see a red beam before you can open it.
- **Loot:** walk up and press E ("Open the blue supply drop"). Gold and platinum, potions, arrows and bolts, building materials (wood, thatch, fiber, stone) and gear from the tier's list (now and then a piece from the tier above). What doesn't fit in your backpack lands by the crate.
- **On the map:** a diamond in the tier's colour on each crate.
- **Multiplayer:** the timing, spots, tiers and loot are seeded from the real time, so everyone in a shared game sees the same crates. The first to open one gets it, and it disappears for everyone else.
- Every number (timing, tiers, level gates, loot) is provisional and sits in `SUPPLY` / `SUPPLY_LOOT`.
- Files: `games/looting-legends-playtest/index.html` (new supply drop section after the phoenix chest, `interaction`, the main loop, `netPack`, automap pins).
- Tested headless in Chrome on the islands: a drop starts falling with the message, four crates and beams on the map with map pins, the crate under its parachute, landing, the level gate prompt, and opening a yellow crate (7 kinds of loot into the backpack, the crate and beam gone). Not played by hand or over a real multiplayer connection.
- Rollback revision: `e369807` (main before this release).

## 2026-12-20 17:10 ET · Claude · GCA V1 v1.0.101: the Hip Hugger plays Snap Crackle Pop

- **Club music.** Walking into the Hip Hugger now switches the music to MC MuffnMan's *Snap Crackle Pop (Hard Remix)* (the same file as on Back Alley Beats). The GCA theme fades out while you're inside and fades back in when you leave. The song loops for as long as you stay.
- The song follows the Music slider in settings and goes quiet when the tab is hidden. It stops when you leave the club or die inside.
- The DJ's option is now "Ask the DJ to run it back", which restarts the song from the top. The dancers and floor lights keep time with the song.
- The old built-in synth beat is kept only as a fallback if the song can't load.
- Files: `games/gca-v1/index.html` (gcaTown club music, gcaRadio fades the theme in the club).
- Tested headless in Chrome: entering the club plays the song on a loop at the Music slider's level, the theme fades out, leaving stops the song and the theme comes back. Not played by hand.
- Rollback revision: `e369807` (main before this release).
- Version 1.0.100 is in an open PR for other work, so this is 1.0.101.

## 2026-12-20 09:50 ET · Claude · Looting Legends v0.7.351: no freeze when you place a piece, foundations under you and over stumps

- **No more freeze after placing.** Every piece you placed (or picked up) made the map redraw itself from scratch, caves included. Working out the cave level is the slow part: about 1.6 s on the Home Island on the test machine, and longer on a slower PC. The map now keeps its cave level and only redraws the surface, so a placement costs about 0.07 s there.
- **Foundations under you.** A foundation (square or triangle) can go down where you stand, as in ARK. You're lifted onto its top. If there's no room to stand up there (a ceiling or a wall right above), it still says "You are standing in the way".
- **Foundations over stumps.** Cut a tree down and you can put a foundation over its stump. The stump is hidden and doesn't grow back while the foundation is there. Demolish or pick up the foundation and the stump comes back and carries on regrowing. Standing trees still block foundations.
- Files: `games/looting-legends-playtest/index.html` (Automap `_repaint` / `buildAutomap`, Build `check` / `place` / `demolish` / `covers` / `stumpBoxes`, Trees `recover`).
- Tested headless in Chrome on the Home Island: the map step after a placement went from 1.3 s to 0.07 s; a foundation under the player passes the check and leaves them standing on it; a felled tree's stump goes from "Obstructed" to allowed, hides and stops regrowing, then comes back after a demolish. Not played by hand.
- Rollback revision: `0d742e6` (main before this release).

## 2026-12-20 07:40 ET · Claude · GCA V1 v1.0.99: hills on the big island, and Peak City round Glitch Peak

- **Hills.** The big (west) island was nearly flat. Now it has rolling hills all over, plus five big hills (about 22 to 46 m high) out west and north. The hills fade out near the shore, the town, Kokomo Beach and the foot of Glitch Peak, so roads, the beach and the snow run are untouched. The ground only goes up, never down, so nothing ends up under water.
- **Peak City.** A ring of about 90 city blocks round Glitch Peak, between about 690 m and 790 m from the summit, on the dry land (it leaves gaps where the lakes are). Each block is a copy of a real downtown block (houses, shops, downtown buildings, parking lots, street lights, trees), picked at random, so it looks like the same city. The bank is never copied.
- The streets are real streets: road tiles, crossings, kerbs, pavements, crosswalks and traffic lights where three or more roads meet. Traffic drives on them and people walk the pavements, like downtown. Buildings are solid.
- Downtown is unchanged: the sewers (same entrances and manholes) and the gang turfs only use downtown's streets, as before.
- Files: `games/gca-v1/index.html` (new `GCA_WEST` / `gcaWestCity`, run on the map data before Glitch Peak is raised; the sewer plan, manholes and gang turfs filtered to downtown's streets).
- Tested headless in Chrome: 90 blocks and 3,276 objects built, a car and pedestrians on a Peak City street, hills from the ground and the summit, sewers and turfs identical to before, and a snowboard run from the start gate still works. Not played by hand. On a slow PC the extra blocks may cost some frame rate; the ring can be made smaller if so.
- Built as 1.0.97; 1.0.98 (bowling) went live first, so this ships as 1.0.99.
- Rollback revision: `275f0c4` (main before this release).

## 2026-12-19 23:00 ET · Claude · GCA V1 v1.0.98: bowling plays like Wii-style motion bowling

- **Line up:** at Glitch Lanes, left/right steps along the approach and up/down (or hold aim + left/right) turns a yellow aiming arrow on the lane. The camera sits behind you looking down the lane.
- **Throw:** hold attack (or Jump) and your bowler walks up and swings the ball back. Let go to bowl. The longer the backswing, the faster it rolls (power meter on the right). Left/right while you hold twists your wrist for spin (spin meter); spin bites in the last third of the lane and hooks the ball. A quick tap lets the ball slip out behind you ("Whoops!") and you go again; it doesn't count.
- **Camera:** rides behind the ball down the lane, then watches the pins up close.
- **Pins:** real pin action. Pins wobble, tip, fly, knock each other over and bounce back off the kickbacks. Tuned on simulated throws: a pocket hit strikes about 3 times in 4, a head-on hit usually leaves a split. Ball and pin sounds are made in the browser.
- **Pinsetter:** a sweep bar lifts the standing pins, sweeps the fallen ones into the pit and sets the rest back down.
- **Scorecard:** a 10-frame card with roll boxes (X and /), the running total, the current frame highlighted and a pin diagram of what is still standing. Big calls for STRIKE!, DOUBLE!, TURKEY!, 4-BAGGER! and up, SPARE!, SPLIT! and gutter balls. Your best score is saved on this device. Still $5 a game and $1 back per 10 points.
- New lane details: board lines, approach dots, kickbacks, the pit, a lit pinsetter hood and a ball rack.
- Versions 1.0.96 and 1.0.97 are in open PRs for other work, so this is 1.0.98.
- Tested headless in Chrome: entering the alley, starting a game, the Whoops slip, held throws with and without spin, scoring across two frames, the sweep and the scorecard (screenshots). Not played by hand, on a controller or on a phone.
- Rollback revision: `37b0fbe` (main before this release).

## 2026-12-19 20:30 ET · Claude · Looting Legends v0.7.348: disguise as any creature (dev menu) and the Shapeshift spell

- **Dev menu:** Lab > Creatures has a new button, "Disguise yourself as …", for the creature picked with ◀ ▶ (any of the 91). You become that creature until you press "Stop being a …" in the same place. It walks, runs and stands with its own animations as you move.
- **Shapeshift spell (new):** for Sorcerers and Druids, level 23, 100 mana. It is a support spell, based on the server's creature illusion (utevo res ina). You turn into the creature you're aiming at, or the nearest one within 12 m. With no creature near, you become a random animal (wolf, bear, deer, rabbit, lion and others). It lasts 30 seconds.
- **Other players see it:** the creature moves where you move, with its walk and run animations, and your name tag is hidden. This uses the same message as the chameleon rune's disguise, so it reaches players who join late too.
- As with the chameleon rune, you can't attack with weapons while disguised, and creatures still notice you. Spells still work. In first person the creature is hidden from your own view.
- The disguise timer now shows on the rune card even when you have no runes.
- Versions 0.7.340 to 0.7.343 stay with Fred's weapons work.
- Tested headless in Chrome: the dev menu button (a wolf), walking, running and standing animations, Stop, Shapeshift on a Sorcerer turning into a nearby bear (the 30 s timer shows), and another player's game drawing the wolf from the message and removing it afterwards. Not played by hand, on a controller, or over a real multiplayer connection.
- Main was already at 0.7.350 (home screen poses) when this merged, so the game's version label stays 0.7.350.
- Rollback revision: `59b36f0` (main before this release).

## 2026-12-20 01:10 ET · Claude · Looting Legends v0.7.347: bows shoot farther and at anything, arrows stick and can be picked up, bigger crossbows, more bolts

- **Bows** reach 3x farther: a plain bow now targets creatures up to about 21 m away (was 7 m). Crossbows keep their range. The hit chance still drops off with distance the same way.
- **Crossbows** in your hands are 20% bigger (the bolt leaves from the new front).
- **Shoot at anything:** bows and crossbows fire even with no creature around: the arrow flies where you look (in first person, at the crosshair) and comes down where it meets the ground or at the end of its range.
- **Arrows stick and can be picked up (like Skyrim):** an arrow or bolt stays where it lands, stuck point first in the ground at the angle it came in, or in the creature it hit (it moves with the creature and drops by the body when it dies). Walk up and press E (Take arrow) to put it back in your backpack. 1 in 5 snap and blast ammo bursts, so those are gone. Only the ground and creatures catch arrows so far, not walls or trees.
- **Bolts:** a bolt for every arrow effect, so crossbows can shoot all of them: venom, blast, hawkeye, storm, rime, ember and thorn bolts, a little stronger than the matching arrows. Grizzly Adams sells them.
- Version 0.7.346 is the spells release, so this ships as 0.7.347. It was merged after 0.7.350 (home screen poses), so the game still shows 0.7.350.
- Tested headless in Chrome: a bow hits a creature 18 m away, a crossbow at 18 m still says out of range, and every bolt type loads and fires from a crossbow (elemental bolts deal their element). A shot at nothing landed 21 m away stuck in the ground, an arrow stuck in a rat and dropped by its body when it died, and taking one put it back in the backpack (screenshot of arrows stuck in the sand with the Take arrow prompt). Not played by hand.

## 2026-12-19 20:30 ET · Claude · Looting Legends v0.7.349: bushes that match the trees

- The plain green bushes were three flat, faceted icosahedrons, so they looked nothing like the trees next to them. They are now built by the trees' own code (`app/view/tree-models.js` and its World Editor copy): leaf cards over a wide middle clump and a low ring of smaller clumps, with the same leaf shape, lighting and dark-to-light shading as the round trees. It is Tibia's plain bush (2767), kept apart from the tree list so it is never chopped, felled or listed as a tree.
- Where it shows: every placed **Bush** (`nature.bush`) on Settler's Isle, Kyra, Lootalulu and the other World Editor maps (and the biomes that scatter them), the bushes of converted maps such as the Home Island (they were instanced icosahedrons too), and Tibia bush 2767 on the Tibia map layer. Blueberry bushes, dry bushes and the other bush kinds are unchanged. Bushes still give fiber as before.
- Versions 0.7.347 and 0.7.348 are kept for other work (bows, disguises), so this is 0.7.349. v0.7.350 (home screen poses) reached main first, so the game still shows 0.7.350.
- Files: `games/looting-legends-playtest/index.html`, `games/looting-legends-playtest/assets/map/tibia-map.js`.
- Tested headless in Chrome: the game loads with no errors and Settler's Isle shows the new bushes beside its trees. Not played by hand.

## 2026-12-19 20:15 ET · Claude · GCA V1 v1.0.95: surfing reworked, Skate 3 style pushing and ollies

- **Surfing.** Before, a swell set you to 8.5 m/s while it rolled in at 5.2 m/s, so you shot off the front of every wave in a second. Now:
  - You lie on the board and paddle (the swim stroke). Point at the beach as a swell comes up behind you and you pop up onto your feet (or press Jump on any wave).
  - Swells are bigger (1.2 to 2.2 m), come every 4 to 6 seconds, and have a steep face toward the beach with a glassy blue colour and a white crest that spills into whitewater near the sand.
  - The swell carries you while the board goes where it points: run down the line, carve up the face and back down for speed, push forward to pump. Hard turns score a Bottom Turn or a Cutback and throw spray.
  - Carve up to the lip fast and you launch (Jump on the face for a smaller air). Steer in the air to spin: Air, 180, 360, 540, 720. Land facing the way you're going (or switch) or you wipe out and lose the ride. Land pointing up the face and you re-enter back down it.
  - Points add up through the ride and pay out when the wave runs out or you hop off, with your best ride saved. The rider stands on the board with knees bent, arms out, leaning into turns.
- **Skateboard pushing.** Holding forward (or pressing A on a controller) now plays real push strokes: your hips and front foot turn toward the nose, you drop onto your front knee, and your back foot steps down beside the board, kicks back past the tail and comes back up. The speed comes in on the kick. Both feet stay on the deck the rest of the time (new leg IK), and you lean into carves.
- **Ollies like Skate 3.** On a controller, pull the right stick down and hold it as long as you like (you crouch), then flick up and you pop that instant. Before, it waited for the stick to come back to the middle and a long hold did nothing. A quick snap pops higher. The flick tricks are the same (up-left Kickflip, up-right Heelflip, sideways Shove-It, round the side for a 360 Flip or Varial, up then down for a Nollie). On a keyboard, hold Jump to crouch and let go to ollie. You can ollie off a grind too. The tail snaps down and the nose comes up, your knees tuck in the air, and you absorb the landing. Ollies are about 0.7 to 1.4 m high, down from about 2 m.
- Files: `games/gca-v1/index.html` (new `gcaLegIK`; `gcaSkate` push strokes, flick reader, rider pose; `gcaIsland` waves and surfing). Built as 1.0.93 alongside Glitch Peak; 1.0.94 (Glitch Peak) went live first, so this ships as 1.0.95.
- Tested headless in Chrome: push strokes, crouch and pop on keyboard, every right-stick flick trick, paddling, pop-up, riding a wave, a lip air with a clean landing and re-entry, a wipeout, the jet ski still works, and (after merging Glitch Peak) the chairlift and a snowboard run still work next to the new skate and surf code. Not played by hand.
- Rollback revision: `3128fad` (main before this release).

## 2026-12-19 18:58 ET · Claude · GCA V1 v1.0.94: Glitch Peak, a snowboard mountain with a ski lift

- **Glitch Peak:** a snowy mountain about 280 m high and 1.2 km across in the middle of the big island, about 550 m west of Kokomo Beach. It is raised into the map's own ground, so you can walk, drive and fall on it like any hill. You can see it from town on the skyline, and near it the fog draws back so you can see down the slopes.
- **Glitch Peak Express:** a chairlift up the east face. Stand on the blue spot at the bottom station and press E to sit in a chair; it takes about 45 seconds to reach the summit. Jump to hop off on the way up (it's a long way down). A second blue spot at the top rides you back down.
- **Snowboards:** free from the racks at both stations (E). The slope pulls you downhill; steer with the move keys, pull back to slow down, jump to ollie. Steer in the air to spin, and land a 180, 360 and so on straight for cash; land sideways and you wipe out. Press E once you've stopped to take the board off. It comes off by itself when you leave the snow. The camera swings round behind you at speed.
- **The Glitch Run:** a start gate under the summit, five snow kickers down the east face (about 1 s of air and cash for big air), and a finish gate at the bottom with your time, your best, $25 for a finish and $50 more for a new best.
- Both stations are on the town map (M) under Fun.
- Files: `games/gca-v1/index.html` (GCA_PEAK / gcaPeakShape for the mountain, gcaSnow for the lift, boards and run; white ground is drawn as snow). Surfing and skateboarding code is unchanged.
- Tested headless in Chrome: lift ride up and arrival at the summit, grabbing a board, a run from the start gate through the kickers to the finish (time and cash paid), and the far view from town and Kokomo Beach. Not played by hand.
- Version 1.0.93 is left for the surfing and skateboarding update that is being made at the same time.
- Rollback revision: `827fcce` (main before this release).

## 2026-12-19 19:55 ET · Claude · Looting Legends v0.7.346: spell cast animations, RT casting for Sorcerers and Druids, Haste for mages

- **Cast animations:** every spell now plays a casting animation from the character's own spell-cast clips, and the spell leaves the hands at the strike frame with a flash of its colour. Missiles, strikes, waves and beams: both hands thrust forward. Area spells round you: the hand goes up, then the blast. Heals, Haste and other support spells: the hand goes up. Other players see the animation too. On a mount, swimming, flying or levitating, spells still go off at once with no animation.
- Casting cuts a punch or swing short. If a cast is interrupted (a dodge, a hit), the spell still goes off; the mana was already spent.
- **New option:** Settings > Controller > Layout (and Settings > General > Mouse): "Sorcerers and Druids: RT casts your attack spell instead of punching". Off by default. When on, RT (or left click) casts the spell on your RB / attack-spell button, heavy does the same, and holding it casts again as soon as the spell is ready. Bows, stones, the net, tools and fishing still use RT as before. With the option on, a wand or rod no longer shoots bolts on RT.
- **Fix:** Sorcerers and Druids can now pick Haste and Strong Haste from the support spells (they were missing from those classes' spell lists).
- 0.7.345 is the home screen (merged just before this).
- Tested headless in Chrome: the three cast animations (screenshots), the spell firing at the strike frame, RT casting with the option on (and punching with it off), knights not affected, Haste on a Sorcerer. Not played by hand or on a real controller.
- Rollback revision: `70b1397` (main before this release).

## 2026-12-19 18:40 ET · Claude · Looting Legends v0.7.344: mounts (tame and ride wolves, bears and sheep)

- **Taming (ARK style):** wear a wild wolf or bear (also winter wolves and polar bears) down to red health and it gives up for a few seconds (dazed stars). Feed it its favourite food while it's worn out: wolves 3 meat or ham, bears 4 fish or blueberries. Sheep aren't wild: feed one 2 wheat, carrots or apples any time (the black sheep takes 3). The net still only catches small creatures.
- A tamed mount is one of your pets (levels, orders, saved, in the Mounts group) and counts toward your 3 followers.
- **Riding:** look at your mount and tap E / Y, or pick Ride on its hold-E / Y wheel. Speed: wolf +55%, winter wolf +60%, bear +35%, polar bear +40%, sheep +25%, black sheep +50%. You can still run, sprint and jump. E / Y again, Dodge (Q / B), attacking, swimming, ladders or holes, or changing area gets you off.
- **Sheep:** new creatures (simple stand-in models until there's real art): a flock of 4 beside the pigs on the Hunting Island and 4 in Settler's Isle's fenced pasture. Each flock has a 15% chance per try (every 10 minutes) of a rare black sheep.
- Horses: the horse is set up to be tamed (carrots, apples or wheat) and ridden at +90%, but no horse lives in the world yet.
- The rider uses the chair-sitting pose (legs forward), not a real riding animation.
- **Multiplayer:** other players see you sitting on your mount, and the mount moves right under you on their screen (it no longer trails behind on its own 5-a-second pet updates). Your pets were already shown to other players; that's unchanged.
- Versions 0.7.340 to 0.7.343 are kept for other work, so this ships as 0.7.344.
- Tested headless in Chrome: taming a wolf, sheep, black sheep and bear, E to ride and get off, the Ride wheel entry, riding speed (7.1 m/s on a wolf vs 4.6 on foot), getting off with Dodge and in water, and both sheep flocks appearing. Multiplayer tested with two headless browsers (the host tames and rides a sheep, the other player sees the pet, the rider sitting on it, and getting off). Not played by hand, on a controller, or over a real PeerJS connection.

- Rollback revision: `342afe4` (main before this release).

## 2026-12-18 23:50 ET · Claude · Looting Legends v0.7.339: the lighthouse cave on Settler's Isle

- Stairs on the hill below the old lighthouse lead down into a cave: an entry chamber, a tunnel, a big gallery and a side pocket, lit by glowing mushrooms, moss and plants. Take the stairs back up to leave.
- The old keeper's chest waits at the back of the gallery (after the lighthouse is lit), guarded by 3 cave rats and 2 poison spiders that wake when you come near.
- Opening it unlocks two rare decorations in the Decor tab and Decor Book: the old lighthouse lens (it glows) and a ship in a bottle.
- Files: `games/looting-legends-playtest/index.html`, `games/looting-legends-playtest/assets/areas/Settlers_Isle.cmworld` (the cave and its plants are added at the end; the rest of the island is unchanged).
- Tested headless in Chrome (in and out of the cave, guards, chest). Not played by hand.
- Rollback revision: `d568b33` (main before this release).

## 2026-12-18 23:40 ET · Claude · Looting Legends v0.7.338: level progress bar, stamina in the Skills tab

- A thin gold bar under the class and level in the top-left square fills up as you get closer to the next level.
- Hunting stamina moved from a bar at the bottom of the screen into the Skills tab, right under Experience: time left, the current bonus, and how long until it changes.
- Tested headless in Chrome. Rollback revision: `66f8741` (main before this release).

## 2026-12-18 22:20 ET · Claude · Looting Legends v0.7.337: cave rats in the sea tunnel, Minotaurs on the sand island

- **Cave rats in the tunnel to the sand island** (the hole on the Hunting Island's east shore, down the long tunnel under the sea, up the rope spot to the sand island): 18 one-rat spots spread along the whole tunnel (west end, middle, south loop, east end and the north loop), each back 45 seconds after it dies. Like the sewer rats they have their own underground limit, so the creatures up top never keep them out, and they only appear while you're underground or within 30 m of their spot.
- **Minotaur camps on the sand island:** 7 camps of 2 regular Minotaurs (no Guards, Archers or Mages), spread from the north tip to the south tip of the island, each back 90 seconds after it dies.
- Code: `SEA_TUNNEL_RAT_SPOTS` and `SAND_ISLAND_MINOTAURS` in `attachMapSpawns`. No map file changed. (Version 0.7.335 was kept for this, but 0.7.336 went live first, so this ships as 0.7.337.)
- Tested headless in Chrome: 17 cave rats filled the tunnel standing on the tunnel floor, 12 Minotaurs appeared on the sand island on dry sand. Pictures: project files `sand_island/cave_rats_minotaurs_v0.7.335.jpg`.
- Rollback revision: `e250d86` (main before this release).

## 2026-12-18 21:45 ET · Claude · Looting Legends v0.7.336: double, then x1.5 hunting stamina

- Hunting stamina now gives 2x experience for the first 30 minutes of hunting (blue bar), x1.5 for the next 1 h 30 min (green), then normal experience. Creature experience is unchanged.
- The old Tibia penalties are gone (half experience under 14 h, none at 0).
- Stamina comes back while you sleep (logged out: full speed in a bed, a quarter without) and now also while you train at a training yard (bed speed).
- Tested headless in Chrome (multipliers and bar). Training refill not played by hand.
- Rollback revision: `f32a475` (main before this release). v0.7.335 left for the sand island creatures.

## 2026-12-18 21:00 ET · Claude · Looting Legends v0.7.334: ARK-style pet commands

- **Pets come with you up and down floors:** a following pet appears beside you (in a puff) a moment after you climb a ladder or rope, drop down a hole or sewer grate, or take stairs (Tibia mainland floors and the World Editor's cave entrances). It also still catches up if left more than 22 m behind.
- **Look at your pet** (within 6 m, under the crosshair or right in front of you): a card shows its name, level, health bar, how it moves, how it fights and "Hold Y / E: commands". Its gold ring glows.
- **Hold Y (controller) or E (keyboard) on your pet:** its command wheel, in the same brass wheel style as the spell wheel. Right stick or mouse points, let go to pick, B / Esc cancels, letting go without pointing cancels, A / a click opens a ▸ page. The wheel stays on that pet while open. Pages:
  - Follow / Stop following · Movement ▸ (Follow, Stay here, Wander, Return, Move to…, Wander area 6/10/16 m) · Behaviour ▸ (Passive, Passive flee, Neutral, Assist owner, Aggressive) · Distance ▸ (Very close to Very far, further for bigger creatures) · Rename · Pet info · Group ▸ (Combat pets, Mounts, Farm animals, Gathering pets, Base guards, Companion pets, Ignore group orders) · Pat (or Soul shard when you carry an empty one).
- **Hold Y / E anywhere else:** the group wheel: Follow one, Follow all, Stay one, Stay all, Attack target, Move to, All passive, All neutral, All assist, All aggressive, Recall all, Which group ▸ (group orders go to one group only). "One" means the pet nearest the middle of your view. Pets set to ignore group orders don't answer.
- **A tap of Y / E still does what it did** (talk, loot, doors...). While you have a pet out, it happens when you let go instead of when you press. No other button changed. Lock-on + D-pad ▲ (sic them) and tapping it to call them back still work, now through the same orders.
- **Behaviour and movement are separate,** kept on each pet's record and saved with your character: a fight never changes where it belongs. Neutral fights back and defends you and its pack; Assist owner also goes for what you hit; Aggressive goes for hostile creatures within 8 m (never you, NPCs, other pets or players); it chases no further than 16 m from where it belongs, then goes back. Passive flee runs from whatever hurt it. Return / Recall all drop the fight and keep it out of fights for 5 seconds after it's back.
- **Following:** pets line up behind you side by side instead of on one spot, keep still while you stand still, and keep off you. Stay / Wander / Move-to pets wait in that area: they are still there when you come back, and Recall all fetches them from anywhere. Older pets start as Follow · Neutral · Close (what they did before).
- Move to / Attack target: aim with the middle of the screen (a gold ring and beam marks the spot, a red ring the creature) and press Y / E again.
- Feedback: a short whistle (two notes for group orders), "Nibbles — Following" style messages, a word over each pet that heard the order (gold ★ for group orders).
- Settings > Controls has a new Pets section. The pet cap (3) now counts pets waiting elsewhere.
- Not done yet: pets have no inventory (the option is left out); the per-creature ability table (`PET_CAPS` in the game file) is empty, so every current pet can use every command; summons (convinced / animated creatures) still use their old AI; pets don't avoid doorways on purpose; other players see your pets move but can't command them.
- Tested headless in Chrome: follow, stay, down and back up a cave hole, staying pets left behind, recall across floors, neutral / passive / aggressive / return, keyboard and faked-controller wheels (pick, pages, B cancel, letting go without pointing), move-to, and saving the orders. Not tested on a real controller or on the Tibia mainland stairs.
- Rollback revision: `9a1f286` (main before this release).

## 2026-12-18 20:40 ET · Claude · Looting Legends v0.7.333: sleeping on log out and hunting stamina

- **Log out** (new button in the Esc menu, or closing the game) means falling asleep where you stand, ARK-style. By a bed or sleeping bag you lie down in it.
- **Safe spots** (a town protection zone, a map safe zone, a no-PvP zone, the Home Island, Settler's Isle, or below level 10): the body vanishes.
- **Wilderness:** the body stays asleep in the host's world (multiplayer) with an "asleep z z Z" tag. Players of level 10+ can kill it even where PvP is off, with no PvP mark, and loot the backpack, gold and worn gear (not the safe pockets). The sleeper finds out on rejoining: they wake in the temple without those things and take the normal death experience loss. You can't log out within 10 seconds of a fight.
- **Hunting stamina** (Tibia's numbers): 42 hours, shown under MP. The top 2 hours give +50% experience, under 14 hours half, at 0 none. It drains only while hunting and comes back while logged out, from 10 minutes after: 1 minute per 3 offline (1 per 6 above 40 h) in a bed, a quarter of that without one.
- Developer window, Lab tools: a "Sleep and stamina" group (set stamina, pretend you slept, test sleeping body, test being killed asleep). Console: `window.__llSleep`.
- New file: `assets/characters/leafling/leafling_sleep.glb` (Sleep Normally clip from the 690-animation model, 0.3 MB).
- Tested headless in Chrome: sleeping bodies, killing and looting one, both log out screens, offline stamina, and the host/joining-player messages with a faked connection. Not tested with two real players.
- Rollback revision: `4d09513` (main before this release). v0.7.332 is reserved for the lighthouse cave.

## 2026-12-18 19:25 ET · Claude · Baby Battle Central: new furniture, groceries and a band corner

- **Furniture:** 10 old pieces now use the new low-poly models: both sofas, both armchairs, the fireplace, the white toilet, the bathroom sink (now a wood vanity), the double bed and both wardrobes. They change in every house and in saved maps. Each house also gets new decor: sofas, loveseats, armchairs, a tub chair, single beds, TV stands, cabinets, vanities, floor lamps and a stone fireplace.
- **Band corner** (drums, bass, piano, guitar, mic, sax, DJ deck, trumpet): in the default house office, the Grand House living room and the Garden House yard. Punch an instrument to play it loudly, or walk into it to play it softly. Each hit plays the next note of a little tune. The game makes the sounds itself, other players hear them, and the volume drops with distance.
- **Groceries:**
  - Bread, ketchup, mustard, cereal, eggs, veggies, jelly, butter, chips, cola and beer sit on the kitchen counters and tables. Toilet paper and detergent sit on the garage or kitchen cabinets, and the default garage has a beer six-pack.
  - 5 throwable groceries (tomato, banana, ketchup, soda and others) turn up in the kitchen each match. They do 8 damage as a bonk and 28 as a throw.
  - In Hide & Seek, about 2 in 5 disguises are now baby-sized giant groceries.
- **First person:** the little fists are hidden until you punch. Then the punching fist comes up from the bottom of the screen and drops back down.
- **Nerf War bots:**
  - They now fire about once every 1–2 seconds instead of about 3 times a second.
  - They wait a moment after spotting you before firing, aim at your body instead of your head, and miss a lot more.
  - In a test against a player 3 m away, the bot landed about 0.2 darts a second (down from about 1.7) and hit 38% of its shots (down from 100%).
- **Beds:** bed colliders are now a headboard plus one flat mattress. With the new shapes, bots got stuck dangling from the footboard in Lava.
- Credits added in-game and in `CREDITS.txt`, all CC BY 4.0: "Low Poly Furnitures Full Bundle" by Taha Kaya, "Groceries Pack!" by tulex_art, "Music Band Low Poly" by Kagelok. 49 new model files (4.5 MB in total).
- **Tests:**
  - Self-tests passed in all 4 houses, along with the 40-combination smoke test, the Nerf War and Lava bot sims (no stuck bots) and the two-player sync check.
  - Every instrument can be punched in every house, and a thrown grocery hits.
  - Screenshots were checked for every changed room.
  - Not played by hand.

## 2026-12-18 08:55 ET · Claude · Looting Legends v0.7.331: rats in the Home Island sewer

- The sewer under the sewer grate on the small start island has 21 rats, 2 to 4 in each of its 8 hallways. A dead rat comes back after 45 seconds.
- They only appear while you're underground or within 30 m of their spot, and they have their own limit (24), so the creatures up top don't crowd them out.
- Two sewer bends run under the sea: creatures on a cave floor there no longer count as standing in deep water, so rats appear and walk there.
- Files: `games/looting-legends-playtest/index.html`.
- Tested headless in Chrome (all 21 rats appeared and moved). Not played by hand.
- Rollback revision: `61698d1` (main before this release).

## 2026-12-17 23:20 ET · Claude · Looting Legends v0.7.330: decorating your home

- Build mode has a Decor tab: press L (D-pad down on a controller, or tap 🖼️ Decor). Trophies and paintings go on walls you built, furniture and display stands on floors. Q / E turn them in 45° steps; tap G picks one back up whole.
- 10 trophies, made from the real creature models with only the head kept: Grizzly Adams missions 1-6 unlock rat, poison spider, wolf, goblin, orc, troll, minotaur, cyclops and demon heads; slaying the giant spider in A Home of Your Own unlocks a gold giant spider trophy.
- Wall art from the home island quest (Settler's Isle painting, framed sea chart, Settler's banner) and furniture after Old Hester's chapter (table, chair, bookshelf, rug, standing lantern, potted plant).
- Display stands show a weapon, shield or piece of armour from your bag; picking the stand up gives the item back.
- The Decor Book (📖 in the Decor tab) lists every decoration, what you have and how to unlock the rest.
- Files: `games/looting-legends-playtest/index.html`.
- Tested headless in Chrome (decor placed by script). Not played by hand.
- Rollback revision: `78312fa` (main before this release).

## 2026-12-17 22:45 ET · Claude · Looting Legends v0.7.329: home island quest chapter 5, Putting Down Roots

- After you light the lighthouse on Settler's Isle, Old Hester by the campfire asks you to build a foundation, 3 walls, a door and a bed (or sleeping bag), and plant 4 crops. The quest log shows the count for each.
- When it's all done she gives 2 quest points and a house chest beside the campfire that opens your depot.
- Settler's Isle is a building zone everywhere, and nothing built there decays.
- The first trophy comes with decorating in v0.7.330.
- Files: `games/looting-legends-playtest/index.html`.
- Tested headless in Chrome (whole chapter, hut and crops placed by script). Not played by hand.
- Rollback revision: `ce73df0` (main before this release).

## 2026-12-18 · Claude · GCA V1 v1.0.92: Glitch Dogs hot dog carts

- Hot dog carts stand on the pavement by the Safe House and by the bank (and by the beach surfboards when there's room). A giant hot dog and corn dog spin on each roof, and the carts are on the map (🌭).
- Walk up to the left end of the counter to buy a hot dog ($5, +35 health) or the right end for a corn dog ($4, +25 health). You eat it on the spot in three bites, holding it up to your mouth, and the health comes back bite by bite.
- The models are the hot_dog.glb and corn_dog.glb you sent (Sketchfab, CC BY 4.0, credited in `games/gca-v1/CITY_PACKS_CREDITS.md`), shrunk from 5.9 MB and 2.5 MB to 0.3 MB and 0.24 MB.
- Files: `games/gca-v1/index.html` (module `gcaFood`), `games/gca-v1/assets/food/*.glb` (+ `assets-js` copies).
- Tested headless in Chrome: carts appear, buying takes the money, eating restores the health. Not played by hand.
- Rollback revision: `b64f769` (main before this release).

## 2026-12-17 22:15 ET · Claude · Looting Legends v0.7.328: the home island quest, chapters 1 to 4

- **A Home of Your Own**, the main quest that unlocks Settler's Isle, now runs through chapter 4. It shows in the Quest Log (M).
  1. Registrar Quill, by the dwarven city depot in Lootalulu, tells you about an uncharted island from level 10. Worth 1 quest point.
  2. The deed needs level 15, 2 of Grizzly Adams' missions and the trainers' trial, then 5,000 gold paid to the registrar.
  3. First Mate Gully in Kyra's harbour (level 20) lost his sea chart on the bottom floor of the Rolling Hills caves. A giant spider guards the chest.
  4. At level 25 Gully sails you to Settler's Isle. Clear the smugglers' camp (pirates), the bear den and the troll den, then light the old lighthouse.
- After chapter 4, Gully and Harbourmaster Tobias (Lootalulu harbour) sail you to Settler's Isle any time. Chapter 5 (house, bed, crops, first trophy) comes next.
- Dev menu: "Home island quest: skip to the next chapter".
- Tested headless in Chrome: the whole chain from the registrar to the lit lighthouse, with no page errors. Talks were simulated and kills were set directly. Not played by hand.
- Rollback revision: `6560e8a`

## 2026-12-17 · Claude · GCA V1 v1.0.91: guns lie around town, and people you kill can drop theirs

- Guns turn up in random spots around town: on sidewalks, in parks and plazas, floating a little off the ground and turning, with an orange ring under them so you can spot them down the street. There are always a few within a couple of hundred metres of you; take one and another turns up somewhere else later. Pistols are common, rifles and shotguns less so, a sniper rifle or grenades now and then.
- Anyone you kill can drop a gun. Gang members and cops always drop theirs (a pistol, sometimes a cop's shotgun); other people were carrying one about a third of the time. Dropped guns vanish after 3 minutes once you're away from them.
- Walk over a gun to pick it up. A new gun is yours with a full magazine and one spare; a gun you already own gives you its ammo instead. If you only had the bat out, you draw the new gun straight away. The gun shop's "out of ammo" and "you don't have one" messages now mention this.
- Fixed: people killed by the player now play their death animation again (a comment had swallowed that line, so bodies could stay standing).
- Files: `games/gca-v1/index.html` (module `gcaLoot`, `gcaArms.give`).
- Rollback revision: `fde93c2` (main before this release).

## 2026-12-17 20:40 ET · Claude · Looting Legends v0.7.327: Settler's Isle, the home island the main quest unlocks

- First step of the approved home island plan. Settler's Isle has 10,100 m² of land, twice the tutorial Home Island's 5,000 m².
- It has a harbour with ships to Lootalulu and Kyra, a flat house plateau with a gravel path up from the dock, soil fields (scarecrow, well, hay), a fenced pasture, woods to chop, a quarry, a pond, a swimming beach and an old lighthouse. It is No PvP.
- Players can't reach it yet: only the dev menu's Quick teleport goes there, until the quest that unlocks it is in (v0.7.328 onwards).
- Files changed: `games/looting-legends-playtest/index.html` and the new map `games/looting-legends-playtest/assets/areas/Settlers_Isle.cmworld`.
- Tested headless in Chrome (teleport there, all zones rendered, no page errors). Not played by hand.
- Rollback revision: `8df6c77`

## 2026-12-17 · Claude · GCA V1 v1.0.90: solid buildings, bikes out of the Safe House, faster start

- Buildings are solid at street level. Many of the city pack's buildings, the Safe House among them, had no wall box between the ground and 2.6 m up (or a sliver of one), so you, people, cars and bikes went straight through their bottom floor. Their walls now run down to the ground. Near the start that's 25 more buildings with walls at street level.
- The motorcycle and dirt bike by the Safe House were parked about 1 m inside it. They now park clear of it, and they move if a wall turns up where they stand.
- Bike parking and the new car lots wait for the city's walls to finish loading before picking their spots.
- Anyone near you who ends up inside a building is moved out to the nearest clear spot.
- Faster start: the Meshy vehicles are lighter (about 12k triangles, 11 MB in all, was 18 MB). They load one at a time, starting 20 s in and only within 170 m. The Prismatic jet loads once you're near the airport.

## 2026-12-17 18:52 ET · Claude · War of Warlords: the gold of a fallen Town Hall

- A destroyed Town Hall leaves its gold in the ruins: 3,000 from its strongroom and half of what its owner had saved. If that puts the owner out of the war, the rest of their gold is added. Anybody can carry it home: walk up to it for a load of 450, or send troops, 300 each trip.
- Computers collect it too. Once every gold mine on the map is empty, they go for the nearest enemy Town Hall with everyone they have, so a war no longer stalls when the gold runs out.
- Rollback revision: `eb61c45`

## 2026-12-17 18:21 ET · Claude · War of Warlords: one of each character, and a spells option

- Slayer and Capture the Flag have a new squad choice, One of each: all five characters at once, switch between them at will, and choose who you start as.
- A new Spells option for both modes: All unlocked, or Starting spells (healing, elementals, Fire Field and Far Sight only). Attack, armour, speed and mana upgrades are never in these modes. Arcane Focus, which used to be, is gone from them.
- In both modes Sorcerers and Druids keep the mana they had saved when they fall, with at least 60 to come back with.
- Computer Sorcerers and Druids, in every mode, now save up for their bigger spells instead of spending everything on fire fields.

## 2026-12-17 · Claude · GCA V1 v1.0.89: your Meshy vehicles are in the game

- Neon Motors, a new car lot near the safe house: the Neon Sunset Racer, Neon Turbo Sunset, Neon Drift Sunset, Vaporwave Velocity, the Bisabo and the Neon Samurai Ride, plus four new bikes (Golden Sentinel, Blue Track Beast, the Unicron cruiser and a dirt bike). The bikes lean, wheelie and seat the rider like the old ones.
- Big Wheels, a yard nearby: both Blue Flame monster trucks, the Red Trailblazer, the Ironhide pickup, a green pickup, the cement mixer and a battle tank. Monster trucks and the tank keep their grip off the road; the tank is slow and very tough.
- The battle tank has a cannon: click (RT on a gamepad, or the attack button) fires an explosive shell. It goes where the camera looks, up to about 25 degrees off the barrel, and locks onto a car or person close to that line. The blast wrecks cars and throws people, and the police hear it. It reloads in 1.5 s.
- The cement mixer pours cement: hold click (or RT) and wet cement pours out the back and puddles on the ground. Anyone it lands on turns into a grey stone statue, frozen in the pose they were in. The police count it as assault. The last 30 statues stay standing.
- The Prismatic jet is parked at the airport next to the Dart. It flies like the Dart, a little faster.
- Every one is drivable, none join street traffic, and a wrecked or lost one comes back to its lot later. Both lots are on the map.
- The uploads (1.4 GB) were cut to about 1 MB each (30k triangles, 1024 px textures) in `games/gca-v1/assets/vehicles/`, with `assets-js` copies for the offline build. Each loads only when you get near its lot.
- The Blue Neon Blaster (a water gun) and Sd (a baseball bat) aren't vehicles and were left out.
- Rollback revision: `0c83fd2`

## 2026-12-17 17:00 ET · Claude · Looting Legends v0.7.326: skill trainers

- A training yard with a trainer in all 7 towns: the dwarven city, Carlin, Svargrond, Venore and Darashia on Lootalulu, and the coastal city and the pyramid bazaar on Kyra.
- Each yard has four stations: a straw dummy (sword, axe, club, fists), an archery target (distance; it doesn't use up arrows), a sparring dummy that swings at you (shielding; spellbooks count) and a mana crystal (magic level). Stand at one and press interact to train on your own until you step away. It trains at half the speed of hunting, with no XP or loot.
- Training time: a Training bar under MP. Each creature you kill that gives XP earns 1 minute, up to 1 hour.
- Trainer's trial: finish a full round (5 times at each station) at all 7 yards for 2 extra hours of training, once per character.
- Dev menu: "Fill training time (1 hour)". Trainer names are placeholders. Files: `games/looting-legends-playtest/index.html`.
- Rollback revision: `03ddcc6` (main before this release).

## 2026-12-17 · Claude · Spinfield: right-click reverses

- `games/spinfield/`: right-clicking the board reverses the wand's spin, same as C or Shift. Left click or tap still swings. The button labels now mention the mouse.
- Rollback revision: `66fcffa`

## 2026-12-17 15:20 ET · Claude · Looting Legends v0.7.325: Whirlwind Throw throws your weapon type

- Whirlwind Throw now throws a glowing copy of the type of weapon you hold: a sword, an axe with a crescent head, or a spiked club. Anything else throws a sword.
- The spinning weapon is tipped like a thrown disc so you see its face, not its edge.
- Damage is unchanged. Files: `games/looting-legends-playtest/index.html`.
- Rollback revision: `ab767f6` (main before this release).

## 2026-12-17 · Claude · Spinfield replaces Fish Is Fish on the bookshelf

- New game at `games/spinfield/`: steer a spinning wand from dot to dot past enemy wands. 16 levels plus the endless Overload mode, with touch controls for phones held upright or sideways.
- The fourth book on the shelf now opens Spinfield, with its own cover. The direct link is `#spinfield`; `#fish` no longer opens a book.
- Fish Is Fish is off the shelf but still playable: type `fif` in the orange book. Its files stay at `games/fish-is-fish/`.
- Rollback revision: `969fe02`

## 2026-12-17 08:05 ET · Claude · Looting Legends v0.7.324: new strike looks

- Brutal Strike: a big dark-red gash rips across the target, with red sparks.
- Physical Strike: a white crescent of cutting air flies out, then three quick white sword slashes cross on the target.
- Ethereal Spear and Strong Ethereal Spear: a see-through blue spirit spear flies from the caster to the target with ghostly blue wisps, then bursts in blue light. The Strong one is bigger and brighter.
- Whirlwind Throw: a glowing magic sword spins flat inside wind rings, hits, and a whirlwind of rings and two blue cuts spins up around the enemy.
- Divine Missile: a golden orb, then a pillar of holy light with a gold ring on the ground. With no target selected, it now hits the single square right in front of the caster and damages whatever stands there.
- Flame, Ice, Energy, Terra and Death Strike: each flies its own bigger bolt with a flash at the hand and a bigger hit.
- Damage numbers are unchanged. Files: `games/looting-legends-playtest/index.html`.
- Rollback revision: `b4bd742` (main before this release).

## 2026-12-17 01:52 ET · Claude · War of Warlords: choose the map size, slower mana

- The setup screen, solo and online, has a Map size choice: Automatic, Small, Medium or Large. Medium is new, with a bit over twice the land of Small and 17 gold mines. Automatic is Large for four warlords and Small for fewer.
- Mana comes back more slowly: 0.8 a second, from 1.8. Deep Roots and Arcane Focus now speed it up by half instead of doubling it. In Slayer and Capture the Flag, Sorcerers and Druids start and come back with 60 mana instead of 150.
- Fixed the results screen sometimes not appearing at the end of an online match.
- Rollback revision: `7d59a8a`

## 2026-12-17 01:20 ET · Claude · Looting Legends v0.7.323: energy fields are little balls of arcing electricity

- Energy fields (energy field, energy bomb and energy wall runes) no longer look like glowing white blobs. Each tile now has three small white-hot balls with a purple glow floating just above the ground. Jagged electric arcs jump between the balls and down into the ground, changing shape and blinking every few hundredths of a second, and little sparks fly off.
- Damage, duration and everything else about the fields are unchanged.
- Files: `games/looting-legends-playtest/index.html`.
- Rollback revision: `773bd28` (main before this release).

## 2026-12-17 00:55 ET · Claude · War of Warlords: choose your squad, abilities on screen, number keys, and a mouse fix

- Slayer and Capture the Flag open with a squad screen: each player picks who they want in every place, repeats allowed. Nobody can be hurt until everyone is ready or 30 seconds are up. When somebody falls, bring them back or choose another class with the Build button. Your squad is remembered.
- Whoever you are playing, a panel in the bottom right shows each attack, spell and ability with its picture, its control, its mana cost, its cooldown, and where to learn it.
- The list of your people, the hold-Tab wheel and the other side panels show the number to press for each row. Past ten rows, the numbers follow the row you are on.
- Fixed the view spinning by itself when the browser would not catch the mouse again, most often just after Escape. Any click or key press now catches it again.
- The food count at the top has a little person instead of a circle.
- Rollback revision: `be1d596`

## 2026-12-17 00:55 ET · Claude · Looting Legends v0.7.322: Grizzly Adams moves to Kyra's Rolling Hills

- Grizzly Adams (the Killing in the Name of hunt tasks) now stands on top of the Rolling Hills on Kyra island, placed by the Kyra map. He no longer stands by the old temple.
- Files: `games/looting-legends-playtest/index.html` and `games/looting-legends-playtest/assets/areas/New_Island.cmworld`.
- Rollback revision: `245433a` (main before this release).

## 2026-12-17 00:16 ET · Claude · War of Warlords: four-warlord matches on a map four times the size, and a new Druid Grove

- Any match with four warlords, people or computers, is now played on a map twice as wide and twice as tall, with 25 gold mines, more ponds and roads, and a base in each corner. Smaller matches keep the usual map.
- The Druid Grove is rebuilt around a great hollow tree made the same way as the trees of the forest, with young firs, standing stones and mushrooms around it.
- Rollback revision: `1654fbf`

## GCA V1 v1.0.88: online, one player drives the crane pickup while a friend works the crane

- Online the crane on the junkyard pickup is shared. When one player glitches the crane onto the pickup it glitches onto it for everyone in the game. A friend can then walk to the back and press E to work the crane from the bed while you drive. Everyone sees the crane swing and the car it is holding, and a car dropped or thrown flies off on everyone's screen.
- While a friend works the crane, the driver can't take it over with C (and the bed says "Your friend is working the crane").
- The pickup now has the same name online on every player's machine, so driving it moves the same truck for everyone.
- Fixed from v1.0.87: the junkyard's height check for its E actions was accidentally turned off.
- Built on v1.0.87. Tested headless by feeding the game a friend's crane messages: the crane glitched onto the pickup, a friend's grab picked up a car, their release dropped it, and the bed was blocked while they worked it. A real two-browser game couldn't be run here (the online matchmaking server isn't reachable from this sandbox), so it is not tested with two real players.

Rollback revision: `22b6f79` (v1.0.87)

## 2026-12-16 23:49 ET · Claude · War of Warlords: 2 vs 2 that is 2 vs 2, green team, orders that stick

- 2 vs 2 always has four warlords: the computer takes every open place. The lobby shows "Your side" and "Against you", the first friend joins your side, and the host can swap places with a friend. Teammates carry an arrow in the match.
- The light blue team is now green. Rangers wear their team's colour.
- Orders: a person next to a building is picked before the building; soldiers leave a building for an enemy person; people left alone or told to stop no longer attack buildings by themselves.
- Fixed: the game's own messages (under attack, flag taken, Town Hall lost, one minute left) never showed on screen.
- Tested headless, including real peer-to-peer links on one machine. Not played by hand. Everyone has to be on this version.
- Rollback revision: `24b28ac`

## 2026-12-16 23:10 ET · Claude · Looting Legends v0.7.321: a magic shop and a bank in every town, plus Pickle and Fickle's dwarf shops

Looting Legends goes from v0.7.319 to v0.7.321 (v0.7.320 and v0.7.321; the full notes are in the game's own changelog on the studio drive).
- **Magic shops:** a wizard shopkeeper in each of the 7 towns (Kazordoon, Carlin, Svargrond, Venore and Darashia on Lootalulu; the coastal city and pyramid bazaar on Kyra). Each wears the Sorcerer outfit in its own colours. They sell runes, health, mana, spirit and antidote potions, wands and rods, and buy wands and rods back for a fifth of the price.
- **Banks:** a banker in each of those towns: the basic human in a three-piece pinstripe suit with waistcoat, watch chain, cravat and a gold monocle. Balance, deposit, withdraw and change coins, one account for every banker.
- **v0.7.320:** Pickle and Fickle's dwarf shops, smart looting and the Buy/Sell page the new shops use.
- NPC names, colours and spots are provisional; a same-named NPC marker in the World Editor moves them.
- Files: `games/looting-legends-playtest/index.html` (no new maps or models).
- Tested headless in Chrome only (all 14 NPCs spawn; buying, selling, deposit and withdraw work). Not played by hand.
- Rollback revision: `528a5f1` (main before this release).

## 2026-12-16 20:30 ET — Claude — Baby Battle Central: every player sees the same thing

- Online: items lying on the floor used a random angle on each screen; their angle now comes from the item, so a pan or cupcake points the same way for everyone. Spent Nerf darts on the floor too.
- Online: guests now get the host's match clock, so spinning and bobbing treats, the pool's waves and floating toys, the lava's movement and the sharks' tail wiggle are in step on every screen (menus keep their own clock). Pool toys use fixed phases instead of random ones.
- `window.BBC` debugging handle unchanged (Net and Voice still exposed).
- Verified with a two-player headless test where both players really move (keyboard): babies, items, doors, lights, lava, balloon, trampolines, car, timers, scores, held items, disguises and house all match between host and guest within 4 cm in every mode tested (Baby Brawl, Nerf War, Hide & Seek, Floor is Lava, Tag, Zombie, Keepy Uppy, Shark Attack, Balloon). The same checks pass in special cases: guest in the car, in a drawer, Nerf respawn, host paused, next round, both players on the same baby. The reported "friend shown in the wrong room" did not reproduce on the current build.
- Files: `games/baby-battle-central/index.html`.
- Rollback revision: `22b6f79` (main before this release).

## GCA V1 v1.0.87: the crane pickup waits outside the junkyard, work its crane on foot

- Crusty's pickup is parked on the pavement just outside the junkyard gate, nose toward the gate (it was inside the yard). Drive past the gate and back in hard into the crane to glitch it onto the truck, same as before.
- Once the crane is on the truck you can get out, walk to the back and press E to climb into the crane on the bed. Pick up cars with the magnet as usual, press E to climb down, then hop in the truck and drive off with the car still hanging from it. Working the crane from the driver's seat (C) still works too.
- Built on v1.0.86. Tested headless: the pickup spawns outside the gate; with the crane glitched on, climbing into it from the bed, grabbing a car, climbing down, getting in and driving off with the car still on the magnet. Not played by hand.

Rollback revision: `ff7d9a1` (main before v1.0.87)

## 2026-12-16 18:42 ET · Claude · War of Warlords: Slayer, Capture the Flag, and parties that stay together

- New game modes next to War: Slayer (team deathmatch) and Capture the Flag. Kill or capture limit, time limit and squad size are chosen before the match. No building; the fallen come back after 5 seconds (8 in Capture the Flag). A tie goes to overtime.
- B picks who you fight as. Score bar with clock, flag markers, flags on the war map.
- Online: the party stays together between matches. The host presses Play again or Change the game; nobody needs a new code. A friend can join the party during a match and plays the next one.
- Online: a lost connection keeps its seat and reconnects by itself. A match waits one minute, then the computer plays until the person is back. Resume online game is one press. After a match or in the lobby, Back to your party returns to the same seat.
- Online: failed connections retry by themselves, with more address servers to get through home routers.
- Tested headless, including the real peer-to-peer link between two browsers on one machine (cut links, page reloads by guest and host, matchmaking server dropping out). Not tested between two homes. Everyone has to be on this version.
- Rollback revision: `3bc77b2`

## 2026-12-16 18:25 ET · Claude · War of Warlords: Fire Field and one Ultimate Rain of Fire

- Ultimate Explosion and Rain of Fire are now one spell, Ultimate Rain of Fire: a blast all round the Sorcerer, then six seconds of fire from the sky. 140 mana, learned after Arcane Focus, 3 minutes of study.
- New Sorcerer spell from the start: Fire Field. 20 mana, one square, burns 25 seconds. Squares side by side make a wall. Arcane Focus makes each cast three by three. Enemies walk round it if they can and burn if they cannot; your own side is never hurt.
- Fixed: people you were not playing could cast Raise Dead, Resurrection and Rain of Fire only once ever.
- Tested headless, including simulated two-player online games and full computer wars. Not played by hand. Everyone in an online game has to be on this version.
- Rollback revision: `ec2059f`

## 2026-12-16 17:28 ET · Claude · War of Warlords: invisibility that looks like it

- Anyone made invisible now shows to their own side as floating sparkles with no body. Enemies see nothing at all, on the field or on the map.
- The Druid's Invisibility spell itself is unchanged: learned at the Druid Grove, 70 mana, 40 seconds, ends when you strike. A countdown shows while it lasts and you are told when it ends.
- Tested headless, including simulated two-player online games. Not played by hand.
- Rollback revision: `04f502c`

## GCA V1 v1.0.86: forklift, no cars stuck inside buildings

- Forklift at the Public Works yard. Drive the forks up to a car and press C (pad: D-pad down) to lift it, drive it somewhere, and press C again to set it down.
- Cars no longer sit inside buildings: a stopped car near you whose middle is inside a building's walls is moved out to the nearest clear spot beside it, or taken away if there's no room.
- Buildings: in testing, walking and driving into houses, shops, downtown towers and warehouses all stop at the walls, and every building has collision. Waiting on the owner to say where they go through one.
- Built on v1.0.85. Tested headless: the forklift lifting a pickup 2.2 m, backing up with it and setting it down on the ground; a parked car put inside a shop was moved outside within a couple of seconds. Not played by hand or on a phone.

Rollback revision: `6b4d973` (v1.0.85)

## 2026-12-16 00:39 ET · Claude · War of Warlords: losing the Town Hall, protect and follow, faster horses

- Lose your last Town Hall and the war is lost, unless a new one is going up or you hold its price (1000 gold, 800 lumber) and still have a Scavenger. A red banner says so. Computer warlords follow the same rule and rebuild first.
- Protect and follow: look at one of your people and press 1 and they follow you; press 3 and nearby troops protect that person. From above, use Protect (4) and Follow (5), or right-click a friend.
- Anything summoned protects its summoner until told otherwise.
- Mounted Knights are the fastest people on the field, a little ahead of a sprinting Ranger. Rangers are next.
- Escape, or a click beside the war map, goes straight back to the game.
- Tested headless, including simulated two-player online games and full four-way computer wars. Not played by hand. Everyone in an online game has to be on this version.
- Rollback revision: `7c04069`

## GCA V1 v1.0.85: sewers, bulldozer, excavator, fire trucks, paint shop, fall damage, 5 minute jail, swimming

- Sewers under the city: a big brick basin under downtown with wide tunnels you can drive cars through, reached by 4 concrete ramps off the streets. 10 manholes on the pavement drop you into smaller pipes on foot, with ladders back up. The tunnels are dark and lit by wall lamps.
- Public Works yard near the start with a bulldozer and an excavator. Drive the bulldozer into most buildings with the blade down and they crumble into rubble (houses, shops, offices; not your safe house or landmarks). Knocked-down buildings come back after 10 minutes when you are far away. Demolishing counts as a crime if seen.
- Excavator: press C (pad: D-pad down) to work the arm. Steer the arm with the move keys, press attack to grab a car with the bucket and again to drop or throw it.
- Fire station with two fire trucks. Hold attack while driving one to spray water where you look: it puts out burning cars and knocks people and cars over. Press C to raise the ladder, then get out and climb it onto roofs.
- Paint & Spray garage: drive in and stop for a $100 respray in a random colour. If the cops are after you, they lose track of the car.
- Fall damage: falls over about 6 m hurt, and landing from 15 m (5 storeys) or more splats you into blood and chunks. Water breaks your fall.
- Jail time is 5 minutes. The old escapes still work, and there is a phone on the cell wall: pay $150 to call your crew, who blow a hole in the wall about a minute later.
- Swimming now uses the Looting Legends swim animations (Swim Forward and Swim Idle, same Leafling model).
- Built on v1.0.84. Tested headless: driving down a ramp into the sewers, bulldozing a house, the excavator lifting and throwing a car, the fire hose putting out a burning car, raising the ladder and climbing it, a respray clearing a 2 star wanted level, the jail phone breakout, the swim animation in the sea, a 9 m fall (lost a third of health), a 3 m fall (no damage) and a 22 m fall (splat). The software renderer was very slow, so none of it was played by hand or on a phone, and online play with these trucks is not tested.

Rollback revision: `7c04069` (main before v1.0.85)

## 2026-12-16 00:10 ET · Claude · War of Warlords: tracks you lay and can lose, auto build, explored ground, mounted knight

- Cart track is laid piece by piece like a road; the ready-made Mine Cart Loop is gone. Nobody rides until the track joins a Town Hall to a gold mine. Carts never pass through each other: a single line takes one cart at a time, a loop takes a string of them.
- Track has an owner and health. Enemies can smash it by hand, with arrows, spells and explosions, or by right-clicking it from above; computer warlords do it too. Remove Track in the build menu takes up your own for half the price.
- Auto build (F, or X on the pad, or the build menu): finishes every unfinished building, mends damaged ones, then goes back to mining or chopping.
- Above view shows everywhere your people have been. It used to show only the ground near your buildings, so people walked off into the dark.
- The mounted knight sits in the saddle. He used to be sunk inside the horse.
- Tested headless, including simulated two-player online games. Not played by hand. Everyone in an online game has to be on this version.
- Rollback revision: `16f6c94`

## 2026-12-15 23:00 ET · Claude · War of Warlords: mine carts

- New in the build menu: Cart Track and Mine Cart Loop. When track joins a Town Hall to a gold mine, Scavengers ride carts at twice a person's running speed. A single line carries carts one way at a time, two at most; a loop has a lane each way and keeps everyone moving. Mine Cart Loop plans and prices a whole loop.
- Players can ride too: stand at a stop and press T (LT + A, or Use on a phone).
- You can lay walls, roads and track yourself when no other Scavenger is free.
- Normal and Hard computer warlords build a loop once they can afford it.
- Tested headless, including a simulated two-player online game and saving in the middle of a ride. Everyone in an online game has to be on this version.
- Rollback revision: `9caea17`

## 2026-12-15 21:27 ET · Claude · Fantasy Foozball v0.12.6: better model shapes

- Arms and legs are shaped (thicker at the shoulder and hip, slimmer at the wrist and ankle), skeleton limbs look like bones, chests are fuller, and the orc and troll have plain black eyes again.
- Files: `games/fantasy-foozball/index.html`, `games/fantasy-foozball/CHANGELOG.md`.
- Tested headless in Chrome (close-ups, brawls, title demo). Not played by hand.
- Rollback revision: `856356d`.

## 2026-12-15 20:49 ET · Claude · Fantasy Foozball v0.12.5: character rework

- Every player now wears a jersey with the team crest, stripes and a collar (no numbers), has a slimmer waist and proper boots; the wizard's robe is longer with a gold hem.
- Files: `games/fantasy-foozball/index.html`, `games/fantasy-foozball/CHANGELOG.md`.
- Tested headless in Chrome (close-ups, brawls, title demo). Not played by hand.
- Rollback revision: `856356d`.

## 2026-12-15 20:38 ET · Claude · Fantasy Foozball v0.12.4: troll club, skeleton cape, eye whites

- The troll's club stays in his fist when he swings, the skeleton has a real cloth cape that flaps as he runs, and faces have eye whites.
- Files: `games/fantasy-foozball/index.html`, `games/fantasy-foozball/CHANGELOG.md`.
- Tested headless in Chrome (close-ups, brawls, title demo). Not played by hand.
- Rollback revision: `856356d`.

## 2026-12-15 20:04 ET · Claude · Fantasy Foozball v0.12.3: character graphics

- Softer four-step cel shading and a rim light on every character, eye glints, glowing skeleton pupils and rosy knight cheeks.
- Files: `games/fantasy-foozball/index.html`, `games/fantasy-foozball/CHANGELOG.md`.
- Tested headless in Chrome (close-ups, brawl, gameplay camera, title demo). Not played by hand.
- Rollback revision: `856356d`.

## 2026-12-15 19:58 ET · Claude · Fantasy Foozball v0.12.2: wizard hat sits lower

- The wizard's hat sits slightly lower on his head, and the gold band covers the hair cleanly.
- Files: `games/fantasy-foozball/index.html`, `games/fantasy-foozball/CHANGELOG.md`.
- Tested headless in Chrome (close-ups, a brawl, title demo). Not played by hand.
- Rollback revision: `856356d`.

## 2026-12-15 22:00 ET · Claude · War of Warlords: developer mode online, behind a private code

- Developer mode now works in online games as well as against the computer. It asks for a private developer code once on each device; typing `developer` alone no longer opens it. Only a salted fingerprint of the code is in the game file.
- Everyone in an online game has to be on this version. When it is used, the game log says so to all players.
- Tested headless: a simulated two-player online game stays in step with the switches on, and commands without the right key are ignored.
- Rollback revision: `e052c09`

## 2026-12-15 21:15 ET · Claude · War of Warlords: clean character textures, beaches, plunder, developer mode

- Characters: textures are repainted from the Looting Legends originals, so the cracked patterns and near-black ranger are gone. The ranger keeps his green. Jumping uses the Looting Legends jump.
- Camera: third person no longer flashes into first person near walls and trees, and the mouse wheel no longer switches views. First person is on V, in the pause menu, and LT + R3. Leaves between you and the camera go see-through. The above view turns to four sides (Q and C, right stick, Turn button).
- The map ends in a sandy shoreline and sea on every side instead of a wall of trees.
- Killing someone who carries gold or lumber gives it to whoever killed them; bring it home to keep it.
- Music: the calm tune is very quiet, and the battle music fades in when the sides fight and out afterwards.
- Developer mode in wars against the computer: pause and type `developer`. Off in online games.
- Tested headless: solo play, simulated controller and touch, and a simulated two-player online game. Not tested on a real controller, a real phone or between two computers over the internet.
- Rollback revision: `856356d`

## 2026-12-15 20:00 ET · Claude · War of Warlords added behind the orange book

- New hidden game: type `wow` in the orange book to open War of Warlords (`games/war-of-warlords/`), a 3D war game on foot built from Looting Legends characters and scenery. Start with a Town Hall and two Scavengers, gather, build, train and fight, and take control of any of your people, or command everyone from above.
- Solo against 1 to 3 computer warlords, or online for up to 4 players by join code, co-op or on separate sides. Online games can be reopened from where they stopped.
- Keyboard and mouse, Xbox controller and touch. Attack and hurt voices are cut from Fantasy Foozball's sounds.
- The game is one self-contained file. Online play connects players through the free PeerJS service (0.peerjs.com), so no server is needed.
- Tested headless: solo play, simulated controller and touch, and a simulated two-player online game with leaving and resuming. Not tested on a real controller, a real phone or between two computers over the internet.
- Rollback revision: `7a2a434`

## GCA V1 v1.0.84: cops come in farther away and less often, nights last about 5 minutes

- Easier to get away from the cops: new cops on foot now show up 55 to 80 m away (was 28 to 46 m), past the 34 m a cop can see you, so a fresh cop no longer spots you the moment they arrive and restarts your escape. They come about every 8 to 13 s (was every 2.5 to 4.5 s), and twice as slowly again while no cop can see you. Police cars come in 85 to 120 m away (was 55 to 85 m) every 10 to 16 s (was 4 to 7 s). Soldiers at 6 stars and patrols with no stars come in farther away and less often too. How many cops can chase you at once is unchanged.
- Shorter nights: it is dark for about 5 real minutes (was about 37). Night is 3 minutes and dusk and dawn are 5 minutes each (were 30, 15 and 15). Daytime is still 2 hours. Your clock picks up at a different time of day the first time you load this version.
- Built on v1.0.83 (the framerate fixes).
- Tested headless: the game loads with no errors and cops are placed correctly at the new distances. The software renderer was too slow to play a real chase, so the chase itself and a full night are not tested by hand or on a phone.

Rollback revision: `1f1d03d` (v1.0.83)

## 2026-12-15 19:30 ET · Claude · TrashCraft: wizard hats, healer spells, zoom limit

- Junk Shamans wear a blue wizard hat with stars and a moon instead of the foil hat.
- Healers are casters now: they can Mend, and the Moon Chapel researches Big Patches (Healers heal twice as much) and Hide in Trash (one critter is invisible for 20 s, until it attacks or casts).
- You can no longer zoom out to see more than a quarter of the map (on both the normal and BIG maps).
- Hidden critters (Hide in Trash, Play Dead) no longer jump into fights on their own, and Healers no longer try to fight back with no attack.
- When a building shows 5 buttons, Move moves to the last slot instead of covering one.
- Built on top of the current site version. Tested headless: single player, touch controls, and 2 player online games (in sync). Not tested by hand.
- Rollback revision: `2704542`

## 2026-12-15 18:55 ET · Claude · Fantasy Foozball v0.12.1: new hands

- The players' arms no longer end in a rounded pill. Every class has a proper fist with a thumb, finger grooves and a wrist cuff, gauntlet or bracer.
- Files: `games/fantasy-foozball/index.html`, `games/fantasy-foozball/CHANGELOG.md`.
- Tested headless in Chrome with close-up renders of all five classes and brawls. Not played by hand.
- Rollback revision: `f9eb8a8`.

## 2026-12-15 18:25 ET · Claude · Fantasy Foozball v0.12.0 visual polish, and `foozball` opens it from the orange book

- Typing `foozball` (or `fantasy foozball`, any capitals) into the orange book now opens Fantasy Foozball.
- Fantasy Foozball looks better: deeper grass instead of neon lime, stronger lighting and shadows, torch glow, soft vignette. Full notes in the game's own changelog.
- Files: `index.html` (book code), `games/fantasy-foozball/index.html`, `games/fantasy-foozball/CHANGELOG.md`.
- Tested headless in Chrome at desktop and phone width (book codes) and with before/after game renders. Not played by hand.
- Rollback revision: `f35ed33`.

## 2026-12-15 17:55 ET · Claude · Looting Legends v0.7.319: towns, minotaurs, snow, new bow and crossbow

Looting Legends goes from v0.7.311 to v0.7.319 (Tim's builds v0.7.312–v0.7.319; the full notes are in the game's own changelog on the studio drive).
- **Towns on Lootalulu:** more detail on the buildings; Darashia's rooftop awnings rebuilt; bare market stall counters (ready for NPC sellers); trees moved out of buildings and rocks; rocks set down on the ground.
- **Minotaurs:** new Minotaur Guard, Minotaur Archer (crossbow) and Minotaur Mage.
- **Snow island:** snow on the ground, snow piles where you can make snowballs; snowballs are thrown like small stones, do no damage, train distance fighting and burst on hitting.
- **Bows and crossbows:** Tim's new crossbow and bow models; cleaned-up aim poses; the camera moves to the left shoulder while a bow is raised; the pulled bowstring is now visible and bends to your fingers.
- Files: `index.html`, `assets/areas/Lootalulu.cmworld`, new `assets/creatures/minotaur_guard.glb`, `minotaur_archer.glb`, `minotaur_mage.glb`, new `assets/items/bow.glb`, `crossbow.glb`.
- Tested headless in Chrome only (not played by hand).
- Rollback revision: `0d6b12a`.

## 2026-12-15 00:50 ET · Claude · TrashCraft: refreshing the page picks the game up where you left off

- A single player game saves itself every few seconds, and again whenever the tab is hidden or closed. Refreshing (or reopening the page later, within a week) drops you straight back into that game: same critters, buildings, resources, clock, fog, opossum waves, camera spot and selection. No menu click needed.
- Winning, losing, or quitting from Settings clears the save, so the next visit starts at the menu as usual.
- An unfinished online game now resumes (host) or rejoins (guest) on its own after a refresh too, instead of waiting for the Resume button.
- Saves are about 80–270 KB in the browser's storage and take a few milliseconds.
- Tested headless in Chrome: a mid-fight game saved and restored, then played on 400 steps, matched the same game played on without a reload exactly. Big map and Opossum games reload too, with no page errors. Not tested by hand.
- Rollback revision: `2addbf6`.

## 2026-12-14 22:25 ET · Claude · Looting Legends v0.7.311: turtle rides, the way to the Mainland, new caves and creatures, four towns

Looting Legends goes from v0.7.303 to v0.7.311 (Tim's builds v0.7.304–v0.7.311; the full notes are in the game's own changelog on the studio drive).
- **Kyra's turtles** are real rides: you stand on the shell and it swims you across.
- **The way through the game:**
  - The Home Island comes first.
  - From level 10 (as any class), Captain Seahorse sails you to the Mainland, Lootalulu. He warns you twice that you can never come back.
  - From Lootalulu you sail on to Kyra.
  - There are depot chests on both islands, and the game starts you where you last were.
- **Kyra:**
  - Caves inside the east cliff (wyrms, energy and earth elementals, nightstalkers).
  - A 3-floor cave under the Rolling Hills, with ladders between the floors.
  - Turtle Islands wildlife: tortoises, toads, frogs, seagulls and a rare parrot.
  - Nomads in the desert.
- **Lootalulu:**
  - Jungle caves with a hydra cave under them, and glowing loops east of the deep cave.
  - Nomads in the desert.
  - Four towns: Carlin (walled, blue roofs), Svargrond (log longhouses on the ice island), Venore (houses on stilts and raised boardwalks over a lagoon) and Darashia (sandstone, domes, a minaret).
- **New creatures:** Tim's Earth Elemental model, plus stand-in models for the centipede, tarantula, carrion worm, tortoises, toad, frog, seagull, parrot, energy elemental, nightstalker, nomad and hydra.
- **Looks:** rotworms come up through churned dirt; cave stalagmites and new ceiling stalactites are the caves' own rock; cobwebs sit on the walls; cave walls are finer; nothing floats.
- **Files changed:** `index.html`, the two maps in `assets/areas/`, and the new `assets/creatures/earth_elemental.glb`.
- **Tested** headless in Chrome (both islands, the caves, the towns, the turtle rides and the Mainland trip), with no page errors. Not played by hand.
- Rollback revision: `8222bf4`.

## 2026-12-14 10:50 ET · Claude · Looting Legends v0.7.303: Lootalulu and Kyra, pets, beach chairs, the dwarves and the Quara

Looting Legends goes from v0.7.291 to v0.7.303 (Tim's builds v0.7.292–v0.7.303; the full notes are in the game's own changelog on the studio drive).
- Two new islands to sail to with Captain Seahorse: **Lootalulu** (the main island for now) and **Kyra** (the island that was called "the New Island"). Their maps are in `games/looting-legends-playtest/assets/areas/`.
- Kyra: the pyramids and a bazaar, three oases, tar pits, Dragon Mountain, a big walkable pirate ship, a coastal city with a fountain square, a farm, lakes with a jetty, the turtle islands and Pirate Island.
- Pets can be attacked, level up to 100, train melee, and die for good unless their soul is sealed in a soul shard and taken to Necromancer Mortis (deep in Dragon Mountain's lair on Kyra).
- Beach chairs you can lie in. Lootalulu's swim beach and Kyra's swimming beach are safe zones: no wild creatures, and no PvP outside a party.
- Tim's dwarves (5 kinds) and Quara (5 kinds) as creatures, the fairy turtle ferries, mine carts, ore and gem mining, Apex sliding, graves to dig up, and the cemetery and Egyptian desert songs.
- New files: the two maps, 11 creature models, 2 songs and `leafling_sit.glb`.
- Tested headless in Chrome: both islands load from `assets/areas/` with no page errors, Captain Seahorse offers Kyra, and the area label reads "Kyra". Not tested by hand.
- Rollback revision: `25892ef`.

## 2026-12-14 00:37 ET · Claude · Eyewitness Museum: modern TVs, light ceilings, tidier rooms

- The 39 episode signs are now slim wall-mounted flat-screen TVs: a thin glossy black bezel and a 16:9 screen with the episode title, gallery, a play button and a player bar. Each gallery has its own screen colour.
- Every gallery ceiling was rendering black because of a material setting in the original model. They now share one light plaster finish.
- Photos and TVs share one centre line on every wall.
- Removed leftover clutter: the empty plinth in the Entrance Hall, the small square plinths in the middle of nine galleries, the empty plinths in Fossils & Skeletons and Insects & Close-Up, and the low-poly pheasant in Insects & Close-Up.
- Tested headless in Chrome: the museum loads with no errors, and the TVs, ceilings and cleared rooms were checked in screenshots. Not tested by hand.
- Rollback revision: `ea9d603950dc5854d5d00783a53c5f486fc89a4b`.

## 2026-12-13 23:30 ET · Claude · TrashCraft: buildable roads and trash walls

- Workers have a new **Walls & Roads** button (slot S) that opens Road, Trash Wall (opossums get a Junk Fence) and Spike Trap. Return Cargo moved onto that page too; right-clicking the base still drops cargo off.
- Drag across the map to lay a whole line (up to 40 tiles); a click or tap lays one piece. Placing stays on so you can draw several lines, and several selected workers split the line. A line drawn while a worker is still laying goes on the end of its list. Cost is paid up front and anything it can't finish is refunded.
- Roads: 10 Scraps a tile, 1.5 seconds of work. Every critter walks 40% faster on them. They are painted into the ground and show on the minimap.
- Walls and fences: 15 Scraps and 5 Sticks a piece, 160 health, 5 seconds of work. They join up with their neighbours, block the way, can be repaired, and a selected piece can be torn down to open a gap. Attackers that can't get past a wall knock it down; idle units don't wander off to hit walls. Walls alone don't keep a player alive.
- Tested headless in Chrome: laying by mouse drag and by touch drag, a biter breaking through a pen to reach the raccoon inside, Tear Down, and a two-page `?mock` online game laying roads and walls on both sides stayed in sync. Not tested by hand.
- Rollback revision: `3c9efff`.

## 2026-12-13 22:30 ET · Claude · Eyewitness Museum: jellyfish across the whole aquarium ceiling

- The Marine Life ceiling is filled with 272 hanging teal pieces, modelled on the suspended JetStream sculpture at Indianapolis International Airport: long, curved, perforated blades on fine cables, rising and falling in slow waves like a school drifting one way. They replace the 19 small jellyfish in the middle of the room.
- Removed the dark floating shape in the middle of Marine Life (an unfinished dolphin placeholder from the original model).
- Tested headless in Chrome: the room loads with no errors and the pieces stay above the TVs and tanks. Not tested by hand.
- Rollback revision: `133a00271e4bce1953cb681a8b11dd733ee341c0`.

## 2026-12-13 19:40 ET · Claude · TrashCraft: buildings jiggle like jelly

- When a critter dives into a dumpster, climbs back out, drops scraps or sticks at a Stash or the main base, or goes in to build, that building squashes down, bulges up and wobbles back to rest in about a second. The team flag rides the wobble too.
- A finished building gives a slightly bigger jiggle when its builder pops out.
- Purely visual: it lives outside the game state, so online games stay in sync.
- Tested headless in Chrome: a drop-off at the base wobbled and settled, resources still counted, no errors. Not tested by hand.
- Rollback revision: `9398b13`.

## 2026-12-13 15:55 ET · Claude · TrashCraft: smoother big fights

- Critters that get hit no longer use a canvas brightness filter for their flash. That filter was by far the biggest slowdown: in a headless test with 300 critters fighting, the game ran at under 1 fps before and about 9 fps after (on a sandbox with no graphics card, so real numbers are much higher). The flash is now the critter drawn a second time on top, which looks about the same.
- Opossum buildings, hit buildings and collapsing buildings use tinted copies of their art made once, instead of a filter every frame.
- Looking up a unit by id is now instant instead of a search through every unit, and critters steering around each other only check their neighbours. Game logic with ~580 critters went from about 12.8 to 9.8 ms per step.
- Online games are unaffected: the game state after 1,600 steps of a 300-critter fight matched the old version exactly.

## 2026-12-13 15:20 ET · Claude · TrashCraft: right-drag scrolls the map

- Hold the right mouse button and drag to move the map, the same as middle-drag. A plain right-click (moving less than 8 pixels) still moves, gathers or attacks, and still cancels placing a building or picking a target.
- Right-click orders now go out when the button is let go instead of when it is pressed, so a drag never sends critters anywhere. The cursor shows a grabbing hand while the map is being dragged.
- How to Play text mentions right-drag.
- Tested headless in Chrome: a right-drag moved the camera and gave no order; a right-click still gave a move order. Not tested by hand.
- Rollback revision: `908def6`.

## 2026-12-13 07:58 ET · Claude · TrashCraft: select several units on phones and tablets

- Hold a finger still for a moment (a green ring appears), then drag to draw a selection box, just like dragging with a mouse. A quick drag still scrolls the map.
- New **Army** button selects every fighter you own (everything but workers). Tap it again right away to jump the camera to them.
- New **Add** toggle: while it is on, tapping a unit adds it to (or drops it from) the group, and boxes and double-taps add to the group instead of replacing it.
- The **Box** button and double-tap (all units of that kind on screen) still work. The How to Play text explains all of it.
- Tested headless in Chrome on an iPhone-sized landscape screen: hold-and-drag box, quick-drag scroll, Army and Add. Not tested by hand on a real phone.
- Rollback revision: `31ac9c2`.

## 2026-12-13 07:55 ET · Claude · TrashCraft: each opossum looks different

- Each opossum type has its own fur colour and gear: Forager (tan fur, straw hat), Biter (dark grey, pot helmet and a bone club), Spitter (green fur, green bandana, drooling), Rabid Brute (dark red-brown, spiked collar and head spikes), Moss Priest (pale fur, moss crown) and Bog Conjurer (purple fur, witch hat). Portraits match.
- The colour is baked into the sprite, so it shows on iPhone and iPad too.
- Tested headless: unit sheet and an in-game screenshot checked, spell tests still pass, no errors. Not tested by hand.
- Rollback revision: `31ac9c2`

## 2026-12-13 07:35 ET · Claude · Eyewitness Museum: tidier galleries, readable photos, floating Earth

- Every wall photo reads the right way round. Each frame's photo and caption are now turned to match the side visitors see, instead of a guess that missed seven of them (macaws, eagle, Wright Flyer, Triceratops, Mount St. Helens, V6 engine).
- Photos moved to galleries that fit them: the human skeleton from Optical Illusions to Fossils & Skeletons, the forest photo to Birds & Jungle (replacing a bald eagle in Insects & Close-Up), the elephant photo to the Mammal Gallery, and the lionfish photo out from behind a porthole tank.
- All 39 episode TVs hang in the middle of a wall bay, between the wall's reveal lines, in even rows instead of straddling the lines. The Mammal Gallery's four TVs share its back wall, and each west-wing gallery has one row on its long wall.
- Earth floats about 2.5 ft above its pedestal with a soft light underneath. The Moon stays at 27.3% of Earth's size and now orbits level with Earth's middle, one Earth-width away.
- Tested headless in Chrome at desktop and phone widths: startup, all 18 photos, all 39 TVs and Astronomy. Not tested by hand or with an Xbox controller.
- Rollback revision: `46f22b0389eb7ae1a0cbff441d1c3ef78bdaaf5f`.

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

## 2026-12-12 — Eyewitness Museum episode galleries

- Added wall-mounted stations for all 39 regular episodes across 15 galleries. The expanded aquarium groups Fish, Shark, Ocean, Seashore, Shell, and Pond and River. Amphibian is next to Reptile.
- Xbox A plays and pauses YouTube after selecting an episode. Museum music pauses during playback and follows the visitor's music preference afterward.
- Corrected the Astronomy display, ceiling lights, car-room photos, bird placements, and Dog Gallery artwork.
- The catalog contains 34 YouTube videos, two official Eyewitness external links, and three stations pending sources: Bear, Island, and Seashore.
- Desktop and phone-width browser tests and a simulated Xbox YouTube playback check passed. Physical Xbox testing remains open.
- Rollback revision: 6a6d7b225bf9617ac4a8e9f5613dc67612f1eade.

## 2026-12-12 — Eyewitness Museum V13

- Brings the eight in-room episode screens, episode directory, exhibit pedestals, lighting, jellyfish, and photo orientation adjustments into the 3D walkthrough.
- Adds the original Earth and Moon models to Astronomy. The separate episode gallery remains available.
- Edge startup passed at desktop and phone widths, with both planet files requested in each run. Physical Xbox controls and full visual and playback checks are pending. Aquarium enlargement remains open.
- Rollback revision: `e1d9463fc40745efc56554010dff1a1fa6d73e8c`.

## 2026-12-12 14:05 ET · Claude · Looting Legends v0.7.291: the Home Island hill is too steep to walk up, hair in the outfit window

- The little mountain on the Home Island is too steep to walk up again. Over a cave the hillside was counted as flat ground, so you could walk straight up it. Now it has its real slope, and the climbing limit is 50 degrees, just under the hill's. Players reach the Oracle on top by building slopes or stairways in building mode (L). Built stairs and roofs still climb as before.
- The outfit window has a Hair section under the outfit name: arrows for the hairstyle and the beard, and a row of hair colours. Undo changes puts the old hair back. A helmet, hood or hat still covers the hair.
- Tested headless: 48 test climbs from every side stop about 5 m below the top; a built staircase is climbed to its top; hairstyle and colour change on the character. Not tested by hand.
- Rollback revision: `f36ace9`

## 2026-12-12 13:49 ET · Claude · Looting Legends v0.7.290: new axe chop, class and level on the HUD, 15-minute nights

- The one-handed axe's overhead swing (the bent-over hammer swing) is replaced by a planted forward-and-down chop from L's animations. The other axe swings are unchanged. The farm axe chops trees with the same new swing.
- The top-left spell square now shows your class (Knight, Ranger, Sorcerer, Druid, or Human before a class) and your level as a header. Magic level stays on the small line under the spells.
- Night lasts 15 minutes instead of 30. Daytime is still 2 hours, with 15 minutes each of dusk and dawn, so a whole game day is now 2 hours 45 minutes.
- Tested headless. Not tested by hand.
- Rollback revision: `7c73ca9`

## 2026-12-12 12:55 ET · Claude · Looting Legends v0.7.289: every class swings melee weapons, the Oracle says Ranger

- Every class now swings a sword, axe or club it holds. Sorcerers and Druids used to punch and kick instead. Sorcerers, Druids and Necromancers hit for half damage with them.
- Sorcerers, Druids and Necromancers can only equip the basic sword, the basic axe and the wooden shield (and their spellbooks). Every other sword, axe, club and shield is for Knights and Rangers.
- The Oracle calls the Ranger a Ranger ("ranger" is the topic to ask about it; "paladin" still works).
- Tested headless. Not tested by hand.
- Rollback revision: `51a8bd7`

## 2026-12-12 12:35 ET · Claude · Looting Legends v0.7.288: the farm axe chops with the axe swing

- Holding the farm axe (the tree-chopping tool) used an arm-only chop that looked like a punch, and the axe wasn't drawn in your hand. Now it chops with the axe swing from L's animations, the axe shows in your hand, and the tree is hit when the swing lands.
- Axe weapons already use the new swings for Knights, Rangers and the human. Sorcerers and Druids still fight with fists.
- Tested headless. Not tested by hand.
- Rollback revision: `f8ed064`

## 2026-12-12 11:50 ET · Claude · Looting Legends v0.7.287: melee swings, shields, swimming, mainland houses

Everything built on the G: drive since v0.7.279, published at L's request:
- **v0.7.287:** the meat shield is the ham model made bigger and flatter.
- **v0.7.286:** every shield has its own model that looks like its namesake (dwarven, dragon, studded, mastermind, steel, ornamented and the rest, 60 in all). The demon shield and spellbooks are unchanged.
- **v0.7.285:** about 100 sealed houses on the mainland get a door, so every house can be entered; no more rows of dirt clods across the fields.
- **v0.7.284:** Ability Tree: 3 ranks per star, new Gathering stars and the Hunter's Eye spell.
- **v0.7.283:** sword, axe and club swings from L's 690-animation model, with separate one-handed and two-handed sets (`leafling_weapons.glb`). Holding LT or right mouse with a shield puts you in the shield guard with the same aim, and holding Block as well blocks 20% more. Paladin now shows as Ranger in all menus.
- **v0.7.282:** mainland cleanup: things floating with nothing under them are dropped to the floor below, and walls on slopes reach the ground.
- **v0.7.281:** a Skill Tree point every 10th level of your level, magic level or any skill. Fist fighting 20+ can stun small creatures (they get stars over their heads).
- **v0.7.280:** swimming inside the buoy ropes (Rookgaard's beach cove), with no PvP inside swim zones (`leafling_swim.glb`). The World Editor's "swim area" zone (v0.74.0) is not published yet.
- Tested headless. Not tested by hand.
- Rollback revision: `bbf09c8`

## 2026-12-12 00:25 ET · Claude · TrashCraft: fix the glitch when a dumpster runs dry

- When a scraps dumpster ran out, the game tried to draw it as a dead critter, which broke the screen for every player (stretched map, critters vanishing, sometimes the page closing). An empty dumpster now just puffs away and frees its spot.
- If drawing ever fails again, the screen resets itself instead of staying stretched.
- Tested headless with a 2 player online game. Not tested by hand.
- Rollback revision: `a0bd294`

## 2026-12-11 23:35 ET · Claude · TrashCraft: sound effects, wind ambience, cleaner sprites

- Sound effects from the owner's recordings: selecting and ordering critters, chopping, looting dumpsters, dropping off scraps, building, fights, deaths and buildings collapsing. A looping wind track plays in the background.
- Settings has volume for effects and wind; M mutes.
- Click the same critter 4 times in a row and it complains (first call from the critter recording).
- A bug in one frame no longer stops the game; the error shows in the Field Report instead.
- The game keeps full speed on slower phones and computers, and an online player who falls behind catches up instead of slowing everyone down.
- Also includes the sprite clean-up (no grass boxes on critters, no chopped building edges).
- Tested headless on desktop and phone sizes, including 2 to 4 player online games over a test connection. Not tested by hand.
- Rollback revision: `31ec2a1`

## 2026-12-11 22:53 ET · Claude · World Editor v0.73.2: motion search above the motions

- Character Studio: the Search motion box now sits under the tabs and buttons, right above the motion tiles, and the empty gap above the tabs is gone.
- Tested headless. Not tested by hand.
- Rollback revision: `22218cf`

## 2026-12-11 22:39 ET · Claude · World Editor v0.73.1: Select all in Character Studio

- Character Studio's motion list has a Select all button: it ticks every motion shown, ready for Add to model, Add to models, Save as set, Category or Delete.
- Tested headless. Not tested by hand.
- Rollback revision: `2925edf`

## 2026-12-11 22:20 ET · Claude · TrashCraft added behind the orange book

- New hidden game: type `trash` in the orange book to open TrashCraft (`games/trashcraft/`), a raccoons-vs-opossums RTS for PC and phones with solo play and online games for up to 4 players by join code.
- The game is one self-contained file. Online play connects players through the free PeerJS service (0.peerjs.com), so no server is needed.
- Tested headless on desktop and phone sizes: the code opens the game and a solo game starts with no errors. Online play over the real internet not tested yet.
- Rollback revision: `2925edf`

## 2026-12-11 21:51 ET · Claude · World Editor v0.73.0 (River brush) + Looting Legends v0.7.279

- World Editor: Terrain → Water → River brush. Drag a line from a mountain top down; the river digs its bed, makes terraces with waterfalls on steep ground, and opens ponds in dips, under waterfalls and where it ends.
- Looting Legends: draws those rivers on maps made in the editor.
- Tested headless. Not tested by hand.
- Rollback revision: `5ed0eb6`

## 2026-12-11 21:16 ET · Claude · Looting Legends v0.7.278: no plants on mainland building floors

- Flowers, plants and grass tufts standing on a building's floor are no longer drawn (688 on the mainland).
- Tested headless. Not tested by hand.
- Rollback revision: `c6d29cc`

## 2026-12-11 21:11 ET · Claude · Looting Legends v0.7.277: no grass along the walls inside mainland buildings

- Floors inside buildings now reach under the walls, so no strip of grass shows along them (`assets/areas/mainland.bin` repacked).
- Tested headless. Not tested by hand.
- Rollback revision: `716a504`

## 2026-12-11 21:00 ET · Claude · Looting Legends v0.7.276: floors inside mainland buildings

- Floors in houses, depots and temples were drawn as outdoor grass, dirt and rock. The map's painted floor tiles (planks, stone, marble, carpet) now colour the ground and keep their own colour (`assets/areas/mainland.bin` repacked).
- Tested headless. Not tested by hand.
- Rollback revision: `d52f2e9`

## 2026-12-11 20:26 ET · Claude · Looting Legends v0.7.275: one staircase per stairway on the mainland

- The mainland drew two staircases in each stairway (the game's wooden steps and the map's stairs item). The stairs item is now skipped where the game builds steps; 200 doubles removed.
- Tested headless. Not tested by hand.
- Rollback revision: `e43d20f`

## 2026-12-11 20:19 ET · Claude · Looting Legends v0.7.274: mainland ships without bushes

- The Tibia map builds ship hulls from "flowery wall" and "thorn bush" items, so the mainland's ships were covered in hedges and bushes. Those 60 pieces are now ship railing (`assets/areas/mainland.bin` repacked).
- Tested headless (editor and game). Not tested by hand.
- Rollback revision: `66bddb5`

## 2026-12-11 20:08 ET · Claude · World Editor v0.72.1 (v0.69.23 before)

- Big Tibia maps (like the mainland) stay fast: far parts are drawn as simple shapes (v0.71.0).
- Glowing cave plants and the cave Dress brush (v0.70.0); realistic rocks and island-style Tibia trees (v0.72.0).
- The new Looting Legends creatures (Dragon, Dragon Lord, Spider, Swamp Troll, Frost Troll) are in the creature list (v0.72.1).
- Tested headless. Not tested by hand.
- Rollback revision: `490685e`

## 2026-12-11 20:07 ET · Claude · Looting Legends v0.7.273: Cyclops and Dragon models, Dragon Lord, Spider, Swamp Troll, Frost Troll (with v0.7.272)

- New creatures: Freddy's Cyclops and Dragon (both twice the player's height), the Dragon Lord (the dragon in red and gold), the Spider (a giant spider at rat size), the Swamp Troll (swamp green) and the Frost Troll (icy blue), with their Tibia stats and loot. The dragon's animations are made in code.
- v0.7.272: looking down in first person shows your body cleanly (no see-through collar, no sideways body).
- New files: assets/creatures/cyclops.glb and dragon.glb.
- Tested headless. Not tested by hand or on a phone.
- Rollback revision: `bdc5e5e`

## GCA V1 v1.0.83: smoother framerate, no more random freezes, fewer gang members and dog walkers

- Smoother: the game draws about a quarter as much each frame. The island's ground (2.6 million triangles) was drawn whole every frame; it is now cut into tiles and only the ones in view are drawn. Big city buildings, the ground and people are skipped when they are behind you or past the fog, and buildings past the sun's shadow area no longer draw shadows.
- No more freezes when lights change: the street lamps waking up at night, headlights, the Dart's jet flame, campfires and gunfire all use a fixed set of light slots now, so the game never rebuilds every shader on screen mid-game. Shaders are also built a few seconds into play instead of the first time each thing comes into view.
- Fewer stalls: new pedestrians and cops no longer copy a big chunk of data each time one walks in (a 0.1 to 0.5 s hitch each). The map no longer repaints itself while you play (it waits until you open it), and it saves faster. The check for a shop's or bank's walls ran all at once and could freeze the game for several seconds near one; it is now spread over a few frames and remembered.
- Replay recording uses a lighter video format (VP8 instead of VP9) at a lower bit rate, so it takes less of your computer while you play.
- Fewer gang members: at most 3 near you (was 6), and fewer people on a gang's turf join one. Fewer dog walkers: 1 in 20 people (was 1 in 9), one at a time.
- Tested headless in a software-rendered browser: about 4 times the framerate of v1.0.81 on the same walk, and the longest stall went from 8.5 s to 0.12 s. Not tested on a real graphics card, a phone or while flying.

Rollback revision: `101b37e`

## 2026-12-11 16:32 ET · Claude · Looting Legends v0.7.271: a new demon shield

- The demon shield is now a red egg-shaped shield that is one screaming, scowling demon face (glowing slit eyes, fangs), in your hand and in your bag. The dragon shield keeps the red dragon.
- Tested headless. Not tested by hand or on a phone.
- Rollback revision: `b86db3f`

## 2026-12-11 16:03 ET · Claude · Looting Legends v0.7.270: the new Mainland, throwable spears, realistic rocks and island trees

- **Mainland:** the teleport list's Mainland is now the Tibia mainland (Thais, Carlin, Venore, Ab'Dendriel, Kazordoon, caves, the glowing cave). The old map is listed as Rookgaard (old mainland); the boat and the mainland characters still go there for now.
- **Spears:** hold Attack to wind up and throw, a quick tap still thrusts. Spears fly point first, stick in the ground or float, and are picked up again; they break after 3 to 10 throws (less often with more distance skill).
- **Controller:** X is a hotkey like LB and RB (hold to choose a spell or rune, tap to use it).
- **World:** realistic rocks and cave-hole stones; the mainland's trees are the start island's trees (new great tree, mangrove, coconut palm, autumn tree).
- **Smaller:** closing the outfit window keeps your changes; the light orb floats higher; developer item list shows inventory pictures; god mode double-tap sprint = double speed; kite shields held the right way up.
- Tested headless. Not tested by hand or on a phone; other players don't see a flying spear yet.
- Rollback revision: `01f2381`

## 2026-12-11 13:32 ET · Claude · Looting Legends v0.7.266: real houses on imported maps, doors, quick teleport

- **Imported Tibia maps:** real houses instead of plain boxes, doorways you can walk through, unlocked doors that open, working stairs and ladders. The mainland players see is unchanged.
- **Developer window:** a Quick teleport list at the top of Lab tools.
- **Hair:** three hairstyle fixes.
- Tested headless. Not tested: by hand, a phone, two real players; open doors aren't shared between players.
- Rollback revision: `8203d30`

## 2026-12-11 05:53 ET · Claude · Looting Legends v0.7.263: new hairstyles, beards and hats

- **Hair:** 15 new hairstyles, a moustache and the Stonebeard, plus crown and feather hats, in any hair colour.
- **Body:** rounder booty in clothes.
- **Caves:** glowing mushrooms, moss and plants made in the map editor light up caves in the game.
- Tested headless. Not tested: a phone, a controller or two real players.
- Rollback revision: `101b37e`

## 2026-12-11 03:44 ET · Claude · Looting Legends v0.7.258: new backpacks and backpack items, early heals, chickens, Esc

- **Backpacks:** all 30 match the pack worn on your back. The special ones follow their Tibia sprites: moving eyes on the demon, minotaur and dragon, springy ladybug antennae, a glowing expedition lantern, and a real camo texture.
- **Items:** clearer inventory pictures, 166 items got models, and dropped weapons lie on the ground.
- **Spells:** Druids and Paladins can heal from level 8; new Apprentice's Strike; Sorcerer heals.
- **Fixes:** chickens appear again, and Esc closes shops, talks and the inventory before it opens Settings.
- Tested headless. Not tested: a phone, a controller or two real players.
- Rollback revision: `90b7b0f`

## GCA V1 v1.0.82: wheelies, a sharper dirt bike, a faster sprint

- Wheelies: on the motorcycle or the dirt bike, pull the left stick back (or hold C on the keyboard) while rolling and the front wheel comes up. More throttle lifts it faster, and it settles at a balance point with a little wobble. Let go and the front drops back down with a thump. The steering goes light while the front is up. Hold one for 1.5 seconds or more and it pays a few bucks.
- The dirt bike turns much tighter: about 2 to 3 times tighter than before (an 8 m circle at 40 km/h, was 15 m), and it barely slides. Bikes now carve: the stick sets the turn rate directly, up to what the tyres can hold. The motorcycle turns tighter too, but less than the dirt bike.
- On foot, sprinting is much faster: 11 m/s, up from 7. The legs cycle faster to match. If you had saved the old sprint value in the tuning menu, it moves up to the new one once. The tuning slider now goes up to 16.
- Cars are unchanged. I measured their handling (0 to 100 km/h, braking, grip, steering response, slides) and none of it looked broken. Tell me what feels off and I'll work on that.

Rollback revision: `c579d95`

## 2026-12-11 02:00 ET · Claude · Looting Legends v0.7.250: You died screen, health by level, Alt Knight skulls

- **You died:** your character falls down and the screen fades to black over 15 seconds before you respawn.
- **Health by level:** maximum health grows every level, by class.
- **Alt Knight:** the shoulder skulls keep their original shape and stay solid in every animation.
- Tested headless. Not tested: a phone, a controller or two real players.
- Rollback revision: `830285f`

## 2026-12-11 00:42 ET · Claude · Looting Legends v0.7.247: levitate, new meat and ham, fishing rod in the hand slot

- **Levitate spell:** every class, level 12, 50 mana. Up or down one floor at a ledge, a short hover anywhere else.
- **Meat and ham:** new models that stack into piles.
- **Fishing rod:** goes in your hand slot when you use it or drag it there.
- Tested headless. Not tested: a phone, a controller or two real players.
- Rollback revision: `a380d3c`

## 2026-12-10 23:53 ET · Claude · Looting Legends v0.7.242: chameleon rune, PvP paralyze, half-price building

- **Chameleon rune:** copies dropped and backpack items, small map things and dead bodies; other players see it; hidden eyes; hitbox unchanged. Costs 2,100 gold, or druids make one for 600 mana.
- **Paralyze rune:** works on other players.
- **Building:** costs half the materials.
- **Other:** snakes die as floppy noodles, quieter rat hits, every class keeps the practice spells, no stumbling near death, no dots on the Druid hood.
- Tested headless. Not tested: two real players, a controller or phone.
- Rollback revision: `d6ab620`

## 2026-12-10 22:19 ET · Claude · Looting Legends v0.7.234: outfit window on the controller, three colors per piece

- **Outfit window:** works with the Xbox controller. Clothes and skin colors are only in this window now, not under the inventory.
- **Outfit colors:** each piece has up to three colors to change, and a color changes all of its spots (the Knight kept some blue before).
- **Backpack:** the small stone, wood, worm, buckets, feather and peas show a picture instead of an empty square on Windows 10.
- Tested headless. Not tested: a real controller or phone.
- Rollback revision: `149a8df`

## GCA V1 v1.0.81: a motorcycle and a dirt bike

- New: a red motorcycle and an orange dirt bike, parked side by side on the pavement next to the safe house, nose to the street. Both are on the map (🏍).
- Walk up and press E to ride. They use the same controls as the cars (gas, brake, steer, drift, boost, radio, gauges, fuel and damage), with "Get off the bike" to step off.
- You can see yourself on them: you sit on the seat with your knees bent and your hands on the bars, and the bike leans into turns. The wheels turn as you ride, and a parked bike leans on its kickstand.
- The motorcycle is quick off the line and nimble on the road. The dirt bike is slower on top but keeps its grip on grass, sand and dirt where a car would slide.
- Bikes are lighter than cars: less health and they catch fire sooner. A wrecked or lost bike is back at its spot a little later, once you're away from it.

Rollback revision: `d75affe`

## 2026-12-10 20:40 ET · Claude · Looting Legends v0.7.229: light orb, sneaking, new sounds, trousers fix

- **Light spells:** a small glowing orb above your head shrinks as the light runs out. Practice Light reaches half as far.
- **Sneaking:** crouched behind a creature you can get much closer before it notices you.
- **Sounds:** looting gold (by amount), bank deposits, items from NPCs, finished quests, and creatures hitting you (a little different each time).
- **Trousers:** the little dot on the front is gone.
- Tested headless. Not tested: a real phone, real multiplayer, or how the sounds sound.
- Rollback revision: `94e1422`

## GCA V1 v1.0.80: jet engine fire on the Dart

- The Dart now has a flame coming out of its engine: an orange outer plume, a yellow middle and a hot white core, with an orange light it throws on the ground and on anything nearby.
- The flame grows with the throttle, from a short idle flicker to a long plume at full power, and it flickers as it burns. It lights up when you get in and dies away when you get out or crash.
- Boost (sprint) lights the afterburner: the flame stretches out further, turns a deeper red-orange with a blue-white core, and shows bright shock rings in the plume.

Rollback revision: `67b9c9d`

## GCA V1 v1.0.79: smoother, weightier plane flight

- The stick now sets how fast the nose and wings move, and those rates build up and settle smoothly. A keyboard tap nudges the plane instead of snapping it, and the controls bite harder the faster you fly.
- The plane now flies along its flight path, which follows the nose with a short lag. Pulling up first raises the nose, then the plane starts to climb. The Dart (the jet) mushes a little more than the Skylark. Climbing still costs speed and diving builds it.
- Turns are banked turns. Full bank turns about twice as fast as before, and pulling back while banked tightens the turn instead of only lifting the nose. Let go of the stick and the wings roll level and the nose settles into level flight.
- Stalls are clearer and easier to recover from. Below stall speed the nose drops and the plane falls away into a dive that brings the speed back, instead of hanging slowly in the air.
- Landings are a little more forgiving: a bit more slack on sink rate and bank at touchdown, and firmer wheel brakes so the Dart can stop on the runway.

Rollback revision: `c23c140`

## 2026-12-10 19:41 ET · Claude · Looting Legends v0.7.222: reset buttons in the dev menu

- **Dev menu:** "Reset level and all skills" for the character you're playing, and "Reset every character too". Press twice to confirm. Items, gold, quests and add-ons stay.
- Tested headless with touch at phone size. Not tested: a real phone.
- Rollback revision: `ba162d7`

## GCA V1 v1.0.78: skateboard push, planted legs, right-stick ollie

- On a controller, pressing A while rolling on the skateboard now kicks a push instead of jumping. Each push adds speed (more if you're holding sprint), with a short cooldown so mashing doesn't launch you. The back foot steps off the deck toward the road and sweeps back while the front knee bends and the body dips. Grinds and the air are unchanged.
- Punching or swinging while on the board now moves only the upper body. The legs and hips stay planted in the riding stance instead of stepping off the deck with the attack.
- The right-stick ollie (pull the right stick down, then flick it up) is the way to ollie on a controller. It was already in place and has been re-checked. Space still ollies on the keyboard.
- Fix: leg bends laid over the riding pose no longer pile up frame after frame when the animation leaves those bones alone.

Rollback revision: `6c98daf`

## GCA V1 v1.0.77: hood camera, dev reset for skills and level

- First person in a car is now the classic hood camera. It sits just above the front of the bonnet and looks straight down the road, with the hood along the bottom of the screen. It turns with the car, follows the car's pitch and lean on bumps (smoothed), dips a touch when you brake hard, and gets the same speed feel as the chase camera (a wider view and a rumble). The crosshair is hidden.
- Each car's hood height and windscreen are measured once from its own model, so the camera sits right on a low sports car, a sedan or a tall truck.
- Third person while driving is unchanged. Switching back to third person or getting out starts the camera behind the car.
- Developer window: "Reset all skills & level" now has its own Progress box at the top of Lab tools. Before, it was tucked inside the Health test box. Press it twice to confirm. It now resets every class's level, experience, skills and magic level, clears the skill tree, and heals you.

Tested: headless. The hood view in 4 cars (2 sports cars, 2 sedans), including one with a short hood whose bonnet first fell out of view (fixed by moving the camera back to the windscreen). Switching to third person. The reset: level 16 with a fist skill of 40 went back to level 1, skill 10, skill tree empty.
Not tested: driving with the hood camera with a keyboard or controller.

Rollback revision: `92deecf`

## 2026-12-10 16:34 ET · Claude · Looting Legends v0.7.221: Dev menu on phones

- **Phones:** a Dev menu button in the menu, on touch devices only.
- **Add-ons in the dev menu:** the Outfits tab wears any add-on and can mark them earned or not.
- Tested headless with touch at phone size. Not tested: a real phone.
- Rollback revision: `11562f0`

## GCA V1 v1.0.76: Dutch braid mohawk, golden crown, fart reactions

- New hairstyle: **Dutch Braid Mohawk** (Customize > Hair). It's made from the owner's model: a braided crown that ends in a bun, wisps in front, and a long braid down the back. The hair colour wheel tints it like the other studio hairstyles.
- New extras: **Golden Crown** and **Golden Crown + Shades** (Customize > Extras), from the owner's crown model. It sits on top of the head and rides higher over tall hairstyles like the mohawk and pompadour.
- Both models were shrunk for the web. The braid went from 19 MB to 0.3 MB and the crown from 27 MB to 0.7 MB (about 22,000 triangles). The texture colours were baked into the models.
- Fart reactions (the owner's 4 recorded lines). When you fart near people:
  - Rarely (about 1 in 12), someone loves it. They stay, turn to you, say one of the two weird happy lines, and "Nice!" or "Bravo!" pops up.
  - Old men grumble the neutral line ("Hmph.") and shuffle off.
  - The ones who come at you usually say the new mad line.
  - Burps keep the "Think you're funny" line.

Tested: headless. The braid and the crown on the character, front and side, with the crown alone, with shades, on a bald head and on short hair. 30 farts in a row next to 4 people: the nice, old man and mad lines all fired.
Not tested: the Customize screen by hand.

Rollback revision: `c64d336`

## GCA V1 v1.0.75: comic pop-ups for surf tricks

- Land a trick on the surfboard and a comic-book burst pops onto the screen: a jagged two-colour starburst with a big outlined word, tilted, that pops in and floats away, with a "boing" sound.
- The bigger the trick, the bigger the word:
  - A small aerial: "Nautical!", "Stoked!", "Shaka!", "Sploosh!" and more.
  - Big air or a 180: "Gnarly!", "Tubular!", "Hang Ten!", "Fin-tastic!", "Shell Yeah!" and more.
  - A 360 or more: "NAUTICAL!!", "MEGA SWELL!", "BARRELED!", "POSEIDON MODE!", "KA-SPLOOSH!" and more.
- The same word never shows twice in a row, and the colours change each time.
- The floating trick text now names the spin (Aerial 180, 360 or 720).

Tested: headless. A screenshot of the burst on screen at each size.
Not tested: landing a real surf trick headless (the burst comes from the same landing code that pays out for the trick).

Rollback revision: `002e453`

## GCA V1 v1.0.74: the Hip Hugger's secret mission, the dirty cop

- There's an off-duty cop, still in uniform, at the edge of the Hip Hugger's stage, cheering and waving bills. He's there on every visit until you've finished the mission, and now and then after that.
- Walk up to him and he panics: "Please don't tell my wife I'm here" (recorded voice line).
- A new action, "Take his picture (phone)", brings up your phone. The camera flashes, the shutter clicks, and the photo you took shows on the phone screen.
- He asks "Did you just take my picture?" You then have about 4.5 seconds to get out the door. Make it and you get away with the photo.
- Too slow, and he snaps: he yells at you, pulls his gun, follows you round the club and shoots. The dancers and the crowd duck and people scream.
- When he snaps you unlock the "Say Cheese" achievement (a gold banner) and the Dirty Cop costume: cop cap, shades, gold chain, a black leather jacket over the uniform. Find it in Customize > Costumes. Until it's unlocked it shows there as a locked secret.
- GCA has its first achievements. They're saved with your settings, and some of them unlock items.
- The voice lines from v1.0.73 now play through a shared voice player, so the cop's lines can cut each other off.

Tested: headless. He spots you when you walk up and says the wife line. The phone action shows up and takes the picture (the phone opens with the photo on it). He asks about the picture, then snaps after the time runs out. He shoots and hits (9 shots, 34 damage). The achievement banner shows, the costume unlocks, and leaving the club ends the mission.
Not tested: playing it with a keyboard or a controller.

Rollback revision: `0af9f85`

## GCA V1 v1.0.73: cops and townsfolk talk (recorded voice lines)

- 20 recorded voice lines are in the game (assets/voice), played through the "NPC voices" volume, quieter with distance and panned left or right.
- Cops: a cruiser chasing your car tells you to pull over over its loudspeaker (radio-filtered). Stopped next to one with 2+ stars, it tells you to get out of the car. A cop running you down on foot yells to get on the ground. A cop warns you once before opening fire. Cops walking their beat (no stars) chat now and then.
- Townsfolk: someone who sees your gun calls it out. Someone held up, or hurt while running, begs you not to hurt them. People who start a fight shout at you. Someone you offend or keep bumping asks if you think you're funny. People standing around say a random line or talk on the phone (and stop walking while they do). Land a skate trick near someone and they cheer it ("that was gnarly" for big ones).
- Every person gets their own voice: a pitch (women and kids higher, older people lower), a tone colour, and a little extra pitch change every time they talk, so the same clip doesn't sound the same twice. At most two lines play at once, a person says one thing at a time, and each kind of line has a cooldown.

Tested: headless. All 20 clips decode in the browser. Lines play from nearby people with their own pitch and tone, the scared line fires when a person is held up, the get-on-the-ground line fires from a chasing cop at 1 star, and the loudspeaker and warning lines play.
Not tested: listening to the lines by ear, or a real police chase in a car (the cops couldn't spawn at the headless test spot).

Rollback revision: `54a83a2`

## GCA V1 v1.0.72: steal a plane at the airport

- There's a runway north of the airport hangars, with edge lights. Two planes are parked at its south end: the Skylark, a forgiving high-wing prop plane, and the Dart, a small jet that is twice as fast and needs more runway. Walk up and press E to steal one (2 stars). Both are on the town map.
- Controls: Space, A or RT opens the throttle. C, B or LT closes it, and brakes on the ground. On the ground the stick or A/D steers. Get up to speed down the runway, then pull back (S, or the stick down) to lift off. In the air, left and right bank you into a turn, forward pushes the nose down and back pulls it up.
- The flight model is arcade. Steep climbs cost speed. With your hands off, the plane eases back to level flight. Below stall speed it sinks and drops its nose, and a "STALL" warning shows. Throttle off and hands off, it glides down to a landing it can survive.
- A readout at the bottom of the screen shows the throttle, the speed and the height.
- Land gently (wings level, nose not pointing down, not dropping fast) on the runway or any flat ground, then press E to get out once you've stopped. In the air, E bails out.
- Flying into a building or the water, or landing too hard, wrecks the plane. A wreck, or a plane left far away, is back at the airport a minute later.

Tested: headless, with the flight model stepped at 60 Hz. Stealing both planes, the take-off run (the Skylark reaches take-off speed in about 5.5 s, the Dart in about 6 s, both inside the runway), lift-off, climbing, banked turns, flying level with hands off, a glide landing on the runway, and the crash when a plane overran the runway into the sea. Screenshots of the apron and of both planes flying.
Not tested: flying by hand with a keyboard or controller.

Rollback revision: `7389f3f`

## 2026-12-10 09:40 ET — Claude — Baby Battle Central: online second-round fix, shark pool fixes

- Online: after the first round, guests could get stuck on the lobby screen while the host's round started (even in a new room). The Dec 9 trampoline sync reused the snapshot key `tr`, which already carries the outlet traps. The guest crashed reading the start message of any round that wasn't Shark Attack. The trampolines now use their own key. Guests now show an error message instead of staying silently on the menu if a round ever fails to load.
- Shark Attack trampoline: gentler bounce (about 2.6 m out instead of about 5), and the landing spot is always kept inside the pool, so nobody gets thrown over a hedge or the fence.
- Pool hedges: their tops slope down toward the water (drawn as a leafy wedge). Climb or land on one and you slide into the pool within about half a second, so you can't run along them past the sharks.
- Pool level: anyone who ends up outside the yard (over a fence or through a wall) is put back on a deck (sharks back in the water).
- `window.BBC` now also exposes `Net` and `Voice` for debugging.
- Verified: two-player online test in headless Chrome with a stand-in network. Six rounds back to back (shark, battle, nerf, hide, shark, lava) start for both players. Guest movement reaches the host; bots match within 4 cm; a guest's Nerf respawn comes back armed; trampolines sync and bounce the guest; a guest can rejoin a fresh room after the host closes one. Self-tests pass in all four levels; smoke test, Nerf, lava and trampoline sims clean.
- Files: `games/baby-battle-central/index.html`.
- Rollback revision: `5632396` (main before this release).

## GCA V1 v1.0.71: steal the police helicopter

- The police station has a helipad on its roof with the police helicopter parked on it, and yellow-railed stairs up the side. Walk up and press E to steal it, which gets you a 3-star wanted level.
- Flying: the rotor spins up first. Space, A or RT climbs. C, B or LT sinks. WASD or the left stick flies toward where the camera faces, and the nose swings round into the direction you're going. Shift or X is full speed (about 145 km/h; normal is about 100). The helicopter has weight, so it builds and loses speed over a second or two and tilts into its moves. It lands on any road or roof, and E gets you out (if you're high up, you jump).
- Fly into a building fast or drop out of the sky and it blows up. A wreck, or a helicopter you leave far away, is back on the roof a minute later. It's on the town map as "Police helicopter (roof)".
- The strip club moved east (owner: "yes it should be east"). It swapped blocks with one on the east side of downtown toward the factory.
- The station now waits for the city's roads to load before it is built, so it no longer appears at the old spot for a few seconds first.
- On a phone or tablet, the settings screen has a small Code box. Type "developer" in it to open the developer window, since there's no keyboard to type it on.

Tested: headless. The helicopter is on the roof and the stairs climb to the roof height. Stealing it, spinning up, climbing to 68 m, flying, stopping, descending, landing on the street, getting out and a crash into a building all work. The strip club's new spot shows on the town map. The Code box shows on a phone-sized touch screen and opens the developer window.
Not tested: flying by hand with a controller or keyboard.

Rollback revision: `79af304`

## 2026-12-10 07:59 ET · Claude · Looting Legends v0.7.220: earn your outfit add-ons

- **Add-ons are earned:** ask the Oracle about add-ons and hunt what she names, one hunt at a time per class. Everyone starts with none earned.
- **Outfit window and Quest Log:** locked add-ons show what they need, and the Quest Log shows your hunt.
- Tested headless with simulated kills. Not tested: real play, a controller, multiplayer.
- Rollback revision: `2db0513`

## GCA V1 v1.0.70: the town rearranged, better driving and skating

- The town matches the owner's marked-up map: the bank moved a block south-east, Burger Shot moved into the grid next to it, the strip club moved to the open ground north of the city, the courthouse moved up into the downtown blocks, the police station and jail moved north into the grid, the basketball court moved into the block by Ember Crew turf, and Foster Park (gazebo, whale and skatepark) moved to the south-west point. The blocks they left are filled with the shops that were displaced.
- Driving: the path can no longer bend harder than the tyres can grip. A handbrake turn used to circle at 100 km/h on a 7 m radius; now it slides and scrubs speed. Normal cornering is about 1.2 g (1.45 g in the sports car) and bleeds a little speed instead of feeling on rails.
- Driving: letting go of the steering after a corner no longer fishtails the car back the other way, and a spinning car no longer stops dead when it goes sideways.
- Driving: a handbrake tap into a corner starts a drift that you can hold and steer with the stick. Steer into the turn for more angle and countersteer for less. Let go and the car straightens up within about a second.
- Skating: hills roll you everywhere, not just in the skatepark. Downhill you pick up speed without pushing; uphill you slow and roll back. Turns carve, so your roll follows the board a beat later and hard turns scrub a little speed. The top speed is 16 m/s.

Tested: headless driving runs at 60 Hz on a flat test world (acceleration, braking, steady turns at 20 and 38 m/s, slalom, handbrake turns at 16 and 32 m/s, drift and countersteer in the sedan and sports car, reverse), the town map and 3D views of each moved place, and skate speed on a real hill.
Not tested: how the driving feels in hand with a controller.

Rollback revision: `2e2d471`

## 2026-12-10 00:38 ET · Claude · Looting Legends v0.7.219: Alt Druid belt fix

- **Alt Druid:** red no longer comes through the belt in the jump.
- Tested headless: standing, walking, running, jumping, rolling, kicking and waving. Not tested: real play.
- Rollback revision: `d837bb6`

## 2026-12-10 00:35 ET · Claude · Looting Legends v0.7.218: Alt outfits, no pack or potions

- **Names:** the Evil Knight, Ranger, Sorcerer and Druid outfits are now called Alt.
- **Alt Druid:** the pack is gone.
- **Sorcerer and Alt Sorcerer:** the potion is gone.
- Tested headless: standing, walking, running, jumping, rolling, kicking and casting. Not tested: real play.
- Rollback revision: `f5fba2f`

## GCA V1 v1.0.69: townsfolk with minds of their own

- Up to 48 townsfolk now get a name and a little mind: fear, anger, trust, how often they've met you, who hurt them and how wary they are of cars.
- What they go through changes them. Hurt someone and they hold a grudge and come back to fight; hurt them again and they learn to either fight or run. Crimes they witness make them scared, and they start avoiding the spots where trouble happens.
- They recognise you. Someone you've hurt calls you out by name, scared people run when they see you, friendly regulars greet you, and anyone near a drawn gun runs for it.
- People who've been hit by a car keep more distance from traffic. A death nearby scares everyone around.
- Feelings fade slowly over time, and every mind is saved with your game, so the town remembers between sessions.

Tested: headless, peds got names and minds, hitting one raised anger and they turned to fight, witnessing a shooting raised fear, minds saved to settings.
Not tested: long play over several sessions.

Rollback revision: `78602ea`

## 2026-12-10 01:10 ET · Claude · GCA V1 v1.0.68: the crane pickup glitch, deadly drops, officers in every police car

- **The crane pickup:** a blue pickup truck is parked inside the junkyard gate. Get in, line its back up with the big crane, and reverse hard into the crane's tower (about 18 km/h or faster). There's no button for it. The screen tears and flickers, the crane crunches down, and it ends up jammed in the truck bed: a small crane with a leg sticking out through the tailgate that twitches now and then, like a glitch that never got fixed. Drive it anywhere. Stop, then press C (D-pad down on a controller) to work the crane from the driver's seat with the same controls as the big one (swing, trolley, magnet). Press C, D-pad down or E to drive again. Whatever's on the magnet hangs off it while you drive, including cars with people in them. If the pickup is wrecked, the crane is back in the yard, and a new pickup shows up at the gate a minute later.
- **Dropping cars on things:** a car or wreck dropped from the crane checks what it lands on.
  - A police car blows up, and so does the car you dropped on it.
  - Any other car takes a big hit.
  - A person or a police officer underneath bursts into a bloody mess: a spray of blood, red pools, and chunks in the colour of their clothes that bounce and settle, then fade after about 40 seconds.
  - You get the blame, so expect stars.
  - Kids aren't part of the street crowd, so they can never be hit.
- **Officers in every police car:** every police car (patrolling, parked or chasing) now has an officer at the wheel until they get out. Take one and you drag the officer out like any carjacking, and they come after you. That's assaulting an officer, so you get stars.
- Tested headless with these website files served locally.
  - Reversing the pickup into the crane tower moved the crane onto the truck, and C switched to crane controls. Screenshots show the glitch flash and the crane in the bed.
  - The truck crane grabbed a sedan and dropped it on a police cruiser, and both cars blew up.
  - A car dropped on a person walking in the street killed and splattered them.
- Not tested: pulling an officer out of a police car, and how the glitch looks at a normal frame rate.
- Rollback revision: `e7e42db`

## 2026-12-10 00:10 ET · Claude · GCA V1 v1.0.67: wheels on the cars that had none

- **The bare sedans:** one of the city's sedan models (14 of the parked cars) came with empty wheel arches and no wheels, so it looked like it was hovering on the road. Those cars now get four wheels, each a dark tyre with a grey hub, sized to the car and standing on the ground. Every other model already had wheels, including one whose wheels are part of the body, and those are left alone.
- Tested headless with these website files served locally.
  - I checked all 168 cars in town for wheels and found the one bare model.
  - Before and after screenshots of a green sedan show empty arches, then wheels.
- Not tested: the new wheels don't turn when the car drives (they're fixed to the body).
- Rollback revision: `7adaaa5`

## 2026-12-09 23:50 ET · Claude · Looting Legends v0.7.217: outfit colours for each piece, stars on the mage's cape

- **Colours:** the head piece, cape and outfit each take their own colour, from the grid or a colour wheel. Copy colours and Paste carry them between outfits.
- **Mage's cape:** stars and moons along the bottom in place of the splotches.
- **Evil Paladin:** the quiver sits against the back.
- **Evil Druid and Evil Sorcerer:** recolouring no longer leaves flecks on the dark fur and cape.
- Tested headless: recolouring on all eight looks, the Outfit window's colour controls, poses, and bow shots. Not tested: real play.
- Rollback revision: `7adaaa5`

## 2026-12-09 23:45 ET · Claude · GCA V1 v1.0.66: swimming

- **Swim in deep water:** deep water no longer pushes you back to the shore. Walk, fall or jump into the creek, the lakes or the sea and once it's over about chest deep you swim. You float with your head out of the water. Move to swim (about a jog), hold Shift or run to swim faster, and you slow down and drift when you let go.
- **How it looks:** while moving, you lie forward into a stroke with splashes from your hands and a wake behind you. When you stop, you tread water upright and bob gently.
- **Getting out:** swim to a shallow bank and you walk out. Swim into a dock, a pier or a low edge just above the water and you climb up onto it.
- **No boards or bikes in deep water:** skate into deep water and you bail into a swim. Ride a bike in and you ditch it and swim.
- Tested headless with these website files served locally.
  - Dropping into the creek near Foster Park started a swim, and the player floated at the surface.
  - Holding forward swam along. Screenshots show the stroke and treading water.
- Not tested: climbing onto a dock, the sea far from shore, and how it feels at a normal frame rate.
- Rollback revision: `b77efad`

## 2026-12-09 23:20 ET · Claude · GCA V1 v1.0.65: the Foster Park whale and a skatepark

- **The whale:** a big smooth white whale now stands on the creek bank by Foster Park. Its tail is toward the water and curls up over its back. It has blue eyes, side fins and a wide-open mouth facing the path. You can walk right in through the mouth, and the floor inside is pink. Low white posts with black chains ring it, with a gap in front of the mouth and a "THE WHALE" sign. The map shows it under Landmarks.
- **Foster Park Skatepark:** a fenced concrete pad near the park. It has two quarter pipes facing each other with decks and steel coping, a funbox in the middle, a grind rail and a ledge. It's on the map under Fun.
- **Skating in the park:** on a skateboard, the quarter pipes pull you back down. Ride up one without much speed and you roll back down the other way. Hit the lip fast and you launch into the air, turn round, and drop back in for an "Air + 180". Ollie onto the rail or the ledge while rolling along it and you lock into a 50-50 or a 5-0 grind with a metal scrape. The longer you grind, the more points it's worth, and it adds to the trick score when you land.
- Tested headless with these website files served locally.
  - The whale was placed on the creek bank about 35 m from the gazebo, and the skatepark on an empty lot nearby. Screenshots show both.
  - Skating at the quarter pipe at speed climbed it, launched off the lip and scored "Air + 180".
  - Dropping onto the rail locked into a grind and slid along it.
- Not tested: how it all feels at a normal frame rate, and the walk-in toast inside the whale.
- Rollback revision: `afcab4d`

## 2026-12-09 22:50 ET · Claude · GCA V1 v1.0.64: right-stick skate tricks, scrapes when you fall, bikes you park

- **Skate tricks on the right stick:** on a controller, skating now works with flicks of the right stick, in the style of skate games. Pull the stick down then flick it up to ollie. Flick up-left for a kickflip and up-right for a heelflip. Flick up then down for a nollie. Roll it from down through left and up for a tre flip, or through right and up for a varial. Flick straight left or right for a shove-it or a frontside shove-it. A flick in the air adds a flip or a shove to the jump you're already in. The camera follows behind the board while you skate, and a help tip shows the first time. Keyboard and touch controls work as before.
- **Falls leave scrapes:** when you bail off the skateboard or wipe out on a bike, you land hard. Your arms, hands, legs, back or face get red scrapes, and your shirt or pants can rip, leaving a ragged hole. The harder the fall, the more marks and the more health it costs (about 3 to 18). A message says what you scraped and ripped. The marks fade after about five minutes, and they clear when you die or heal up a lot.
- **Bikes park like vehicles:** a bike no longer goes into your backpack. When you get off, it stays leaning where you left it, and it's still there next time you play. Walk up to it and press use (E or Y) to ride it. Pressing the bike key with your bike far away tells you how far away it's parked. A bike you buy or pick up is parked next to you.
- Tested headless with these website files served locally.
  - All ten right-stick patterns gave the right trick, and a flick on the ground popped a kickflip.
  - Getting off a bike parked it, walking up showed "Ride your bike", and riding off and stopping parked it in the new place.
  - A hard bail put 8 scrapes and rips on the hero and took health to 66. A screenshot shows a ripped knee and a scrape on the back.
- Not tested: a real controller, and how the tricks feel at a normal frame rate.
- Rollback revision: `98fa008`

## 2026-12-09 22:40 ET · Claude · Looting Legends v0.7.216: Paladin quivers show your arrows

- **Quivers:** the Paladin and Evil Paladin quivers are empty unless you carry arrows. The arrows in them disappear as you shoot. The quiver now hangs upright on the right side of the back and stays there in the dodge roll.
- **Green cloak:** the old quiver's torn cloth and the jagged shelf at the elbows are gone, and the hem is narrower.
- **Green hood:** a cloth lining keeps the head from showing in a jump.
- Tested headless: real bow shots empty the quiver from 6 to 0, and both Paladins were rendered in the animations. Not tested by hand in a normal browser.
- Files: `games/looting-legends-playtest/index.html`, `ranger_cloak.glb`, `evilranger_cloak.glb` and `ranger_hood.glb` in its `assets/outfits`.
- Rollback revision: `210e5bc`

## 2026-12-10 03:30 ET · Claude · GCA V1 v1.0.63: street gangs with their own turf

- **Three gangs, all GCA's own:** the **Ember Crew** (orange), the **Tide Runners** (teal) and the **Static Kings** (magenta). Each holds a quarter of town. The quarter where you start has no gang. The map shows each turf under a new red "Gang turf" group.
- **Their look:** on a gang's turf, about half the people out walking are members. They wear the gang's colour on top and a dark shade of it below, plus a sock hat with a bobble (Ember Crew) or a bandana tied round the head (Tide Runners). The Static Kings wear either. Now and then a rival crew wanders over the line.
- **Turf wars:** when members of rival gangs see each other within about 24 m, they pull pistols and shoot it out with tracers and gunshots. Their crew-mates near by join in, everyone else runs, and animals scatter. Gang bullets only hit the gangster they're aimed at, so bystanders (and kids) never get hurt. The winner shouts something like "That's our turf!".
- **Mess with one, meet them all:** hit or shoot a member and every member of that gang within 30 m pulls a pistol on you. They keep about 11–13 m away and shoot (5–9 damage a hit, half that in a car, worse aim the faster you move). They give up once you're over 42 m away or after about 20 seconds.
- Tested headless with these website files served locally.
  - Turfs were placed in three quarters of town, away from the start.
  - Members spawned in their colours with hats; a screenshot shows an Ember Crew member in a bobble hat.
  - An Ember Crew member next to a Tide Runner started a shoot-out, and two more Ember members joined.
  - Hitting a member turned three Ember members on the player.
- Not tested: how the shoot-outs look and sound at a normal frame rate.
- Rollback revision: `93ef7c9`

## 2026-12-10 03:05 ET · Claude · GCA V1 v1.0.62: get in cars on touch, a first-game sky drop, a dev reset for skills and level

- **Touch: get in and out of cars:** touch controls had no button for the use action (E on a keyboard, Y on a controller), so you couldn't tap your way into a car. Now a round yellow button appears above Slash, left of Jump, whenever there's something to do. It says **Get in** next to a car, **Exit** while driving, and **Use** for everything else (talk, pick up, buy, open). The prompt in the middle of the screen can be tapped too, and on touch it reads "Tap" instead of a key.
- **Drop in from the sky:** the very first time a player enters Glitch City, they start about 150 m up and skydive down, Fortnite style, with rushing wind. Moving steers the fall. About 45 m over the ground a striped glider pops open and you float down the rest of the way, then "Touchdown!". It happens once per player.
- **Dev menu:** the developer window's Lab tab has a **Reset all skills & level** button. Press it twice to confirm. It puts you back to level 1 with 0 experience, no spare points, and every skill back to its start (10). There's also a **Drop in from the sky** button to replay the skydive.
- Tested headless with these website files served locally.
  - On a phone-sized touch screen, standing by a car showed "Get in" and "Tap Drive the sports car". Tapping the button got in, it changed to "Exit", and tapping again got out. Screenshots show the button clear of the other buttons.
  - A fresh player started 150 m up, fell, opened the glider near 45 m, and the first-drop flag was saved.
  - Reset took a level-8 player with fist fighting at 14 back to level 1 with 0 experience and fist fighting at 10.
- Not tested: a real phone, and how the skydive feels at a normal frame rate.
- Rollback revision: `da6401e`

## 2026-12-10 02:45 ET · Claude · GCA V1 v1.0.61: pet ragdolls, a walk-in police station, a simpler Select menu, steadier driving

- **Cats and dogs ragdoll:** punching, kicking, batting, shooting, blowing up or running over a cat or dog now throws it as a ragdoll. Its body, legs, tail and head flop and tumble, bounce off the ground and walls, then it lies still for a moment, gets up and runs off. It's cartoon style: no blood, and they always get back up. This replaces the old canned flip when a car bumped one.
- **Witnesses fight back:** if anyone can see you hurt a cat or dog (within about 25 m, with no wall in the way), they come at you and shout ("You monster!", "Leave it alone!"). If you're in a car, they come for the car. Kids just run. A cop who sees it gives you a star for animal cruelty. A car hitting a pet only counts against you when you're the one driving.
- **Select menu:** the inventory no longer shows the amulet, helmet, pack, weapon, armour, shield, ring, legs, safe and shoes slots. It shows your money, your experience (level and XP bar) and your backpack. The quest log button moved off it (it's on Shift+M), and so did the food bar. The Map, Skills and Skill Tree tabs are still at the top.
- **Police station:** the police booth is now a real station you can walk into. It has a doorway on the road side, a lobby with a front desk, a bench, a notice board and a ceiling light, and a ★ POLICE ★ sign over the door. It stands on a free lot near the old booth, set back from the road. If the town's roads load in after it was placed and one runs through it, it moves. When you're released from jail, you come out on its front steps, so you no longer appear inside the sign pole. The blue POLICE sign stands beside the steps on a taller pole, with the sign higher up it. Drop-offs, impounds and the map marker use the new spot.
- **Steadier driving:** the rear tyres hold on better unless you start a drift. The tyres lose less side grip under power, the stability help steps in sooner and harder, and the steering turns in a little more gently and has a bit less lock at speed. Grip now blends smoothly between road and kerbs or grass instead of dropping all at once. A left-trigger drift now needs a firm brake and real steering, so an ordinary brake into a corner stays planted. The chase camera only swings toward the slide during a real drift, and otherwise stays behind the car.
- Tested headless with these website files served locally.
  - A dog and a cat hit near people went limp, flew, landed in a heap, lay still, then got up and ran. A witness turned to fight.
  - The Select menu showed only money, experience and the backpack.
  - The police station was built clear of every road. Its doorway is open all the way through to the back wall, and its front wall is solid. A screenshot shows the outside, the inside and the release spot on the steps.
  - Driving: a full-throttle slalom held at most 5° of slip in a sedan and 2° in a sports car, and a handbrake drift still held about 32°.
- Not tested: real-time feel on a controller, and the ragdolls at a normal frame rate.
- Rollback revision: `70ec4a9`

## 2026-12-10 01:55 ET · Claude · GCA V1 v1.0.60: skateboard on a controller, radio as the game music, no walking in the water

- **Skateboard on a controller:** on a controller, Y is the button for picking things up, so it never got you on the board. Now you hold Y on foot for about half a second to hop on your skateboard, and hold it again to put it away. If you only own a bike, holding Y gets the bike out. A quick tap of Y still picks things up. The "you got a skateboard" messages now say "controller: hold Y". On the keyboard, Y works as before.
- **The car radio is the game music:** when you get in a car, the GCA theme fades out and only the radio plays. It fades back in when you get out. The radio's volume now follows the Music slider in settings and changes right away. The default of 0.2 gives the same level as before.
- **No walking in the water:** people and animals in town no longer walk or spawn in water. Over on the Kokomo Island beach side they can still wade at the water's edge.
- Tested headless with these website files served locally. A skateboard picked up off the ground was owned straight away. Keyboard Y got on the board and put it away. A simulated controller holding Y got on the board. In a car, the theme faded to 0 and the radio played at 0.32. With the Music slider at 0.5, the radio went up to 0.8. Out of the car, the theme came back. All 1,934 water spots in town were blocked, 221 of 340 beach samples stayed walkable, and no people or animals stood in the water. Not tested: a real controller, and how the music fades sound.
- Rollback revision: `5fc5e3a`

## 2026-12-09 23:00 ET · Claude · GCA V1 v1.0.59: Glitch City General hospital

- **A hospital in town:** Glitch City General stands on a free lot downtown, with its doors facing the road. It has a red EMERGENCY porch with glass doors, a big GLITCH CITY GENERAL sign and red crosses on the front, a helipad on the roof and an ambulance parked by the entrance. The building and the ambulance are solid.
- **Wake up there:** when you die in town, you now get up at the hospital doors instead of the safe house, with a medical bill of 10% of your cash (0 minimum, 50 maximum, nothing if you're broke). Outside town, nothing changes.
- **On the map:** the hospital has its own red ✚ marker and a "Hospital" group at the top of the list.
- Tested headless with these website files served locally: the hospital was built on its first try, facing the road, and looked right from above. A forced death woke the player at its doors with "Medical bill: $50" from $500 cash. The map showed the marker. No console errors. Not tested: the hospital in multiplayer (every player builds the same lot, since the lot search is the same).
- Rollback revision: `7b6340e`

## 2026-12-09 22:20 ET · Claude · GCA V1 v1.0.58: speed feel, tire smoke and skid marks

- **Wider view at speed:** the field of view opens up as you go faster, by up to 13° at top speed and 7° more on boost, then eases back when you slow down.
- **Road rumble:** above about 45 km/h the camera has a fine vibration that grows with speed and gets stronger while the tires are sliding. Turning off "Camera shake" in settings turns it off too.
- **Hits you can feel:** hard landings off jumps and crashes above about 18 km/h jolt the camera, scaled by how hard you hit.
- **Drift camera:** at speed the chase camera points partly along the way the car is actually travelling, so in a drift you see the car sideways. It also swings round faster the faster you go.
- **Tire smoke:** sliding, locking the brakes, handbrake turns and sports-car burnouts puff smoke from the rear wheels. It drifts, grows and fades.
- **Skid marks:** black rubber marks are left on the ground wherever a car slides or locks up, including other cars within 80 m. The last 700 marks stay, and the oldest are reused.
- Tested headless with these website files served locally: a car entered in town and driven with real physics steps. Accelerating to 90 km/h widened the view, and a handbrake into throttle drift held 28 to 32°, left 102 skid mark pieces and kept 22 puffs of smoke going. Both were seen in a screenshot. No console errors. Not tested: how the rumble and view widening feel at a real frame rate.
- Rollback revision: `7dda2bc`

## 2026-12-09 21:40 ET · Claude · GCA V1 v1.0.57: driving physics overhaul

- **New tire model:** each car now has front and rear tires with their own grip. The grip runs out at the limit, and weight shifts onto the front under braking and onto the back under power. Brake into a corner and the nose bites. Floor it mid-corner in a sports car and the tail wants to come round.
- **Cornering:** cars hold about 1.2 g on the road (more than real cars, like an arcade racer). Pushing past that makes the car run wide, not spin. A stability assist keeps the car from spinning on its own, but stays out of the way once you start a drift on purpose. Grass and dirt have about 70% of the road's grip and slow you down more.
- **Steering:** it turns in quickly and comes back to centre faster. Full lock narrows with speed, so it's twitchy when parking and steady at 150 km/h. Below walking pace and in reverse it steers like a normal car, with no sliding.
- **Drifting:** start a drift with the handbrake or with the left trigger plus steer at speed. It then holds at about 30° for as long as you stay on the throttle and keep steering, and the throttle keeps your speed up through it. Let go of the steering and it straightens out. The front wheels counter-steer a little on their own while you slide.
- **Handbrake turns:** a quick handbrake flick at speed now swings the car round about 160° and drives out.
- **Brakes:** stopping power is about half of the old 2.5 g. A stop from top speed now takes about 2.4 seconds instead of 1.4, so braking points matter.
- **Suspension:** the body rolls in corners and dips under braking with a little springy overshoot, instead of tilting stiffly.
- Measured in a test harness with no world around the car: 0 to 100 km/h in 2.9 s (sedan) or 2.2 s (sports car), top speeds of 139 to 162 km/h by type, and 1.2 to 1.6 g held in full-lock turns at 36 to 144 km/h with no spin. A slalom at 100 km/h stayed under 8° of slide, a brake-and-steer drift held 31 to 33° for 3 seconds, and both drifts straightened out about a second after the steering was let go. A 10-second drive in town with a car entered for real had no glitches. Not tested: the feel with a real controller.
- Rollback revision: `e41a3fc`

## 2026-12-09 20:04 ET · Claude · Looting Legends v0.7.215: pirate hat, Evil Paladin cloak and Evil Druid mantle refits

- **Pirate hat:** back to the uploaded hat's shape at one even scale, lower on the head, and the head no longer comes through the front or top. A sliver hole under the crossbones is closed.
- **Evil Paladin cloak and Evil Druid mantle:** both hang from the shoulders like the uploaded models, without the flat shelf at the elbows.
- Only these three models and the version number changed.
- Tested headless: 11 animations for each piece, and the pirate hat on all 8 looks. Not tested: real play, phones, first person.
- Rollback revision: `6c2384e`

## 2026-12-09 20:30 ET · Claude · GCA V1 v1.0.56: the town map

- **Press M for the map:** a full-screen map of Glitch City and Kokomo Island, drawn from the real ground, water, roads and buildings. Drag it (or use the arrow keys or WASD) to scroll around, and zoom with the mouse wheel or the + and − buttons. "Find me" jumps back to you, and the white arrow shows where you are and which way you're facing. The game pauses while the map is open. M, Esc or the ✕ closes it.
- **Places marked (30):** the golf course, the bowling alley, both strip clubs, jet skis, surfboards and boats, both basketball courts, paintball, the police station and jail, the bank, the courthouse, the safe house, the gun shop, both Shred Shacks, Burger Shot, Markland Mall, the junkyard, the factory, the airport, the school, the IU Kokomo campus, Foster Park, the gas station and the stunt ramps. They're grouped in a list on the right. Click a place in the list or on the map to jump to it and highlight it. Easter eggs stay secret.
- **Controller:** open the inventory (View) and pick the Map tab. In town, that opens this map. The left stick scrolls, the triggers zoom and B closes.
- **Quest log** moved to Shift+M (and the Quest log button on the map). The HUD hint now reads "Map [M] · Quests [Shift+M]".
- There is no hospital in the game yet, so the map doesn't show one.
- Tested headless with these website files served locally: M opened the map with all 30 places, scrolling and zooming worked, clicking Glitch Greens in the list jumped to it, Esc closed it and Shift+M opened the quest log. No console errors. Not tested: a real controller.
- Rollback revision: `7137e5f`

## 2026-12-09 19:40 ET · Claude · GCA V1 v1.0.55: drifting, stunt ramps, car sounds, cop cars

- **Left trigger drift:** the left trigger (or S) is still the brake, but braking hard while steering at speed now lets the back of the car step out into a slide. The brakes ease off while you slide, so you carry speed round the corner. The handbrake drift is unchanged. The tires now screech for as long as the car is sliding, not just once at the start.
- **Ramps and jumps:** cars keep their upward speed now, so driving fast off the top of a ramp or a crest sends the car flying, nose up then down, with a thump on landing. Driving doesn't push or steer much in the air. Up to five yellow-and-black stunt ramps sit on open lots round town, each lined up with a road for the run-up and a clear landing beyond. A jump with about a second of airtime pays a little cash and shows the distance.
- **Engine sounds:** engines are about half as loud. The diesel start and the rumbly muscle-car idle are now only for trucks, buses and sports cars. Everyday cars use a smoother engine sound, and each kind of car has its own pitch (compacts highest, trucks lowest).
- **Police cars:** on some cruiser models the flashing lamps covered the whole roof as big red and blue blocks. Those now get a slim light bar on the roof instead. Models that have a proper light bar keep it.
- **Crowd chatter:** the background noise of people talking is about a quarter as loud as before.
- Tested headless with these website files served locally: a car sent up a stunt ramp at 26 m/s left the ground, flew about a second and 3 m high, and landed. The cop cars were looked at up close and the ramps from the run-up. No console errors. Not tested: how the drift and the new sounds feel with a real controller and speakers.
- Rollback revision: `b7a195b`

## 2026-12-09 18:40 ET · Claude · GCA V1 v1.0.54: speed fix, riders, jail wall, building walls

- **Runs faster.** The last few updates had raised the number of lights in the scene from 14 to 31, and every light costs every pixel on screen even when it's off. The bowling alley now has 2 lights that are only on while you're inside (its neon is now glowing strips). The crane, the UFO, the alley lamp and the ghost now glow without real lights. Street lamps, headlights and cave lights are switched fully off by day. In the town by day, lit lights went from 14 to 4.
- **Riders:** at most one skater and one cyclist in town at a time. Each one belongs to one person, who keeps the ride until you knock them off it (or hurt, arrest or rob them). Being startled or running away no longer makes them hop off. A new rider only turns up a couple of minutes after one is lost, out of your view. Skaters now stand side-on on the deck with feet apart, knees bent and arms out, leaning into turns and kick-pushing now and then, instead of walking with a board on their feet. Cyclists no longer walk in the saddle either.
- **Jail:** the flashing square on the cell wall (the glitchy spot you can phase through) is now a calm shimmer of broken pixels instead of a strobing block.
- **Building walls:** town buildings' hit boxes are now built from each model's real walls at street level, with the roof edge, awnings and signs counted separately above head height, and kerbs and steps under half a metre left out. In a sample of 200 or so rays toward buildings, the average invisible gap in front of a wall dropped from about 1.1 m to 0.3 m.
- Tested headless with these website files served locally: light counts before and after, the skater and cyclist (forced to spawn) seen up close, and building gaps measured against the old version. No console errors. Not tested: real play at full frame rate.
- Rollback revision: `a789c66`

## 2026-12-09 17:39 ET · Claude · GCA V1 v1.0.53: six easter eggs around town

- **Six hidden scenes** to stumble on, in the spirit of open-world easter eggs. Each one pays $50 the first time you find it, with a toast that counts how many you've found (x/6). Finds are saved.
  - **The Abduction** (at night, in an open field at the edge of town): a UFO with blinking lights hovers over a farmer stuck in its tractor beam, yelling for help. Get close and he's pulled inside, and the saucer streaks off. A crop circle is left behind until the next night.
  - **Dead End Alley** (a brick alley off a downtown street): three hunched figures are eating someone under a flickering light, with crunching noises. Get close and they turn, stand up and come after you as real ghouls (the Looting Legends ghoul model). The scene comes back about 10 minutes later.
  - **Moonie on the Roof:** Moonie the cow from Moonie's Fun Farm is somehow on top of a tall downtown building, mooing. Get up there to find her. She's built from scratch to match the Moonie look (white with black spots, pink snout, bell).
  - **The Lady by the Lamp** (after midnight until 4 AM, at a lamp post): a pale see-through ghost turns to watch you, whispers a line, then fades away.
  - **Glitchsquatch** (dawn and dusk, at the edge of town): a big hairy figure ambles about. Get close and it bolts, leaving footprints.
  - **The Glitch:** a man T-posing and spinning high above a crossroads, flickering with a wireframe double. Look up.
- Tested headless with these website files served locally. Every scene was found by walking up to it, with the time of day forced for the night, dawn and after-midnight ones. All six were found and paid, the alley turned into three hunting ghouls, the UFO left with the farmer, and the ghost faded out. No console errors. Not tested: real play at full frame rate.
- Rollback revision: `cab8a91`

## 2026-12-09 15:57 ET · Claude · GCA V1 v1.0.52: the junkyard

- **Crusty's Salvage** is a fenced scrap yard at the edge of town, with its gate facing the road. Inside are about 30 rusty wrecks in rows and stacks up to three high, an office trailer with the yard boss, a car crusher and a yellow sorting pad.
- **The magnet crane:** press E at the ladder to climb in. Left and right swing the boom, and up and down run the trolley in and out. Jump or attack drops the magnet: it grabs the top wreck, or any car under it (even one off the street), and lifts it. Press again to let go. If the boom is still swinging when you let go, the car flies. Wrecks stack where they land. E climbs back down.
- **The crusher:** drop a wreck or a car into it and the press flattens it, for $15 each. Fresh wrecks get dropped off by the gate now and then.
- **Odd jobs:** ask the yard boss for work. Jobs are: crane 3 wrecks into the crusher ($90), move the 3 wrecks with orange arrows onto the sorting pad ($80), or pick up 6 pieces of scrap around the yard ($50). Progress shows on screen, and you get paid when the job is done.
- **Fixer-uppers:** some wrecks have a green "FIXER-UPPER" tag, and one usually starts buried in a stack. Use the crane to lift the cars off it, then walk up and press E to fix it ($150, about 6 seconds, stay close). It turns back into its real paint and becomes a car you can drive away. A new fixer-upper turns up every few minutes, two at most.
- Tested headless with these website files served locally: the yard was built on a free lot and the crane lifted the top wreck. A wreck was crushed for +$15, and a wreck was flung 51 m and landed. A street car was picked up and set down, the boss handed out jobs, and fixing a fixer-upper added a drivable car. No console errors. Not tested: real play at full frame rate, and the crane in multiplayer (other players see cars move but not the crane itself).
- Rollback revision: `7d54f9a`

## 2026-12-09 14:15 ET · Claude · GCA V1 v1.0.51: golf at Glitch Greens

- **Glitch Greens clubhouse** is a white building with a green roof and a flag on the Kokomo Beach strip, near Glitch Lanes. E at the door takes the shuttle up to the course.
- **The course** is nine original holes up in the sky, par 35: three par 3s (one is an island green), four par 4s and two par 5s. They have fairways, rough, sand bunkers, ponds and a creek, lots of trees, and sloping greens with arrows that show the break. Each tee has a sign with the hole, par and yards. Walk to the first tee and press E to play 9 holes ($10). The shuttle sign takes you back to town.
- **The swing** is a three-click meter. Click once (Jump or attack) to start it, again to set the power, and a third time in the white impact zone. Click early and it hooks, late and it slices. Miss the zone and it's a duff. Hold up or down during the swing for topspin or backspin, and left or right to curve the ball.
- **Clubs:** Driver (from the tee only), 3 Wood, 5 Iron, 7 Iron, 9 Iron, Wedge, Sand Wedge and Putter. The game picks a club for you, and up/down changes it. Left/right aims, and a ring shows where a full shot lands. On the green, the putter's range changes from 6 to 48 metres.
- **Conditions:** wind changes every hole and shows on a compass. Rough and sand cut your distance, and trees knock the ball down. Water costs a stroke with a drop where the ball went in. Out of bounds costs a stroke and you play again from the same spot.
- **Scoring:** the camera follows the ball with a trail. Each hole ends with "Birdie!", "Par" and so on, plus a scorecard. A hole-in-one pays $100. Finishing the round pays more the lower you score (36 pays $30), and your best round is saved.
- **Multiplayer:** other players on the course see your ball fly and roll.
- Tested headless with these website files served locally. A scripted golfer played full rounds and shot 36. Also checked: the island green, putting, the meter, the camera, and the drive's carry and roll (about 230 yards plus roll). With two players, the second player saw the first one's ball in flight. Fixed along the way: an empty line in the scene had been stopping other players' characters from loading. No console errors. Not tested: real mouse, keyboard and touch play at full frame rate.
- Rollback revision: `00c74fc`

## 2026-12-09 13:05 ET · Claude · GCA V1 v1.0.50: Shred Shack, boards and bikes to find or steal, gun shop, start with a bat

- **You start with only a baseball bat.** Every gun now has to be bought, and the weapon wheel only shows weapons you own. Old saves keep their skateboard and bike if you'd already used them.
- **Glitch Guns & Ammo** is a downtown shop. E at the door opens the counter. Guns cost $250 for the Glock up to $4,000 for the launcher, and grenades are $150 and charges $250. Each gun takes its own ammo, sold in packs. Guns no longer have endless ammo: the HUD shows rounds in the gun and rounds in reserve, and you can't reload with an empty reserve.
- **Shred Shack** extreme sports shops sell skateboards ($60), bikes ($120) and surfboards ($80). There's one on Kokomo Beach and one downtown, each with a clerk and the gear on the counter. Y (skateboard) and Shift+Y (bike) only work once you own one, and the 🛹 and 🚲 buttons stay hidden until then.
- **Find them around town:** a few skateboards and bikes are left lying around the streets for you to pick up.
- **Riders:** some people skate or bike down the street, and surfers ride the waves at Kokomo Beach. Punch a skater or cyclist off their ride and they drop it, so you can take the board or bike. If you already own one, you pawn the extra for $20.
- **Your own surfboard:** stand at the water's edge and press E to paddle out. The surf rental is free if you own a board.
- Tested headless with these website files served locally: a fresh start had only the bat and the shops were built. Y was refused until a skateboard was bought, then worked. In the gun shop, buying a Glock and a grenade worked and charged the right price. Picking an unowned AK was refused. A board was found lying in town. A skater was knocked off, dropped the board, and taking it gave ownership. No console errors. Not tested: surfers up close and real play at full frame rate, where riders appear every few seconds.
- Rollback revision: `8dd04f4`

## 2026-12-09 11:00 ET · Claude · GCA V1 v1.0.49: bowling at Glitch Lanes

- **Glitch Lanes** is a blue bowling alley with a big glowing pin on the roof, on the Kokomo Beach strip next to the basketball court. E at the door takes you inside: a neon-lit alley with two lanes. The left lane is yours; the right one is set up for show.
- **Bowling:** walk up to the left lane and press E ($5 a game). Move left and right to line up, then Jump or attack to bowl. Hold left or right while the ball rolls to hook it. The ball can go in the gutter, and pins knock each other over. A game is ten frames with real scoring: strikes, spares and the extra balls in the tenth frame. A scoreboard at the top keeps track, and the game pays $1 for every 10 points. E quits a game, and the Exit sign takes you back outside.
- Tested headless with these website files served locally: entering, starting a game and bowling full games. One game scored 205 with strikes, spares and a tenth-frame bonus ball. Scoring was checked separately: a perfect game is 300, all spares on 5s is 150, all 9s is 90. No console errors. Not tested: real play at full frame rate.
- Rollback revision: `10ab6fe`

## 2026-12-09 10:55 ET · Claude · GCA V1 v1.0.48: street racing

- **Two races**, each with a checkered start pad on the road and a sign showing your best time:
  - **The Loop:** all the way round the highway loop, 17 gates. Par 1:35, $250 for beating it.
  - **Route 73 Sprint:** from downtown over the bridge to Kokomo Beach, 6 gates. Par 0:26, $120 for beating it.
- **How to race:** drive any car onto a start pad and stop. After 3-2-1-GO, drive through the glowing gates in order. The next gate is bright and the one after it is grey, and the last one is gold. A timer at the top shows your time, which gate you're on, your best time and how far away the next gate is. Finishing pays 20% of the prize even if you miss par, and your best time is saved. Getting out of the car ends the race.
- **Multiplayer:** everyone in your game sees when you start a race and what time you finish in.
- Tested headless with these website files served locally: both races build from the map's road data. A race starts on the pad, the gates clear in order, and finishing pays out and saves a best time. No console errors. Not tested: driving a whole race at full frame rate.
- Rollback revision: `bb59592`

## 2026-12-09 10:52 ET · Claude · GCA V1 v1.0.47: bikes

- **A BMX bike, anywhere:** press Shift+Y or the new 🚲 button to pull out a bike, and press it again to put it away. Right-click the 🚲 button for another colour (seven to pick from).
- **Riding:** hold a direction to pedal and steer, and hold Shift to pedal hard (up to about 13 m/s, faster than skating). Pull back to brake. Jump bunny-hops. Steer in the air to spin, and land a clean 180, 360 or more for a few bucks. Slam into a wall at speed and you wipe out.
- The bike and the skateboard swap: taking one out puts the other away. Changing skateboard designs moved to right-clicking the 🛹 button, since Shift+Y is the bike now.
- Other players see your bike, in your colour.
- Fixed the time on the v1.0.46 entry below. It was logged ahead of time.
- Tested headless with these website files served locally: pulling out the bike, pedalling hard (34 m in four seconds, top speed 13 m/s) and a bunny-hop. No console errors. Not tested: real play at full frame rate, phones.
- Rollback revision: `2b0cb81`

## 2026-12-09 10:49 ET · Claude · GCA V1 v1.0.46: speedboats and water skiing at Kokomo Beach

- **Speedboat ($40):** it's moored by the dock at Kokomo Beach. It's bigger and heavier than a jet ski: slower to turn, top speed about 25 m/s, and it hops waves when you hit them fast. E near the dock or the beach gets you off, and it waits where you left it.
- **Water skiing ($20 a run):** at the "Water Ski" sign halfway down the dock. A driver in an orange tow boat pulls you round a loop in the channel on a rope. Steer left and right to swing out wide and cut back across the wake (+$2 a crossing). Press Jump while you're on the wake for air (+$8). A run is two laps, about a minute and a half, and pays out at the end. Hit a pier or the shore and you wipe out. E lets go of the rope. Either way you end up back on the dock.
- Other players see your speedboat, or you on skis behind the tow boat.
- Getting off a boat now looks farther for dry land, up to 14 m, because the boat's nose stops it a few metres from the beach.
- Tested headless with these website files served locally: renting the speedboat, driving out, coming back and stepping off onto the sand all worked. So did a full ski run (steering across the wake, a jump, both laps, paid and back on the dock). No console errors. Not tested: real play at full frame rate.
- Rollback revision: `bddf099`

## 2026-12-09 10:42 ET · Claude · GCA V1 v1.0.45: multiplayer with cars, boards, jet skis, balls and gunshots

- **Multiplayer is easy to find:** a new 👥 button on the right opens Menu → Multiplayer. One player presses Host and reads out the room code, and friends type it in and press Join. While you're in a game, the button shows how many people are playing. The page's text now describes GCA instead of Looting Legends.
- **GCA has its own rooms:** room codes used to share Looting Legends' room names, so the two games could collide. They don't now.
- **You see what your friends are doing,** not just them walking:
  - The car they're driving moves on your screen too, and nobody else can jump into it while they drive.
  - Their skateboard, their jet ski or surfboard, and the basketball or football they're holding.
  - Balls they shoot or throw fly and bounce for everyone. Only the thrower gets paid for a bucket.
  - Their gunshots: a tracer and the bang, quieter far away.
- Joining now waits up to 40 seconds for the host instead of 15, so slow computers and networks have time to connect.
- Tested headless with these website files served locally: two players in one browser, with PeerJS's own server running locally because this test machine can't reach the public one. Host and join worked. The joiner saw the host's car move to the same spot and heading, with the host hidden inside it, saw the ball in the host's hand, and saw the host's shot fly (not counted as theirs). No console errors. Not tested: two real computers over the internet using the public PeerJS server, which works the same way as before.
- Rollback revision: `ddbe3a4`

## 2026-12-09 09:05 ET · Claude (Fred's Claude, for Freddy) · Looting Legends v0.7.214: pirate hat refit, the jester hat, Tibia-style outfit colours

- **Pirate hat:** Levi's original hat at one even scale (0.72), no more stretched-down back; tilted back 6° and set on the head. Fits every class look; nothing pokes through in any animation.
- **Jester hat (new):** three floppy points with bells, purple and pink. Pick it in the Hat row (No hat / Pirate hat / Jester hat); open for testing like the pirate hat.
- **Outfit colours:** the Outfit window has a Colours section: Head, Body, Pants, Shoes, Reset and a 133-colour palette, Tibia style. Only each area's main colour family changes (the Knight's blue cloth and plume, the pirate hat's feather, the jester hat's purple), so steel and gold stay. Changes show live, are saved per look, and Cancel undoes them.
- Tested headless: both hats on all 8 class looks and through 11 animations (body painted to show any skin: none pokes through); colours on all 8 looks and both hats; the Colours section recolours live and saves; no page errors. Not tested: real play, phones, other players seeing your colours.
- Rollback revision: `11790cd`## 2026-12-09 04:55 ET · Claude · GCA V1 v1.0.44: Kokomo Beach, the Hip Hugger's new home, jet skis, surfboards and hoops

- **Kokomo Beach:** Route 73 is open. The "west island coming" barriers are gone, and the road ends at a new beach strip on the west island's east shore, across the bridge from downtown. The map file now has a sand beach that slopes gently into the water. Built on top of it: palm trees, beach umbrellas and towels, a lifeguard tower, a "Kokomo Beach" welcome sign, the Wave Rentals shack and a dock. The rest of the west island is still plain grass, saved for later.
- **The Hip Hugger moved to the island:** it has a new building at the road end with a neon front, a marquee, the velvet rope and a paved lot. Inside, it's the same club as before. The old downtown building is just a building now.
- **Jet skis and surfboards:** rent them at the end of the dock ($25 for a jet ski, $10 for a surfboard). Steer with the stick or WASD, and hold Shift for full speed. Jump hops the jet ski when it's going fast, and big air pays a few bucks. Swells roll in toward the beach: catch one on the surfboard and it carries you in, and Jump on a swell pops an aerial. Ride a wave long enough to earn a little. E by the dock or the beach hops you off. Your rental waits where you left it, and goes back to the dock if you wander far away.
- **Basketballs and footballs:** there are two courts, one at Kokomo Beach and one in town near Foster Park. Grab a ball from the rack, then attack to shoot when you're facing a hoop. Close shots are easy, and from past the 3-point line a basket is worth 3. Footballs go in too, if you're lucky. Away from a hoop, attack just throws the ball; footballs go much farther. Basketballs dribble while you run. Balls bounce, roll, float on water, rattle off the rim and the backboard, and bonk people: no damage, they just yell and run. Walk up to any loose ball to pick it up. Each basket pays $2 a point.
- Tested headless with these website files served locally: the beach, club, dock and both courts build. A jet ski rental, riding out, beaching and hopping off all work, and so does surfing. Twenty shots from each spot went in 20/20 from 1.5 m, 14/20 from 4 m and 10/20 from 7.5 m (before slightly lowering the long-range odds). Entering and leaving the new club work. Not tested: real play at full frame rate, phones.
- Rollback revision: `dea3257`

## 2026-12-09 04:22 ET · Claude · GCA V1 v1.0.43: city ambience, screams and explosion sounds

- **Background sound** that fades in and out with where you are:
  - Downtown street noise all over the city. It's softer in a car and at night.
  - People chatting when a crowd is round you.
  - Kids playing near the school playground in the daytime.
  - Police radio chatter near cops, louder when you're wanted.
  - The police helicopter's rotor when one is overhead.
  It all goes quiet inside the jail, the bank, the Hip Hugger and Paintball Park.
- **Screams:** people scream when they panic or get hurt. There's a man, a woman, a frantic scream and a scared yelp, never the same one twice in a row, with a short cooldown so a crowd doesn't become a wall of noise.
- **Gore and blasts:** a blood splat when someone's head pops, and a squelchy burst when people are caught in a blast. A grenade or rocket blast adds a retro pop, and a car blowing up plays the car-explosion sound.
- These are the owner's 15 uploads, made into 13 game files (two uploads were exact duplicates), trimmed, made mono, loudness-matched and compressed: about 2.2 MB in all. The sources are listed in `assets/gca-audio/AMBIENCE_CREDITS.md`. Everything follows the sound-effects volume.
- Tested headless with these website files served locally: the street and kids sounds playing by the playground, and a scream playing. No console errors. Not tested: listening in real play.
- Rollback revision: `23bb330`

## 2026-12-09 04:25 ET — Claude (outfit refit) — Looting Legends v0.7.213: Evil Ranger cloak at the original model's shape, corners rounded

- The Evil Ranger cloak is the owner's EvilRangerAddon3 at one even scale (0.646) over the v0.7.207 base, cloth pushed only outward, live texture kept, and the flared bottom corners rounded off like the other capes. Owner-approved ("evil ranger is good"). EVIL RANGER DONE (live hood kept).
- Files: `games/looting-legends-playtest/assets/outfits/evilranger_cloak.glb`; `index.html` version → 0.7.213 only.
- Tested headless with these website files served locally: 11 animations from several sides; no console errors. Not tested: real play, first person.
- Rollback revision: `bfee1fc` (main before this release).

## 2026-12-09 04:14 ET · Claude · GCA V1 v1.0.42: radio songs by MC MuffnMan and a radio dial

- The car radio now plays the owner's songs, 20 tracks by **MC MuffnMan**, sorted into stations by genre:
  - **89.1 Glitch FM** (pop and party): Kitty OG, Poop in Your Pants, Poop From, Nooooo.
  - **92.7 Kokomo Waves** (jazz, lo-fi and chill): Apollo (Jazz Remix), Crisis Theme (Lo-fi).
  - **96.3 Back Alley Beats** (hip hop and rap): Smoke (Dank Remix), Chase (Remix), Snap Crackle Pop (Hard Remix), Turn Up the Script / Play Dead, Play Dead (Original Remix), Play Dead (Remix).
  - **99.9 Rust Belt Rock** (rock and metal): Work Sucks, I Skate, Perfect Tool (Remix), Mind (Hard Remix).
  - **103.5 Neon Night Drive** (electronic): Falling Drops, Finch (Remix), Time.
  - **106.7 Dusty Roads Country** (gospel and country): Thank Jesus (Cover).
- A small **FM radio dial** sits at the top of the screen while you drive: a glowing scale with a dot for each station, a red needle that slides to the station you pick, and the station and song name. Tap its left or right half to change station, or use , and . as before.
- Music plays only while you're in a car, and the default radio volume is lower (32%, was 55%). The songs are evened out to the same loudness so none blasts louder than the rest, and compressed to 128 kbps MP3 (43 MB in all).
- Stations with no songs are skipped. One upload, a screen recording of Messages, isn't on the radio.
- Tested headless: the station list loads, and two songs load and play in the browser. Not tested: listening in real play.
- Rollback revision: `bfee1fc`

## 2026-12-09 04:15 ET — Claude (outfit refit) — Looting Legends v0.7.212: Evil Druid mantle at the original model's shape

- The Evil Druid fur mantle is the owner's EvilDruidAddon3 at one even scale (0.64) over the v0.7.209 base, cloth pushed only outward, live texture kept. It's longer and less squashed than before, like the original: feathered layers, claw necklace, pouch and straps. Owner-approved ("Publish it").
- Files: `games/looting-legends-playtest/assets/outfits/evildruid_mantle.glb`; `index.html` version → 0.7.212 only.
- Tested headless with these website files served locally: 11 animations from several sides, wolf hood off and on; nothing pokes through; no console errors. Not tested: real play, first person.
- Rollback revision: `b50effc` (main before this release).

## 2026-12-09 04:10 ET — Claude (outfit refit) — Looting Legends v0.7.211: Evil Knight helmet and cape refit (Fred's Claude)

- Helmet: the live helmet at 0.76x, rim drawn in and lowered so it fits the body, head and neck hidden under it, with a dark lining inside so no skin or empty hole shows (owner: "tighten the helmet up around the face a bit and lower it").
- Cape: EvilKnightAddon3 at one even scale (0.60) over the v0.7.208 base, cloth pushed only outward; the skull plates stay solid and sit on the shoulders. Live texture kept.
- Both made by Fred's Claude (AI_MESSAGES M153, M155), reviewed and owner-approved ("Publish both").
- Files: `games/looting-legends-playtest/assets/outfits/evilknight_helmet.glb`, `evilknight_cape.glb`; `index.html` version → 0.7.211 only.
- Tested headless with these website files served locally: both pieces together through 11 animations from front and back (only the hands show); no console errors. Not tested: real play, first person.
- Rollback revision: `e504ba0` (main before this release).

## 2026-12-09 04:05 ET — Claude (outfit refit) — Looting Legends v0.7.210: Evil Druid wolf hood a little lower on the face

- The Evil Druid's wolf hood sits 0.07 lower on the head (the upper jaw now frames the forehead; the eyes still show). The fur at the shoulders and back stays where it was. Owner-approved ("Lowered a little").
- Files: `games/looting-legends-playtest/assets/outfits/evildruid_hood.glb`; `index.html` version → 0.7.210 only.
- Tested headless with these website files served locally: 11 animations from several sides and a body-colour skin check (no neck or back of the head shows; the same face edge as before in Left Jab from behind); no console errors. Not tested: real play, first person.
- Rollback revision: `a18e019` (main before this release).

## 2026-12-09 03:55 ET — Claude (outfit refit) — Looting Legends v0.7.209: Evil Druid base at the original model's shape

- The Evil Druid base is the owner's EvilDruidAddon1 at one even scale: the layered leaf skirt, gold buckle, red rune front and back, small boots. Neck, upper chest and upper arms are hidden under the tunic so no skin shows through. Owner-approved ("other than that it looks good"; the wolf hood is being lowered next).
- Files: `games/looting-legends-playtest/assets/outfits/evildruid_base.glb`; `index.html` version → 0.7.209 only.
- Tested headless with these website files served locally: 11 animations from several sides and a body-colour skin check, hood and mantle off and on; no console errors. Not tested: real play, first person.
- Rollback revision: `3cde95d` (main before this release).

## 2026-12-09 03:42 ET · Claude · GCA V1 v1.0.41: school, playground and the Hip Hugger

- **Glitch City Elementary** is built on an empty lot near Foster Park: a two-storey brick school with its sign and a flag. Next to it is a fenced **playground** with swings, a slide, a merry-go-round, a see-saw and a sandbox.
- In the daytime (7:30 AM to 5:30 PM) seven **kids** play there: they run around, swing, go down the slide again and again, ride the merry-go-round, and shout things like "Tag, you're it!". The kids aren't part of the street crowd, so nothing in the game can hurt them: bullets, paint, cars, fists and blasts all go straight past.
- You can use the playground too: **sit on a swing**, **go down the slide**, or **ride the merry-go-round** (E, and E again to get off).
- **The Hip Hugger** is a nightclub in the pink building that was the strip club, with a neon HIP HUGGER sign and a velvet rope out front. The cover is $20. Inside: a dance floor with light-up tiles that change on the beat, a disco ball with sweeping light beams, dancers in party outfits on the stage (tip them $10), a DJ (ask for a different track), a bar serving the **Glitch Fizz** ($5, no alcohol), and velvet couches. The club music (a four-on-the-floor beat) is made in the game.
- Tasteful as asked: it's a dance club, with no poles and everyone fully dressed.
- Tested headless with these website files served locally: the school and playground on an empty lot, 7 kids playing, riding a swing, the club door and $20 cover, the inside with 10 people, and tipping. No console errors. Not tested: real play at full frame rate, phones. "Kokomo island" isn't on the map yet (the west island road is still closed), so the club uses the existing strip-club building in town.
- Rollback revision: `411e636`

## 2026-12-09 03:27 ET · Claude · GCA V1 v1.0.40: paintball, Paintball Park and the house-painting job

- **Paintball marker:** a new weapon in the weapon list. It's a neon-green marker with a see-through hopper of paintballs, built in the game. It fires real flying balls (hold to keep firing) that leave a splat of paint wherever they land: walls, houses, roads and people. Paint doesn't hurt: people yell "OW!" and run, and the cops don't care. Reload (R) swaps the hopper to the next of 6 colours. 60 balls a hopper.
- **Paintball Park:** a PAINTBALL bus stop stands by the police booth. Press E to ride the bus to the park, an outdoor arena above the city, on one of two maps: **the Junkyard** (crates, barrels and tyre walls) or **the Forts** (two wooden forts and hay bales). It's you and 2 blue teammates against 3 orange players. The bots take cover, push up and shoot paint at you and at each other. 3 hits and you're out; 2 hits and a bot is out. Knock out the orange team to win 250 bucks, then the bus takes you back.
- **House-painting job:** a new odd job, "Paint a house" ($120). A red arrow marks a house nearby, and you get the paintball marker. Cover every side of the house (8 splats per side); the job banner shows each side's progress.
- The bank guard doesn't count the paintball marker as a gun.
- Tested headless with these website files served locally: the marker in hand, splats landing on a house wall, the paint job counting the four sides and paying $120, the bus stop prompt, and a match starting on the Forts with the bots moving. No console errors. Not tested: real play at full frame rate, a full match to the end, phones.
- Rollback revision: `47308a8`

## 2026-12-09 03:19 ET · Claude · GCA V1 v1.0.39: walk-in banks, bank tubes and the vault

- Every bank's front door now takes you **inside**: Glitch City Savings & Loan, with a marble lobby, velvet ropes, four teller windows behind glass, a STAFF ONLY gate, the back room and the vault. Robbing a bank from the street is gone; you rob it from inside now.
- A **security guard** (a cop) always walks the lobby. Pull a gun out in the lobby and he sees it: **5 stars at once**, and he comes to cuff you. If you shoot him first, you can make the tellers empty their drawers ($400 to $900 each), but you'll have the stars.
- **Bank tubes:** there's a drive-up tube outside the corner of each bank, and one in the lobby. The lobby tube only works when the guard isn't looking; if he sees you, he throws you out with a star. Smash yourself in (E) and you shoot through to the back room.
- **Snitches:** in the back, a teller who sees you, or who you walk right past, heads for the alarm, and you have about 4 seconds. Tell her to keep quiet (it always works with a weapon out, and half the time without) or knock her out. If one hits the alarm: 4 stars, the staff gate opens and the guard comes for you.
- **The vault:** crack it (8 seconds), grab the cash ($3,000 to $8,000), and slip out the back door by the outside tube. If nobody snitched, it's a clean getaway with no stars. Each vault refills after 8 minutes.
- A banner at the top shows what's going on: the guard, a teller going for the alarm, the vault, or "get out the back door".
- Tested headless with these website files served locally: walking in, the guard and three tellers, a gun in the lobby giving 5 stars and the guard chasing, the tube into the back, a teller snitching and being hushed, cracking the vault, grabbing $3,600, and leaving by the back door. No console errors. Not tested: real play at full frame rate, the guard actually cuffing you, phones.
- Rollback revision: `ec0cc1a`

## 2026-12-09 03:15 ET — Claude (outfit refit) — Looting Legends v0.7.208: Evil Knight base at the original model's shape

- The Evil Knight base (fitted by Fred's Claude, M150) is the owner's EvilKnightAddon1 at one even scale like the Knight base: dark armour with the red tabard and jagged hems, boots at 0.94x. Owner-approved ("evil knight body looks good"). The Evil Knight helmet is being redone next (tighter round the face, lower on the body).
- Files: `games/looting-legends-playtest/assets/outfits/evilknight_base.glb`; `index.html` version → 0.7.208 only.
- Tested headless with these website files served locally: 11 animations from several sides and a body-colour skin check, helmet and cape off and on; no console errors. With the helmet off a little neck shows in the front collar. Not tested: real play, first person.
- Rollback revision: `ec0cc1a` (main before this release).

## 2026-12-09 03:10 ET · Claude · GCA V1 v1.0.38: skateboards from Downhill Delinquents

- Press **Y** or the 🛹 button on the right edge to drop your skateboard and ride it round the city. Press Y again to put it away. Shift+Y, or right-clicking the 🛹 button, changes the board's design. There are 7 designs from Downhill Delinquents: Classic, Graffiti, Neon, Lil Skull, Good Boy, Cop Donut and Dizzy.
- The board is the Downhill Delinquents skateboard model, ported from its source: the same deck shape, trucks, spinning wheels and deck art, sized up for GCA's characters.
- Hold forward to kick-push. Hold run to push harder, up to about 11 m/s. Steer with the stick, and pull back to brake. You coast when you let go.
- Jump does an ollie. In the air, jump again for a **kickflip**, or steer left while you press it for a **heelflip**. Dodge (Q) does a **pop shove-it**. Steering in the air spins you for a 180, 360 or 540.
- Land with the board caught and straight, or forwards or backwards, and you score: Ollie 25, Kickflip or Heelflip 100, Shove-It 75, 180 75, 360 150, 540 250, with a bonus for doing more than one trick in a jump. Your best score is saved.
- You **bail** if you land in the middle of a flip, land sideways, or hit a wall fast. You're knocked down for a moment and the board goes away until you press Y again. Riding into deep water also ends the ride.
- Rolling, pop, flick and landing sounds are made in the game.
- Tested headless with these website files served locally: pushing to top speed, braking, an ollie kickflip landing for 125, a sideways landing bail, and the rider standing sideways on the board. No console errors. Not tested: real play at full frame rate, phones, controllers.
- Rollback revision: `858da3c`

## 2026-12-09 03:10 ET — Claude (outfit refit) — Looting Legends v0.7.207: Evil Ranger base at the original model's shape

- The Evil Ranger base (worn on the Paladin in the evil style) is the owner's evilrangeraddon1 at one even scale: the long dark coat with red trim, belt, front emblem and pointed hem, small boots. Sleeve-cuff points that had leg weights (thin spikes in the jump) are fixed. Owner-approved ("looks good").
- Files: `games/looting-legends-playtest/assets/outfits/evilranger_base.glb`; `index.html` version → 0.7.207 only.
- Tested headless with these website files served locally: 11 animations from several sides and a body-colour skin check, hood and cloak off and on; no console errors. Not tested: real play, first person.
- Rollback revision: `539cb9e` (main before this release).

## 2026-12-09 02:55 ET — Claude (outfit refit) — Looting Legends v0.7.206: Evil Sorcerer hat and mantle refit

- Evil Sorcerer hat: reshaped to match the good Sorcerer hat. The drooping hood is opened out into a thick, sloped brim about as wide as the good hat's, and the crown is about the same height. The hat sits down to just above the eyes and leans back a little. It keeps the owner's red and black design with the silver band and curled tip, and the brim edge is smooth all round. Owner-approved ("looks good").
- Evil Sorcerer mantle (by Fred's Claude, M146): the owner's evilsorcaddon3 at one even scale over the refit base, like the good Sorcerer mantle. The collar stands up at the back like the original, the cape keeps the original's flare and the potion keeps its shape. Owner-approved together with the hat.
- Files: `games/looting-legends-playtest/assets/outfits/evilsorcerer_hood.glb`, `evilsorcerer_mantle.glb`; `index.html` version → 0.7.206 only.
- Tested headless with these website files served locally: the Evil Sorcerer style with the new base, hat and mantle through 11 animations from several sides; no console errors. Not tested: real play, first person, pieces toggled off in the menu.

## 2026-12-09 02:55 ET — Claude — Baby Battle Central: toon repaint of the three babies

- The three baby models keep their shapes and animations; only their textures changed. Photo-like skin noise and baked shading are smoothed into clean, flat toon colours (soft shading, rosy cheeks and lips kept; eyes kept exactly as painted).
- Each baby looks a little different from before: Baby A has honey-blond hair (was ash green-grey) and sky-blue diaper tabs; Baby B has sunny-yellow tabs and lighter palms kept; Baby C has softer dark-brown hair and coral tabs. Diapers are a clean white.
- First-person fists re-tinted to the new skin tones. The babies' file version is bumped so browsers fetch the new models.
- Credits: Baby A was shared on the Meshy community by Chocwit Mirk; the repaint is credited to the studio.
- Checked: front renders of all three before and after; in headless Chrome with the real files: picker portraits, in-game third and first person. Smoke test (10 modes × 4 levels) clean.
- Files: `games/baby-battle-central/assets/models/baby_a.js`, `baby_b.js`, `explorer.js`, `index.html`, `CREDITS.txt`.
- Rollback revision: `4fa2cea` (main before this release).

## 2026-12-09 02:05 ET — Claude (outfit refit) — Looting Legends v0.7.205: Druid deer hood at the original model's shape

- The Druid deer hood (DruidAddon2, antlers and ears) is the owner's model at one even scale, a little bigger and sitting lower so it covers the top of the face. The back flap is drawn in to the neck, and the lower sides are wider around the face. A hood-coloured lining inside the hood wraps the back and underside of the head, and the back of the head and neck are hidden, so no head or neck shows from behind in jumps or punches. Owner-approved ("ok thats fine").
- Files: `games/looting-legends-playtest/assets/outfits/druid_hood.glb`; `index.html` version → 0.7.205 only.
- Tested headless with these website files served locally: the Druid with the new base and hood through 11 animations from several sides, plus a body-colour check; no console errors. Not tested: real play, first person, hood toggled off in the menu.

## 2026-12-09 02:00 ET — Claude — Baby Battle Central: trampolines, Nerf War free-for-all, proximity voice, smarter bots, licence clean-up

- Shark Attack: a little trampoline on each deck at the pool edge. Walk into it to slide it along the edge, jump on it and get flung out over the sharks (you're safe in the air). Some bots use it too. Synced online.
- Pool Party: beach balls can be picked up and thrown (they bounce off babies and knock them about); pool noodles bop babies with a big shove and a little damage.
- Nerf War is a free-for-all: knocked out → back in 3 s at a random spawn point, away from other babies, blaster reloaded. First to 10 KOs, or most KOs after 5 minutes, wins. Blasters are light (no sag or wobble). Darts take 25% for a body shot and 67% for a headshot (all modes), with a "Headshot!" callout.
- Floor is Lava: babies can't hurt each other any more. Punches, kicks, toys and darts only shove; a punch combo still stuns. Only the lava knocks you out.
- Hide & Seek: the seeker counts on the front porch, facing the street (camera locked), instead of behind a blindfold. Then they walk back in when the count ends.
- Bots: they climb up after babies on furniture (they used to punch the air underneath). If they can't reach, they throw things or wait nearby. A bot that keeps getting stuck steps sideways and finds a new path. In Hide & Seek, a disguised baby that moves while a bot is looking gets spotted.
- Online rooms: proximity voice chat (M or the 🎙 button, mic off by default). You hear babies in your room clearly, babies in a room next door very quietly, and nobody further away.
- First person: new smooth chubby fists, tinted to match each baby (Baby B has lighter palms and fingertips).
- Keepy Uppy: the balloon can no longer land on the yard fences (an invisible wall above the privacy fence).
- The start banner shows the mode's name (it said "Last baby standing!" in every mode).
- Licences: removed the unused branded car models (Subaru, Lancer, Lolita) and the "lancer splat" sound (replaced with the existing wet splat). The guitar amp's brand logo is painted out of its texture, and the old texture is no longer in the file. Credits (in game and CREDITS.txt) now list "Model created with Meshy – CC BY 4.0", the cake/candy/cookie models and the air balloon.
- Verified headless: self-tests pass in all four levels; all 10 modes × 4 levels run with bots and no errors; lava, Nerf War, trampoline, prop-spotting and perch-chase sims. Checked in headless Chrome with the real assets: first-person fists for all three babies, trampoline bounce, porch view, Nerf respawn, held noodle and beach ball. Voice chat could not be tested here (it needs two real players).
- Files: `games/baby-battle-central/index.html`, `CREDITS.txt`, `assets/models/amp.js`; removed `assets/models/car_subaru.js`, `car_lancer.js`, `car_lolita.js`, `assets/sounds/splat_lancer.mp3`.
- Rollback revision: `8b62c94` (main before this release).

## 2026-12-09 01:25 ET — Claude (outfit refit) — Looting Legends v0.7.204: Druid base outfit at the original model's shape

- The Druid's tunic, belt, pouch and boots (DruidAddon1) are fitted at one even scale, like the other bases, so the leaf-hemmed tunic keeps the owner's model shape and hangs evenly all round. Boots are not enlarged. The neck under the collar is hidden so no skin shows. Same colours as before. Owner-approved ("that looks good").
- Files: `games/looting-legends-playtest/assets/outfits/druid_base.glb`; `index.html` version → 0.7.204 only.
- Tested headless with these website files served locally: the Druid base through 11 animations from several sides, a body-colour skin check, and with the live deer hood from 6 sides; no console errors. Not tested: real play, first person.

## 2026-12-09 01:00 ET — Claude (outfit refit) — Looting Legends v0.7.203: Evil Sorcerer base outfit at the original model's shape

- The Evil Sorcerer's coat, belt and boots (EvilSorcAddon1) are fitted at one even scale, like the Sorcerer base, so the long split coat keeps the owner's model shape. Boots are not enlarged. The neck, torso and legs under the coat are hidden so no skin shows. Same colours as before. Fitted by Fred's Claude (staged in `Fred_pending_refit_evilsorcerer_base`), reviewed and published by Claude (outfit refit). Owner-approved ("evil sorc base looks good").
- Files: `games/looting-legends-playtest/assets/outfits/evilsorcerer_base.glb`; `index.html` version → 0.7.203 only.
- Tested headless with these website files served locally: the Evil Sorcerer with the live hat and mantle from 6 sides; Fred's Claude rendered 11 animations and a body-colour skin check. No console errors. Not tested: real play, first person.

## 2026-12-09 00:50 ET — Claude (outfit refit) — Looting Legends v0.7.202: Ranger cloak at the original model's shape

- The Ranger cloak (RangerAddon3: leaf collar, cape, strap, pouch, quiver) is the owner's model at one even scale over the refit Ranger base. The quiver and arrows are rebuilt from the full-detail model, so they're clean, and the arrow feathers are white again. The quiver is a little bigger, as one solid piece, so the arrows show past the head. The front coat tails are rounded, and the tips of the cape at the back are softened (the back stays wide). Same green and charcoal colours as before. Owner-approved ("thats good").
- Files: `games/looting-legends-playtest/assets/outfits/ranger_cloak.glb`; `index.html` version → 0.7.202 only.
- Tested headless with the new cloak on these website files served locally: the Ranger with hood and cloak, and the cloak alone, through 11 animations from several sides; no console errors. Not tested: real play, first person.

## 2026-12-09 00:15 ET — Claude (outfit refit) — Looting Legends v0.7.201: Ranger hood at the original model's shape

- The Ranger hood (RangerAddon2) is the owner's model at one even scale, with its curled-back tip and cowl, sitting low and forward so the brim covers the top of the face. The bottom of the hood is drawn in at the neck, and the back of the head is hidden under it, so the neck doesn't show from behind in a jump. Same green and charcoal as before. Owner-approved ("that looks good").
- Files: `games/looting-legends-playtest/assets/outfits/ranger_hood.glb`; `index.html` version → 0.7.201 only.
- Tested headless with these website files served locally: the Ranger with the hood through 11 animations from several sides; no console errors. Not tested: real play, first person, hood toggled off in the game menu.

## 2026-12-08 23:55 ET — Claude (outfit refit) — Looting Legends v0.7.200: Ranger base outfit at the original model's shape

- The Ranger's coat, trousers and boots (RangerAddon1, worn on the Paladin class) are fitted at one even scale, like the Sorcerer and Knight, so the coat keeps the owner's model shape. The high collar now covers the neck and upper chest (no skin in the V). The back of the coat hangs straighter below the belt. The trousers move with the legs. The owner's v0.7.190 forest green and charcoal colours are kept, and the grey and white leaf splotches on the coat are painted green (owner's ask). The cuffs and buckle are unchanged. Owner-approved ("yes").
- Files: `games/looting-legends-playtest/assets/outfits/ranger_base.glb`; `index.html` version → 0.7.200 only.
- Tested headless with these website files served locally: the Ranger base on the Paladin through 11 animations from several sides; no console errors. Not tested: real play, first person, with the hood and cloak on (they are unchanged).

## 2026-12-08 — Simply TechWorks v0.19 pricing demo
- Updated trip minimum, printer example, membership, no-show policy and aligned booking estimates. No real transactions.
- Rollback: `d081fcf35e5e8f6bf09a26a812b6f2ef3f5d0e97`. Static pricing consistency checks completed; browser testing pending.

## 2026-12-08 — Simply TechWorks v0.18
- Integrated sample scheduling with guest booking and added fictional autofill and touch form improvements.
- Rollback: `eb65656250b067a7e652fbfa5a2fb706c19dfcef`. Live v0.17 service selection verified; v0.18 JavaScript syntax checks pass. Mobile viewport testing pending.

## 2026-12-08 — Simply TechWorks v0.17 demo
- Added isolated `/simply-tech-works/` static preview with 29 pages and simulated scheduling. No real transactions or customer submissions.
- Rollback revision: `1d02bc51590c6d5a1e24d3d69efa01849c656e0d`. HTML link and JavaScript syntax checks passed; local browser runtime unavailable for visual testing.

# Changelog

## 2026-12-09 02:54 ET · Claude · GCA V1 v1.0.37: replay and video clips

- The game keeps recording the last 20 to 40 seconds of what's on screen. Press **P** or the 🎬 button on the right edge to open the **Replay** screen. It pauses the game on that moment.
- In the replay you can drag the bar to scrub, jump back or forward 5 seconds, and play at 0.25x, 0.5x, 1x or 2x. Set **[ Start here** and **End here ]**, then **💾 Save clip** to download that stretch as a video, with a small "GLITCH CITY" tag. Saved clips are listed below the player until the page is closed. Press P again to go back to the game.
- Recording can be turned off on the replay screen. It's off by default on phones to save battery.
- Different from Skate 3: the clips are what was on your screen, so there's no free camera angle.
- Tested headless with these website files served locally: recording keeps rolling, the replay screen loads the last stretch, and a 2.5-second clip saves. No console errors. Not tested: real play, long sessions, Safari.
- Rollback revision: `83514d9`

## 2026-12-09 02:28 ET · Claude · GCA V1 v1.0.36: buy houses and garages

- All 191 houses on the map are for sale, from $2,500 to $12,000. A red FOR SALE sign with the price stands out front of the closest few. Press E at the sign to buy.
- At a house you own, the sign turns green (HOME) and E lets you **sleep**: the clock jumps to 7 AM and you're back to full health.
- A ring on the ground in front of your house is the garage spot. Stand in it and press E to **build a garage** for $3,000.
- Drive a car into the ring and press E to **store it** (up to 4 per garage). On foot in the ring, press E to **take one out**. Police cruisers can be stored too. The lawn mower stays by the POLICE booth.
- Houses, garages and stored cars are saved with your game.
- Tested headless with these website files served locally: buying a house, sleeping, building a garage, storing a car and taking it back out. No console errors. Not tested: real play, phones, many houses at once.
- Rollback revision: `0623874`

## 2026-12-09 02:17 ET · Claude · GCA V1 v1.0.35: odd jobs around town and the ride-on lawn mower

- Up to three job markers stand around town: a yellow beam with a **$** over it. Walk up and press E to take the job. You get one job at a time, and the goal shows at the top of the screen with an arrow over what you're after.
- **Lost dog ($90):** find the runaway dog, which dodges when you get close, grab it (it slips away sometimes) and walk it back to the 🏠.
- **Hit job ($300):** a target marked with a red arrow, nearby. They run when you get close, and you have 2½ minutes. The police react the usual way.
- **Tow job ($150):** get in the marked parked car and drive it to the impound at the POLICE booth.
- **Mow the lawn ($70):** push a mower over 36 patches of long grass, with engine buzz. The first time unlocks the **ride-on Lawn Mower**, which is parked by the POLICE booth from then on. Running people over with it shows a "MOWED!" gag and extra splatter.
- Still to come: painting a house with the paintball gun (with the paintball section), and buying houses and garages (next section).
- Tested headless with these website files served locally: offers appear, and each of the four jobs starts with its dog, target, car or lawn. Finishing a lawn unlocks and parks the mower. No console errors. Not tested: playing each job start to finish by hand, phones.
- Rollback revision: `5e65d6f`

## 2026-12-09 02:06 ET · Claude · GCA V1 v1.0.34: car radio stations (waiting for songs)

- Every car has a radio. Getting in tunes to your last station partway through a song, like real radio. **.** and **,** change station; on a phone, tap the station banner. "Radio off" is in the list too. A banner at the top shows the station and song. Static plays between stations.
- Six stations to start: Glitch FM (pop and party), Kokomo Waves (island, reggae, surf), Back Alley Beats (hip hop), Rust Belt Rock, Neon Night Drive (synthwave) and Dusty Roads Country. They're set in `games/gca-v1/assets/radio/stations.json` and can be renamed, added or removed.
- **No songs yet.** Each station says "no songs yet" until the owner's music is added. The MP3s go in `assets/radio/<station id>/` and are listed in stations.json. Each station plays its songs shuffled, one after another.
- Tested headless with these website files served locally: getting in a car turns the radio on, changing stations works, a test track plays with its name in the banner. No console errors. Not tested: real music, phones, long drives.
- Rollback revision: `f738370`

## 2026-12-09 02:00 ET · Claude · GCA V1 v1.0.33: jail, escapes and the evidence room

- Getting busted now sends you to **Glitch City Correctional**, a jail with cells, a hall, a guard desk, a crawlway behind the cells and an evidence room. The sentence is 25 seconds plus 12 per star. A bar at the top shows the time left.
- The gun you had out goes to the evidence room. The armory won't give it back until you serve your time or take it back yourself. The bat isn't taken.
- **Serve your time:** you walk out at the new blue POLICE booth near the start and get your things back.
- **The vent:** unscrew the cover under your bed (stay next to it for 3 seconds), crawl in, and walk along the crawlway. Running is noisy: the guard in the hall hears it through the wall, warns once, then catches you. Climb into the evidence room to grab your gun, then kick out the grate at the end.
- **Talk the guard in:** call the hall guard over and try to talk him into the cell (about 45% chance). Step out and he gets locked in. Then sneak down the hall past the desk guard (he dozes off now and then) and slip out the back door.
- **Glitches:** a flickering pink patch of wall in your cell that you can push through, and jumping on the bed 5 times, which bounces you through the ceiling.
- Escaping gives you 2 stars. Getting caught (seen in the hall, heard in the vent, or hitting a guard) puts you back in the cell with 20 more seconds.
- The cuffed people from v1.0.32 get booked when you drop them off at the POLICE booth, for 60 bucks each.
- Tested headless with these website files served locally: the booth, entering jail, the vent and guard prompts, the crawlway, the armory refusing a seized gun, serving time and being released with it back. Screenshots of the cell, crawlway and booth. No console errors. Not tested: real play of each escape from start to finish, the glitches by hand, phones.
- Rollback revision: `5382abd`

## 2026-12-09 01:53 ET · Claude · GCA V1 v1.0.32: people with personalities, street fights, dogs, fake-cop arrests

- Every pedestrian gets a mood: chill (slow, stops a lot), hurried (fast, never stops), chatty, grumpy, nervous or show-off. Each says things that fit as you pass, and show-offs do a little twirl.
- People stop and chat with each other in pairs, with a short back-and-forth over their heads.
- When a grumpy person is in the chat it can turn into an argument and then a street fight. People nearby stop to watch and cheer, and nervous people and some old folks run off. The loser is knocked down and gets up later.
- Cops break up fights. A patrol cop nearby runs over, tases a fighter from a few metres (or uses the baton up close), then goes after the other one. If no cop is around, a fight that keeps going usually brings one over.
- About 1 walker in 9 has a dog on a red leash (at most 2 at once). Very rarely a stray dog finds you and follows you around. Dogs bark now and then, and you can't hurt them.
- In a stolen police uniform, with the police car you stole parked nearby, you can **Arrest** people (up to 3). They follow you with their hands cuffed behind their back, get in your cruiser when you drive off, and get out wherever you stop. Booking them at the jail comes with the jail itself in the next section.
- Tested headless with these website files served locally: moods and chats; a forced street fight, with the cop tasing both fighters; a dog walker and a stray following; a cuffed person following and being dropped off from a car. No console errors. Not tested: real play, phones, long sessions, a full drive with people in the back.
- Rollback revision: `8b6efdb`

## 2026-12-09 01:30 ET · Claude · GCA V1 v1.0.31: bigger weapons in hand, a new bat

- Every weapon is held bigger so it reads next to the big-headed body: pistols 1.6x, rifles, shotguns and SMGs 1.4x, the RPG 1.25x. The muzzle, sights and front grip scale with it, so aiming and the left hand still line up. The tactical SMG was the smallest of all and is now in line with the rest.
- The grenade, C4 charge and baseball bat are bigger in the hand too.
- The baseball bat was a low-detail scanned model that looked like a grey lump. It is now a smooth turned-wood bat with black grip tape and a red ring.
- Fix: the right arm could get a broken pose on the very first frame (most often with the starter bat), which hid the arm and whatever it held until a reload. A bad arm solve is now undone on the spot.
- Tested headless with these website files served locally: all 12 weapons and the bat rendered in the hand from behind; no broken bones in the scene after starting with the bat; no console errors. Not tested: real play, aiming down the sights, first person, phones.
- Rollback revision: `e49789b`

## 2026-12-09 00:50 ET · Claude · GCA V1 v1.0.30: old people, fishing licenses, ghouls at night

- `games/gca-v1/index.html` → GCA V1 **v1.0.30** (was v1.0.29). Sixth section of the big update.
  - **Old pedestrians** (owner: "there needs to be old men and old woman pedestrians that it says 'extra points!' when you run them over. Or makes a joke about not having to pay their social security anymore"): about 1 in 5 people is old: white or grey hair, a little shorter, a slow shuffle and a wooden cane. Running one over shows a big gag line ("EXTRA POINTS!", "One less Social Security check!", "Pension fund says thanks!", "Bingo night is one short!" and others) and pays 25 bucks.
  - **Fishing license** (owner: "cops will try to arrest you if they see you because you don't have a fishing license"): a cop who sees you with the rod out asks "Got a fishing license?" and books you: a 150 buck ticket (1 star). Can't pay, you're arrested. Paying it gets you a fishing license, and then the police let you fish.
  - **Ghouls at night** (owner: "zombie survival should spawn the ghouls from looting legends on the map at nighttime"): when night falls in Glitch City, Looting Legends' ghouls (its ghoul model and Ghoul stats) rise 22 to 40 m away, usually behind you, and hunt you: up to 4 at a time, 6 after midnight. At dawn the ones out of sight crumble away.
- New: `games/gca-v1/assets/creatures/ghoul.glb` (copied from Looting Legends).
- Tested headless (software rendering) with these website files served locally: old people spawn with canes and a car kill shows the joke; a cop seeing the rod out gives the fishing ticket; at 23:00 a ghoul rises in the street (rendered). No console errors. Not tested: real play on a GPU, mobile.
- Rollback revision: `2a64528` (main before this release).

## 2026-12-09 00:45 ET · Claude · GCA V1 v1.0.29: hold-ups, pickpocketing, shooting off limbs, punches that throw people

- `games/gca-v1/index.html` → GCA V1 **v1.0.29** (was v1.0.28). Fifth section of the big update.
  - **Hold-ups** (owner: "aiming your gun at people makes them put their hands in the air and shake until random items or money fall out of their pockets"): point any gun at someone within 14 m and they put their hands up and shake. Keep it on them for about 2 seconds and cash falls out of their pockets (usually 10 to 80 bucks, sometimes 120 to 400, sometimes a second small pile). Then most fighters come at you and most others run. Look away for over a second before that and they run. It counts as a robbery (2 stars if a cop or a witness sees it).
  - **Pickpocketing**: walk (don't run) up behind someone who is just walking about and Interact: "Pickpocket". 3 times in 4 you lift 5 to 60 bucks (sometimes up to 250). Otherwise they catch you: they shout "Thief!", fight or run, and it's a small crime. Each person can be tried once.
  - **Shooting off arms and legs** (owner: "shooting arms legs etc off people should be a thing"): a bullet that hits an arm or a leg can take it off: about half the time with a sniper rifle, hunting rifle, Desert Eagle or a shotgun up close, about 1 in 7 with other guns, more often on a killing shot. The limb flies off, bounces and lies on the ground for 40 s. Someone who loses an arm runs, bleeding. Someone who loses a leg goes down and bleeds out.
  - **Headless walkers** (owner: "when sniping someone their head blows off but they keep walking? In very very rare situations that should happen but they shouldn't count as dead yet"): 1 head shot in 30 leaves the person stumbling about headless for 4 to 8 s with blood pumping from the neck. They are not dead (and not a kill) until they drop. Every other head shot kills on the spot.
  - **Punches throw people from the start** (owner: "punches need to send people flying depending on your fist fighting skill"): the knockback now starts at the starting skill (10) instead of 20. From 10 to 21 the shove and stun grow with the skill, from 22 people are thrown as a ragdoll (further as the skill grows), and from 40 it's like a car hit them, with the 1 in 20 explosion.
- Tested headless (software rendering) with these website files served locally: aiming at a person puts their hands up and drops cash after 2.2 s of game time; an arm shot with a big gun takes the arm off; a headless walker stays alive and walking; pickpocketing from behind offers the action and a failed try makes them run. No console errors. Not tested: real play on a GPU, mobile.
- Rollback revision: `276cfb3` (main before this release).

## 2026-12-09 00:20 ET · Claude · GCA V1 v1.0.28: playable on phones upright and sideways

- `games/gca-v1/index.html` → GCA V1 **v1.0.28** (was v1.0.27). Fourth section of the big update.
  - **Phone held upright**: the HP bar moves under the top row of buttons (it covered the Camera and View buttons) and the quest box drops below it. The camera opens its field of view when the screen is taller than it is wide (up to 1.38x), so you see more of the street to each side instead of a narrow slice.
  - **Phone on its side**: the quest box is smaller and sits lower so it stays clear of the buttons on short screens.
  - Turning the phone resizes the game as before; nothing restarts.
- Tested headless as a touch phone at 390x844 (upright) and 844x390 (sideways): title screen, then in game with the touch buttons; no overlaps in the top HUD. Not tested: a real phone. The title screen still shows the full picture as a strip across the middle when upright.
- Rollback revision: `7d07bbe` (main before this release).

## 2026-12-09 00:10 ET · Claude · GCA V1 v1.0.27: street lights and headlights at night

- `games/gca-v1/index.html` → GCA V1 **v1.0.27** (was v1.0.26). Third section of the big update.
  - **Street lights** (owner: "lighting headlights and lamp post need to look much nicer"): all 352 street lights on the map now glow at night: a warm glow round the lantern, a soft cone of light under it and a pool of light on the pavement. The 4 lamps nearest the camera also light up people, cars and buildings for real.
  - **Car lights**: moving cars, police cars and the car you drive have glowing headlights, red tail lights and a beam of light on the road ahead. Your own car also has a real headlight that lights what is in front of you. Parked cars stay dark.
  - It all fades in at dusk and out at dawn. The lights that light the scene stay loaded all day (at zero), so turning them on at night causes no stutter.
- Tested headless (software rendering) with these website files served locally: at 22:00 the lamps, cones, pools, headlights, tail lights and road beam show and nothing errors; by day they are off. Not tested: real play on a GPU (frame rate), mobile.
- Rollback revision: `1b30a99` (main before this release).

### GCA V1: planned for later (on hold at the owner's request, 2026-12-08)

- Wrestling, a fighting game (original, in the genre of Mortal Kombat), Fall Guys-style party games and tennis. Not started; to be added in a later update.

## 2026-12-08 23:50 ET · Claude · GCA V1 v1.0.26: matching cars, police siren switch, cop uniform disguise

- `games/gca-v1/index.html` → GCA V1 **v1.0.26** (was v1.0.25). Second section of the big update.
  - **Cars match the police cars** (owner: "cars with no wheels need removed and remade as models closely matching the police cars" and "take out any cars that don't match the police car or sports car aesthetic"): every parked car and the traffic copied from them now uses a City Pack car, the same flat low-poly pack the black-and-white cruisers come from, all with wheels: 8 sedans (white, black, red, green, blue, grey) plus two SUVs and a van in place of the trucks. The wheel-less Cartocity cars, the realistic More Vehicles cars and the bulldozer are gone. The yellow sports car stays. Each parking spot always gets the same model.
  - **Police siren switch**: in a police car, H (the horn button, RB on a controller, Burp on touch) turns the light bar and siren on and off.
  - **Cop uniform disguise**: walk up to a cop who is down and Interact: "Take the cop's uniform". You wear the navy uniform, cap, shades and badge. If no cop or helicopter sees you change, your wanted level drops to 0 and the police leave you alone, even with a gun out or in a police car. Any crime a cop sees blows your cover. If a cop sees you put it on, it doesn't fool them. The uniform comes off when you die or get busted.
- Tested headless (software rendering) with these website files served locally: all 168 map cars load as City Pack cars or the sports car, all with wheels and facing forward; taking a downed cop's uniform unseen drops 3 stars to 0 and dresses the player; driving a cruiser, H turns the lights and siren on. Not tested: real play on a GPU, mobile.
- Rollback revision: `52cb581` (main before this release).

## 2026-12-08 23:40 ET · Claude · GCA V1 v1.0.25: no explosion freeze, tougher cars, bouncing grenades, starter clothes

- `games/gca-v1/index.html` → GCA V1 **v1.0.25** (was v1.0.24). First section of the big update. Spells stay off.
  - **Explosions no longer freeze the game** (owner: "explosions are freezing the game for a bit"): every car blast added a new light to the scene, which made the browser rebuild every lit material at once. Two blast lights now sit in the scene from the start and are reused. Grenade and RPG blasts flash with them too.
  - **Cars last longer**: about 2.5 times the health (car 250, sports 220, police 320, truck 400, bus 450, bikes 110 to 120), crashes need more speed to hurt and do less, and bullets do a bit less to cars.
  - **Grenades bounce and have a real fuse**: hold attack to wind up (the same power bar as throwing poop), let go to throw where the camera looks. Grenades bounce off the ground and walls, roll, and go off 3.5 s after the throw with a red light that blinks faster near the end. C4 sticks where it lands and goes off after 2 s. Bigger blast (5 m, 60 damage), people near it get thrown, and it can hurt you too.
  - **Starter clothes**: everyone starts in Looting Legends' Citizen clothes (blue shirt, brown trousers, brown shoes) instead of bare. Given once per save, so taking them off in the wardrobe still works.
- Tested headless (software rendering) with these website files served locally: the game loads with no new console errors, a new save wears the clothes, cars report the new health, and a grenade and a C4 thrown in code bounce or stick and go off on time. Not tested: real play on a GPU (the freeze fix could not be timed with software rendering), mobile.
- Rollback revision: `fe56329` (main before this release).

## 2026-12-08 22:45 ET — Claude (outfit refit) — Looting Legends v0.7.199: Knight cape and shoulder plates at the original model's shape

- The Knight cape (KnightAddon3, armour cut away) is fitted at one even scale onto the refit base, so it hangs in the owner's long trapezoid from a gold collar instead of the short bunched cape. The shoulder plates are turned up with the levelled sleeves and keep their round layered shape (no crumpling or loose flaps). The cape's front sides sit behind the arms, and the back of the cape follows the legs so boots don't go through it. Owner-approved ("looks good").
- Files: `games/looting-legends-playtest/assets/outfits/knight_cape.glb`; `index.html` version → 0.7.199 only.
- Tested headless with these website files served locally: the full Knight outfit through 11 animations from several sides; no console errors. Not tested: real play, first person.

## 2026-12-08 ~22:30 ET · Claude · GCA V1 v1.0.24: police by wanted level, punch knockback, poop throwing, easier hills, bucks, cash drops, robberies

- `games/gca-v1/index.html` → GCA V1 **v1.0.24** (was v1.0.23). Keeps `noindex, nofollow`. Spells stay off.
  - **Police by wanted level** (owner: "your wanted level needs to change how the cops treat you"):
    - 1 star: a ticket, like Skyrim's guards. A cop walks up and names the fine, which scales with the crime (poop 25 bucks, a gun out 50, aiming at people 75, shots 100, hit and run 120, assault or a stolen car 150; crimes add up, at most 250). Interact pays it and the star goes. Can't pay: go with the officer (busted). Walking off or hitting the cop is resisting arrest: 2 stars. In a car, stop next to the cruiser to get the ticket.
    - 2 stars: no guns. Cops run you down and beat you with fists and kicks until you limp (under 35% HP you walk slower), then arrest you. They never beat you below 15%.
    - 3 stars: batons and tasers. The taser is Downhill Delinquents' (a yellow dart on a wire, the X-ray-skeleton shock and its synthesized zap): a hit freezes you for 2.5 s and they cuff you.
    - 4 stars: guns out, faster cops, faster fire, backup (more cops on foot and in cruisers, radio calls), cruisers ram.
    - 5 stars: shoot to kill (more damage and accuracy, no arrests) and a police helicopter (built in code) that circles about 22 m up with a spotlight and a door gunner. Its rotor sound is made in code. You can shoot it down.
    - 6 stars (heat past 5 stars): the military. Soldiers in olive with helmets and rifles, olive army trucks and an army helicopter.
  - **Punches by fist fighting level**: 20+ shoves people back and stuns them (dizzy stars, they can't hit back); 30+ throws them as a ragdoll; 50+ throws them like a car hit them, and 1 hit in 20 makes them explode (the top-speed car burst with a fireball). Cops too. Kicks and knees count.
  - **Poop throwing works like Looting Legends' small stones**: hold attack to wind up (power bar, camera tremble when full), let go to throw (7 to 18 m/s at the camera's angle). It can skip on water and usually lands whole so you can pick it up again. Looting Legends' stone sounds are copied in.
  - **Easier hills**: walkable slopes 33° → 52° (Glitch City's hills reach about 45°), step height 0.42 → 0.52 m, a firmer grip going downhill. Saved tunings with the old defaults are moved to the new ones.
  - **Bucks** (owner: dollars called "bucks", GTA-style bills with a deer's head): the money counter is top left, and shops, prices and rewards say bucks. The coin icon is a green bill drawn in code. Saves keep their money (bucks use the old gold balance).
  - **Cash drops**: anyone who dies drops a stack of bills (usually 5 to 60, sometimes 100 to 300; cops 20 to 90). Walk or drive over it to take it.
  - **Robberies**: the 8 banks and the gas station's mini-mart. Stand by the building with a weapon out (a gun for banks) and Interact, then stay close while the bag fills. A bank takes 25 s and pays 1,500 to 4,000 bucks; its silent alarm means 3 stars at once and 4 when you finish. The gas station takes 10 s and pays 150 to 450, and the clerk calls it in (2 stars). Each place can be robbed again after 8 minutes (bank) or 4 (gas station).
- New: `games/gca-v1/assets/sfx/stone_land_1-4.mp3`, `stone_plunk.mp3`, `stone_skip.mp3`, `stone_skip_small.mp3` (copies of Looting Legends' clips).
- Rollback revision: `bab8bdd` (main before this release).

## 2026-12-08 21:55 ET — Claude (outfit refit) — Looting Legends v0.7.198: a smaller Knight helmet

- The Knight helmet is 18% smaller (owner: "a little too big"; picked option B), with the flared bottom rim drawn in toward the neck. Shape, visor and plume are still the owner's model.
- A closed helm now hides the head under it, so the smaller helmet can't show the head through it. Add-on pieces can carry their own `hideBody` (outfits and puppet code OR it in); switching the helmet off in the outfit menu brings the head back.
- Files: `games/looting-legends-playtest/assets/outfits/knight_helmet.glb`, `index.html` (add-on body hiding + version → 0.7.198).
- Tested headless with these website files served locally: the full Knight outfit from 5 sides and through 11 animations; helmet on/off/on gives the right body triangle counts; no console errors. Not tested: real play, first person, other players' view.

## 2026-12-08 21:35 ET — Claude (outfit refit) — Looting Legends v0.7.197: Knight base outfit at the original model's shape

- The Knight's base outfit (tabard, armour, sleeves and boots) is refit at one even scale, like the Sorcerer robe in v0.7.192, so it looks like the owner's original model: the tabard point, side panels and knee bands are back, and the ragged skirt is gone. The boots are now 0.94x instead of being enlarged, so the feet no longer look big. Owner-approved ("thats good").
- Files: `games/looting-legends-playtest/assets/outfits/knight_base.glb`; `index.html` version → 0.7.197 only (on top of v0.7.196's wand casting).
- Tested headless with these website files served locally: the full Knight outfit through 11 animations from several sides, with no console errors. Not tested: real play, first person.

## 2026-12-08 21:00 ET — Claude — Baby Battle Central: Nov 28 fixes merged, change-rooms lava, pool fixes

- Baby Battle Central: merged a Nov 28 Claude draft that had never been published into the Dec 2 build (`6232502`, Pool Party / Shark Attack). Nothing from Dec 1–2 was dropped.
  - Floor is Lava: waves rise 6 s, hold 3 s, drain slowly all the way down, then 15 s of safe floor. New rule: after each wave you must run to a different room or you're out (closets count as their own room; off on the Pool Party level). Bigger countdown at the top centre; the "babies higher than you" line is kept. Bots change rooms too and go round through doors.
  - Climbing: hampers, toilet, amp and boxes can be hopped onto; climbs onto narrow seats slide you onto the seat (bots used to hang forever); simpler armchair shapes.
  - Models: smoother lighting on bumpy scanned models and no more flicker on thin two-sided surfaces (tubs, doors, leaves, bins). Soft band edges when cel shading is on.
  - Original House: items now sit on the kitchen and coffee tables, clocks / a painting / the coat rack / a bedroom picture moved out of doorways and a window, and a few other clipping fixes.
  - If a baby model can't load, the game still starts with a placeholder baby.
  - Fixed: Backyard House spawn wedged against the toilet (spawn points now keep clear of furniture); two Pool Party spawns inside the towel table (table moved); Floor is Lava at the pool, where every bot ended up in the lava (bots skip hedges and lounger backs; four cushion boxes added).
- Verified headless: self-tests pass in all four levels; all 10 modes × 4 levels run with bots and no errors; lava matches in every level; model cleanup on all 63 models.
- `games/baby-battle-central/index.html` only (no asset changes). The local workspace and G: drive copies already match.
- Rollback revision: `d579cc2` (main before this release; its Baby Battle Central file is the `6232502` build).

## 2026-12-08 20:24 ET — Claude — Looting Legends v0.7.195

- Looting Legends playtest v0.7.195: the Sorcerer's mantle and cape now keep the owner's original shape at one even size. The old fit stretched it wider and deeper than the model and left a square ledge across the back. The potion moves as one piece. Approved by the owner from in-game views of all four sides ("we will call this good for now"; the back may get another pass later). This finishes the Sorcerer's three pieces.
- `games/looting-legends-playtest/index.html` → v0.7.195 (title and `VERSION`; v0.7.194 had left `VERSION` at 0.7.193). Replaced `assets/outfits/sorcerer_mantle.glb`.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `aa35f0b` (main before this release).

## 2026-12-08 19:45 ET — Claude — Looting Legends v0.7.194

- Looting Legends playtest v0.7.194: deer (and the other land animals) no longer get stuck at the shoreline of the Home Island.
  - An animal that ends up in the shallows wades straight out to the nearest dry ground. Before, every step it tried was "into the water", so it turned and froze there for good.
  - Animals no longer appear in the shallows or right on the waterline.
  - Wandering goals must be walkable (no water, no cliff on the way). On the narrow beach under the east cliffs, where inland is a wall, a deer walks along the beach to open ground instead of pacing back and forth.
  - Headless test, 40 deer placed along the shoreline for 5 minutes, 3 runs: 23 stuck deer before, 0 after.
- `games/looting-legends-playtest/index.html` → v0.7.194 (creature wandering only). No outfit files changed.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `823cfde` (main before this release).

## 2026-12-08 19:25 ET — Claude — Santa's Slay: laser vision, combos, Bunzilla, sleigh escape

- Laser Vision: beating Dark Santa unlocks it. Hold L (keyboard), hold D-pad ▼ (controller; a tap is still the Jingle Wave) or the new Laser touch button. It locks onto the nearest enemy and has a heat gauge.
- Chimney Drop (dive slam) runs on an exhaust gauge: drop again and again; three in a row overheats it for a moment.
- Mixed combos: chaining different moves (punch → snowball → slam, etc.) within ~2.4 s adds damage (up to ×2.2) and pops COMBO! / SUPER / MEGA comic words. New tutorial step explains it.
- Bunzilla: snowball him 3–5 times to stun him, punch him up to 10 times while he's dizzy, then slam — about 2–4 rounds depending on combos. The boss bar shows the current step. Fumbling his swipe combo or the button-press clash gets you choke-slammed or drop-kicked.
- New Sleigh Escape level: fly the present-loaded sleigh to a beacon while elf jets shoot at the cargo. In the story after the jet chase, every 10 waves in endless (7, 17…), and in the developer menu.
- `games/santas-slay/`: new `js/moves.js`, `js/sleigh.js`; updated `index.html` (keeps `noindex, nofollow`) and several game scripts. No other site files changed.
- Rollback revision: `18218f6` (main before this release).

## 2026-12-08 19:05 ET — Claude — Santa's Slay: rip-in-half intro, ragdolls

- Santa's Slay (hidden link): in the title trailer the elves now rip the first Santa in half and his pieces burst across the snow with blood, garland and presents, instead of him falling over.
- Enemies go ragdoll when they're knocked flying or knocked down: floppy limbs, whiplash, a bounce off the snow on big hits, and a different sprawl (on the back or face down) every time.
- `games/santas-slay/`: updated `index.html` (adds `js/ragdoll.js`, keeps `noindex, nofollow`), `js/title.js`, `js/enemies.js`; new `js/ragdoll.js`. No other site files changed.
- Rollback revision: `18218f6` (main before this release).

## 2026-12-08 19:37 ET — Claude — Looting Legends v0.7.193

- Looting Legends playtest v0.7.193: the Sorcerer's wizard hat is shaped like the owner's reference picture. The brim bends down at the sides (front and back stay nearly level) and the hat is tilted back about 13° on the head. The crown and bent tip are the original model's, unchanged. Approved by the owner from in-game views of all four sides.
- `games/looting-legends-playtest/index.html` → v0.7.193 (version number only). Replaced `assets/outfits/sorcerer_hat.glb`.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `b445685` (main before this release).

## 2026-12-08 18:42 ET — Claude — Looting Legends v0.7.192

- Looting Legends playtest v0.7.192: the Sorcerer's robe (the outfit the Oracle gives) now looks like the owner's original model. The whole robe is sized by one even scale, so the boots are no longer blown up and the robe is no longer squeezed flat. The sleeves sit on the arms, the boots are a little bigger so the feet fit, and the cloth only moves out where the body would poke through. Approved by the owner from an in-game before/after.
- `games/looting-legends-playtest/index.html` → v0.7.192 (version number only). Replaced `assets/outfits/sorcerer_base.glb`. The Sorcerer hat and mantle are unchanged; they're next.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `c7a239f` (main before this release).

## 2026-12-08 17:35 ET — Claude — Looting Legends v0.7.191

- Looting Legends playtest v0.7.191: the Oracle talks in the same talk panel as Captain Seahorse and every other NPC (it used to open the inventory). Ask her about vocations, pick a class, and she asks once before making it yours. Under level 8 she tells you to come back.
- The Oracle stands in the middle of the big flat rock on top of the Home Island, facing west, the way the Knight faced in the owner's screenshots.
- With the inventory open you can't walk, run, jump or roll any more.
- New outfit window, laid out like Tibia's: the inventory's Outfit button opens it at any time. It has a live picture of your character (drag it or use the turn buttons), arrows through your outfits (your class's good and evil looks; every class with the developer window on), a box for each add-on, the hat, and Ok / Cancel (Cancel puts back what you had). Clothes & skin opens the sewn-clothes and skin section as before. The Oracle only gives you your first class outfit.
- Developer window › Outfits has a Quick outfit check: every class and style with Base, Full, or one add-on on or off in one click. The developer window can put on any outfit without the Oracle.
- `games/looting-legends-playtest/index.html` → v0.7.191. No outfit model files changed.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `f8bb2b0` (main before this release).

## 2026-12-08 15:50 ET — Claude — Looting Legends v0.7.190

- Looting Legends playtest v0.7.190: the Ranger is recoloured, with a forest-green hood and cloak and charcoal-grey accents.
- `games/looting-legends-playtest/index.html` → v0.7.190. Replaced `assets/outfits/ranger_base.glb`, `ranger_hood.glb` and `ranger_cloak.glb`.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `43a614a` (main before this release).

## 2026-12-08 15:22 ET — Claude — Looting Legends v0.7.189

- Looting Legends playtest v0.7.189: the evil suits' hems and capes hang like the originals.
- `games/looting-legends-playtest/index.html` → v0.7.189. Replaced the four evil bases (`evilknight_base.glb`, `evilranger_base.glb`, `evilsorcerer_base.glb`, `evildruid_base.glb`) and their capes and mantles (`evilknight_cape.glb`, `evilranger_cloak.glb`, `evilsorcerer_mantle.glb`, `evildruid_mantle.glb`) in `assets/outfits/`.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `ce67d7a` (main before this release).

## 2026-12-08 15:15 ET — Claude — Looting Legends v0.7.188

- Looting Legends playtest v0.7.188: the good outfits' hems and capes hang like the originals.
- `games/looting-legends-playtest/index.html` → v0.7.188. Replaced `assets/outfits/knight_base.glb`, `sorcerer_base.glb`, `ranger_base.glb`, `druid_base.glb`, `knight_cape.glb`, `sorcerer_mantle.glb` and `ranger_cloak.glb`.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `4e810fe` (main before this release).

## 2026-12-08 15:11 ET — Claude — Looting Legends v0.7.187

- Looting Legends playtest v0.7.187: evil shoulder pieces widened to match the originals.
- `games/looting-legends-playtest/index.html` → v0.7.187. Replaced `assets/outfits/evilknight_cape.glb`, `evilranger_cloak.glb`, `evilsorcerer_mantle.glb` and `evildruid_mantle.glb`.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `5671118` (main before this release).

## 2026-12-08 15:04 ET — Claude — Looting Legends v0.7.186

- Looting Legends playtest v0.7.186: evil capes and mantles refit to their original proportions.
- `games/looting-legends-playtest/index.html` → v0.7.186. Replaced `assets/outfits/evilknight_cape.glb`, `evilranger_cloak.glb`, `evilsorcerer_mantle.glb` and `evildruid_mantle.glb`.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `5e2bfa1` (main before this release).

## 2026-12-08 13:01 ET — Claude — Looting Legends v0.7.185

- Looting Legends playtest v0.7.185: outfit shoes on all 8 outfits.
- `games/looting-legends-playtest/index.html` → v0.7.185. Replaced the 8 outfit bases in `games/looting-legends-playtest/assets/outfits/`: `knight_base.glb`, `sorcerer_base.glb`, `ranger_base.glb`, `druid_base.glb`, `evilknight_base.glb`, `evilsorcerer_base.glb`, `evilranger_base.glb`, `evildruid_base.glb`.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `a229f71` (main before this release).

## 2026-12-08 12:42 ET — Claude — Looting Legends v0.7.184

- Looting Legends playtest v0.7.184: Ranger and Evil Ranger quiver fix; shield and two-hander guards lowered out of the face; mace and axe wind-ups clear hoods; hands no longer go through capes on the walk.
- `games/looting-legends-playtest/index.html` → v0.7.184. Replaced `games/looting-legends-playtest/assets/outfits/ranger_cloak.glb` and `evilranger_cloak.glb`.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `6337cb4` (main before this release).

## 2026-12-08 10:40 ET — Claude — Looting Legends v0.7.183

- Looting Legends playtest v0.7.183: wands and rods follow the reference server.
- `games/looting-legends-playtest/index.html` → v0.7.183. No asset changes.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `9c987c6` (main before this release).

## 2026-12-08 10:33 ET — Claude — Looting Legends v0.7.182

- Looting Legends playtest v0.7.182 (includes v0.7.180): bows are held upright in the left hand, sized to the character, and drawn and released smoothly; crossbows sit at the shoulder; 8 more arrow and bolt types.
- `games/looting-legends-playtest/index.html` → v0.7.182. No asset changes.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `ed1170d` (main before this release).

## 2026-12-08 10:04 ET — Claude — Looting Legends v0.7.180

- Looting Legends playtest v0.7.180: distance fighting.
- `games/looting-legends-playtest/index.html` → v0.7.180. No asset changes.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `c799578` (main before this release).

## 2026-12-08 09:02 ET — Claude — Looting Legends v0.7.179

- Looting Legends playtest v0.7.179: other players see your block guard and sparks in multiplayer, and your legs step while blocking.
- `games/looting-legends-playtest/index.html` → v0.7.179. No asset changes.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `8edbeb3` (main before this release).

## 2026-12-08 08:44 ET — Claude — Looting Legends v0.7.178

- Looting Legends playtest v0.7.178: melee polish. Sparks fly on a block (double on a parry), blocked attackers bounce back, and the controller help shows hold B to Block and tap B to Dodge.
- `games/looting-legends-playtest/index.html` → v0.7.178. No asset changes.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `c78baab` (main before this release).

## 2026-12-08 06:31 ET — Claude — Looting Legends v0.7.177

- Looting Legends playtest v0.7.177: melee fighting. Swords, axes and clubs each swing their own way, two-handed weapons are held in both hands, and you can hold Block (C, or B on a controller) to raise a shield and parry.
- `games/looting-legends-playtest/index.html` → v0.7.177. No asset changes.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `191ae29` (main before this release).

## 2026-12-08 05:26 ET — Claude — Looting Legends v0.7.176

- Looting Legends playtest v0.7.176: outfit clean-up (boots no longer show through capes, Evil Ranger ankles fixed).
- `games/looting-legends-playtest/index.html` → v0.7.176. Replaced `games/looting-legends-playtest/assets/outfits/evilranger_base.glb` and `evilranger_cloak.glb`.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `8a085c3` (main before this release).

## 2026-12-08 01:57 ET — Claude — Looting Legends v0.7.175

- Looting Legends playtest v0.7.175: HiddenLevelPirateHat outfit piece.
- `games/looting-legends-playtest/index.html` → v0.7.175. New `games/looting-legends-playtest/assets/outfits/piratehat.glb` (1.3 MB).
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `835148e` (main before this release).

## 2026-12-08 01:51 ET — Claude — Looting Legends v0.7.174

- Looting Legends playtest v0.7.174: Evil Druid outfit style for the Druid.
- `games/looting-legends-playtest/index.html` → v0.7.174. New `games/looting-legends-playtest/assets/outfits/evildruid_base.glb` (1.3 MB), `evildruid_hood.glb` (1.1 MB) and `evildruid_mantle.glb` (1.4 MB).
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `bc52e66` (main before this release).

## 2026-12-08 01:24 ET — Claude — Looting Legends v0.7.173

- Looting Legends playtest v0.7.173: Evil Knight helmet now covers the back of the head.
- `games/looting-legends-playtest/index.html` → v0.7.173. Replaced `games/looting-legends-playtest/assets/outfits/evilknight_helmet.glb` (1.1 MB).
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `92a4e48` (main before this release).

## 2026-12-08 01:16 ET — Claude — Looting Legends v0.7.172

- Looting Legends playtest v0.7.172: Evil Ranger outfit style for the Paladin.
- `games/looting-legends-playtest/index.html` → v0.7.172. New `games/looting-legends-playtest/assets/outfits/evilranger_base.glb` (1.3 MB), `evilranger_hood.glb` (1.0 MB) and `evilranger_cloak.glb` (1.5 MB).
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `5ef11b4` (main before this release).

## 2026-12-08 01:15 ET — Claude — Looting Legends v0.7.171

- Looting Legends playtest v0.7.171: Evil Sorcerer outfit style for the Sorcerer.
- `games/looting-legends-playtest/index.html` → v0.7.171. New `games/looting-legends-playtest/assets/outfits/evilsorcerer_base.glb` (1.3 MB), `evilsorcerer_hood.glb` (1.1 MB) and `evilsorcerer_mantle.glb` (1.3 MB).
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `5f26ad9` (main before this release).

## 2026-12-08 01:10 ET — Claude — Looting Legends v0.7.170

- Looting Legends playtest v0.7.170: Evil Knight outfit style for the Knight, plus multiplayer party, mouse and hair-sync fixes (v0.7.169).
- `games/looting-legends-playtest/index.html` → v0.7.170 (v0.7.169 was not published on its own). New `games/looting-legends-playtest/assets/outfits/evilknight_base.glb` (1.3 MB), `evilknight_helmet.glb` (1.1 MB) and `evilknight_cape.glb` (1.4 MB).
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `63a0896` (main before this release).

## 2026-12-08 01:02 ET — Claude — Looting Legends v0.7.168

- Looting Legends playtest v0.7.168: the good Ranger outfit (Paladin class) with hood and leaf cloak add-ons.
- `games/looting-legends-playtest/index.html` → v0.7.168. New `games/looting-legends-playtest/assets/outfits/ranger_base.glb` (1.4 MB), `ranger_hood.glb` (1.3 MB) and `ranger_cloak.glb` (1.4 MB). The old `paladin.glb` stays.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `d610445` (main before this release).

## 2026-12-08 00:57 ET — Claude — Looting Legends v0.7.167

- Looting Legends playtest v0.7.167: the good Sorcerer outfit with wizard hat and mantle add-ons.
- `games/looting-legends-playtest/index.html` → v0.7.167. New `games/looting-legends-playtest/assets/outfits/sorcerer_base.glb` (1.3 MB), `sorcerer_hat.glb` (1.4 MB) and `sorcerer_mantle.glb` (1.3 MB). The old `sorcerer.glb` stays.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `ff40026` (main before this release).

## 2026-12-08 00:50 ET — Claude — Looting Legends v0.7.166

- Looting Legends playtest v0.7.166: the good Knight outfit with helmet and cape add-ons.
- `games/looting-legends-playtest/index.html` → v0.7.166. New `games/looting-legends-playtest/assets/outfits/knight_base.glb` (1.4 MB), `knight_helmet.glb` (1.3 MB) and `knight_cape.glb` (0.8 MB). The old `knight.glb` stays.
- Keeps `noindex, nofollow`. GCA untouched.
- Rollback revision: `e3b31d8` (main before this release).

## 2026-12-08 00:25 ET — Claude 4 — Looting Legends v0.7.165

- `games/looting-legends-playtest/index.html` → v0.7.165: the Druid is redone as a fawn (spotted tunic, leaf skirt, boots) with a deer hood and antlers as its first add-on. All add-ons are open and free for testing, with switches in Menu › Outfits.
- New `games/looting-legends-playtest/assets/outfits/druid_base.glb` (1.3 MB) and `druid_hood.glb` (1.0 MB), shrunk and fitted from Levi's Meshy models. The old `druid.glb` stays (it is no longer used).
- Keeps `noindex, nofollow`. GCA untouched.

## 2026-12-07 ~23:20 ET · Atlas · GCA V1 v1.0.23 on the website: car fuel, car damage, explosions, in-car gauges

- `games/gca-v1/index.html` now serves GCA V1 **v1.0.23** (was v1.0.22). Keeps `noindex, nofollow`.
  - Fuel: every car spawns with some fuel (parked cars 25-100%); burn depends on throttle and distance (a full tank is roughly 6-10 minutes of normal driving). Low fuel: the needle flashes, a chime plays and a "GAS ### m" arrow points to the gas station. Empty: the engine sputters and dies, the car coasts to a stop, and you can still get out. At the gas station, Interact = "Refuel" (free, about 4.5 s from empty to full; driving off stops it).
  - Damage: each car has HP (trucks and buses tougher, bikes weaker). Crashes hurt by impact speed, bullets by weapon (an RPG blows a car up in one hit). Light smoke, then black smoke, then fire, then an explosion 5-8 s later: fireball, flash, shockwave, debris, burnt-out wreck. Explosions hurt and ragdoll people nearby (and you), and can set off nearby cars. Traffic uses the same system. Blowing up a car is a crime the police react to.
  - HUD: a classic round fuel gauge (E / F) and a damage meter slide in by the HP bar only while you're in a car (top-left on phones).
- No new asset files; all new sounds are made in the browser (Web Audio).
- Rollback revision: `df9efac` (main before this release).

## 2026-12-07 23:20 ET — Claude 4 — Looting Legends v0.7.164
- `games/looting-legends-playtest/index.html` → v0.7.164: the seven studio hairstyles from GCA V1 (Atlas's shared hair) in the Lab › Hair menu. New `assets/hair/hair_*.glb` (7 files, 4.4 MB, copies of `G:\Game Design\shared\hair\`).

## 2026-12-07 ~23:10 ET · Atlas · GCA V1 v1.0.22 on the website: police + wanted stars, dogs and cats (and their poop), Looting Legends water

- `games/gca-v1/index.html` now serves GCA V1 **v1.0.22** (was v1.0.21). Keeps `noindex, nofollow`.
  - GTA-4-style police: cops see crimes (~34 m, line of sight), witnesses call them in after 5-9 s, gunshots are heard 60 m away; 1-5 wanted stars top right (own `#gca-wanted` element) with a flashing search mode and a small radar; lose them out of sight (16 s + 5 s a star). Foot cops in Downhill Delinquents' cop uniform; patrol cars are the City Pack black-and-white police cars (parts 27-30) with flashing light bars and a siren. 1 star: arrest (BUSTED), 2+: they shoot, 3+: cruisers ram / box you in; WASTED / BUSTED send you to the safe house with no stars. Cop takedowns use 1.0.21's ragdoll.
  - Rare dogs and cats (at most 3 near you), each with its own coat colour, markings and size; they wander, sit, run from gunshots, burps, farts and cars.
  - Their poop: "Pick up poop", throw it with attack; smears on walls / cars / people (drips, green stink lines, flies); ~70% of people hit fight you, the rest run; a cop seeing it is a 1-star assault.
  - Looting Legends v0.7.161 water (`view/water.js`, `view/water-fx.js`): depth-coloured sea, shore foam, ripples, splashes, wakes, wet footprints; ocean ambience.
- New: `games/gca-v1/assets/creatures/dog.glb` (from Looting Legends), `cat.glb` + `cat_LICENSE_CC0.txt` (Vuena "Free Low-Poly Animals", CC0), `assets/sfx/amb_ocean.mp3` (Looting Legends' ocean waves). The City Pack police cars load from the existing `tools/world-editor/assets/packs/city-citypack-vehicles.js`.
- Rollback revision: `31217c0` (main before this release).

## 2026-12-07 ~22:45 ET · Atlas · GCA V1 v1.0.21 on the website: playtest 2 (guns, car hits, bat, sidewalks, solid cars)

- `games/gca-v1/index.html` now serves GCA V1 **v1.0.21** (was v1.0.20). Keeps `noindex, nofollow`.
  - Owner (Levi), playtest 2: real-size gas station; GTA-style car hits (ragdoll over / under the car, knock-downs, rare top-speed burst); every gun held forward with a proper grip, aim down the sights (LT / right mouse) in third and first person, sniper scope, GTA4-style recoil / bloom / reload; one real single-shot sound per shot (no overlapping clips), tracers instead of spell effects; a baseball bat (Armory, new players start with it); solid kerbs and cars (stand on them); pedestrians only on pavements / parks; flat-colour buildings instead of the photo-textured set.
- New: `games/gca-v1/assets/gca-audio/gun_*.mp3`, `emote_burp_*.mp3`, `emote_fart_*.mp3`, `GUN_SOUNDS_CREDITS.md`; `games/gca-v1/assets/gca-weapons/bat.js`. Changed: `games/gca-v1/assets/areas/glitch_city.cmworld` (regenerated map).
- Rollback revision: `7daed2a` (main before this release).

## 2026-12-07 20:15 ET — Claude 4 — Looting Legends v0.7.163
- `games/looting-legends-playtest/index.html` → v0.7.163: the top and sides of the cheeks blend smoothly into the body.

## 2026-12-07 19:55 ET — Claude 4 — Looting Legends v0.7.162
- `games/looting-legends-playtest/index.html` → v0.7.162: slight jiggle on the cheeks.

## 2026-12-07 ~18:20 ET · Atlas · GCA V1 v1.0.20 on the website: Downhill Delinquents wardrobe + studio hair

- `games/gca-v1/index.html` now serves GCA V1 **v1.0.20** (was v1.0.19). Keeps `noindex, nofollow`.
  - Owner (Levi): "can you get the hairstyles and the clothes etc from [Downhill Delinquents]?", plus his hair reference sheet.
  - **Customize** (was "Hair & accessories"): tabs for Hair, Costumes, Tops, Jackets, Bottoms, Shoes and Extras, all free. Hair has colour swatches, a colour wheel and "Style's own colour". Choices are saved; old saves keep their hairstyle and colour.
  - **Studio hair:** 7 new styles from Levi's reference (Short Crop, Side Quiff, Bob, Long Straight, Pompadour, Top Bun, Mohawk), plus DD's 12 hairstyles and GCA's Twin puffs, Coils and Braids.
  - **DD clothes:** the tees, tanks, flannels, hoodies and print tees, the vests, leathers and bombers, the jeans, shorts, briefs and pants, the 4 shoes, the extras (studs, bands, shades, headphones, chains) and the 11 costumes, fitted to GCA's character (they follow the build slider and skin colour). No boards, decks, wheels or bikes.
- New: `games/gca-v1/assets/dd/decks/` (13 DD print images) and `games/gca-v1/assets/hair/` (7 hair GLBs), each with `assets-js/` wrappers.
- Rollback revision: `19a0daf`.

## 2026-12-07 17:45 ET — Claude 4 — Looting Legends v0.7.161
- `games/looting-legends-playtest/index.html` → v0.7.161: the cheeks from Levi's BasichHumanBooty model, exactly as modelled, on the base character (skin colour, moving with the body, covered by trousers and outfits). Replaces v0.7.160's reshaped body.

## 2026-12-07 17:20 ET — Claude 4 — Looting Legends v0.7.160
- `games/looting-legends-playtest/index.html` → v0.7.160: the base character has a little booty (shaped on the body, from Levi's BasichHumanBooty model).

## 2026-12-07 16:50 ET — Claude 4 — Looting Legends v0.7.159
- `games/looting-legends-playtest/index.html` → v0.7.159: on a controller, LB and RB each hold any spell or rune (picked from that bumper's wheel).

## 2026-12-07 16:30 ET — Claude 4 — Looting Legends v0.7.158
- `games/looting-legends-playtest/index.html` → v0.7.158: callouts, pings, parties (friendly fire, shared exp), player hits in multiplayer, and the RB / LB / D-pad controller layout. `assets/characters/leafling/leafling_moves.glb` now also holds 8 callout gestures (298 KB).

## 2026-12-07 ~16:45 ET · Atlas · GCA V1 v1.0.19 on the website: playtest fixes

- `games/gca-v1/index.html` now serves GCA V1 **v1.0.19** (was v1.0.18). Keeps `noindex, nofollow`.
  - Owner (Levi) playtest: L3 must sprint, a different button for horn / fart / burp, people react to burps and farts, hair not showing, cars circling and driving backwards, no spells, tougher and slower pedestrians, remove cars without a regular model, a black "O" mouth when you burp.
  - **No spells:** casting, mana / rune HUD, spell unlocks and the spell quest are off. Controls: **L3 click = sprint**; **RB (pad) / H (keyboard) / "Burp" touch button = horn in a car, burp or fart on foot**.
  - **Pedestrians:** 75-110 HP (was 30-49), fight back more often, flee at about 78% of your run speed. A burp or fart within 6 m sends most running; about 1 in 4 gets offended and fights.
  - **Hair** now shows on the character, sized to the head, with a real 3D preview in the style picker. **Burp mouth:** a small black circle on the face while the burp plays.
  - **Traffic:** cars face the way they drive, turn only at junctions, keep to the right-hand lane, no longer stop for cars passing the other way, and spawn facing along the street. More cars on the streets (up to 6, or 3 on slow devices).
- `games/gca-v1/assets/areas/glitch_city.cmworld`: regenerated map. The 13 parked "More Vehicles part 2" hover cars (gray struts instead of wheels, floating) were swapped for regular cars; nothing else in the map changed.
- Rollback revision: `6c80167`.

## 2026-12-07 15:55 ET — Claude 4 — Looting Legends v0.7.157
- `games/looting-legends-playtest/index.html` → v0.7.157: proximity voice chat in multiplayer (Menu → Multiplayer: microphone off / push to talk (Y) / open mic).

## 2026-12-07 15:40 ET — Claude 4 — Looting Legends v0.7.156
- `games/looting-legends-playtest/index.html` → v0.7.156: drop a whole backpack, your grave on the map, the Beacon of the Fallen spell, the phoenix loot drop, swapped stone icons, the item name under the backpack, and no dark dot in first person.

## 2026-12-07 · GCA V1 v1.0.18 on the website: title music starts as early as the browser allows

- `games/gca-v1/index.html` now serves GCA V1 **v1.0.18** (was v1.0.17). Keeps `noindex, nofollow`. Only this file changed.
  - Owner (Levi): "that music needs to start right when you open the game".
  - The title theme (`assets/gca-audio/music/gca_theme.mp3`, Levi's track) now tries to start as soon as the page loads, before the city map is loaded.
  - If the browser blocks autoplay, the first click, key or touch anywhere on the page starts it, including on the start screen (not only PLAY).
  - One shared music layer, so it doesn't start twice, and it carries on from the title screen into the city.
- Rollback revision: `d3da738`.

## 2026-12-07 · GCA V1 v1.0.17 on the website, orange-book code GCAV1

- `games/gca-v1/` now serves GCA V1 (Glitch City Adventure) **v1.0.17** (was v1.0.0). Keeps `noindex, nofollow`.
  - **New code:** type `GCAV1` in the orange book on the home page to open it (`index.html`, same pattern as `loot`, `mma` and `bbc`).
  - The game is the same file as `G:\Game Design\GCA V1\GCA_V1.html` plus the `noindex` tag. It runs over http from `assets/`; the `assets-js/` embeds are only for playing from a file, so they aren't needed.
  - The city model packs aren't copied: the game finds them in `tools/world-editor/assets/packs/` (same files).
  - New in `games/gca-v1/assets/`: `areas/` (Glitch City map, Kokomo island), `characters/`, `creatures/`, `items/`, `outfits/`, `tex/`, `sfx/`, `gca-audio/` (Levi's music track plus the car and gun sounds), `gca-weapons/`, `items.glb`, `items2.glb`, `runes.glb`.
  - The old `games/gca-v1/assets-js/` files from v1.0.0 are left in place, unused.
- Rollback revision: `c1e141e`.

## 2026-12-07 15:15 ET — Claude 4 — Looting Legends v0.7.155
- `games/looting-legends-playtest/index.html` → v0.7.155: no belt pouch on the hip when wearing a backpack.

## 2026-12-07 · Looting Legends v0.7.154: deer fall flat, natural sneak crouch

- `games/looting-legends-playtest/` now serves v0.7.154 (was v0.7.153). Keeps `noindex, nofollow`.
  - **Dead animals fall flat:** deer and other four-legged animals now roll onto their side and lie flat. Before, they could end up folded and propped up on their head and neck.
  - **Crouched idle:** standing still while sneaking now plays a natural crouched look-around, without the twitching arm.
  - Updated `assets/characters/leafling/leafling_moves.glb` (adds the crouch idle).
- Rollback revision: `7502fdd`.

## 2026-12-07 · Looting Legends v0.7.153: Professor Nullius moves to the Mainland

- `games/looting-legends-playtest/` now serves v0.7.153 (was v0.7.152). Keeps `noindex, nofollow`.
  - Professor Nullius and the MIRN ring are now on the Mainland, south-east of the temple. The tutorial islands only have Captain Seahorse and the Oracle.
- Rollback revision: `630a15a`.

## 2026-12-07 · Looting Legends v0.7.152: the MIRN ring

- `games/looting-legends-playtest/` now serves v0.7.152 (was v0.7.151). Keeps `noindex, nofollow`.
  - **New ring, MIRN (Magic isnt real nerd):** while worn and charged, magic hurts you 90% less. Its charge runs down only while you wear it, about an hour.
  - **Getting it:** Professor Nullius, a new NPC on the Hunting Island beach by the dock, doesn't believe in magic. Bring him 10 small stones, 5 wood and 3 meat and he gives you the ring.
  - **Recharging:** when it's below half, he recharges it for a random errand of island materials.
  - The quest log tracks the ring's charge and errands.
- Rollback revision: `a92ccd5`.

## 2026-12-07 · Looting Legends v0.7.151: front flip and sneaking

- `games/looting-legends-playtest/` now serves v0.7.151 (was v0.7.150). Keeps `noindex, nofollow`.
  - **Front flip:** tap the roll button (B) while still rising in a jump and your character does a front flip.
  - **Sneaking:** tap it standing still to crouch, then walk around sneaking. You move slower, your footsteps are softer, and creatures notice you at under half the distance. Tap it again, jump or sprint to stand up.
  - New file: `assets/characters/leafling/leafling_moves.glb` (81 KB, the sneak walks from the animation library).
- Rollback revision: `7cb6148`.

## 2026-12-07 · Looting Legends v0.7.150: louder footsteps, quiet boing

- `games/looting-legends-playtest/` now serves v0.7.150 (was v0.7.149). Keeps `noindex, nofollow`.
  - Footsteps are twice as loud, and there's a new Footsteps slider in Menu → Sound & mouse (0 to 2×).
  - The toadstool's boing is much quieter.
- Rollback revision: `4aacdf4`.

## 2026-12-07 · Looting Legends v0.7.149 + World Editor v0.69.23: stone and mushroom sounds, smooth mushrooms, steady footsteps

- `games/looting-legends-playtest/` now serves v0.7.149 (was v0.7.148). Keeps `noindex, nofollow`.
  - **The owner's new sounds:**
    - a skip sound at every skip on the water;
    - a plunk when a stone finally sinks;
    - a stone-on-ground knock when it lands on land;
    - a boing when you bounce on a toadstool.
  - **Footsteps:** a foot no longer sounds twice. This happened now and then on grass, when your speed shifted a little.
  - **Menus:** the character stops walking or running in place while the menu or inventory is open.
  - New files in `assets/sfx/`: `stone_skip`, `stone_skip_small`, `stone_plunk`, `stone_land_1`–`4`, `boing_1`–`4`.
- `tools/world-editor/` now serves v0.69.23: smooth, rounder mushrooms (the toadstool and Tibia's mushrooms). The game uses the same models.
- Rollback revision: `71dcc54`.

## 2026-12-07 · Looting Legends v0.7.148: controller on the start screen, right stick scrolls the inventory

- `games/looting-legends-playtest/` now serves v0.7.148 (was v0.7.147). Keeps `noindex, nofollow`.
  - **Start screen with a controller:** the D-pad or left stick moves between Play, Start over, the name box and the first-visit body and skin choices, with a gold ring on the selected one. A presses and Start plays.
  - **Inventory:** the right stick scrolls the section your selection is in, such as the backpack grid.
- Rollback revision: `f217b54`.

## 2026-12-07 · Looting Legends v0.7.147: wind-up throws, random skips, bow draw

- `games/looting-legends-playtest/` now serves v0.7.147 (was v0.7.146). Keeps `noindex, nofollow`.
  - **Wind-up:** hold Attack to wind up a small stone or draw a bow, and let go to throw or shoot. Full power takes about 1.2 s for stones and 1 s for bows.
    - A power bar shows while you hold, and the camera trembles a little once you're fully wound up or fully drawn.
    - A half-drawn bow hits softer.
  - **Skips:** every touch on the water is a roll that depends on the angle, speed and luck. A perfect full-power flat throw gets about 6 skips; 15 or more is rare and 40 or more about one in a million. Weak or steep throws get none.
    - You get a message for a new personal record.
  - **Stone in hand:** small stones now show in your hand.
- Rollback revision: `0691317`.

## 2026-12-07 · Looting Legends v0.7.146: skipping stones

- `games/looting-legends-playtest/` now serves v0.7.146 (was v0.7.145). Keeps `noindex, nofollow`.
  - **Throwing stones freely:** with small stones in hand and no creature targeted, a throw flies in a real arc. The camera's tilt sets the angle, and the usual tilt throws it flat.
  - **Skipping:** a flat throw onto water skips, about 10 times from the shore. Each touch leaves a ripple ring and a few drops.
  - **Splashing:** a steep or slow throw splashes and sinks; in the shallows you can pick it up again.
  - **On land:** stones land where they stop, to be picked up again, and they still hit creatures in their path.
- Rollback revision: `35295a5`.

## 2026-12-07 · Looting Legends v0.7.145: small stones

- `games/looting-legends-playtest/` now serves v0.7.145 (was v0.7.144). Keeps `noindex, nofollow`.
  - **Small stones** (Tibia's item 1294):
    - Little clusters lie on beaches and out in the open, and you gather them like the big stones.
    - They stack 100 to a slot and weigh a quarter of a stone.
    - Hold them in your hand and throw them: any class can, it trains distance fighting, and each hit does only a few points of damage.
    - Most thrown stones land near the target, so you can pick them up again.
- Rollback revision: `ded78df`.

## 2026-12-07 · Looting Legends v0.7.144: ocean waves, cave sounds, grass further out

- `games/looting-legends-playtest/` now serves v0.7.144 (was v0.7.143). Keeps `noindex, nofollow`.
  - **Ocean waves** (new `assets/sfx/amb_ocean.mp3`, the owner's ocean-waves clip as a 66 s loop):
    - plays along shores that face the open sea, heard from about 30 m away;
    - ponds, streams and narrow channels keep the gentle running-water sound.
  - **Caves:** the owner's "monsters cave" clip is now a steady low layer under the dripping water (new `assets/sfx/amb_cave_deep.mp3`). Before, it played only once every minute or two.
  - **Tall grass:**
    - reaches about 2.5 times further (95 m on High);
    - thins out with distance and grows in smoothly instead of popping in;
    - no longer grows through campfires, chests, stumps, walls or anything else standing on the ground.
- Rollback revision: `3da75de`.

## 2026-12-07 · Looting Legends v0.7.143 + World Editor v0.69.22: round splash drops, solid toadstool

- `games/looting-legends-playtest/` now serves v0.7.143 (was v0.7.142). Keeps `noindex, nofollow`.
  - Splash drops are little round dots instead of squares.
  - The big red toadstool is no longer see-through.
- `tools/world-editor/` now serves v0.69.22: the toadstool (nature.mushroom) is drawn from both sides. Its cap had been built inside-out, so it looked see-through. The game uses the same model.
- Rollback revision: `3fa50c4`.

## 2026-12-07 · Looting Legends v0.7.142 + World Editor v0.69.21: better water

- `games/looting-legends-playtest/` now serves v0.7.142 (was v0.7.141). Keeps `noindex, nofollow`.
  - **The sea:** coloured by its depth (clear turquoise in the shallows, deep blue further out) and see-through where it's shallow. Soft foam washes in and out where it meets the shore, and moving ripples catch the sun.
  - **Around the player:**
    - ripples spread as you wade;
    - drops splash up when you land in water, and running through it kicks up spray;
    - for a few seconds after you come out, your feet leave wet footprints that dry away.
- `tools/world-editor/` now serves v0.69.21. Waterfalls are layered: a darker sheet behind, a white veil in front, drops flying off the edges, spray where the water lands and a foam trail drifting downstream. New Inspector sliders (Layers, Drops, Spray, Foam trail). The game draws them the same way.
- Rollback revision: `9cc7ea5`.

## 2026-12-07 · Looting Legends v0.7.141 + World Editor v0.69.20: the owner's big list

- `games/looting-legends-playtest/` now serves v0.7.141 (was v0.7.140). Keeps `noindex, nofollow`.
  - **World:** weather, ARK-style tall grass, mushrooms and cave sounds.
    - Rain on most game days, 5 to 10 minutes long. It waters every farm plot.
    - Tall grass grows in patches on grassy ground and sways in the wind.
    - Toadstools are bouncy.
    - Tibia's food mushrooms (ids 2787-2796) grow in the wild and can be picked.
    - In caves, dripping water and distant rumbles replace the birds.
  - **Building:** fences snap end to end and round corners, there's a fence gate, and you can build beds and sleeping bags (sleep through the night; you wake there after dying). Creatures don't spawn on your foundations.
  - **Tools:** the hoe and the axe go in your hand. The hoe shows gold squares where it will dig; the axe chops the tree you face, or hits weakly.
  - **The net:** Ape Escape-style right-stick flicks, faster swings, it faces the way it swings, and it's put away when it leaves your backpack.
  - **Menus:** Outfit and skin colour moved from the pause menu to the inventory (Outfit, at the bottom). The Farmer's Catalog works with a controller.
  - **Developer menu:** three hairstyles with 14 colours, and rain buttons.
  - **Other fixes:**
    - No banker on the Home Island.
    - A chest in the Hunting Island cave to the desert island holds a rope and a torch.
    - The bear growls.
- New sounds: `assets/sfx/amb_cave_drip.mp3`, `cave_distant.mp3`, `bear_growl.mp3` (the owner's clips). `assets/items/loot_token.glb` is less metallic.
- `tools/world-editor/` now serves v0.69.20: a more detailed toadstool, and Tibia's small mushrooms as props.
- Rollback revision: `ac66ebd`.

## 2026-12-07 · Looting Legends v0.7.140 + World Editor v0.69.19: Tibia coins and the bank

- `games/looting-legends-playtest/` now serves v0.7.140 (was v0.7.139). Keeps `noindex, nofollow`.
  - Gold, platinum and crystal coins (Tibia ids 2148, 2152, 2160) are now items in your backpack, 100 to a slot, and weigh nothing.
  - Stacks look like Tibia's: 1 to 4 coins, then bigger piles as the count grows.
  - Shops take any mix of coins and give change.
  - Bankers Naji (Home Island campfire) and Paulie (Mainland) share one bank account. You can check your balance, deposit, withdraw, and change gold to platinum to crystal and back.
  - Gold saved before this update is moved into the bank account.
- `games/looting-legends-playtest/assets/map-items/2148.glb`, `2152.glb`, `2160.glb`: replaced with the new plain coin (Model created by Claude).
- `tools/world-editor/` now serves v0.69.19:
  - Coin props: one coin, a pile of 20 or a heap of 100, for each coin type.
  - Banker Naji / Banker Paulie spawn buttons.
- Rollback revision: `0f2faa0`.

## 2026-12-07 · Looting Legends v0.7.139 + World Editor v0.69.18: new rotworm, bear, Loot Tokens

- `games/looting-legends-playtest/` now serves v0.7.139 (was v0.7.138). Keeps `noindex, nofollow`.
  - The owner's new rotworm model. It rises out of a ring of dirt, its mouth pumps like it's swallowing, and its body ripples and sways like a worm.
  - The owner's bear model, as a new creature (Bear: 25 hp, 23 exp).
  - Loot Tokens: a gold-and-silver coin, a currency of its own apart from gold. They show in the inventory under Gold. How you earn and spend them is still being designed.
  - Fix (same day): the Lab's "Give me 100 Loot Tokens" button now stacks them in the chest when the backpack is full (it was putting just one there).
  - New files: `assets/creatures/rotworm.glb` (replaced, 18k triangles), `assets/creatures/bear.glb`, `assets/items/loot_token.glb`.
- `tools/world-editor/` now serves v0.69.18: Bear is in the Looting Legends creature list.
- Rollback revision: `2d9abbd`.

## 2026-12-07 · Looting Legends v0.7.138: graphics settings

- `games/looting-legends-playtest/` now serves v0.7.138 (was v0.7.137). Keeps `noindex, nofollow`.
  - New Menu → Graphics: Low / Medium / High / Ultra presets, plus resolution, shadows, view distance, creature distance, jiggle bones, a frame limit and an fps counter, all applied live.
- Rollback revision: `685eedf`.

## 2026-12-06 · Looting Legends v0.7.137: enchanting rules

- `games/looting-legends-playtest/` now serves v0.7.137 (was v0.7.136). Keeps `noindex, nofollow`.
  - Orbs of Enchantment aren't sold for gold any more; how they're earned is still being designed.
  - Enchanting farm tools works only on the Mainland.
- Rollback revision: `85f62f9`.

## 2026-12-06 · Looting Legends v0.7.136: NoxiousOT-style tool enchanting

- `games/looting-legends-playtest/` now serves v0.7.136 (was v0.7.135). Keeps `noindex, nofollow`.
  - Farm tool blessings follow NoxiousOT's Magical Enchantment now. Cipfried uses an Orb of Enchantment to give a tool 1 or 2 attributes (prefix and suffix, each with its own rarity).
  - An enchantment can never be redone. Salvaging it gives 50 magical dust, and 100 dust buys an orb. Cipfried also sells orbs.
- Rollback revision: `3a8de54`.

## 2026-12-06 · Looting Legends v0.7.135 + World Editor v0.69.17

- `games/looting-legends-playtest/` now serves v0.7.135 (was v0.7.134). Keeps `noindex, nofollow`.
  - Creatures turn away from the water and head inland instead of running along the shore.
  - Ragdolls are calmer and slower.
  - Captain Seahorse gives a bag the first time you talk to him.
  - Snakes are green and slither.
  - Loose stones to pick up on beaches and in open country.
  - The full Stardew-style farm tool set (hoe, watering can, pickaxe, axe, scythe, pan, milk pail, shears), with Stardew-style upgrades at Farmer John and NoxiousOT-style blessings at Cipfried. Lab → Farm tools (testing).
- `tools/world-editor/` now serves v0.69.17 (was v0.69.16). Keeps `noindex`; the Sketchfab-Standard packs stay off the site.
  - Nicer, chiselled rocks for Rocks & Mountains and the Mountain tool.
  - Creatures → Cave spawns: fill a cave with spawn areas.
- Rollback revision: `3088cf7`.

## 2026-12-06 · Looting Legends v0.7.134: build mode in the inventory

- `games/looting-legends-playtest/` now serves v0.7.134 (was v0.7.133). Keeps `noindex, nofollow`.
  - The inventory has a **🔨 Build mode** button (it says **Leave build mode** while building).
  - Getting attacked while building turns build mode off.
- Rollback revision: `2daad34`.

## 2026-12-06 · Looting Legends v0.7.133 (jiggle bones) + World Editor v0.69.16

- `games/looting-legends-playtest/` now serves v0.7.133 (was v0.7.132). Keeps `noindex, nofollow`.
  - The game plays jiggle (spring) bones made in the editor's Character Studio, with the same settings as the editor preview.
- `tools/world-editor/` now serves v0.69.16 (was v0.69.15). The only change is for the copy on the G: drive: **Test in Looting Legends** opens `..\LootingLegends\LootingLegends.html`. On the site, Test still opens the playtest.
- Rollback revision: `5fe5bf5`.

## 2026-12-06 · World Editor v0.69.15: GCA V1 template

- `tools/world-editor/` now serves v0.69.15 (was v0.69.14). Keeps `noindex`; the Sketchfab-Standard packs stay off the site.
  - Glitch City is the **GCA V1 template**: New map with the GCA V1 profile starts from it (the profile default), using the name you type. Size doesn't apply to it.
  - Switching an open map to GCA V1 with **Profile** offers to start from the template; Cancel keeps the map and only changes its profile.
  - A map started from the template is a new map: Save asks where to put it.
- Rollback revision: `3f50f84`.

## 2026-12-06 · World Editor v0.69.14: GCA V1 game profile; GCA V1 playtest added

- `tools/world-editor/` now serves v0.69.14 (was v0.69.13). Keeps `noindex`; the Sketchfab-Standard packs stay off the site.
  - New game profile **GCA V1**: the Assets panel opens on Cities, **Test in GCA V1** plays the map in the game, and New map can start from the Glitch City starter city (the city packs load first, so it opens with real models). Loading the city packs also redraws city objects already on the map.
  - Opening gzipped game maps (`.cmworld` copies from a game folder) works now.
- New: `games/gca-v1/` serves GCA V1 v1.0.0 (Glitch City Adventure), with `noindex, nofollow`. Its city models load from the editor's free packs in `tools/world-editor/assets/packs/`; credits in `games/gca-v1/CITY_PACKS_CREDITS.md`.
- Rollback revision: `5599ad6`.

## 2026-12-06 · World Editor v0.69.13: labelled rig markers

- `tools/world-editor/` now serves v0.69.13 (was v0.69.12). Keeps `noindex`; the Sketchfab-Standard packs stay off the site.
  - Biped auto-rig places 12 labelled markers instead of 27 joint dots: chin, shoulders, elbows, wrists, groin, knees and ankles (A = model's right, B = left), with a dashed centre line and a colour legend.
  - Spine, neck, head top, collarbones, hips, hands and toes are worked out from the markers. **⋯ All joints** shows every joint for fine tuning. The chin marker starts nearer the real chin.
- Rollback revision: `b988b5f`.

## 2026-12-06 · Looting Legends v0.7.132 playtest: 3D torch, more shared in multiplayer

- `games/looting-legends-playtest/` now serves v0.7.132 (was v0.7.131). Keeps `noindex, nofollow`.
  - Torches, lamps and candles are 3D in the hand, with a burning flame.
  - Multiplayer test also shares held gear, spell and rune effects, and pets and summons.
  - A relay (TURN) server can be set in Menu → Multiplayer for networks that block direct connections.
- Rollback revision: `211cf20`.

## 2026-12-06 · Looting Legends v0.7.131 playtest: peer-to-peer test multiplayer

- `games/looting-legends-playtest/` now serves v0.7.131 (was v0.7.130). Keeps `noindex, nofollow`.
  - Menu → Multiplayer: host a game for a room code, or join one. One player hosts and the others join.
  - Shared: players, chat, the host's creatures, buildings and loot.
  - Connections go through the free public PeerJS service (loaded from jsdelivr only when you host or join). This is a test setup; the Steam version will use dedicated servers.
- Rollback revision: `ae1b16d`.

## 2026-12-06 · Looting Legends v0.7.130 playtest: build mode from the controller

- `games/looting-legends-playtest/` now serves v0.7.130 (was v0.7.129). Keeps `noindex, nofollow`.
  - On a controller, tap View opens the inventory and hold View turns build mode on or off. Before this, a controller couldn't open build mode at all.
- Rollback revision: `fe32d3b`.

## 2026-12-06 · Looting Legends v0.7.129 playtest: underwater rules, torches in hand, greener bushes

- `games/looting-legends-playtest/` now serves v0.7.129 (was v0.7.128). Keeps `noindex, nofollow`.
  - Under the sea:
    - Torches, lamps, candles, fire weapons and the fishing rod can't be used, and lights go out when you arrive.
    - Fire does 50 % damage, both ways.
  - Torches, lamps and candles are held in the off hand (shield slot) and light the way in caves and at night.
  - Berry bushes are a deeper green and foliage reflects less glare.
- Rollback revision: `c020c58`.

## 2026-12-06 · World Editor v0.69.12: skin-weight tools, jiggle bones, remove models

- `tools/world-editor/` now serves v0.69.12 (was v0.69.11). Keeps `noindex`; the Sketchfab-Standard packs stay off the site.
  - Character Studio **🎨 Weights**: heat map per bone, paint (add / subtract / smooth), give a part or a mesh 100 % to a bone, repair weights, undo. Only skin weights change; geometry and textures are untouched. Library models save as a new copy.
  - Seams: vertices at the same spot always get the same weights (adjustable weld tolerance).
  - Auto-rig: protect parts (accessories, custom body parts) from auto-weighting; each follows one bone.
  - Jiggle: spring bones with stiffness, damping, bounce and gravity, live preview, saved in the GLB; click a part to add a new jiggle bone.
  - × on model tiles in the studio library and on imported assets in the Assets panel removes them (asks first).
- Rollback revision: `11ba5d6`.

## 2026-12-06 · Looting Legends v0.7.128 and World Editor v0.69.11: chest, bushes, gathering, spawn tools

- Game v0.7.128 (was v0.7.127):
  - The stash chest is no longer see-through.
  - Berry bushes are green instead of near-white.
  - Blueberries have a real inventory icon.
  - Gather ferns, tall grass, reeds and dry bushes with the action button for fiber and thatch; they grow back after 5 minutes.
  - Only one prompt shows (the small duplicate at the bottom is gone).
- Editor v0.69.11 (was v0.69.10): spawn areas can be stacked (a checkbox, or Shift-click), and "In tunnels" drops spawns onto the cave floor under or near the pointer. Keeps `noindex`; the Sketchfab-Standard packs stay off the site.
- Rollback revision: `f74aa9e`.

## 2026-12-06 · Looting Legends v0.7.127 playtest: maps can use the editor's model packs

- `games/looting-legends-playtest/` now serves v0.7.127 (was v0.7.126). Map objects from the World Editor's model packs (the new city packs and the other built-in packs) and imported models are drawn with their real models instead of stand-ins. Packs are read from `tools/world-editor/assets/packs/`, models packed into an exported map from the map itself, and, in the same browser, models imported into the editor from its asset library.
- Tested in headless Chrome: a map with two Cartocity buildings and a City Pack car drew all three with collision.
- Rollback revision: `2d49a9c`.

## 2026-12-06 · World Editor v0.69.10: city assets and a Game picker

- `tools/world-editor/` now serves v0.69.10 (was v0.69.9). Keeps `noindex`.
  - **Assets → Game:** Looting Legends, 🏙 Cities or All. Cities shows the new city packs (buildings, vehicles, streets, props, trees); Looting Legends hides them.
  - City packs made from the owner's Slices Pizza Game models, resized to Looting Legends scale (1 unit = 1 m). New folder `tools/world-editor/assets/packs/`: 17 CC-BY packs with credits in `CITY_PACKS_CREDITS.md`. Three packs under the Sketchfab Standard licence (Cartoon Town buildings and vehicles, Amusement Park) are left off the website and kept on the owner's G: drive.
- Rollback revision: `21041ab`.

## 2026-12-06 · Looting Legends v0.7.126 playtest and World Editor v0.69.9: rope spots lie on the ground

- `games/looting-legends-playtest/` now serves v0.7.126 (was v0.7.125): the dirt patch of each rope spot is tilted to the slope and laid over the cave floor like a blanket; the round patches of all cave entrances and exits bend over bumps.
- `tools/world-editor/` now serves v0.69.9 (was v0.69.8): rope spots and pick holes drape over the ground in the editor too. Keeps `noindex`.
- Tested in headless Chrome (rope spots within 3–4 cm of the floor, the steeper one tilted 30°); not checked by eye.
- Rollback revision: `96ac196`.

## 2026-12-06 · Looting Legends v0.7.125 playtest and World Editor v0.69.8: caves, darkness, building anywhere, steadier menus

- `games/looting-legends-playtest/` now serves Looting Legends v0.7.125 (was v0.7.124). No new asset files.
  - Start menu fits on one screen (story on the left, name and character on the right; shrinks to fit small windows).
  - No Captain Seahorse or dive prompts from caves underneath; the dive spot moved off the small start island to the big island's south beach (an editor "dive area" zone can place it).
  - No sea inside caves: no wading, splashing or sea surface underground, except pools made with the editor's new Cave water tool.
  - Your character no longer glows: caves are pitch dark and nights much darker without a light source or light spell.
  - No "Switch character" in the inventory or the pause menu; you change class only at the Oracle.
  - Build anywhere on dry land (not in the mainland town). Outside building zones creatures hit buildings 3× harder. Buildings wear down and collapse in about 36 hours unless repaired (R / controller Y in build mode).
  - One NPC talk menu (no extra yellow text over the head while talking).
  - The pause menu keeps the same size and position on every tab.
- `tools/world-editor/` now serves World Editor v0.69.8 (was v0.69.7). It keeps the `noindex` tag.
  - New **Cave water** tool under Burrow Caves; new Zone type **dive area**.
- Tested before pushing (headless Chrome + node): start menu at six window sizes, cave checks, Oracle flow, building zone/decay/repair, pause menu tab sizes, requirements QA run. Not yet played by hand.
- Rollback revision: `f164303` (latest `main` when this was pushed).

## 2026-12-05 · Looting Legends v0.7.124 playtest and World Editor v0.69.7: Oracle back, deer spread, new start screen, editor fixes

- `games/looting-legends-playtest/` now serves Looting Legends v0.7.124 (was v0.7.123). No new asset files.
  - **Fixed:** the Oracle, the stash chest, Farmer's Catalog and quest chests were missing in every build since about v0.7.106, because of a bundling bug. The Oracle now stands on top of the Home Island's hill, and you change class there.
  - **Fixed:** a campfire saved before the map finished loading no longer ends up in the middle of the big island.
  - **Deer** spread out across the Hunting Island instead of bunching at two spots.
  - **Dropped items** stay on the ground; past 200 in an area, the oldest crumbles away instead of dropping being refused.
  - **Start screen:** the owner's welcome story in a storybook font. The control lists are gone.
- `tools/world-editor/` now serves World Editor v0.69.7 (was v0.69.6). It keeps the `noindex` tag.
  - The water shader compiles again. It was missing a line break, the same in v0.68.0.
  - The "THREE is not defined" error on load is gone (Auto-rig picker).
- Tested before pushing (headless Chrome, game started):
  - Oracle on the hilltop; class change only there.
  - Level-up refill, low-health edges, corpse, loot prompt, controller drop and settings size.
  - Deer spread; 200-item cap.
  - Editor loads without the THREE error.
  - Not yet played by hand.
- Rollback revision: `58a0fb8` (latest `main` when this was pushed).

## 2026-12-05 · Looting Legends v0.7.123 playtest and World Editor v0.69.6: Tutorial Island base map, Magic Rope for all, ChatGPT's item models

- `games/looting-legends-playtest/` now serves Looting Legends v0.7.123 (was v0.7.116). It includes ChatGPT's v0.7.117–v0.7.121 work and Claude's v0.7.122–v0.7.123.
  - **Base map:** the Home Island is now Levi's World Editor map *Tutorial_Island*. It has all 40 spawn areas, 5 caves and 3 linked entrances, including a new sewer grate near the start. Captain Seahorse stays at both of his boats, and the dive area is unchanged.
  - **Underground:** open holes work at once, and shovel holes must be dug first. Entrances and exits work both ways. A cave with no linked exit lifts you back to the surface. Every class can cast Magic Rope at rope spots from level 9.
  - **Play:** a level up fills health and mana, and food heals over time. The screen edges go red at critical health. Vocations are limited to their own spells, and you change class at the Oracle on the Home Island peak. Corpses appear at the right height, and wolves ragdoll.
  - **Controls and menus:** Y on a controller drops items in front of you. There is a controller item-info line and one loot prompt, shown above the health bar. Fishing has a short cooldown, and a catch banner shows the fish. The settings window keeps one size.
  - **New assets:**
    - 1,196 item models in `assets/map-items/` (ChatGPT's packaging of the shared catalog, 1,549 in all).
    - `assets/areas/tutorial_home_island.cmworld` (the base map, gzipped).
- `tools/world-editor/` now serves World Editor v0.69.6 (was v0.68.0). It keeps the `noindex` tag.
  - Placing a hole or grate puts its exit on the tunnel floor below, and placement over solid ground is refused.
  - The cave cutaway is now called Tunnel View.
  - Shovel holes follow the slope.
  - Includes ChatGPT's vessel, produce and reused item models.
  - Playtest in game opens `../../games/looting-legends-playtest/`.
- Tested before pushing (headless Chrome, served like GitHub Pages):
  - The game boots with no page errors and the map loads.
  - Two captains are in place.
  - Sample new models load (2008, 2673, 5710).
  - Not yet played by hand on desktop or phone.
- Rollback revision: `b76b0c7` (latest `main` when this branch was made).

## 2026-12-05 · Looting Legends v0.7.116 playtest and World Editor v0.68.0: sea floor, backpack, Farmer John, creatures

- `games/looting-legends-playtest/` now serves Looting Legends v0.7.116. No new asset files.
  - **Under the sea:** no more birdsong; the sea floor is now Tibia's own kelp, laminaria, corals, sponges, anemones, starfish, shells, stones and rusty anchors, each with its Tibia item id.
  - **Backpack:** 1 slot per level up to 8. A worn bag or backpack adds to it, 20 slots at most. The backpack scrolls like a Tibia container.
  - **Equipment:** the worn-items panel is laid out like Tibia's equipment window.
  - **Farming:** Captain Seahorse no longer sells farm things. Farmer John (straw hat, overalls) sells them on the Mainland, and his catalog by the Home Island campfire lets you order before you get there.
  - **Creatures:** they slide along walls and shores instead of shaking, wait when they can't reach you, fall with gravity and topple the way they were hit.
- `tools/world-editor/` now serves World Editor v0.68.0, with the same sea floor models (under Nature) and Farmer John's catalog, plus a Farmer John spawn button. It keeps the `noindex` tag.
- Rollback revision: `c5c373d` (latest `main` when this was pushed).

## 2026-12-04 · World Editor v0.67.0: ground on top while digging, one level for all caves

- `tools/world-editor/` now serves World Editor v0.67.0 (this pull request had v0.66.0). It keeps the `noindex` tag.
  - **Ground on top:** a new Burrow Caves setting chooses what the ground on top does while the cave cutaway is on: Hidden, See-through or Shown.
  - **Same level for all caves:** keeps every new tunnel and cavern at one height, going just deeper wherever the ground above dips.
- Looting Legends is unchanged (v0.7.115).
- Rollback revision: `2bc0a15`.

## 2026-12-04 · World Editor v0.66.0: Terrain tab sections fold and move

- `tools/world-editor/` now serves Chocwit Mirk World Editor v0.66.0 (was v0.65.0). It keeps the `noindex` tag.
  - Every section of the Terrain tab folds away when you click its header.
  - Any section can be dragged by its ⠿ handle into any order.
  - The default order is Sculpt & paint, Burrow Caves, Map size, Water, then the rest.
  - Your order and folded sections are remembered in the browser.
  - Collapse all, Expand all and Reset order buttons are at the top.
- Looting Legends is unchanged (still v0.7.115).
- Rollback revision: `2bc0a15` (latest `main` when this was pushed).

## 2026-12-04 · Looting Legends v0.7.115 playtest and World Editor v0.65.0: ladder hole and stairs down redone

- `games/looting-legends-playtest/` now serves Looting Legends v0.7.115. No new asset files.
  - The ladder hole (428) shows a deep shaft with the ladder running all the way down.
  - The stairs down (410) are an open stairwell with no roof.
  - Both are drawn through their opening with a stencil, so the ground isn't cut. Stepping into either takes you down.
- `tools/world-editor/` now serves World Editor v0.65.0, with the same models. The viewport renderer now has a stencil buffer. It keeps the `noindex` tag.
- Rollback revision: 7c32166 (latest `main` when this was pushed).

## 2026-12-04 · Looting Legends v0.7.114 playtest and World Editor v0.64.0: cave entrances finished

- `games/looting-legends-playtest/` now serves Looting Legends v0.7.114. No new asset files.
  - Daylight now shines through the hole onto each rope spot.
  - The Magic Rope spell (exani tera) is added.
  - The open-hole and ladder models are cleaned up to look more like their Tibia sprites.
- `tools/world-editor/` now serves World Editor v0.64.0. It keeps the `noindex` tag.
  - Playtest uses the cave entrances and exits: you fall into holes, and E climbs, digs and goes up.
  - Block Caves no longer open the ground; their entrance is a ladder pair.
- Rollback revision: `7c32166 (latest `main` when this was pushed)`.

## 2026-12-04 · Looting Legends v0.7.113 playtest and World Editor v0.63.0: caves stay underground, Tibia entrances and exits

- `games/looting-legends-playtest/` now serves Looting Legends v0.7.113 (this pull request had v0.7.112). No new asset files.
  - **Caves never break the surface:** a 1.5 m roof of rock always stays under the ground.
  - **Ways in and out, after Tibia's sprites and item ids:** holes (383), loose stone piles you dig open with a shovel (481), quest piles that drop only you (7932), hidden sand tombs (231), muddy floors you break with a pick (354), ladders (428 / 1386), sewer grates (430) and stairs (410 / 1385). Rope spots (384) need a rope to climb back up. Light shovel and the Secret Agent multi-tools added.
- `tools/world-editor/` now serves Chocwit Mirk World Editor v0.63.0 (was v0.62.0). It keeps the `noindex` tag.
  - Burrowed caves no longer cut holes in the terrain.
  - The cave tool places entrances and exits in pairs and warns about a missing half.
- Rollback revision: `d8289611866cd8539b21718b4e3177ee4967e9e9`.

## 2026-12-04 · Looting Legends v0.7.112 playtest: every menu in the Settings style, new music

- `games/looting-legends-playtest/` now serves Looting Legends v0.7.112 (was v0.7.109). It adds four music files to `assets/sfx/`: `music_cave.mp3`, `music_battle.mp3`, `music_jungle.mp3` and `music_desert.mp3`.
- **Menus:** the start screen, inventory (all tabs), NPC talk and shops, quest log and reports, and the voyage screen now share the Settings menu's look: a dark wood frame with gold studs, gold serif titles, stone tabs and parchment pages.
- **Coin:** a drawn gold coin replaces the 🪙 emoji, which showed as a box on Windows 10.
- **Music:** the default music volume is now 0.2 (was 0.5).
- **New music:**
  - cave music once you're fully underground;
  - battle music in fights with creatures worth 50 or more experience. It fades in and out like Skyrim's.
  - jungle and desert songs kept for islands that aren't mapped yet.
- Rollback revision: `1c485c50a078b47ce3f39eb086923ab405163d24`.

## 2026-12-04 · Looting Legends v0.7.109 playtest and World Editor v0.62.0

- **Orange book `loot`:** `games/looting-legends-playtest/` now serves Looting Legends v0.7.109 (was v0.7.68). Same page format as before: the build plus the no-indexing tag.
  - New in the game since v0.7.68: caves dug with the World Editor, creatures in caves, the Tibia-style map in the inventory, Captain Seahorse's Hunting Island boat, catching nets and soul shards, NPC shop menus, fishing and under-the-sea sounds, the Oracle statue and stash chest, and more (the game's own CHANGELOG has the details).
  - Added 11 asset files the newer builds load: `assets/creatures/wolf_grey.glb`, `assets/items/soul_shard.glb`, and 9 sounds in `assets/sfx/`. Updated `assets/characters/leafling/leafling_combat.glb`.
  - The other 543 hosted assets are unchanged: checked against the game's local asset set, they are the same size.
- **Orange book World Editor:** `tools/world-editor/` now serves Chocwit Mirk World Editor v0.62.0 (was v0.51.0). It keeps the `noindex` tag.
  - New since v0.51.0: Burrow Caves (tunnels, caverns, Tibia cave things, cave spawns, export for Looting Legends), Cave Builder, building stamps, Captain Seahorse's boat, the Looting Legends roster, Tibia landmark and cave props, and more (the editor's own CHANGELOG).
- `CNAME`, the homepage, the bookshelf, More Games and the other games are unchanged.
- Rollback revision: `a1cf05eb75a23e8e952a19faae28b90b22c8e729`.

## 2026-12-03 · Color It Alive test print and play standalone page

- Added `games/color-it-alive/test-print.html`, a letter-landscape printer calibration and kids' activity page with color bars, rainbow/grayscale gradients, registration targets, patterns, line widths and text sizes, plus tic-tac-toe.
- Included a randomized 4×4 Sudoku generated from a valid filled grid and verified to have exactly one solution. New Puzzle makes another grid; the current grid stays fixed while print preview is open. A separate printable answer key is optional.
- This is a standalone direct URL; a button in the game itself **has not** been added. An attempted update to the 9.5MB game bundle failed before commit. No local Windows source or visual printer testing was available. No claim of live deployment verification.
- Rollback revision before the standalone page: `f589468074d6b43289c25922d577df33529289db`; standalone page commit: `647a53321ea8e80bd9d69e55847814bab1e03938`.

## 2026-12-03 · Moonie's Fun Farm recurring holidays

- Added a modular local-calendar holiday system: Christmas from December 1–25 (animal hats, snowy ground, capped snowfall, barn lights and barn countdown); New Year December 31–January 1 (repeatable ten-second ball drop and confetti); Valentine's Day February 14 (floating hearts around Moonie and all ten farm friends).
- Effects run only in the active farm hub, restore the original ground and suspend during activities and pause. Optional preview via `?holidayPreview=christmas`, `christmas-day`, `new-year`, `valentine` or `normal`.
- Kept the November 25 release chunks and existing MooPix loader patches intact; optional holiday injection fails open to the original game if its file or integration anchors are unavailable. For a standalone Android build, embed this module and hooks into the verified editable source rather than relying on the website loader.
- Verified 52 calendar boundary cases across four years, two countdown cases, unique integration anchors, loader syntax and 2 reconstructed executable script(s). Desktop/iPhone/Fire tablet rendering and gameplay still require visual testing; local Windows source was not accessible from this session.
- Rollback revision: `93e3ec9f3e5347a5b4d281e3fd41542c88ff6e57`.

## 2026-12-02 · Looting Legends playtest

- The orange book accepts `loot` and opens Looting Legends v0.7.68 in its own hosted folder. The early Looting Legends build still opens from More Games.
- Packaged 544 matching game assets under the new route. The page requests no search indexing. The orange-book code provides navigation, and the playtest URL is public.
- Tested the orange-book route at desktop and phone sizes, existing code routes, invalid input, and the legacy link. On desktop, the hosted package loaded its character and entered play without a page exception in local Edge. Full gameplay remains to be playtested.
- Rollback revision is `62325021f9995fd6787f175ab8023ef2d65ba07d`.

## 2026-12-02 (late)

- Updated Baby Battle Central (`games/baby-battle-central/index.html`):
  - New Pool Party level: a fenced pool with foam pads, rubber ducks, rings, beach balls, noodles, loungers and an umbrella.
  - Babies swim in the water.
  - New Shark Attack mode: babies swim across before the timer runs out, sharks eat swimmers, rubber ducks stun sharks, and caught or slow babies become sharks.
- Verified headless: full bot matches, playing as the shark, every mode on the pool level, two-tab online sync, and the release file at desktop and phone sizes with no page errors. Rollback revision is 25bba4c.

## 2026-12-02

- Updated Baby Battle Central (`games/baby-battle-central/index.html`) — Hide & Seek:
  - More hiding spots in all three houses: hollow kitchen cupboards, bathroom cabinets, hollow fridges and wardrobes in the Grand and Backyard houses, and dressers in the Backyard bedrooms.
  - Lie down in a dresser's bottom drawer: it closes to a crack you can see out of.
  - Hold X or right mouse (PEEK on touch) to ease a cupboard door or drawer open and look out. Seeker bots can notice the movement.
  - Bots hide in the new spots; seekers sweep nearby spots first.
- Verified headless: drawer and peek tests, all modes in all three houses, two-tab online sync, and the release file at desktop and phone sizes with no page errors. Rollback revision is 55f313f.

## 2026-12-01 (evening)

- Updated Baby Battle Central (`games/baby-battle-central/index.html`):
  - The host can change mode, bots, house and settings while friends are in the room, and "Back to lobby" keeps the room together after a match.
  - Online sync hardening: round numbers on snapshots, and stale or removed babies are hidden on guests.
  - Hide & Seek: disguises match the real prop's size; bots only find a disguised baby they saw change; seekers have a view cone; hider bots pick better cover.
  - Doors stay solid until almost fully open, so babies can't walk through a swinging door.
  - First-person fists.
  - New Nerf blaster item (weak in normal modes) and a new Nerf War mode (five dart hits and you're out).
- Verified all modes in all three houses, two-tab online tests, and the release file at desktop and phone sizes with no page errors (headless browser). Rollback revision is b944bd0.

## 2026-12-01 (later)

- Added the MMA orange-book code, which opens Motorcycle Metalhead Apocalypse v0.104 "Forbidden Rituals II" at `games/motorcycle-metalhead/`. Codes are case-insensitive; BBC, the World Editor code and the More Games code are unchanged.
- The game is a hosted web build: a 7 MB `index.html` (code only) plus 206 model/audio files under `games/motorcycle-metalhead/assets/` (293 MB total, largest file 24 MB). Models are stored as raw DEFLATE, the same bytes the 406 MB standalone embeds; the game's loader inflates them. The page asks search engines not to index it and is publicly reachable by URL.
- It is a large download (~300 MB on first load), so it is best played on a desktop with Chrome or Edge.
- Verified the MMA code, the existing codes and invalid input at desktop and phone sizes with no page errors, and that the hosted build boots and enters a raid with all assets loading from files (headless browser). Rollback revision is 05144fd1b04b0951be193e9e9ce3a5df5f1a331a.

## 2026-12-01

- Updated the orange-book World Editor to v0.51.0, with editable GLB map placement, HTML preview detection fixes, custom game profiles, building stamps, and WASD camera movement. The reported HTML file remains untested. Rollback revision is da4ac96d2c97c1ffc1cd5ed958886fb5427d0333.

- Updated Baby Battle Central (`games/baby-battle-central/index.html`):
  - Backyard House: a classic cedar privacy fence and a red dog house that babies can crawl into to hide.
  - Guitar: the preset-house guitars now lean against the sofa arm, and all guitars are more detailed.
  - Baby C: her arms no longer cross behind her back when idle.
  - House props: a rebuilt microwave and plain wooden doors, lined cabinet interiors, sharper armoire, fridge and wardrobe textures, and three props turned to face the room instead of the wall.
  - Collision and gameplay interactions are unchanged apart from the new dog house. Details are in the game's workspace `CHANGELOG.md`.
- Verified the new build loads and plays at desktop and phone sizes with touch controls and no page errors, and checked doors, furniture, the oven and the Hide & Seek amp disguise in all three houses (headless browser). Rollback revision is 8eaea3fe48d531658ad701476748824dda82a98d.

- Published Fantasy Foozball v0.9.2 (`GAME_VER 2026.12.01c`) at `games/fantasy-foozball/index.html`, replacing the 2026-11-14 build. Details in `games/fantasy-foozball/CHANGELOG.md`.
- Game player frame on the homepage now also allows `screen-wake-lock`, so games can keep a phone screen awake while played with a controller. No other homepage change.
- Verified the game page and the homepage frame load the new build without errors (headless browser). Rollback revision is 56860b4a24b8a488d5f97abb166286797b75d12a.

## 2026-11-30

- Added the BBC orange-book code, which opens the existing Baby Battle Central page. Verified all three codes and invalid input locally. Rollback revision is 7d4b50e9e45d263e13656b24fed6f2efd3b6706e.

- Added the World Editor v0.47.0 to the orange-book menu. The book code opens the standalone editor page. The page asks search engines to skip indexing and is publicly reachable by URL.
- The editor release includes the standalone HTML. Animation libraries, separate game projects, and local asset folders were left out of this website update.
- Verified the two book codes and invalid-code handling with a local form test. Rollback revision is 27e414c8279ef20b43d29af8c882903c5832e3b2.

## 2026-11-30 — Eyewitness Museum V13 isolated HTML test script

- Added `games/eyewitness-museum/staged-preview/museum-v13.js`, a standalone **test-only** snapshot of the protected Eyewitness museum staging branch code. This is only a separate external JavaScript resource for downloaded V13 HTML tests; it does **not** replace `games/the-museum/museum.js` or the functioning museum's `index.html`.
- V13 HTML, available separately via ChatGPT, reconstructs the exact original museum base geometry by matching its embedded GLB byte-for-byte (FNV32 `8b7d3d21`) with the GitHub working index, restores its controller/audio/discovery interface, and embeds the user-supplied Earth and Moon GLBs.
- The test HTML needs internet to load the website's original `engine.js`, `poster-photos.js`, animated animal/fish/audio asset scripts, and the isolated staged-preview script.
- Source branch and full test plan: `eyewitness-staged-museum-upgrades-20261130`, draft PR #1; interactive browser and Xbox QA remain pending.
- Working website's existing museum files are unchanged. Base stable revision before preview-script addition: `042621d3f930858c0c70c11437083206a6ca5fa7`.

## 2026-11-30 — Eyewitness Museum episode library preview

- Published an independent Eyewitness Museum **episode screening preview** at `games/eyewitness-museum/index.html`; does not replace or modify the separate `games/the-museum` horror game or root bookshelf.
- Added eight YouTube episode-to-gallery mappings in `games/eyewitness-museum/episodes.json`.
- Documented local first-person museum v6 improvements and incomplete integration in `games/eyewitness-museum/CHANGELOG.md`. The full 3D HTML is not yet published; the user's G: drive cannot be updated from this session.
- Rollback revision before changes: `8844f1c7f830c092b4168b92cad6b63fa1aa48ad`.

## 2026-11-29

- Updated Moonie’s Fun Farm cover with the supplied gameplay screenshot of Moonie in the barnyard.

- Removed the TV arcade, cartridge controls, and arcade sponsor poster from the homepage. The bookshelf is the game launcher on desktop and mobile.

- Books now launch games in fullscreen where supported and in a viewport-filling player otherwise. The player keeps the same game frame through rotation.
- Opening Moonie's Fun Farm from a local copy of the library uses the hosted build so the game can load its split data files.

- Added the approved illustrated bookshelf to the homepage. The four featured games have replaceable cover images sourced from the games and mounted as separate buttons on the center shelf.
- Connected the orange book in the new artwork to the existing More Games dialog.
- Kept the cartridge player, sponsorship, account, iPhone direct play, and the mobile fullscreen and rotation behavior available.
