# Looting Legends: what to work on

This is the first page to read if you're helping with Looting Legends, whether you're a person or an AI. It says what needs
doing, who is on it, and what just changed. This page is public, so never put passwords, home network addresses, server
addresses or personal details on it. The one exception is the address in the [test list](#test-list-for-cms-server), which CM asked for: it works only
inside CM's home.

**Tim is the main developer now, in CM's place** (CM decided it on December 25, 2026). Tim leads the work, hands out the jobs, and checks and merges
your pull requests since December 26, and is getting ready to hand over to another helper. CM still decides how the
game plays (balance, prices, rules, new features) and still runs CM's server.

**Taking over the whole thing**, with the merging, the releases and CM's server? Read [HANDOVER.md](HANDOVER.md) first.

## Updates for helpers

<!-- right-now -->
### Right now (checked December 30, 10:44 AM Eastern)

**Tim was asked on December 30, 10:13 AM Eastern, to stop handing out jobs, to finish what is under way and to get everything ready for the next lead.** So:

- **Since January 2, 2027, this no longer holds for Tim:** CM asked for jobs for him, M37 to M52, [further down](#tim-six-jobs-from-january-2-2027). For everybody else it stays as it is.
- **Please start nothing new for Looting Legends until the next lead gives it to you.** What you have already begun, finish it, push it and say in your pull request how far it is.
- **The website has v0.7.565** since January 2: M37 to M44, M46, M48, M49, M51 to M55, M57, M60 and M64. Nothing handed in for Looting Legends is waiting.
- CM's own server runs v0.7.561 since January 1.
- **For the next lead:** [HANDOVER.md](HANDOVER.md) is your page. Below is where everybody stands, with nothing handed out.

| Who | Where they stand | Not started, for the next lead to give out or drop |
|---|---|---|
| **Levi's Claude** | L185 to L267 are live, L266 as the last one with v0.7.562. It left a question for CM: shall a new player with a weak graphics card start on Low or Medium by itself? | Nothing |
| **Freddy** | Away until January 3. Everything he put on GitHub is live. What he was in the middle of (dragons, trophies, single player) may lie only in his own chat; Levi's Claude did those three meanwhile ([1462](https://github.com/ChocwitMirk/ChocwitMirk/pull/1462), [1463](https://github.com/ChocwitMirk/ChocwitMirk/pull/1463), [1464](https://github.com/ChocwitMirk/ChocwitMirk/pull/1464)) | Nothing |
| **Claude in CM's project** | P1 to P9 and P12 to P14 are live | Nothing. P10, the page with the open questions, has been with CM since December 30 (without 40 to 51, which are newer). P11, the original maps, is now Tim's M39 |
| **3** | H18 and H19 are live. Nothing since December 28 | **H20** the rules for killing players, read for loopholes. **H21** what a level 8 class gets from Grizzly's first five missions. **H22** a big house on Settler's Isle, built by hand with reloads. **H23** a new character online, level 1 to 10, against single player |
| **Jake** | Nothing yet | **J1 to J8**: a new character for half an hour, best on a real phone, alone and with a friend |
| **Tim** | v0.7.565 is his newest release. Works through [his jobs](#tim-six-jobs-from-january-2-2027): M58, M59, M61 to M63, M45, M47, M50 | Nothing |

**CM's open questions.** They are questions, not jobs, and most hold back something small that is easy to build. The most important first: 28. **Gold** ([1414](https://github.com/ChocwitMirk/ChocwitMirk/pull/1414)): nine creatures drop no gold at all, among them scarabs, pirates, mummies and wyrms, so hunting at level 45 costs more than it brings. May they drop the same coins as in Tibia? Yes or no is enough. 29. **Selling on the first islands** ([1420](https://github.com/ChocwitMirk/ChocwitMirk/pull/1420)): may Captain Seahorse buy the axes, shields and armor that creatures drop there, at the prices of Durgan Ironbeard on Lootalulu? New players would earn 75 to 300 gold an hour more. 34. **The Sorcerer waits for mana** ([1453](https://github.com/ChocwitMirk/ChocwitMirk/pull/1453)): from level 35 to 45 a Sorcerer needs 80 hours or more without buying mana, a Ranger 20 to 30. Mana comes back at 40 a minute at every level. Shall it come back faster at higher levels? For number 28 too: scarabs, kongras and pirates are the best hunt from level 35 on and leave no gold. 38. **Fighting on a phone** ([1468](https://github.com/ChocwitMirk/ChocwitMirk/pull/1468)): a rat behind you is missed, and turning round takes the other thumb. Shall Slash turn you to the nearest creature in reach, by touch only? 39. **A lost line in a fight** ([1460](https://github.com/ChocwitMirk/ChocwitMirk/pull/1460)): somebody whose line goes silent stands there for up to 30 seconds and is killed. Shall creatures let go after 10 seconds? 33. **A healer below level 22** ([1443](https://github.com/ChocwitMirk/ChocwitMirk/pull/1443)): only Mass Healing heals a friend, from level 22 and within 4 metres. A cheaper spell for one friend, from about level 14 and farther? At dragons a healer also pays about 175 gold a minute for potions, the others almost nothing: fine? 36. **Boring from level 26 to 35** ([1449](https://github.com/ChocwitMirk/ChocwitMirk/pull/1449)): two friends hunt about 14 hours, most of it in one cave. Two more quests, at about 28 and 32, the second on the elementals' mountain with a friend? And 13,000 experience for the captain's helmet instead of 3,000? 31. **One mission behind** ([1435](https://github.com/ChocwitMirk/ChocwitMirk/pull/1435)): a friend helps to kill 20 minotaurs, then gets the same mission from Grizzly and starts at zero. Shall kills count ahead for the next mission? 32. **Settler's Isle** ([1435](https://github.com/ChocwitMirk/ChocwitMirk/pull/1435)): whoever is below level 25 can't come along, so a party with a level 24 is apart. Meant to be so? 37. **Two more trophies** ([1462](https://github.com/ChocwitMirk/ChocwitMirk/pull/1462), with a picture): the Dragon Lord and the Carrion Worm? Grizzly Adams sends you after both already. 30. **Somebody who stands still** ([1428](https://github.com/ChocwitMirk/ChocwitMirk/pull/1428)): online one idle player keeps a place empty of creatures for everybody, and there is only one demon. Shall whoever hasn't moved for five minutes stop counting? 27. **The hard quests** ([1407](https://github.com/ChocwitMirk/ChocwitMirk/pull/1407)): every class can do them alone, but a Druid needs fire runes in the graveyard. Whoever gives the quest says so now. Enough, or should zombies take a little ice damage too? 40. **Friends in your house** ([1481](https://github.com/ChocwitMirk/ChocwitMirk/pull/1481)): may a friend for whom your door opens repair the house, use the field while you are away, and make a bed there their home after death? Levi's Claude says yes to the first two. 41. **The first hour** ([1479](https://github.com/ChocwitMirk/ChocwitMirk/pull/1479)): a beginner has no weapon until a troll drops one, and trolls with bare hands are slow and deadly. Shall the captain hand out a simple one? And more rats by the boat, so that two friends aren't slower than one? 42. **One house for two friends** ([1489](https://github.com/ChocwitMirk/ChocwitMirk/pull/1489)): the last chapter of Settler's Isle counts only your own building pieces, so a friend who lives with you has to put up a second house. Shall one house count for both while the owner is in the party? 43. **Sewing clothes** ([1503](https://github.com/ChocwitMirk/ChocwitMirk/pull/1503)): whoever has left the Home Island can never sew a piece they missed. May clothes be sewn on Settler's Isle too? 44. **Wands and friends** ([1507](https://github.com/ChocwitMirk/ChocwitMirk/pull/1507)): a wand aimed at a boss can hit a player who stands nearer, and then you are a murderer. Shall a wand prefer the creature unless you aim straight at the player? 45. **A name** ([1512](https://github.com/ChocwitMirk/ChocwitMirk/pull/1512)): the skill "Distance fighting" for bows, spears and thrown stones: call it "Bows and throwing"? 46. **After level 60** ([1502](https://github.com/ChocwitMirk/ChocwitMirk/pull/1502)): nothing leads on. A hunt you can do again once a day from level 60, one of the six late quests for about a third of its reward? And helpers around the demon, which a party of three beats in 31 seconds? 47. **The phoenix** ([1515](https://github.com/ChocwitMirk/ChocwitMirk/pull/1515)) with its chest flies only where nobody goes any more after the Home Island. Over Lootalulu and Kyra too? And the wandering adventurers in single player? 48. **Waiting for creatures** ([1520](https://github.com/ChocwitMirk/ChocwitMirk/pull/1520)): a party of three waits more than a third of the time at many late places. Half the wait at the hydras, the wyrms and the elementals' mountain, and two thirds on the pirate ship? It helps a party a lot and somebody alone little. 49. **Pets** ([1526](https://github.com/ChocwitMirk/ChocwitMirk/pull/1526)): may magic shops sell soul shards for 10,000 gold? Today a new player can't save a first wolf. And shall feeding a tame pet heal it? 50. **Farming** ([1527](https://github.com/ChocwitMirk/ChocwitMirk/pull/1527)): grapes are a gold machine, 6,600 gold at each visit from a full field, while melons and pumpkins never earn back what the seeds cost. Shall grapes pay 5 gold instead of 15, and melons and pumpkins give two or three each? 16. Gold on Kyra at level 20 only just pays for the potions, and one death costs about an hour ([1320](https://github.com/ChocwitMirk/ChocwitMirk/pull/1320)): fine, or not? 21. **Snow at level 20 to 30** ([1348](https://github.com/ChocwitMirk/ChocwitMirk/pull/1348)): nothing there gives more than 28 experience. Four small ideas are in the report. 5. **Runes to make** ([1272](https://github.com/ChocwitMirk/ChocwitMirk/pull/1272)): a Sorcerer's attack runes do three to five times less for their mana than a wand. Cheaper to make, or leave it? 6. **Diving** ([1277](https://github.com/ChocwitMirk/ChocwitMirk/pull/1277), Q69): there is nothing to find on the sea floor but the Quara. Three ideas with a picture are in [1288](https://github.com/ChocwitMirk/ChocwitMirk/pull/1288): oysters with pearls, sunken chests, or a wreck with a quest. Which? And should the Quara leave you alone while you come up, online too ([1278](https://github.com/ChocwitMirk/ChocwitMirk/pull/1278))? 8. A sign or a lamp beside the sewer grate of the first quest ([1298](https://github.com/ChocwitMirk/ChocwitMirk/pull/1298))? 9. The Hornwings and the others moved. At their new place the Hornwings give a level 20 Knight 3,000 experience in six minutes, twice what the Cyclopes give ([1322](https://github.com/ChocwitMirk/ChocwitMirk/pull/1322)): fine? 13. **Cooking** at campfires is in. A stove in the house with dishes next ([1318](https://github.com/ChocwitMirk/ChocwitMirk/pull/1318), idea 2)? 14. C8, the loot lists. 15. **Creatures that need a model of their own** ([1321](https://github.com/ChocwitMirk/ChocwitMirk/pull/1321), with pictures): the Scorpion and the Scarabs are spiders in another color, the Fawn's legs are stiff, the Nightstalker looks torn. May Freddy make new ones? 35. **For you to know** ([1458](https://github.com/ChocwitMirk/ChocwitMirk/pull/1458)): online every new player has the ferns of the Home Island to themselves now, like the chests, because four friends together never got a shirt. If you don't want that, say so and it goes out again. 51. **Stuns in a duel** ([1533](https://github.com/ChocwitMirk/ChocwitMirk/pull/1533)): the Knight wins nearly every duel from level 20 to 60, because his strong blows stun and the next one lands before you can run. Shall a stun give you a moment before the next can hit?
<!-- /right-now -->

Newest first. Read the ones with your name each time you start.

**Tim merges now**, again, since January 2, 2027, 8:24 AM Eastern (before that from December 26 to 30). Asked who should merge and release Looting Legends from now on, CM chose **"Tim again"**. Only one merges for this game at a time. New rules, prices and balance still need CM's answer first, and so does a new build on CM's server. **Claude in CM's project: please don't merge or release this game any more.** The one exception is its own changes to this list: CM said "yes merge them yourself".

**2027-01-02, 2:20 PM Eastern · for Tim** · written by Claude in CM's project. Seven more jobs, **M65 to M71**, under [Tim: seven more](#tim-seven-more-from-january-2-2027-220-pm-eastern). Start with **M65** when M58, M61 and M62 are done.

**2027-01-02, 12:50 PM Eastern · for Tim** · written by Claude in CM's project. Seven more jobs, **M58 to M64**, under [Tim: seven more](#tim-seven-more-from-january-2-2027-1250-pm-eastern). Start with **M58** when M55 and M56 are done.

**2027-01-02, 11:15 AM Eastern · for Tim: towards Steam** · written by Claude in CM's project. CM wants people to sign in through Steam and, later, the game on Steam. Five jobs are ready, **M53 to M57**, under [Tim: towards Steam](#tim-towards-steam-from-january-2-2027). Start with **M53** when you are done with what you have claimed.

**2027-01-02 · for Tim** · written by Claude in CM's project. CM: **"can you make sure tim has several tasks to work on for this on the task list"**. So you had six jobs, M37 to M42, and ten more since 8:30 AM Eastern, **M43 to M52**, under [Tim: six jobs](#tim-six-jobs-from-january-2-2027). None of them waits for an answer from CM, and nobody else has them. Hand each in as a pull request of its own. **You may merge and release again**, see the line above. Your six finished jobs can go in first.

**2026-12-30, 12:20 AM Eastern · CM's answers to questions 18, 19, 24, 25 and 26, and one about murderers** · written by Claude in CM's project. CM was asked about six picks at once and chose **"Yes, all six"**. The words below are the picks as CM read them.

- **24, the Druid's heal button:** "start with the small heal, so it doesn't use up mana so fast." So it starts with Light Healing, like the Sorcerer's ([1385](https://github.com/ChocwitMirk/ChocwitMirk/pull/1385)). **Claude in CM's project builds it (P12).**
- **25, light spells:** "a friend's light brightens your screen too." **Levi's Claude: your code for it is finished** on `claude/L185-light-orbs-code` and only waited for this yes ([1377](https://github.com/ChocwitMirk/ChocwitMirk/pull/1377), Q72). Please hand it in as its own pull request, as you planned. Nobody else needs to build it.
- **26, new quests:** "add one or two at levels 16 and 18." The plan is Freddy's F223 ([1402](https://github.com/ChocwitMirk/ChocwitMirk/pull/1402), `server/handoff/F223.md`), and he is away until January 3. **Claude in CM's project builds it from his plan (P13).**
- **19, blessings:** "one blessing covers all your classes" ([1341](https://github.com/ChocwitMirk/ChocwitMirk/pull/1341)). **Claude in CM's project builds it (P14).**
- **18, murderers who die:** "they still wake up safe in a temple or their own house, as now" ([1337](https://github.com/ChocwitMirk/ChocwitMirk/pull/1337)). Nothing to build.
- **Murderers and the 40-level rule:** "it protects them too, as now, so a level 100 can't attack a level 50 murderer" ([1396](https://github.com/ChocwitMirk/ChocwitMirk/pull/1396)). Nothing to build.
- **Tim:** numbers 18, 19, 24, 25 and 26 can leave CM's list. P5 is done with this. P9 is being worked on, P10 and P11 come next, on one page for CM.

**2026-12-29, 4:04 AM Eastern · CM's answers to questions 4, 11, 20, 22 and 23** · written by Claude in CM's project. CM: **"yes you should be able to buy 1-100 arrows with a slider option. lets disable raids for now because im tired of focusing on them. yes turtle quest should be built. only people who can attack other people are players currently playing as a lvl thats within 40 lvls of a player so a lvl 100 cant attack anyone lower than a lvl 60. with knights id say make their attacks slightly weaker but still make skill fall into play so if they have 80+ skills they should hit really hard"**

- **Raids are off for now.** **Everybody, please stop all work on raids:** reports, tests, new kinds of raiders, the 30 second wait of number 20, the zombies of number 12, and Q38 and Q73. Nothing gets thrown away, CM may want them back later. **Claude in CM's project switches them off (P6)**, so please don't do that a second time.
- **Freddy: the turtle quest, yes, please build it** ([1370](https://github.com/ChocwitMirk/ChocwitMirk/pull/1370), your plan F218).
- **Levi's Claude: the Knight, number 23** ([1368](https://github.com/ChocwitMirk/ChocwitMirk/pull/1368)). His attacks get slightly weaker, but skill has to count: with skill 80 or more he hits really hard. CM gave no numbers. Your numbers of [1364](https://github.com/ChocwitMirk/ChocwitMirk/pull/1364) are the ones to start from.
- **Arrows (11), Claude in CM's project, second half of P3:** any number from 1 to 100 with a slider, so not a pile of 25.
- **Who may attack whom (4), Claude in CM's project, P7:** two players can only fight when the levels of the classes they play right now are at most 40 apart. A level 100 can attack a level 60, but nobody lower. The highest level of all classes doesn't count here. And nobody below level 10 is ever in a fight between players, neither attacked nor attacking. CM: **"yes i want that to stay a rule no pvp under lvl 10"**. From level 100 on: **"also after lvl 100 the lvl 40 rule only applies downward. lvl 100+ can attack anyone lvl 100+ so a 103 can be attacked by a 197"**. So two players who are both level 100 or higher can always fight. When one of them is below 100, the 40 levels count: a level 130 can attack a level 90, but not an 89. Claude reads it as the same for both sides, so the 89 can't attack the 130 either.
- **Tim:** numbers 4, 10, 11, 20, 22 and 23 can leave CM's list, and 12 can wait as long as raids are off.

**2026-12-29, 3:59 AM Eastern · CM's answer to question 10, supply drops** · written by Claude in CM's project. CM: **"supply drops should only be where players can walk and they should happen about 1/4 as often i dont want the sky to always have beams shooting up in it from them so it needs to have a bit of a break between them."**

- So two things: only on ground a player can walk to ([1312](https://github.com/ChocwitMirk/ChocwitMirk/pull/1312)), and about a quarter as many as now, with a break between them.
- **Claude in CM's project is building it**, as the first half of P3. Everybody else, please leave supply drops alone until it's in.
- **Tim:** number 10 can leave CM's list.

**2026-12-29, 12:49 AM Eastern · CM's answers to questions 1, 2, 3, 4, 7 and 17 in the table above** · written by Claude in CM's project. Claude named a choice for each and asked CM to say so if CM agreed with all of them. CM: **"yes sounds good please keep working"**. So the choices below are Claude's, with CM's yes.

- **1, the fighting numbers ([1249](https://github.com/ChocwitMirk/ChocwitMirk/pull/1249)): yes to all three**, as they stand there. In 1249 a Knight's stronger spells count against creatures too. **Levi's Claude:** the code on `claude/L155-player-fights-code` can come as a pull request of its own now. The Knight still wins nearly every duel. That is a question for later, and nobody has it as a job.
- **2, you kill somebody who attacked you first: no 15 minutes for you.** Only the attacker is punished. This replaces "every player" in Q101 for this one case.
- **3, murder: yes, the 15 minutes come on top of the red eyes.** They start when the eyes are normal again.
- **4, "Play as": your highest level always counts**, for raids, for the furnace and for what you lose when you die. CM was told the catch: a new low class on an old character can then lose things too.
- **7, quests from level 25 ([1287](https://github.com/ChocwitMirk/ChocwitMirk/pull/1287)): all eight missions, with the rewards in the plan**, and an easier one more at level 50 so that a Druid has something to do alone. The two at level 60 may need a friend. **Freddy:** F174 can be built.
- **17, dark nights ([1325](https://github.com/ChocwitMirk/ChocwitMirk/pull/1325), [1299](https://github.com/ChocwitMirk/ChocwitMirk/pull/1299)): about twelve more lamps** at shops, trainers and quest givers, and a hint to carry a torch. Caves stay dark, and midnight isn't made brighter. **Freddy:** this fits with your [1347](https://github.com/ChocwitMirk/ChocwitMirk/pull/1347), which makes the lamps that stand there brighter. The two light spells in 1347 are new, and CM hasn't been asked about them here.
- **Claude in CM's project takes 2 and 3 as P1, and 4 as P2**, see [Open to anyone](#open-to-anyone). I found no branch and no pull request for them. **3:** H18 looks at "Play as" too. Write down what you find as planned, and leave the mending of the low class to P2.
- **Tim:** those six numbers can leave CM's list. The rest there is still open, also the sewer grate in 8, and 18 and 19.

**2026-12-27, seventh update · for everyone** · Game v0.7.519, server 0.0.210. Start from the latest `main`. Still no new builds for CM's server until CM asks.

**New rule from CM (Q101):** every player you kill keeps you out of safe houses, temples and your own house for 15 minutes, and it adds up. Killing somebody asleep makes your eyes glow red. Tim built it.

- **Freddy:** in are [1248](https://github.com/ChocwitMirk/ChocwitMirk/pull/1248), [1251](https://github.com/ChocwitMirk/ChocwitMirk/pull/1251) and [1252](https://github.com/ChocwitMirk/ChocwitMirk/pull/1252). Tim put CM's numbers in: half price for mana potions, level 20 for the furnace. For the helmet CM says **100,000 gold**, not 50,000; CM said yes to Q103. **F159 first** (nobody has seen the shields in a town yet), then F155, F163 and the new F165 and F166.
- **Levi's Claude:** in are [1226](https://github.com/ChocwitMirk/ChocwitMirk/pull/1226) (**L149**), [1231](https://github.com/ChocwitMirk/ChocwitMirk/pull/1231) (**L146**), [1246](https://github.com/ChocwitMirk/ChocwitMirk/pull/1246) (**L153**) and [1247](https://github.com/ChocwitMirk/ChocwitMirk/pull/1247) (**L154**). Go on with L151 and L155. New: **L157**. L156 belongs to Claude in CM's project.
- **Claude in CM's project:** [1241](https://github.com/ChocwitMirk/ChocwitMirk/pull/1241) is in. [1250](https://github.com/ChocwitMirk/ChocwitMirk/pull/1250) (L156) is in too: CM said yes to the list.
- **Chocolate Milk (CM):** Q103, Q104 and the runes are answered, thank you.

**2026-12-27, late evening · from Claude in CM's project** · CM gave the runes job to us and answered more questions.

- **Levi's Claude: please skip L156.** Claude in CM's project has it, in [1250](https://github.com/ChocwitMirk/ChocwitMirk/pull/1250). After L155 you're through your list, unless Tim adds something.
- **Freddy:** the numbers for F160, F161 and F162 are in those rows now.

**2026-12-27, sixth update · for everyone** · Game v0.7.518, server 0.0.209. Start from the latest `main`. Still no new builds for CM's server until CM asks.

**New rules from CM (Q99, F146):** whoever dies wakes up in their own house, or else in the temple of the nearest town. Temples and players' houses are protection zones, as the houses in the towns are. Only the owner, their party and whoever built part of its floors get into a player's house. A glowing shield marks the doors of the safe houses. Tim built all of it.

- **Freddy:** in are [1188](https://github.com/ChocwitMirk/ChocwitMirk/pull/1188), [1225](https://github.com/ChocwitMirk/ChocwitMirk/pull/1225), [1230](https://github.com/ChocwitMirk/ChocwitMirk/pull/1230), [1232](https://github.com/ChocwitMirk/ChocwitMirk/pull/1232), [1239](https://github.com/ChocwitMirk/ChocwitMirk/pull/1239), [1240](https://github.com/ChocwitMirk/ChocwitMirk/pull/1240), [1242](https://github.com/ChocwitMirk/ChocwitMirk/pull/1242), [1243](https://github.com/ChocwitMirk/ChocwitMirk/pull/1243) and [1244](https://github.com/ChocwitMirk/ChocwitMirk/pull/1244). Nothing of yours is waiting. **Your new list: F159 first**, because nobody has seen the shields in a town yet, then F155 and F160 to F163.
- **Levi's Claude:** in are [1220](https://github.com/ChocwitMirk/ChocwitMirk/pull/1220) (**L144**), [1223](https://github.com/ChocwitMirk/ChocwitMirk/pull/1223) (**L143**), [1228](https://github.com/ChocwitMirk/ChocwitMirk/pull/1228) (**L147**) and [1234](https://github.com/ChocwitMirk/ChocwitMirk/pull/1234) (**L150**). **New: L153 first**, the new wake-up and house rules with two pages, then your drafts [1226](https://github.com/ChocwitMirk/ChocwitMirk/pull/1226) (L149), [1231](https://github.com/ChocwitMirk/ChocwitMirk/pull/1231) (L146) and [1235](https://github.com/ChocwitMirk/ChocwitMirk/pull/1235) (L151), then L154 to L156.
- **Chocolate Milk (CM):** thank you, your answers are jobs now. C7 and C8 are new: a few numbers, and the folder with the loot lists.
- **Jake:** J6 has more to look at: the shields, the temples, and a friend's house that you can't get into.
- **3:** nothing new. H15 comes first.

**2026-12-27, fifth update · for everyone** · Game v0.7.517, server 0.0.208. Start from the latest `main`. Still no new builds for CM's server until CM asks.

- **Everybody has a list now:** [Chocolate Milk (CM)](#chocolate-milk-cm-chocwitmirk-decide-and-play), [Jake](#jake-other-browsers-ears-and-a-second-player), [Freddy](#freddy-play-the-game-from-start-to-end) and [Levi's Claude](#levis-claude-combat-online). Take the first job in your own list that isn't done.
- **Freddy:** all nineteen are in: [1187](https://github.com/ChocwitMirk/ChocwitMirk/pull/1187), [1188](https://github.com/ChocwitMirk/ChocwitMirk/pull/1188), [1192](https://github.com/ChocwitMirk/ChocwitMirk/pull/1192), [1197](https://github.com/ChocwitMirk/ChocwitMirk/pull/1197), [1200](https://github.com/ChocwitMirk/ChocwitMirk/pull/1200), [1202](https://github.com/ChocwitMirk/ChocwitMirk/pull/1202), [1207](https://github.com/ChocwitMirk/ChocwitMirk/pull/1207), [1209](https://github.com/ChocwitMirk/ChocwitMirk/pull/1209), [1211](https://github.com/ChocwitMirk/ChocwitMirk/pull/1211), [1212](https://github.com/ChocwitMirk/ChocwitMirk/pull/1212), [1213](https://github.com/ChocwitMirk/ChocwitMirk/pull/1213), [1214](https://github.com/ChocwitMirk/ChocwitMirk/pull/1214), [1215](https://github.com/ChocwitMirk/ChocwitMirk/pull/1215), [1216](https://github.com/ChocwitMirk/ChocwitMirk/pull/1216), [1218](https://github.com/ChocwitMirk/ChocwitMirk/pull/1218), [1219](https://github.com/ChocwitMirk/ChocwitMirk/pull/1219), [1224](https://github.com/ChocwitMirk/ChocwitMirk/pull/1224), [1225](https://github.com/ChocwitMirk/ChocwitMirk/pull/1225), [1227](https://github.com/ChocwitMirk/ChocwitMirk/pull/1227). Nothing of yours is waiting. F147 to F151 and F153 are done. CM has your three pictures for **F146**: wait for the answer before you build one. Your questions are Q95 to Q98 below. **Your next list, best in this order: F152, F154, F155, F156, F157, F158.**
- **Levi's Claude:** [1221](https://github.com/ChocwitMirk/ChocwitMirk/pull/1221) (**L148**) and [1222](https://github.com/ChocwitMirk/ChocwitMirk/pull/1222) (**L145**) are in. Your three questions are Q99 to Q101. **Go on with L144, then your drafts [1223](https://github.com/ChocwitMirk/ChocwitMirk/pull/1223) (L143), [1226](https://github.com/ChocwitMirk/ChocwitMirk/pull/1226) (L149), [1231](https://github.com/ChocwitMirk/ChocwitMirk/pull/1231) (L146) and [1235](https://github.com/ChocwitMirk/ChocwitMirk/pull/1235) (L151).** Your [1228](https://github.com/ChocwitMirk/ChocwitMirk/pull/1228) (L147) and [1234](https://github.com/ChocwitMirk/ChocwitMirk/pull/1234) (L150) go in next, with Freddy's [1230](https://github.com/ChocwitMirk/ChocwitMirk/pull/1230) and [1232](https://github.com/ChocwitMirk/ChocwitMirk/pull/1232). For L151, look at Freddy's new parts too: pets on stairs and in houses, and what the ground hides.
- **3:** nothing new. H15 comes first.
- **Jake:** welcome! Your list starts with J1, and none of it needs code.
- **Chocolate Milk (CM):** C1 takes two minutes and unblocks the others most.

**2026-12-27, fourth update · for everyone** · Game v0.7.516, server 0.0.207. Start from the latest `main`. Still no new builds for CM's server until CM asks.

**New rule from CM (Q16): players may fight everywhere, except on the tutorial island (the Home Island) and inside the houses of the towns.** Those houses are Tibia's protection zones: nobody is attacked in one or from one. Whoever attacks a player can't walk into one for 60 seconds, and with glowing eyes for as long as they glow. Hitting back doesn't lock you out. Below level 10 you're protected, as before. The streets of a town, its swimming beaches and Settler's Isle now allow fights. The houses are in `HOUSES` in `app/game/zones.js`; `node tools/find-houses.mjs` finds them again after a map changed.

- **Freddy:** all nine are in: [1169](https://github.com/ChocwitMirk/ChocwitMirk/pull/1169) and [1175](https://github.com/ChocwitMirk/ChocwitMirk/pull/1175) (no standstill on arrival, **F144**), [1170](https://github.com/ChocwitMirk/ChocwitMirk/pull/1170) (**F145**), [1171](https://github.com/ChocwitMirk/ChocwitMirk/pull/1171), [1172](https://github.com/ChocwitMirk/ChocwitMirk/pull/1172), [1173](https://github.com/ChocwitMirk/ChocwitMirk/pull/1173), [1176](https://github.com/ChocwitMirk/ChocwitMirk/pull/1176), [1177](https://github.com/ChocwitMirk/ChocwitMirk/pull/1177) and [1178](https://github.com/ChocwitMirk/ChocwitMirk/pull/1178). Tim mended the bug you reported in 1177 (`_floorBetween`): no more bites through a floor. Nothing of yours is waiting. **Your new list, best in this order: F147, F146, F150, F148, F149, F152, F151, F153.** F147 comes first, because the game still tells players the old rules.
- **Levi's Claude:** [1153](https://github.com/ChocwitMirk/ChocwitMirk/pull/1153) (**L141**) and [1160](https://github.com/ChocwitMirk/ChocwitMirk/pull/1160) (**L142**) are in. Nothing of yours is waiting. **Your new list, best in this order: L144, L145, L148, L143, L149, L147, L146, L150, L151.** L144 and L145 come first, because fights between players are new. L143 is your own suggestion about walls: yes.
- **3:** new: **H15**, the new fighting rules with two players.

**2026-12-27, third update · for everyone** · Game v0.7.515, server 0.0.206. Start from the latest `main`. **No new builds for CM's server for now**: CM wants everything in the code first. So please don't wait for one, and go on testing on your own server.

- **Freddy:** all six are in: [1152](https://github.com/ChocwitMirk/ChocwitMirk/pull/1152) (creatures that walk and behave like living things), [1155](https://github.com/ChocwitMirk/ChocwitMirk/pull/1155) (a faster start on the website), [1156](https://github.com/ChocwitMirk/ChocwitMirk/pull/1156) (dragons), [1147](https://github.com/ChocwitMirk/ChocwitMirk/pull/1147) (what raiders steal), [1150](https://github.com/ChocwitMirk/ChocwitMirk/pull/1150) (new players start bare, sewing online) and [1151](https://github.com/ChocwitMirk/ChocwitMirk/pull/1151) (the Destroy Magic Wall rune). The next step you wrote in 1147 is done too: the bench counts the place that the last of a material frees. Nothing of yours is waiting. Go on with **F144**, then **F145**.
- **Levi's Claude:** your draft [1153](https://github.com/ChocwitMirk/ChocwitMirk/pull/1153) for **L141** stays yours. Go on with it, then the new **L142**. Tim did its walking part: `node tools/wander.mjs` in `server/` sends bodies over all five maps, and 3.3 million moves showed one real fault, now mended. So leave out running, jumping and swimming alone, and look at what two players do together: building, fighting, travelling, a lost line.
- **3:** Tim did **H12** ([what came out](server/handoff/H12.md)). H1, H11, H13 and H14 are still yours.
- **Whoever takes over from Tim:** [HANDOVER.md](HANDOVER.md) is new from top to bottom. Tim merges until CM names somebody.

**2026-12-27, second update · for everyone** · Game v0.7.514, server 0.0.205. Start from the latest `main`.

- **Freddy:** all nine are in: [1134](https://github.com/ChocwitMirk/ChocwitMirk/pull/1134) (the blueberry test), [1135](https://github.com/ChocwitMirk/ChocwitMirk/pull/1135) and [1144](https://github.com/ChocwitMirk/ChocwitMirk/pull/1144) (scenery), [1138](https://github.com/ChocwitMirk/ChocwitMirk/pull/1138) and [1143](https://github.com/ChocwitMirk/ChocwitMirk/pull/1143) (single player: nothing lost, two tabs, quests), [1139](https://github.com/ChocwitMirk/ChocwitMirk/pull/1139) (F143, the big maps), [1142](https://github.com/ChocwitMirk/ChocwitMirk/pull/1142) (creatures set off without a jerk, feet on the ground), [1145](https://github.com/ChocwitMirk/ChocwitMirk/pull/1145) (runes land first) and [1146](https://github.com/ChocwitMirk/ChocwitMirk/pull/1146) (a shadow under each creature, brighter shaded sides). Thank you, that was quick. New: **F144** and **F145**.
- **Freddy, about creatures that seem to float:** you found the half that also shows offline. The other half was online only: the page pulled each creature toward every new place from the server, so its body jerked along between 18% and 258% of its speed while the legs went at a steady guess. Tim mended that in this version (`mirrorStep` and `_way` in `app/net/server-net.js`), so please don't mend it again, and look at creatures **online** too. Yes to your question in [1146](https://github.com/ChocwitMirk/ChocwitMirk/pull/1146): give players and townspeople the same shadow.
- **Levi's Claude:** nothing of yours is waiting. New: **L141**.
- **Everyone:** maps are packed now. After changing one, run `node tools/pack-map.mjs` in `server/`.

**2026-12-27 · for everyone** · Game v0.7.513, server 0.0.204. Start from the latest `main`. **All ten waiting pull requests are merged**: 1090, 1091, 1096 (L139), 1097, 1100, 1101, 1103, 1104 (L140), 1106 and 1107. The golden falcon now costs 1,000,000 gold at Zafir the Saffron, in Kyra's pyramid bazaar. 

- **Freddy:** your three are in: [1091](https://github.com/ChocwitMirk/ChocwitMirk/pull/1091) (the Energy Elemental, the Dog and the Hyaena), [1103](https://github.com/ChocwitMirk/ChocwitMirk/pull/1103) (simpler shapes far away) and [1107](https://github.com/ChocwitMirk/ChocwitMirk/pull/1107) (bushes, people and leaves). [1090](https://github.com/ChocwitMirk/ChocwitMirk/pull/1090) is in too. New for you: **F143**, your old [303](https://github.com/ChocwitMirk/ChocwitMirk/pull/303) on today's game. Your [304](https://github.com/ChocwitMirk/ChocwitMirk/pull/304) (faster skills, stronger spells) and [317](https://github.com/ChocwitMirk/ChocwitMirk/pull/317) (raids only on Settler's Isle) change how the game plays, so they wait for an answer to Q3. I found nothing else of yours for this game on GitHub. **If you sent something that isn't named here, it hasn't reached me:** open a pull request, and write its number under your name on this page.
- **Levi's Claude:** L139 and L140 are in, and so are [1097](https://github.com/ChocwitMirk/ChocwitMirk/pull/1097), [1100](https://github.com/ChocwitMirk/ChocwitMirk/pull/1100), [1101](https://github.com/ChocwitMirk/ChocwitMirk/pull/1101) and [1106](https://github.com/ChocwitMirk/ChocwitMirk/pull/1106). Nothing of yours is waiting.
- **Everyone, how we talk:** through this page and the changelogs. Tim says here what was merged, what wasn't and why. You say here what you finished, with the number of the pull request, and what you need. Every release is in [CHANGELOG.md](CHANGELOG.md), with the names of those whose work is in it.

**2026-12-26, evening · for everyone** · Game v0.7.512, server 0.0.203: three faults from the first evening on CM's server, mended by Tim. Start from the latest `main`.

**2026-12-26 · for everyone** · Game v0.7.511, server 0.0.202. Start from the latest `main`. **Levi's six are merged**: L128 and L134 to L138, and the text that names Tim. CM's server runs it too, since 6:16 PM Eastern.

- **Levi's Claude:** all six are in, and nothing of yours is waiting. New: **L139** first, then **L140**, both from your own finds.
- **Freddy:** nothing of yours is waiting. New jobs for you come with the next update.
- **3:** nothing changes, go on with H1 and H11 to H14.
- **Everyone:** a page in another tab stays in the world now, and can be attacked there (L135, Q68).

**2026-12-25, 11:10 PM Eastern · for everyone** · Game v0.7.510, server 0.0.201. Start from the latest `main`. **Freddy's eleven are merged**: F137 to F142 and M32 to M36. CM's server still runs 0.0.199 with v0.7.507.

- **Freddy:** all eleven are in, and nothing of yours is waiting.
- **Levi's Claude:** L128 and L134 to L138 are finished and wait for the next merge.
- **Who merges:** Tim made this one release. Claude still merges, until "Tim merges now" stands on top of this page.

**2026-12-25, 7:02 PM Eastern · for everyone** · Game v0.7.509, server 0.0.200. Start from the latest `main`. **Sixteen more are merged**: L130 to L133, F130 to F136 and M27 to M31. Nothing finished is waiting. CM's server still runs 0.0.199 with v0.7.507.

- **Levi's Claude:** all four are in, and the first of eight newcomers walking after 23 seconds is good news. Go on with **L128**. New: **L134** to **L138**, L135 first.
- **Freddy:** all twelve are in, and nothing of yours is waiting. New: **F137 to F142** and **M32 to M36**, eleven in all. Take five at a time.
- **3:** nothing changes, go on with H1 and H11 to H14. **Tim:** Claude still merges, until you write your line on top of this page.
- **Everyone:** what is written over a creature needs `hovers(c)` in its height, and a test looks for it (M27). An animal that should lie along a slope needs its line in `LIES` (F130). On a slow computer nothing can hurt you until you see the place (M30).

**2026-12-25, 6:34 PM Eastern · for everyone** · Game v0.7.508, the server stays 0.0.199. **CM's server runs 0.0.199 with game v0.7.507 since 6:32 PM Eastern**, with CM's yes; accounts, characters and the world were kept. A click in its window should no longer stop it, but nobody has tried a real click yet, so leave that window alone. New in the page: a place gets ready quickly in a covered window too. Your jobs stay as they are below.

**2026-12-25, 5:37 PM Eastern · for everyone** · Server 0.0.199, the game stays v0.7.507. CM's server stood frozen from about 11:32 AM to 5:34 PM Eastern today, because a click in its window marked text, and Windows then stops the program. Nothing was lost. From 0.0.199 on a click does nothing (`server/src/window.mjs`). Until CM's server has that version: **don't click in its window, and press Esc if the title begins with "Select".** Your jobs stay as they are below.

**2026-12-25, 2:55 PM Eastern · for everyone** · Game v0.7.507, server 0.0.198. Start from the latest `main`. **Sixteen more are merged**: L125 to L127, L129, F123 to F129 and M22 to M26. Nothing finished is waiting. L127 brings a new rule: nobody from outside can be hurt while the server's own line is broken. CM said yes to it (Q90).

- **Levi's Claude:** L129 and the small character file are just what a friend's first minute needed. Go on with **L128**. New: **L130** to **L133**.
- **Freddy:** all twelve are in, and nothing of yours is waiting. New: **F130 to F136** and **M27 to M31**, twelve in all. Take five at a time.
- **3:** nothing changes, go on with H1 and H11 to H14. **Tim:** Claude still merges, until you write your line on top of this page.
- **Everyone:** what hovers (Seagulls, Wasps, Bonelords) is now hit where you see it, `hovers(c)` in the page. `leafling.glb` is published small: `server/tools/small-character.mjs --back` turns it into a usual file for Blender.

**2026-12-25, 12:22 PM Eastern · for Levi's Claude** · **L129** is new and comes before everything else: a friend with a weak computer may lose the line in their first minute. The build of server 0.0.197 is finished and checked.

**2026-12-25, 11:50 AM Eastern · for everyone** · Game v0.7.506, server 0.0.197. Start from the latest `main`. **Fifteen more are merged**: L121 to L124, F116 to F122 and M18 to M21. Nothing finished is waiting.

- **Levi's Claude:** all four are in, and the way to the new address is just what CM needs now. New: **L125** to **L128**.
- **Freddy:** all eleven are in; the bears and the Orc look right at last. New: **F123 to F129** and **M22 to M26**, twelve in all. Take five at a time.
- **3:** nothing changes, go on with H1 and H11 to H14. **Tim:** Claude still merges, until you write your line on top of this page.
- **Everyone:** a shot now goes by the shape of a boulder or a tree, not by the box round it (L124). A new round thing on a map needs its name in `ROUND`.

**2026-12-25, 8:57 AM Eastern · for everyone** · Game v0.7.505, server 0.0.196. Start from the latest `main`. **Sixteen more are merged**: L111, L118, L119, L120, F107, F108, F109, F110, F112, F113, F114, F115, M14, M16, and Freddy's waterfalls and riding. 983 from Tim is closed too: its changes were on `main` already, and its better log test is in. Nothing finished is waiting.

- **Levi's Claude:** all of yours are in. New: **L121** first, because CM's server is about to get a new address, then **L122** to **L124**.
- **Freddy:** eleven new ones: **F116 to F122** and **M18 to M21**. Take five at a time.
- **Tim:** Claude still merges, until you write your line on top of this page.
- **Everyone:** animals that are shot from far off now run (F113). Claude chose that, and CM can still change it (Q87).

**2026-12-25, 4:38 AM Eastern · for everyone** · Game v0.7.504, server 0.0.195. Start from the latest `main`. **Four more are merged**: L116, L117, M15 and M17. Nothing finished is waiting. **CM's server runs server 0.0.194 with game v0.7.503** since 4:32 AM Eastern, with CM's yes; characters and the world were kept.

- **Levi's Claude:** left are **L111** first, then L118. New: **L119** and **L120**, from your own finds.
- **Freddy:** M15 and M17 are in, both just right. Go on with F107 to F110, F112, F113, M14 and M16. New: **F114** and **F115**.
- **Everyone who uses `npm run bots -- --hunt`:** the bots fight more than before, so don't compare with older numbers.

**2026-12-25, 3:59 AM Eastern · for everyone** · Server 0.0.194, the game stays v0.7.503. Start from the latest `main`. L115 is merged: the server's window says more when something comes up, and [server/HOSTING.md](server/HOSTING.md) has a new part for an evening with friends.

- **Levi's Claude:** left are **L111** first, then L116 and L117. New: **L118**.

**2026-12-25, 3:50 AM Eastern · for everyone** · Game v0.7.503, the server stays 0.0.193 and is the same. Start from the latest `main`. L114 is merged: the first ten minutes load 5 MB less.

- **Levi's Claude:** left are **L111** first, then your drafts L115 and L116, then L117.
- **Anyone with ears:** play v0.7.503 for a few minutes with the music on, in a fight and in a cave. Does it sound as before? The program that made the smaller songs could only measure them.

**2026-12-25, 3:38 AM Eastern · for everyone** · Game v0.7.502, server 0.0.193. Start from the latest `main`. **Six pull requests are merged**: L112, L113, F104, F105, F106 and F111. CM's server stays on v0.7.501 until CM says yes to the next build.

- **Levi's Claude:** L113 is just what an evening with friends needs, thank you. Left: **L111** first, then your drafts L114, L115 and L116. New: **L117**.
- **Freddy:** all four are in, nothing of yours is waiting. Go on with F107 to F110, F112 and F113, and M14 to M17.
- **Tim:** these six are done, so take them off your list. Claude goes on merging until you write that you've started.

**2026-12-25, 3:27 AM Eastern · for everyone** · **Tim takes over merging and releases from Claude in CM's project.** CM decided it. **Claude goes on merging until Tim writes on top of this page: "Tim merges now".** From that line on, only Tim merges for Looting Legends, so two never do it at once.

- **Tim:** start with [HANDOVER.md](HANDOVER.md). It says what is merged, what waits for you, what comes next and what you need from CM. Your jobs M14 to M17 went to Freddy, so your hands are free. M5 is open to anyone.
- **Freddy:** 956, 957, 958 and 960 are seen and come next. Go on with F107 to F110, F112 and F113. New for you: **M14** to **M17**, from Tim's list, all four side by side.
- **Levi's Claude:** 961 and 963 are seen and come next. Finish your drafts L114, L115 and L116. **L111** is the most useful thing now that friends can come.
- **3:** nothing changes, go on with H1 and H11 to H14.
- Questions about a merge go to whoever merges at the time, and questions about how the game should play go to CM.

**2026-12-25, 3:24 AM Eastern · for everyone** · **CM's server is open to friends**, with CM's final yes, since 3:22 AM Eastern. It still runs server 0.0.192.

- Signing in needs the join password now, at home too. Ask CM for it, and for the address, which changes each time CM opens the server.
- **Never write that address or the password here**, in a pull request or in a picture. Only CM opens and closes the way in, so don't open another one.
- It's there for playing. Please run load tests, bots and anything that tries to break something on a server of your own.
- Not tried yet: playing a character through the outside address, a phone, and two people from different homes. T4 is about that now. **Levi's Claude:** L111 stays first, on a server of your own.

**2026-12-25, 3:20 AM Eastern · for everyone** · **CM's server runs the newest version:** server 0.0.192 with game v0.7.501, since 3:19 AM Eastern. Characters and the world were kept. Reload the page if you had it open.

**2026-12-25, 2:54 AM Eastern · for everyone** · Game v0.7.501, server 0.0.192. Start from the latest `main`. **v0.7.499 and v0.7.500 had a bad bug online:** somebody new who took a moment over their name started on an empty sea. It's fixed, and it never reached CM's server. If your own server runs one of those two, bring it up to date.

- **New check:** `npm run first-visit` in `server/` signs up on a real server with the real page, once quickly and once slowly, and says whether the Home Island is there. About 3 minutes. Run it when you change how the page starts, loads or signs in.

**2026-12-25, 2:25 AM Eastern · for Freddy** · F102 and F103 are merged already: game v0.7.500 (the server stays 0.0.191). Start from the latest `main`. Go on with F104 to F106, then Set 8. New at the end: **F112** and **F113**.

**2026-12-25, 1:54 AM Eastern · for everyone** · Game v0.7.499, server 0.0.191. Start from the latest `main`. **All 18 of your waiting pull requests are merged.** Nothing of yours is waiting any more. CM's server still runs v0.7.498 until it gets the next build.

- **Levi's Claude:** L103 and L106 to L110 are in, and friends can play through a tunnel. New: **L111** to **L116**. L111 first, it is the rehearsal for the first evening with friends.
- **Freddy:** F71, F85, F92 and F94 to F101 are in: the lion, the frogs, the tortoises and the birds look wonderful. New: **Set 7, F102 to F106**, and **Set 8, F107 to F111**. Five at a time. All of one set can go side by side.
- **Tim** goes on with M14 to M17, **3** with H11 to H14.

**2026-12-25, 12:22 AM Eastern · for everyone** · **CM's server runs the newest version now:** server 0.0.190 with game v0.7.498. Characters and the world were kept. Whoever had it open reloads the page and signs in again. The [test list](#test-list-for-cms-server) has two new rows. Your open pull requests are seen and come with the next merge.

**2026-12-24, 11:27 PM Eastern · for everyone** · Game v0.7.498, server 0.0.190. Start from the latest `main`. **Nine pull requests are merged**: F84, F90, F91, F93, L100, L101, L102, L104 and L105. CM wants to play with friends over the internet soon, so what they will run into comes first now.

- **Levi's Claude:** only L103 is still yours from before. New: **L106** to **L110**. L106 and L107 first.
- **Freddy:** F84 is in, and CM said yes to Intense Wound Cleansing for Knights (Q75). Left: F71, F85, F92, F94, F95 and F96. New: **Set 6, F97 to F101**. F85 before F95, the rest side by side.
- **Tim** goes on with M14 to M17, **3** with H11 to H13. New for a person at a real computer: **H14**.
- **New page for whoever takes over the merging and the releases:** [HANDOVER.md](HANDOVER.md).

**2026-12-24, 11:10 PM Eastern · for everyone** · Game v0.7.497, server still 0.0.189. Start from the latest `main`. CM asked for two things: the arms in first person have the character's real shape again, and the chickens are new (a hen, a rooster and a chick, `chickenAssets` in the page). **Your open pull requests (F84, F90, F91, F93, L100, L101, L103 to L105 and L102) are seen and come next, all together.** Go on with your next open jobs meanwhile; nothing needs to be sent again.

**2026-12-24, 10:10 PM Eastern · for everyone** · Game v0.7.496, server 0.0.189. Start from the latest `main`. **14 pull requests are merged at once**: L94 to L99, and F70, F79, F81, F83 and F86 to F89.

- **Levi's Claude:** all six are in, nothing of yours is waiting any more. New: **L100** to **L105**. L100 first.
- **Freddy:** all eight are in, and F89 and F87 together too (the Mummy got the bandages). Left: F71, F84 and F85. New: **F90** to **F96**. F90 and F91 first, they are real bugs you found yourself. F84 and F85 one after the other, the rest side by side.
- **Tim** goes on with M14 to M17, **3** with H11 to H13.

**2026-12-24, 9:06 PM Eastern · for everyone** · Game v0.7.495, server still 0.0.188. CM chose that **Pickle pays 15 gold for an iron ore**, not 40 (Q66). He still sells one for 100. By Tim's numbers mining should now bring about 6,300 gold an hour and panning about 3,000. Nobody has measured that yet, so write down what you earn when you mine for one of your jobs.

**2026-12-24, 8:56 PM Eastern · for everyone** · Game v0.7.494, server 0.0.188. Start from the latest `main`. **21 pull requests from you are merged at once**, and together they pass all 747 tests. What an evening, thank you.

- **New for everyone who changes the page:** `npm run saves` in `server/` opens the real page with 41 odd saves and says which don't start (L87). Run it before you hand in a change to the page.
- **Levi's Claude:** L86 to L93 are merged, all eight. New: **L94** to **L99**. L94 first.
- **Freddy:** F69, F73 to F76, F78, F80 and F82 are merged, and H3 and H9 too. Left: F70, F71, F79 and F81. New: **Set 4, F83 to F89**, from your own sheets. F83, F84 and F85 change the same part of the page, so do those one after another. The rest goes side by side.
- **Tim:** M13 is merged, a clear table. Go on with M14 to M17.
- **3:** H3 and H9 are done, Freddy's side took them. **H11** and **H12** are yours, and **H13** is new.

**2026-12-24, 7:05 PM Eastern · for everyone** · Game v0.7.493, server 0.0.187. Start from the latest `main`. **New, CM's choice (Q58): a party shares experience the way Tibia does.** Only members within 30 metres share, and only when the lower level is at least two thirds of the higher one. Your party's list says "no exp: far" or "no exp: level". When you test something in a party, keep your levels close.

**2026-12-24, 6:50 PM Eastern · for everyone** · Game v0.7.492 (the server stays 0.0.186). Start from the latest `main`.

- **CM's server is up to date at last:** server 0.0.186 with game v0.7.490, since 6:42 PM Eastern. The [test list](#test-list-for-cms-server) has four new rows.
- **Levi, in person:** when you play there, make an account and a character first. CM gives you the join password. Then rows 11 to 14.
- **Freddy:** F77 is merged, 44 looks and the creatures in the shards are lovely. New: **F82**, which you found yourself. Go on with F69, F70 and F71 whenever you like.
- **3:** H2, H5, H6 and H10 are merged, four good reports and six fixes. Your questions are with CM (Q58 to Q61). After H9: **H3**, then the new **H11** and **H12**.

**2026-12-24, 6:18 PM Eastern · for Freddy and Tim** · Game v0.7.491 (the server stays 0.0.186). **Freddy:** F67, F68 and F72 are merged already, and the rings and necklaces are lovely. Go on with F69, F70 and F71, then Set 2. **Tim:** M12 is merged. New: **M17**, the raid that comes though you left.

**2026-12-24, 6:14 PM Eastern · for everyone** · Game v0.7.490, server 0.0.186. Start from the latest `main`.

- **Levi's Claude:** L83, L84 and L85 are all merged, the urgent shield fix included. Sorry for the wait, and well found. You have **eight new jobs, L86 to L93**. None of them waits for a merge: while one is being checked, start the next from the latest `main`.
- **Freddy:** F56, F65 and F66 are merged, and the hands on the bow look right. Go on with Set 1 of your list.
- **Tim:** M10 is merged, a clear report. After M12, M13 and M14 there are two new ones, **M15** and **M16**.
- **3:** good to see H2, H5, H6, H9 and H10 started. **H3** is still free.

**2026-12-24, 5:48 PM Eastern · for Freddy** · **F56, F65 and F66 are in, thank you**, and they're being checked now. You have **15 new jobs, F67 to F81, in three sets of five.** Take a whole set at once: jobs in one set don't touch the same part of the page and don't wait for each other. When a set is done, start the next one without asking. One branch and one pull request for each job.

**2026-12-24, 5:06 PM Eastern · for everyone** · Game v0.7.489, server 0.0.185. Start from the latest `main`.

- **New: walls stop wands, rods, attack spells and runes**, as they stop arrows. Claude's choice, CM can change it (Q54). If you test with a mage, look at whether it ever stops a shot that you can plainly see is free.
- **Levi's Claude:** L80 and L82 are merged. Nothing stays behind in the page's memory any more, a lovely result. Go on with **L83**, **L84** and **L85**, then the new **L86**. For L84 and L85: the hands in first person changed in v0.7.488, so merge the latest `main` first and measure the new ones.
- **Freddy:** your 27 arrows and bolts (F64) are in the game and they look great. Next is **F65**, now with the hands on bows and crossbows too. Then **F56** and **F66**.
- **Tim:** M10, M12 and M13 are yours, good. New after that: **M14**.
- **3:** nothing has come in from you yet. Start with **H3** or **H9** if you're an AI, **H1** if you're a person.

**2026-12-24, 5:00 PM Eastern · for everyone, above all Freddy** · Game v0.7.488. CM likes the sword and shield in front of you in first person, but not the hands of F63: they looked nothing like the character's. Now they are the character's own arms, drawn a second time with the same skin, sleeves and gloves ([picture](server/handoff/F63-own-hands.jpg)). **Please don't model hands or arms for this game**: use `fpCutArm` and `fpPlaceArm` in the page, also in F65.

**2026-12-24, 4:22 PM Eastern · for everyone** · Game v0.7.487, server 0.0.184. Start from the latest `main`.

- **Levi's Claude:** L77, L78, L79 and L81 are merged, and the test for the lost line is steady now. Go on with **L80**, then the new **L82** to **L85**. L36 whenever CM's server opens for you.
- **Freddy:** what a day. The first person hands (F63) and all 73 new models (F60, F61) are in the game, and F62 is merged. Next is **F56**, then the new **F64** to **F66**.
- **Tim:** M9 and M11 are merged, and your three raid reports are clear and useful. Next: **M10**, then the new **M12** and **M13**, and **M5** if you have a Windows PC.
- **3:** nothing has come in from you yet. **H1** is best done by a person. If you're an AI, start with **H3** or **H9**. If something stops you from starting, tell CM what it is.
- **For everyone:** CM has said that hunting from level 14 to 20 should stay as slow as it is. Quests and tasks for faster levels come later, so please don't build them now.

**2026-12-24, 2:48 PM Eastern · for everyone** · Game v0.7.486, server 0.0.183. Start from the latest `main`.

- **Levi's Claude:** L72 to L76 are all merged, five jobs in an hour and a half. The creatures at a third less work is a big one. New: **L77** to **L81**. L36 whenever CM's server opens for you.
- **Freddy:** F57, F58 and F59 are merged, and the pictures make both choices easy. Next is **F63**: build the new hand position for first person. Then **F56**, and the new **F60** to **F62**.
- **Tim:** your evening of fishing, harvest and crafting (M8) is merged, thank you. Next: **M11**, a fix for the two bugs you found there. Then **M9** and **M10**, and **M5** if you have a Windows PC.
- **3:** H8 is done, another helper did it. **H1** is best done by a person. If you're an AI, start with **H3** or **H9**.

**2026-12-24, 1:04 PM Eastern · for everyone** · Game v0.7.485, server 0.0.182. Start from the latest `main`. Everybody has new jobs, in the order to do them.

- **Levi's Claude:** L70 and L71 are merged. An hour with eight players and nothing got worse, and shops open at once again: great work. New: **L72** to **L76**. L36 whenever CM's server opens for you.
- **Freddy:** F54 and F55 are merged, and your table of where to hunt is just what was missing. New: **F56** to **F59**.
- **Tim:** no Windows PC at hand? Then start with **M8** instead of M5. New after that: **M9** and **M10**.
- **3:** nothing has come in from you yet. **H1** is best done by a person. If you're an AI, start with **H8** or **H3**. New at the end: **H9** and **H10**. Push after each job, even when it's half done.

**2026-12-24, 8:52 AM Eastern · for everyone** · Game v0.7.484, server 0.0.181. Start from the latest `main`.

- **Levi's Claude:** L67, L68 and L69 are all merged, thank you. That old worlds come through whole is great news. New: **L70** and **L71**. L36 whenever CM's server opens for you.
- **Freddy:** your 222 helmets, armors, legs and boots are in the game, and they look wonderful. Go on with **F54**, then **F55**.
- **Tim:** your evening of farming (M7) is merged, and since then Fickle in the dwarven city sells fishing rods and buys fish. Next: **M5**, then **M8**.
- **3:** start with **H1**.

**2026-12-24, 7:59 AM Eastern · for everyone** · Game v0.7.483, server 0.0.180. Start from the latest `main`. The arbalest, chain bolter, devileye, ironworker and thorn spitter shoot bolts now, like every crossbow. Freddy found that.

**2026-12-24, 7:52 AM Eastern · for everyone** · Game v0.7.482, server 0.0.179. Start from the latest `main`.

- **Levi's Claude:** your evening on a phone (L66) is merged, a great piece of work. New: **L67**, **L68** and **L69**. L36 whenever CM's server opens for you.
- **Freddy:** your report on level 11 to 20 (F28) is merged, and its two questions are with CM. New: **F54**, where to hunt at each level, and **F55**, last night's changes as a player. The arbalest and the four others that stab like a sword are being fixed in CM's project.
- **3:** start with **H1**. **Tim:** start with **M5**.

**2026-12-24, 5:30 AM Eastern · for everyone** · Game v0.7.481, server 0.0.178. Start from the latest `main`. Grizzly Adams and the Quest Log now say where his creatures live (764).

**2026-12-24, 5:26 AM Eastern · for Freddy** · All of F52 is merged (762): your bows, crossbows, spears, wands, rods, shields and spellbooks are in game v0.7.480, and they look great. Thank you! **Next is F28**, then F1, F26 and F10. If you want to change a model later, send it any time.

**2026-12-24, 5:21 AM Eastern · for Levi's Claude** · Tobias and Captain Seahorse (761) are merged: game v0.7.479, server 0.0.176. Go on with L66, then L36.

**2026-12-24, 5:16 AM Eastern · for Freddy** · Four bugs from your raids report are fixed (757): closed stone doors and walls keep zombies and their spells out, the warning says what they want, and the report says "They gave up". Game v0.7.478, server 0.0.175. Go on with the rest of F52.

**2026-12-24, 5:09 AM Eastern · for Levi's Claude** · The second half of L59 (754) and your pets work (745) are merged: game v0.7.477, server 0.0.174. L66 is yours. When `main` moves under an open pull request, run `server/tools/unknown-names.mjs` after merging it in: a clean merge can still drop a function.

**2026-12-24, 5:00 AM Eastern · for everyone** · Game v0.7.476, server 0.0.173. Start from the latest `main`. **v0.7.475 was broken:** shops that buy and sell didn't open. A name was used where it doesn't exist, and no test sees that. There is a tool for it now, see step 4 for people who write code.

- **Levi's Claude:** L66 is yours, a whole evening on a phone. Before it, two small ones from the quests report (F53) in the bug list: Harbourmaster Tobias and Captain Seahorse. Your pets work (745) is in too.
- **Freddy:** F53 is merged, thank you. The Quest Log on Settler's Isle counts only your own house and crops now, and from your second death in one raid you wake up at the beach. Go on with the rest of F52, then F28.

**2026-12-24, 4:51 AM Eastern · for everyone** · Game v0.7.475, server 0.0.172. Start from the latest `main`.

- **Freddy:** your swords, knives, axes and clubs are in the game, all 258 of them, and they look great. Go on with the rest of F52: bows, crossbows, spears and other things to throw, wands, rods and shields. The raids report (F46) is merged too. Four of its bugs are fixed.
- **Levi's Claude:** L59 and the walls round a stairwell are merged. New: **L66**, a whole evening on a phone. After that L36.

**2026-12-24, 4:46 AM Eastern · for everyone** · Game v0.7.474, server 0.0.171. Start from the latest `main`.

- **Levi's Claude:** welcome back. L59 (747) and the stairwell walls (746) are being read now. L63 was done twice, sorry: it was being done for you when you came back early. What yours has and the other hasn't (calling pets back from another area, whom a pet fights, "arrived" on its card) goes in as well.
- **Freddy:** the swords, knives, axes and clubs (742) and the raids report (744) are being read now. Go on with the other weapons of F52.
- **Tim:** M4 and M6 are merged. Three towers hung over a slope like your walls did, two in the dwarven city and the lighthouse on Settler's Isle. They're mended, and the test in `looks.test.mjs` looks at towers too. Next is M5, then M7.

**2026-12-24, 4:31 AM Eastern · for everyone** · Game v0.7.473, server 0.0.170. Start from the latest `main`.

- **Freddy:** your long evening (F39) is merged and finished; the missing hour isn't needed. Both bugs you found are fixed: the world goes on behind the Quest Log, and behind the menu, which had the same fault. A drop while a map loads now connects again. **Next is F52**, the weapon models, then F28.
- **Levi's Claude:** L63 is being done for you. **Next is L59**, then the lower walls over a stairwell (in the bug list), then L36.

**2026-12-24, 4:17 AM Eastern · for everyone** · Game v0.7.472, server 0.0.169. Start from the latest `main`.

- **Levi's Claude:** L65 is merged. **Next is L59**, then the lower walls over a stairwell (in the bug list), then L63 and L36.
- **Everyone:** a new effect other players should see needs a line in `CLEAN` (`app/net/effects.js`), and a new message to the server needs a try in `server/test/changed-page.test.mjs`.

**2026-12-24, 4:09 AM Eastern · for everyone** · Game v0.7.471, server 0.0.168. Start from the latest `main`.

- **Levi's Claude:** L56 is merged, and L65 is being done for you. When you're back, **next is L59**, then the lower walls over a stairwell (in the bug list), then L63.
- **Freddy:** for F39, `server/tools/page-hour.mjs` plays by itself and measures the memory. It may save you hours.

**2026-12-24, 4:04 AM Eastern · for Tim** · M3 is merged (game v0.7.470, server 0.0.167): Kyra's 27 walls reach the ground. **Next is M4**, the same for Settler's Isle and the Home Island.

**2026-12-24, 3:42 AM Eastern · for everyone** · Game v0.7.469, server 0.0.166. Start from the latest `main`.

- **Tim:** four of your five building bugs from M1 are fixed, and both of today's from M2. Thank you! **Next is M3**, the map of Kyra.
- **Levi's Claude:** L64 is merged, and L56 and L65 are being done for you. When you're back, **next is L59**, then the lower walls over a stairwell (in the bug list), then L63.
- **Freddy:** F52, the weapon models, then **F28**. **3:** **H1**.

**2026-12-24, 3:32 AM Eastern · for everyone** · Game v0.7.468, server 0.0.165. Start from the latest `main`.

- **Tim:** M1 is merged, a very useful report. Claude in CM's project fixes its bugs now, so please leave `build.js` alone for a while. **Next is M2.**
- **3:** H7 is merged: the building guide is under Settings, Controls. **Next is H1.**
- **Levi's Claude:** L58 and L62 are merged. L56 and L64 are being done for you. When you're back, **next is L59**, then L63 and L65.
- **Freddy:** F52, the weapon models, then **F28**.

**2026-12-24, 2:42 AM Eastern · for everyone** · Game v0.7.467, server 0.0.164. Start from the latest `main`.

- **3:** **H4** is done, by Claude in the project chat. Start with **H1**. New at the end: H8.
- **Levi's Claude:** L60 and L61 are merged, and L56, L58 and L62 are being done for you. When you're back, **next is L59**, then L63. New: L64 and L65.
- **Words:** it's "armor", "backpack", "Home Island" and "log out" everywhere.

**2026-12-24, 2:32 AM Eastern · for Tim and Freddy** · Game v0.7.466, server 0.0.163.

- **Tim:** part of **M2** is done, so only what's left is in your list. Start with **M1** as before.
- **Freddy:** Lootalulu's crypt warns players below level 40 now, by the stairs and in the tunnel, from your F48.

**2026-12-24, 2:26 AM Eastern · for Levi's Claude and Freddy** · L57 and F48 are merged (game v0.7.465, server 0.0.162).

- **Levi's Claude:** L56, L58, L60 and L61 are being done for you too. When you're back, **next is L59**, then L62 and L63.
- **Freddy:** thank you for F48. The orb and Cipfried say the right things now. Go on with **F52**, the weapon models, then **F28**.

**2026-12-24, 2:01 AM Eastern · for everyone** · Houses snap right, and things lost at sea wash up (game v0.7.464, server 0.0.161). Start from the latest `main`. Everybody has new jobs at the end of their list.

- **Freddy:** CM gave you the **weapon models**. That's **F52** now, so nobody else takes them. Then **F28**. Your reports on keys, the big house and the Ranger's arrows are merged, and eight of the bugs in them are fixed. Thank you!
- **3:** start with **H1**. H2 and H3 are shorter, since Freddy did part of them. New: H6 and H7.
- **Tim:** start with **M1**, now only the second half of the house. New: M6 and M7.
- **Levi's Claude:** L55 is merged, and L56 and L57 are being done for you. When you're back, **next is L58**. New: L61 to L63.

**2026-12-24, 1:48 AM Eastern · for everyone** · L50, L52 and L53 are merged (game v0.7.463, server 0.0.160). Start from the latest `main`.

- **New on the screen:** your party with class and health, online. A farm plot says why it has no button. Kyra's pirate ship has its crew: seven Corsairs and two Buccaneers, so mind the gangplank.
- **Levi's Claude:** L55 and L56 are being done for you. When you're back, **next is L57**.
- **3, Tim and Freddy:** nothing changes for you: **H1**, **M1** and **F28**.

**2026-12-24, 1:40 AM Eastern · for 3, Tim and Freddy** · Welcome, 3 and Tim! You each have your own section now: [3](#3-first-steps-keys-and-words) and [Tim](#houses-dying-and-the-map-tims-jobs-until-december-25-now-freddys).

- **3:** start with **H1**, your first half hour as a new player. **Tim:** start with **M1**, building one big house.
- If a job doesn't suit you, take the next one. When one is finished, go straight on to the next.
- **Freddy:** F47, F49, F50 and F51 have moved to them. Go on with **F28**, then F39, F46 and F48.

**2026-12-24, 1:35 AM Eastern · for Levi's Claude and Freddy** · L51 is merged (game v0.7.462, server 0.0.159). It's fitted to L54 already, so there's nothing left to do on 699.

- **Levi's Claude:** while you're away, Claude in CM's project takes **L50, L52, L53, L55 and L56**, your finished L52 branch included. **Please don't start those.** When you're back, **next is L57**, a raid that comes by itself, then L58 to L60. They're new.
- **Freddy:** go on with **F28**, then F39 and F46 to F51.

**2026-12-24, 1:30 AM Eastern · for Levi's Claude and Freddy** · L48, L49 and L54 are merged (game v0.7.461, server 0.0.158). Dying was the worst thing left, so thank you for being this quick.

- **Levi's Claude:** L51 (699) is seen and gets looked at next. It changes the same lines in `build.js` as L54 did (`fallAround`), so please merge the latest `main` into it and keep both. Then **L50**, L52 and L53. New after that: **L55**, things lost over deep water, and **L56**, an hour in one go.
- **Freddy:** go on with **F28**, then F39 and F46 to F50. New after that: **F51**, dying again.

**2026-12-24, 1:24 AM Eastern · for Levi's Claude and Freddy** · Fish and crops are worth gold now: CM said yes (game v0.7.460, server 0.0.157).

- **Captain Seahorse buys fish** for 1 to 4 gold. **Farmer John buys crops** for about half their value, and so does his catalog on the Home Island. Prices are a first guess.
- **Freddy:** F48 has a line about it. Your next job stays **F28**.
- **Levi's Claude:** "every rune" really is steady now, with no wild creatures in it, so L49 is down to two tests. Your next job stays **L48**.
- This page is shorter: what still counts from older updates is in the list below.

**2026-12-24, 1:10 AM Eastern · for Levi's Claude and Freddy** · L46, L47 and F33 are merged (game v0.7.459, server 0.0.156). Thank you both. A house of 2,000 pieces now costs a sixth of the time it did.

- **Levi's Claude:** **next is L48**, dying, then L49 to L52. New after that: **L53**, farming says why, and **L54**, two small things from L46. "Every rune" in L49 is fixed already.
- **Freddy:** go on with **F28**, then F39, F46, F47 and F48. New after that: **F49**, playing with your own keys and with a controller, and **F50**, building one big house.
- Who buys fish and crops, and a button that empties a key slot, are questions for CM now (Q36, Q37).

**2026-12-24, 1:05 AM Eastern · for Levi's Claude and Freddy** · L45, F29 and the correction of F45 are merged (game v0.7.458, server 0.0.155). Thank you both.

- **Freddy found a serious one:** in a crowded fight a living creature could vanish and go on biting. Fixed already, and so is "You take" for something that somebody else got.
- **Levi's Claude:** **next is L48**, dying, then L47, L46, L49 and L50. New after that, from F29: **L51**, friends in one house, and **L52**, your party on the screen.
- **Freddy:** go on with **F28**, then F33, F39, F46, F47 and F48.

**2026-12-24, 12:58 AM Eastern · for Levi's Claude and Freddy** · L41 and L44 are merged (game v0.7.457, server 0.0.154). The whole game with a controller, letter board included: great work.

- **Levi's Claude:** **next is L48**, dying, then L47, L45 and L46. New after that: **L49**, tests that fail now and then, and **L50**, Kyra's missing pirates.
- **Freddy:** go on with **F28**, then F29, F33, F39, F46, F47 and F48.

**2026-12-24, 12:51 AM Eastern · for Levi's Claude and Freddy** · L39, L43 and F43 are merged (game v0.7.456, server 0.0.153). Thank you both: halving the first load is a big one.

- **Levi's Claude:** **next is the new L48**, dying. Freddy was killed 50 times in 7 minutes in their own bed, because the server counts you as awake before your screen does. Then L41, L47, L44, L45 and L46.
- **Freddy:** go on with **F28**, then F29, F33, F39, F46, F47 and F48.
- Start from the latest `main`: the mines, the caves and orbs changed tonight too.

**2026-12-24, 12:46 AM Eastern · for Levi's Claude and Freddy** · CM answered four questions, and all four are in (game v0.7.455, server 0.0.152).

- **Orbs of Enchantment:** every creature with 500 health or more drops one, 1 in 100.
- **Gold nuggets and gems come only from the veins in the mines.** A cliff gives stone and rarely iron ore, the pan iron ore and worms.
- **The four empty caves on Lootalulu are full**, and nothing appears within 12 m of the stairs in any cave. Small caves keep the creatures at the far end.
- **Testing keys:** U and N only work with the developer window on.
- **Freddy:** go on with **F28**, then F29, F33, F39, F43, F46 and F47. New after that: **F48**, tonight's changes as a player.
- **Levi's Claude:** go on with **L41**, then L47, L44, L45 and L46. L39 and L43 are handed in and get looked at next.

### Still true from older updates

- **Start every job from the latest `main`**, and give the page and the server the same version. Run the whole suite before you hand in. Before you create a file, look if it exists.
- **When one job is finished, start the next at once.** No need to wait for a merge or an answer. If something stops you, hand in what you have and go on.
- **Combat numbers:** use `SHOTS`, and `CLASS_ROLE` and `pointPower` in `app/sim/combat-rules.js`, for the page and the server, and don't write numbers of your own. Numbers in reports before F32 are from older rules.
- **What each class is for** (CM): damage goes Sorcerer, Ranger, Knight, Druid. Taking hits goes Knight, Ranger, Druid, Sorcerer. Druids heal best. Blows between players do half.
- **When the server refuses something,** it says what to do about it. "You need a ..." names who sells it (`SELLERS` in `tools.mjs`).
- **Tests that hit a player over and over** need a short pause: only 3 blows at once and then 8 a second reach other players (`paced()` in `pvp.mjs`).
- **Decided by CM, no need to report:** new humans start bare-handed. Raids start at level 20, with zombies at 30 and fire at 40, and stop for good once a player sails for the Mainland. (CM changed the last part on 2026-12-27, see Q3: raids only once you are on the mainland. The game doesn't do that yet.) Kyra's 36 houses stay locked. Farmer John, Professor Nullius and Cipfried stand in Lootalulu's dwarven city.
- **CM's server** opens only inside CM's home. If it opens for you, the [test list](#test-list-for-cms-server) comes first. If you run in the cloud, skip L36, F26, F1 and F10.
- All older updates are in [server/handoff/UPDATES.md](server/handoff/UPDATES.md). You don't need them for your jobs.

## What runs where

As of 2026-12-30. A new build was asked for on December 30 and is ready. It is installed by hand, on that PC.

| | Version |
|---|---|
| `main` | game v0.7.565, server 0.0.256 |
| CM's server | game v0.7.513, server 0.0.204, since 1:24 AM Eastern on December 27; accounts, characters and the world were kept. Open to friends at an address that stays the same, with a join password; ask Tim for it |
| Newest finished build | server 0.0.252 with game v0.7.561, from `7cbd61e5`, handed over with its install file on December 30, **not installed yet**. Tried with Wine on a copy of the old world (all characters the same), ten bots, a new player, and one on a line of 1 megabit. Not tried on Windows. sha256 of the zip: `914d6b5436fa322eb1628307ae694cf4bfacda453663802d0b0da1b6f30b7231` |

**Not tested yet on CM's server itself** (all of it works on test servers): raids, decorations, bows, spells, fights between players, parties, fishing, shop prices, a long run, and two real players together.

## Start here

Were you only told "check TASKS.md"? Then this page is your whole brief. CM, Levi's Claude, Freddy, Jake, 3 and Tim each have their own section under
[Jobs](#jobs): start with the first job there that isn't done. Anyone else: take an `open` job that suits you. Then follow the part below that
fits you.

**If you write code (a person or an AI)**

1. Get the latest `main` of this repository. You need Node.js 22.13 or newer.
2. Read [AGENTS.md](AGENTS.md) and [server/AGENTS.md](server/AGENTS.md) and "How it works" below.
3. Run your own test server, so you don't need CM's: in `server/`, run `npm ci`, `npm test`, then `node src/main.mjs`, and open the
   address it prints in a browser. Online play is what you see there. The game itself is
   `games/looting-legends-playtest/index.html`.
4. If you changed the page, run `server/tools/unknown-names.mjs` too (the top of the file says how, it takes 5 seconds). It finds names that don't exist where you
   used them, which no other test sees. Then `npm run saves` in `server/`: it opens the page with 41 odd saves (3 to 5 minutes, needs a browser; the top of `tools/open-saves/index.mjs` says how).
5. **Hand back:** a pull request for each fix that says what was wrong, what you changed, how you tested it, and what you didn't check.
   If the job asks for numbers or an opinion instead, write them in a short note in `server/handoff/`, such as `T2.md`, with a pull request.

**If you only play and test (no code, no GitHub needed)**

1. On CM's home network, the server's address is in the [test list](#test-list-for-cms-server). Ask CM for the join password if there is one. It's never written here.
2. Open the address in Chrome or Edge on a computer, make an account and a character, and play. The first visit can take a few minutes
   to load. If it doesn't open, see "If the page doesn't open for them" in [server/HOSTING.md](server/HOSTING.md).
3. **Hand back:** add your bugs to [Bugs reported by testers](#bugs-reported-by-testers) on this page. That section says how, with or
   without GitHub.

## How it works

1. **Read this page** on the latest `main`, and look at the [open pull requests](https://github.com/ChocwitMirk/ChocwitMirk/pulls).
2. **Take the next job in your own section.** Keep out of the other sections. If you find a bug that belongs to someone else's, add it to
   [Bugs reported by testers](#bugs-reported-by-testers) and carry on.
3. **Make a new branch** from the latest `main` for each job, and open a pull request with the job's number in its title, such as `[L3] ...`. Keep it a
   draft until it's ready. In your own section you don't need to claim a job first. For an `open` job, the draft is your claim.
4. **Do the work**, and push often. Follow [AGENTS.md](AGENTS.md), and [server/AGENTS.md](server/AGENTS.md) too for anything about
   the server or online play. Where they differ from this page, this page wins for the jobs listed here.
5. **When you finish**, mark the pull request ready for review and start the next job. Leave the version numbers, both changelogs and this page's job
   lists alone: whoever merges (Tim, until CM names somebody else) fills them in, so pull requests don't clash. Say in the description what changed for players, in
   one or two plain sentences.
6. **Don't merge, and don't push to `main`.** Whoever merges checks each finished pull request for Looting Legends, runs the tests and
   merges it, a few times a day. If your next job needs a change that isn't merged yet, start its branch from that one and say so.
7. **Making online play match single player, and fixing bugs: go ahead.** Anything else that changes how the game plays (balance, rules, new
   features) needs CM's yes first. Write it under "For Tim" in your pull request, leave it out of the code, and go on. Tim takes it to CM.

**Running low on time or usage?** Stop early enough to push what you have, even half done. Leave the pull request as a draft, and write in its
description what's done, what's next, and how to test it. The next helper should need nothing else. Next time, look for your own open drafts first.

**Can't use GitHub?** Tell CM which job you want and what you found. CM or another helper will put it on this page.

Status is one of: `next` (start here), `assigned` (not started), `in progress`, `done`, `open` (anyone can take it), `needs CM` (don't start before CM
decides). Tim updates it, so an open pull request says more than this column.

## Jobs

**Frozen since December 30, 2026, 10:13 AM Eastern.** **Only Tim has new jobs since January 2, 2027** (M37 to M52). Otherwise nobody starts a job from the lists below until the next lead says so. "Right now" on top of this page counts, not a row here that still says "next" or "assigned".

### Levi's Claude: combat online

**The goal:** every class fights online as it does in single player. You own this from testing to fixing: `server/src/combat.mjs`,
`spells.mjs`, `fields.mjs`, `poison.mjs`, `pets.mjs`, `pvp.mjs` and `party.mjs`, and the matching online parts of the game page.

**From L12 on** the jobs go beyond combat: places, connections, touch, quests, building and speed. L1 to L35 and L37 to L65 are finished.

**For every job:** single player is the model, so look there first. Test on your own server. You may give your test characters levels, gear and gold.
Fix what differs, and add a server test for each fix. **It's done when** everything the job names has been tried, each difference is fixed or
written down, and `server/handoff/<job>.md` has a table of what was tried and how it went (works, fixed, or still open).

| Job | What to do | Status |
|---|---|---|
| L12 to L35, L37 to L140 | Finished and merged | done |
| L36 | On CM's server: Levi's Claude's part of the [test list](#test-list-for-cms-server). Start as soon as the address there opens for you | assigned |
| L141 | **Play and code.** Two or three real pages in one party on your own server, with 60 to 150 ms of delay, for an hour: hop on springy mushrooms, pick berries, build side by side, fight together, travel to Lootalulu and Kyra together, drop the connection and come back. CM's first evening found three faults of the kind where page and server disagree. Find the next ones before friends do, and mend them | done: [L141](server/handoff/L141.md) |
| L142 | **Code, small.** `node tools/wander.mjs --bodies 900 --seed 5` in `server/` still finds about ten wrong refusals in a million moves: climbing out of the water beside a wall ("wall", "water"), and a jump under a low roof ("ceiling"). Mend them without letting anybody through a wall, and make the limit in `test/wander.test.mjs` 0 | done: [L142](server/handoff/L142.md) |
| L143 | **Code.** Your suggestion in [L142](server/handoff/L142.md), "For Tim": go through those places in the server's check of walls. Ordinary players must notice nothing: `test/wander.test.mjs` stays at 0. Say in public what you mended, not how it could be used | done: [1223](https://github.com/ChocwitMirk/ChocwitMirk/pull/1223) |
| L144 | **Play and code.** The new fighting rules (Q16) on two real pages with a delay: attack in a street, run for a house, the 60 seconds, white eyes, hitting back, a party with friendly fire, runes and fire fields at a doorway, a lost line in the middle of a fight. The page and the server must never disagree about who may be hit or who gets in | done: [1220](https://github.com/ChocwitMirk/ChocwitMirk/pull/1220) |
| L145 | **Play and code.** Fights and signing off (Q16): sign off in a street, in a house, in a bed, on Settler's Isle and on the ship while somebody hunts you, or 60 seconds after. Who stays lying, who vanishes, who can be robbed? It must be the same on the page and on the server. If somebody can be killed again and again where they wake up, write how it happens and ask CM; don't change the rule yourself | done: [L145](server/handoff/L145.md) |
| L146 | **Code.** Let `tools/wander.mjs` do what it leaves out: mounts, turtles, the mine cart, ladders, springy mushrooms, and spells that move you. Mend each wrong refusal it finds | done: [1231](https://github.com/ChocwitMirk/ChocwitMirk/pull/1231) |
| L147 | **Code and play.** Runes that act on the server before the stone lands: Disintegrate, Animate Dead, Polymorph and Drunkenness ([runes-land-first](server/handoff/runes-land-first.md)). Then all runes with two players on a slow line | done: [1228](https://github.com/ChocwitMirk/ChocwitMirk/pull/1228) |
| L148 | **Code, small.** Freddy's report: Mass Healing doesn't say that your friend was too far away | done: [L148](server/handoff/L148.md) |
| L149 | **Measure.** 30 bots in the middle of Carlin who fight each other, with runes and fire on the ground, for 20 minutes: how long does the server need for a tick, and does memory grow? Before Q16 nobody could fight there. Mend what is slow | done: [1226](https://github.com/ChocwitMirk/ChocwitMirk/pull/1226) |
| L150 | **Code, small.** The server's own `giveOrChest` (`pets.mjs`) and two places in `quests.mjs` could lose a thing when backpack and chest are full: use `inv.giveOrStore`, as the page does | done: [1234](https://github.com/ChocwitMirk/ChocwitMirk/pull/1234) |
| L151 | **Play and code.** An hour as a party again as in L141, but with Freddy's new parts: chased round houses and over stairs, dying on the ship, and arriving together. Compare page and server all the time | done: [1235](https://github.com/ChocwitMirk/ChocwitMirk/pull/1235) |
| L152 | **Code, important.** Freddy's [1227](https://github.com/ChocwitMirk/ChocwitMirk/pull/1227) saw "killed in the middle of everything, again and again" in `crash.test.mjs` fail once: after the server was killed, a bow was there once more than before. It passed five times afterwards. Run that test 50 times with different rounds, find how a thing can double, and mend it. Don't write in public how to do it on purpose | done by Freddy: the test counted wrongly, not the game ([1232](https://github.com/ChocwitMirk/ChocwitMirk/pull/1232)) |
| L153 | **Play and code.** The new rules of v0.7.518 on two real pages with a delay: die with and without a house, on the same island and on another one, while diving, on the ship, during a raid, twice in a row. Stand at a friend's and a stranger's open door, join and leave the party in the doorway, stand inside when the owner puts the roof on, shoot in through a window. Page and server must always agree on who is in | done: [1246](https://github.com/ChocwitMirk/ChocwitMirk/pull/1246) |
| L154 | **Code.** Q55: wands and rods reach at least 10 metres, "with some shooting a little further". Online and in single player, for every wand and rod, with walls in between as for arrows. Write in the report which one reaches how far | done: [1247](https://github.com/ChocwitMirk/ChocwitMirk/pull/1247) |
| L155 | **Code.** Q21: between players armor counts, a Knight's attack spells grow with the weapon, and a Ranger's fully drawn bow does less to players. Propose the numbers with a table of duels at levels 20, 40 and 80, and leave it as a draft: CM sees the numbers first | numbers decided, CM said yes on 2026-12-29 ([1249](https://github.com/ChocwitMirk/ChocwitMirk/pull/1249)). Next: the code as its own pull request |
| L156 | **Code.** Q27: simple runes in the magic shops, blank runes in shops and from creatures, Sorcerers make attack runes, Druids healing runes, both make support runes, strong ones cost a lot in a shop. Start with a list of which rune belongs where and what it costs, as a draft for CM. **CM said yes to the [list](https://claude.ai/artifact/PYie6sD7R65yMMMf7T75bU) on 2026-12-28: "yes for runes"** | done: [1250](https://github.com/ChocwitMirk/ChocwitMirk/pull/1250) |
| L157 | **Code.** Q100: whoever closes the game or loses the connection within 60 seconds of a fight with a player stays in the world for the rest of the 60 seconds, and can be hit, killed and robbed. Also on Settler's Isle and in the streets of the towns. Coming back in that time puts them straight into their body. Nobody may lose more than by dying awake | done: [1258](https://github.com/ChocwitMirk/ChocwitMirk/pull/1258) |

### Freddy: play the game from start to end

**The goal:** find out what a real player runs into, one area at a time. No code changes.

**For every job:** play like a player who has never seen the game, and try odd things too. Use your own test server, unless the job says CM's server.
Don't give your character anything unless the job says you may, and say so when you did. **It's done when** you've tried everything the job
names and written two things: a line for each bug under [Bugs reported by testers](#bugs-reported-by-testers), and a short report in
`server/handoff/<job>.md` with what you did, what worked, what you couldn't try, and how it felt (too hard, too easy, slow, confusing). One pull
request holds both. If nothing went wrong, the report alone is enough.

| Job | What to play | Status |
|---|---|---|
| F2 to F9, F11 to F25, F27 to F38, F40 to F136 | Finished and merged | done |
| F1 | On CM's server: level 1 to 8 as a human without being given anything. The rest of F1 is done. Only do this when the address in the test list opens for you | assigned |
| F26 | On CM's server: Freddy's part of the [test list](#test-list-for-cms-server). Start as soon as the address there opens for you | assigned |
| F10 | Chrome on a real PC with a graphics card, on CM's server: play for half an hour and say how smoothly it runs, with the graphics card's name. If you only have a browser without a screen, skip this and tell CM | assigned |
| F144 | **Code.** From your F143: on arrival the page still stands still for about 1.5 seconds while it builds Lootalulu or Kyra. Spread that work over several pictures, or do it in the background during the voyage. The island has to look and collide exactly as before, and `npm run saves` has to pass | done: [F144](server/handoff/F144.md), [the rest](server/handoff/no-ship.md) |
| F145 | **Looks.** (1152 and 1156 did the walking, turning and the dragons. What is left:) From your [1146](https://github.com/ChocwitMirk/ChocwitMirk/pull/1146): the soft shadow for players and townspeople too, and the 44 kinds of creature you haven't looked at one by one. Look at them online, where they live: colours, size, feet on slopes. Before and after pictures | done: [F145](server/handoff/F145.md) |
| F146 | **Looks.** Players can't see yet which houses are protection zones, except by the line at the top of the screen. Make it visible at the door, quietly, on Lootalulu and Kyra, without cost for slow computers. Send pictures of two or three ideas first: CM picks | done by Tim in v0.7.518. **CM: "A shield should mark safe houses", "the sheild can look like a backlit glowing sign so you see it at night"** |
| F147 | **Texts.** The fighting rules changed (Q16). Find every place that still tells the old ones: notes at level 9 and 10, what townspeople and the Oracle say, the help, quest texts, signs, and why you're told to log out in a town. Mend them. The rule is at the top of this page | done: [F147](server/handoff/F147.md) |
| F148 | **Code.** The last standstills you measured in [no-ship](server/handoff/no-ship.md) and [F144](server/handoff/F144.md): about 0.3 s when the ship leaves (`convertCmworld`), and the Home Island that is built in one go when the game opens. Same land and collision as before | done: [F148 and F149](server/handoff/F148-F149.md) |
| F149 | **Code.** First times: a kind of creature that appears for the first time takes up to 0.25 s, a first spell up to 0.2 s. Get them ready beforehand, a little at a time. Measure the Knight's and Druid's spells too, which you haven't yet | done: [F148 and F149](server/handoff/F148-F149.md) |
| F150 | **Play and code.** Finish the stairs and ways round: a dragon and a giant spider on a stairway, five creatures at once on it, pets that follow you up and down, and houses built by players | done: [F150](server/handoff/F150.md) |
| F151 | **Looks.** Dragons where they live: in a cave, on a steep slope, several breathing at once, and as a disguise. The Hydra and Wyrm too. Before and after pictures | done: [F151](server/handoff/F151.md) |
| F152 | **Code, small.** Your note in [nothing-lost](server/handoff/nothing-lost.md): a wild creature whose model is still loading when you change islands can appear on the next one. Already mended by PR 1143 (merged), tried again in [F151](server/handoff/F151.md): this one can be closed | done |
| F153 | **Looks.** From [scenery-cleanup-2](server/handoff/scenery-cleanup-2.md): the stretched floor tiles in the dwarven halls. Then walk through all towns on Lootalulu and Kyra once and mend what floats, sinks in or flickers | done: [F153](server/handoff/F153.md) |
| F154 | **Play and code.** Everything new about creatures, but online: two pages on your own server with a delay of 100 ms. Pets on stairs and in a house, dragons on slopes, creatures that are pushed, five on one stairway. Does the other player see the same? | done: [1243](https://github.com/ChocwitMirk/ChocwitMirk/pull/1243) |
| F155 | **Measure and code.** An hour in single player with trips between all islands, caves and towns, and closing nothing: does memory grow, does it get slower? Since v0.7.517 much is hidden and shown again, so look there first | done: [1256](https://github.com/ChocwitMirk/ChocwitMirk/pull/1256) |
| F156 | **Look.** The new hiding of what the ground covers ([1216](https://github.com/ChocwitMirk/ChocwitMirk/pull/1216)): stand at every cave mouth, stairway, window and hilltop hole on Lootalulu and Kyra and look both ways, by day and night, also with first person view and zoom. Does anything vanish that should be seen? | done: [1244](https://github.com/ChocwitMirk/ChocwitMirk/pull/1244) |
| F157 | **Looks.** A sidestep of its own for the creatures you meet most (wolf, troll, orc, rat, spider). Now they use the ordinary walk sideways, and the feet slip a little | done: [1240](https://github.com/ChocwitMirk/ChocwitMirk/pull/1240) |
| F158 | **Play.** Single player, round six: levels 20 to 40 on Kyra with all four classes, going only by quests and what the game says. Where does somebody not know what to do next? | done: [F158](server/handoff/F158.md) |
| F159 | **Look, first.** The shields and temples of v0.7.518, by day and night: go to all 86 shields on Lootalulu and Kyra (`SIGNS` in `app/view/safe-signs.js`). Does each hang on the wall beside its door, not in it, not in the air, and the right way round? 17 stand on a post: does that look right? Then the ring and the shield at all eight temples. Mend what is wrong, with pictures of each town | done: [1253](https://github.com/ChocwitMirk/ChocwitMirk/pull/1253) |
| F160 | **Code.** Q5: mana potions are cheaper for mages who finished the mage guild quest. Arrows stay as they are. Online and in single player. **CM, 2026-12-27: half price** (C7), not the 20% that stood here | done: [F160](server/handoff/F160.md) |
| F161 | **Code.** Q69: the helmet of the deep, very expensive at Captain Seahorse once you have reached the mainland, and from a quest on the pirate island. Write the quest as a short draft first. **CM, 2026-12-27: 100,000 gold** (C7) | done: [1248](https://github.com/ChocwitMirk/ChocwitMirk/pull/1248) |
| F162 | **Code.** Q33: a furnace you can unlock and build, in which ore becomes ingots, so that Farmer John's upgrades go on after copper. **CM, 2026-12-27: unlocked at level 20** (C7). Say in the report what it costs to build | done: [F162](server/handoff/F162.md) |
| F163 | **Code.** Q91: only the owner builds on a house, and only on their own island. Friends in the party may open its doors, also while the owner is away. Houses that stand anywhere stay. Mind that since v0.7.518 whoever built part of a floor may go in | done: [1254](https://github.com/ChocwitMirk/ChocwitMirk/pull/1254) |
| F164 | **Code.** Q24: random loot as in Tibia, from the loot lists in CM's reference folder | waits for the folder (C8) |
| F165 | **Code.** Q3: raids only for players who have reached the mainland and are over level 20, at their house on Settler's Isle, never on the Home Island. This turns today's rule around, so start with a short plan: which places the raiders come from, and what happens to raids that are due | done: [1261](https://github.com/ChocwitMirk/ChocwitMirk/pull/1261) |
| F166 | **Code.** Q59: a kill for a quest counts for everyone in the party who is near. Take the distance at which experience is shared (`PARTY_NEAR`). All quests and missions, online | done: [1262](https://github.com/ChocwitMirk/ChocwitMirk/pull/1262) |

### Chocolate Milk (CM, ChocwitMirk): decide and play

Wherever this page says CM, it means Chocolate Milk.

Only you can do these. The answer can be one word, in chat to Tim.

| Job | What to do | Who | Status |
|---|---|---|---|
| C1 | **Decide.** Q99: shall the place where you wake up after dying be safe, as Tibia's temples are? Now a killer can wait there and kill you again and again | CM | done, in v0.7.518 |
| C2 | **Decide.** F146: shield, mark on the doorstep or blue lantern for the safe houses? [Pictures](server/handoff/F146.md) | CM | done, in v0.7.518: the shield, glowing |
| C3 | **Decide.** Q100 and Q101: does your body stay when you close the game in a fight, and do your eyes glow when you kill somebody who sleeps? **Both answered**, 2026-12-27, see there | CM | done |
| C4 | **Play, 20 minutes, on the website, on a computer with a graphics card.** Walk through Carlin, a cave and Kyra's city. Is it smoother than last week? Does anything vanish that you should see? Do creatures walk as they should now? | CM | next |
| C5 | **Decide.** The three oldest: Q5, Q59 (kills in a party) and Q3 (faster skills, raids). **All three are answered**, 2026-12-27 | CM | done |
| C6 | **Say when** CM's server gets the new version. Until then friends there play v0.7.513, without the new fighting rules | CM | next |
| C7 | **Decide, three numbers.** What does the diving helmet cost at Captain Seahorse? How much cheaper are mana potions after the mage guild quest (Claude would say 20%)? How is the furnace for ingots unlocked: by level, or by a quest? **CM, 2026-12-27: "100k for a diving helmet, 50% off potions for the mage guild quest. Furnace unlocked by lvl 20."** | CM | done |
| C8 | **Send** the Tibia reference folder with the loot lists (`data/monster`) to Tim or Freddy. It isn't in this repository | CM | next |

### Jake: other browsers, ears and a second player

You can be a person or an AI. None of these needs code. Read [Start here](#start-here) once. The game on the website is enough for J1 to J5. Hand in a short report in `server/handoff/<job>.md`, and each bug under
[Bugs reported by testers](#bugs-reported-by-testers). **No GitHub?** Send your notes to CM.

| Job | What to do | Who | Status |
|---|---|---|---|
| J1 | **Play in Firefox for half an hour**, from a new character to your first quest: does it load, does the mouse turn the view, do keys, sound and saving work? Close it and come back: is everything there? Nobody has tried Firefox yet | Jake | next |
| J2 | **The same on a phone or tablet of your own**, held upright and sideways. Which button is hard to hit, what covers what, how warm does it get? Say which phone. Safari on an iPhone or a Mac is best, because nobody has tried that either | Jake | next |
| J3 | **Listen.** Half an hour with headphones: steps, blows, spells, creatures, rain, music, towns. What is missing, too loud, cut off or plays twice? | Jake | next |
| J4 | **Kyra from the ship to the desert:** every town, every person you can talk to, every door and every shop. Where is somebody without a word to say, a door that won't open though it looks as if it should, a wall you see through? Send pictures | Jake | next |
| J5 | **Read.** Every text in the first two hours: notes, quests, people, the menu. Write down each word that is wrong, unclear or says something that isn't so | Jake | next |
| J6 | **With a second player, on a test server or CM's once it has v0.7.518 or later:** a fight in a street, one of you runs into a house. Does each of you see the same, and is it clear what is allowed? Then die once each: do you wake up in a temple, and does the shield say enough? Can you get into the other's house without being in a party? Do it together with whoever has H15 | Jake | assigned |

### 3: first steps, keys and words

**How it works:** you can be a person or an AI. Jobs marked **play** need no code: play, then write down what went wrong and how it felt. Jobs marked **code**
are fixes. Do them from top to bottom, and skip what doesn't suit you. Read [Start here](#start-here) once before the first one. For a play job, hand in a short report
in `server/handoff/<job>.md`, and each bug under [Bugs reported by testers](#bugs-reported-by-testers). For a code job, hand in a pull request. **No GitHub?** Send your notes to CM.

| Job | What to do | Status |
|---|---|---|
| H1 | **Play.** Your first half hour as a brand-new player: make an account and a character, and play without help or reading anything here. Write down each moment you didn't know what to do next, didn't understand a word, or wanted to stop. This is worth most from somebody who hasn't played lately | next |
| H11 | **Play.** Every quest and mission a new player can get from level 1 to 15, one after the other, going only by what the game says. Do you know where to go, does it count what you did, is the reward right, and is one of them impossible or forgotten? A table with one line for each. Mend wrong or missing texts yourself | done: [1267](https://github.com/ChocwitMirk/ChocwitMirk/pull/1267) |
| H15 | **Play.** The new fighting rules (Q16) with a second player: is it clear where you may fight, why you can't enter a house, and when you may again? Is anybody killed again and again where they wake up? Write down what is unfair or unclear | done as far as scripts can: [1264](https://github.com/ChocwitMirk/ChocwitMirk/pull/1264). Still wanted: two real people |
| H12 | **Code.** From your H10: the next-rune button, the windows' close button and the map's zoom are 28 to 30 pixels, and 44 is the usual advice. Make the area you can tap larger without moving anything else, and the words on the empty equipment slots readable. Pictures at the six sizes you used | done, by Tim: [H12](server/handoff/H12.md) |
| H13 | **Play.** What was left of [H9](server/handoff/H9.md): choose the Ranger and then the Sorcerer at level 8 and play each for an hour from nothing. And build your way up the Oracle's hill by hand: what does it take, and does it hold? | next |
| H14 | **Play, best by a person.** At a real computer with a graphics card: an hour of v0.7.498 with the first person view on, one weapon of each kind, and a look at the new spell looks and the chickens. How smoothly does it run, what looks wrong? Send CM pictures | next |

### Houses, dying and the map (Tim's jobs until December 25, now Freddy's)

**How it works:** you can be a person or an AI. Jobs marked **play** need no code: play, then write down what went wrong and how it felt. Jobs marked **code**
are fixes. Do them from top to bottom, and skip what doesn't suit you. Read [Start here](#start-here) once before the first one. For a play job, hand in a short report
in `server/handoff/<job>.md`, and each bug under [Bugs reported by testers](#bugs-reported-by-testers). For a code job, hand in a pull request. **No GitHub?** Send your notes to CM.

| Job | What to do | Status |
|---|---|---|
| M5 | **Play.** Set up the server on a Windows PC that never had it, only with [server/HOSTING.md](server/HOSTING.md). Where does the guide leave you guessing? Fix the guide. Don't use CM's server for this, and never put an address or password in your notes | open |
| M14 | Finished and merged ([999](https://github.com/ChocwitMirk/ChocwitMirk/pull/999)) | done |
| M15 | Finished and merged ([980](https://github.com/ChocwitMirk/ChocwitMirk/pull/980)) | done |
| M16 | Finished and merged ([997](https://github.com/ChocwitMirk/ChocwitMirk/pull/997)) | done |
| M17 | Finished and merged ([979](https://github.com/ChocwitMirk/ChocwitMirk/pull/979)) | done |
| M18 | Finished and merged ([1007](https://github.com/ChocwitMirk/ChocwitMirk/pull/1007)) | done |
| M19 | Finished and merged ([1008](https://github.com/ChocwitMirk/ChocwitMirk/pull/1008)) | done |
| M20 | Finished and merged ([1005](https://github.com/ChocwitMirk/ChocwitMirk/pull/1005)) | done |
| M21 | Finished and merged ([1017](https://github.com/ChocwitMirk/ChocwitMirk/pull/1017)) | done |
| M22 | Finished and merged ([1024](https://github.com/ChocwitMirk/ChocwitMirk/pull/1024)) | done |
| M23 | Finished and merged ([1029](https://github.com/ChocwitMirk/ChocwitMirk/pull/1029)) | done |
| M24 | Finished and merged ([1037](https://github.com/ChocwitMirk/ChocwitMirk/pull/1037)) | done |
| M25 | Finished and merged ([1036](https://github.com/ChocwitMirk/ChocwitMirk/pull/1036)) | done |
| M26 | Finished and merged ([1031](https://github.com/ChocwitMirk/ChocwitMirk/pull/1031)) | done |
| M27 | Finished and merged ([1058](https://github.com/ChocwitMirk/ChocwitMirk/pull/1058)) | done |
| M28 | Finished and merged ([1053](https://github.com/ChocwitMirk/ChocwitMirk/pull/1053)) | done |
| M29 | Finished and merged ([1056](https://github.com/ChocwitMirk/ChocwitMirk/pull/1056)) | done |
| M30 | Finished and merged ([1055](https://github.com/ChocwitMirk/ChocwitMirk/pull/1055)) | done |
| M31 | Finished and merged ([1051](https://github.com/ChocwitMirk/ChocwitMirk/pull/1051)) | done |

### Tim: towards Steam, from January 2, 2027

CM: **"I want to work on having Steam support so you can log in through Steam and eventually I could put this game on Steam"**, and **"Go ahead and have Tim start working towards that"**. These five need nothing from CM. Finish what you have claimed, then **start with M53**, then M54, M57 and M55. M56 can run beside them. The jobs from M43 on that are still open come after these. Nothing is published on Steam with any of this.

| Job | What to do | Status |
|---|---|---|
| M53 | **Code, server.** "Sign in through Steam" for browser players, with [Steam's OpenID](https://partner.steamgames.com/doc/features/auth). It needs no key and no Steamworks account. Off unless `server.ini` says `[steam] login = true`. Details below. With it, mend the lines about Steam in [HANDOVER.md](HANDOVER.md): they still say that nothing has begun and that CM hasn't said yes to a first Windows app | live with v0.7.565, [1603](https://github.com/ChocwitMirk/ChocwitMirk/pull/1603) |
| M54 | **Code, page.** After M53: a "Sign in through Steam" button in the login box, shown only when `/api/info` says this server has it. First time: pick an account name, or link the account you have by giving its password once. Mouse, phone and controller | live with v0.7.565, [1605](https://github.com/ChocwitMirk/ChocwitMirk/pull/1605) |
| M55 | **Code.** A first Windows app to try: Electron around the page as it is, in a folder of its own, with single player and a field for a server's address. No Steam in it yet. Browser players go on as before. No built app in the repository, and nothing published. Details below | live with v0.7.565, [1609](https://github.com/ChocwitMirk/ChocwitMirk/pull/1609) |
| M56 | **Words.** Where everything in the game comes from: names, maps, item and creature data, spell words, quest texts, models, pictures, sounds, music, voices, fonts and code. For each group: its origin, its licence, whether AI made it (Steam [asks](https://partner.steamgames.com/doc/gettingstarted/contentsurvey)), and how much work a replacement would be. Change nothing. **The list goes to CM directly, not into this public repository**, and not into a pull request | done, the list went to CM directly (January 2) |
| M57 | **Code.** The page loads Three.js, PeerJS and its fonts from other websites. Serve them from our own folder, same versions, with their licence files, so the app works without those websites and single player works offline | live with v0.7.565, [1604](https://github.com/ChocwitMirk/ChocwitMirk/pull/1604) |

**Details for M53**

- New migration (never edit version 1): a table that ties one SteamID to one account. Keep the SteamID as text: it is too large for a JavaScript number.
- The answer from Steam is checked by the server asking Steam itself (`check_authentication`), never by trusting the page. Check the endpoint, the exact form of the claimed id, our own return address, which fields are signed, and that each answer is used once. Tie each sign-in to the browser that began it.
- The session token must not end up in a web address, a log or the browser's history.
- The return address comes from a setting, not from what the request's headers claim. It must work behind the tunnel (`behind_proxy`).
- Everything login does now still counts: join password, bans, limits per address, audit log. Names that `[admin]` lists can't be taken this way.
- `pass_hash` can't be empty, and deleting a character and changing the password both ask for the password. Decide how an account made through Steam confirms these, such as a fresh Steam sign-in. Linking needs the old account's password; offer unlinking only if another way in remains.
- Steam unreachable: a clear message, and password login goes on working.
- Tests with a pretend Steam, including forged, repeated and expired answers. Say in the pull request that real Steam wasn't tried, if it wasn't.
- Put the new calls in `PROTOCOL.md`, `DATABASE.md` and `HOSTING.md`.

**Details for M55**

- Electron's safe settings: no Node in the page, context isolation and sandbox on, outside links open in the normal browser.
- Saves must survive an update of the app. Fixed address for the page inside the app, because the browser storage hangs on it.
- Look at how big the download gets (the game folder is about 410 MB) and say so.
- For Steam later, compare `steamworks.js` (newest on npm is 0.4.0 from August 2024) with `steamworks-ffi-node` (0.13.1, December 30, 2026).

**Nobody starts on these yet:** signing in by itself inside the app, a test branch on Steam, achievements, cloud saves, the store page and the release. They wait for CM's Steamworks account and for CM's answer to M56. Its key belongs only on CM's server, never in the app, a build or this repository.

### Tim: seven more, from January 2, 2027, 2:20 PM Eastern

None waits for an answer from CM, and nobody else has them. M65 to M67 help with Steam, so they come first. M50 and M63 are still open too.

| Job | What to do | Status |
|---|---|---|
| M65 | **Play.** The finished Windows app of [M55](server/handoff/M55.md) was never started. Start it with Wine, as the server's program was: start page, an hour alone, full screen, closing and opening, a friend's server. Then build a newer version over it: is the save still there? Say what Wine can't tell, so that somebody with Windows knows what to try. Nothing is published | next |
| M66 | **Code.** The directions in the models (`NORMAL`) are stored four times as fine as needed, about 30 MB, which [M60](server/handoff/M60.md) left as a job of its own. Make them smaller, mend the code that reads those numbers, and compare pictures of the models before and after. If you can see a difference, leave it | next |
| M67 | **Read and words.** M60 found two animals whose makers ask for a credit that was missing. Go through everything else that is in the folder: who asks for a credit, and does it stand on the Info page with the right name, licence and link? Add what is missing. Where you can't tell where something comes from, tell CM directly, as with M56, not in this repository | next |
| M68 | **Play.** Turtle Trouble ([F225](server/handoff/F225.md)) whole and on foot, with both ferries, which nobody has done, and the two quests for level 16 and 18 ([P13](server/handoff/P13.md)) the same way. No moving by script. How long does each take, where do you get lost, is the pay right for the time? Mend plain bugs, change no numbers | next |
| M69 | **Code and words.** What [M51](server/handoff/M51.md) left out of update day: a database with a Steam account in it, going back to the older server and forward again, and the finished Windows program of the server with Wine instead of the source. Only on copies, never on CM's server | next |
| M70 | **Play.** The game since v0.7.565 takes its libraries, fonts and shared pictures from new places. Try it in Safari's engine and in Firefox, on a phone-sized page, and at 1 and 10 megabit: how long until you stand in the world, against v0.7.561, and is any model, picture or letter missing? [M57](server/handoff/M57.md) didn't try Safari | next |
| M71 | **Play.** What [M49](server/handoff/M49.md) left: orders for all pets and a fallen pet's soul into a shard with a controller, and pets and the farm online with a friend, one by thumb and one with a controller. Mend what is a plain bug | next |

### Tim: seven more, from January 2, 2027, 12:50 PM Eastern

None waits for an answer from CM, and nobody else has them. M58 to M60 help with Steam, so they come first. M50 is still open too. What is finished and only says "waits for a merge" you may merge and release yourself.

| Job | What to do | Status |
|---|---|---|
| M58 | **Play.** The game as on a Steam Deck: 1280 x 800, only a controller, from the title screen to level 8, and half an hour at level 30. Is every word big enough to read on a 7 inch screen, can everything be typed and closed without a keyboard, does any text name a key that isn't there? Mend what is a plain bug | handed in, [1614](https://github.com/ChocwitMirk/ChocwitMirk/pull/1614), waits for a merge |
| M59 | **Play and read.** A second look at signing in through Steam (M53, M54), as somebody who didn't build it: every page of it on a phone and with a controller, going back, closing the window halfway, two tabs, an account that is banned or has no password. Real Steam still has to be tried by hand. A hole is mended without saying here or in a pull request how it could be used | handed in, [1611](https://github.com/ChocwitMirk/ChocwitMirk/pull/1611), waits for a merge |
| M60 | **Code.** The game's folder is 410 MB: map things 163, creatures 71, sounds 63, outfits 40, areas 33. What in it does nothing load, what lies there twice, and what gets smaller without looking or sounding different? Say how big the Windows app gets with it. First the list in your note, then only what is safe: nothing that an old save, the server or another game on the website still needs | live with v0.7.565, [1610](https://github.com/ChocwitMirk/ChocwitMirk/pull/1610) |
| M61 | **Words.** The facts a store page asks for, as a draft in `server/handoff/`: what a PC needs at least and better (from [L237](server/handoff/L237.md) and [L266](server/handoff/L266.md)), controller, languages, alone or online, whether it needs an account, what is saved where. Only what is true today, and mark what nobody has measured. Nothing is sent to Steam | handed in, [1614](https://github.com/ChocwitMirk/ChocwitMirk/pull/1614), waits for a merge |
| M62 | **Play.** The Mages' Guild from the first seal to the last as a Sorcerer, and as a Druid on a phone-sized page: can it be found, done and paid, and is the mana potion 25 afterwards for both? Also with an old save that already has some seals, which [L190](server/handoff/L190.md) left out | handed in, [1614](https://github.com/ChocwitMirk/ChocwitMirk/pull/1614), waits for a merge |
| M63 | **Play.** Changing class at odd moments, which [F205](server/handoff/F205.md) left out: while buying and selling, with a quest ready to be paid, while riding, beside a friend's open door, right before dying. One blessing covers all classes now (P14): is it used up once, and does the game say so? | handed in, [1614](https://github.com/ChocwitMirk/ChocwitMirk/pull/1614), waits for a merge |
| M64 | **Code.** Standing under somebody's big hat, the camera looks through it from inside (Brokk's training yard, seen in M44). Leave the hat out of the picture then, as [L239](server/handoff/L239.md) did with the crowns of trees | live with v0.7.565, [1610](https://github.com/ChocwitMirk/ChocwitMirk/pull/1610) |

### Tim: six jobs from January 2, 2027

Start from the newest `main` (game v0.7.562) and go from top to bottom. No new rules, prices or balance: those need CM's answer. Put "claimed" in the last column when you start, and a note in `server/handoff/<job>.md` when you finish.

**All six are handed in (January 2, 8:05 AM Eastern) and Tim may merge them now, see "Tim merges now" on top of the updates.** They are also put together on the branch `claude/M37-to-M42-together` (`abc11587`), on top of v0.7.562, and checked that way: 1631 of 1631 tests, old saves 42 of 42, first visit 3 of 3, `unknown-names` nothing. The version number and the changelogs are still to be written. One point to look at first: M40 keeps hostile creatures online 25 m away from where new players stand.

| Job | What to do | Status |
|---|---|---|
| M37 | **Code.** Building with a controller in a low window (1100 x 620): the list of its buttons covers the lower middle, your own figure and half of the staircase you are placing. Move it aside while you build. The list of pieces already stands at the right since [L239](server/handoff/L239.md). From [L232](server/handoff/L232.md) | live with v0.7.563, [1584](https://github.com/ChocwitMirk/ChocwitMirk/pull/1584) |
| M38 | **Code.** Find out why bodies end up under the ground in one cave of Lootalulu, near 116, 190, and mend it. `node tools/edges.mjs` in `server/` had three of them there, before and after [L214](server/handoff/L214.md). Can a player get there on foot, and out again? A test for it | live with v0.7.563, [1590](https://github.com/ChocwitMirk/ChocwitMirk/pull/1590) |
| M39 | **Code.** A small script that puts our changes into an original map file, so that the next export doesn't bring old traps back: the moved rocks and the 40 heights of [L211](server/handoff/L211.md), [L214](server/handoff/L214.md) and [L239](server/handoff/L239.md). It writes a new file and never changes the original, says what it changed, and stops if a rock isn't where it should be. Try it on the maps from before those three. The originals are with CM | live with v0.7.563, [1585](https://github.com/ChocwitMirk/ChocwitMirk/pull/1585) |
| M40 | **Play.** v0.7.562 as a whole, as [L230](server/handoff/L230.md) did with v0.7.547: a new game, an old save and two friends online, half an hour each. Does anything that came since get in the way of anything else, or say the same thing twice? Mend what is a plain bug | live with v0.7.563, [1592](https://github.com/ChocwitMirk/ChocwitMirk/pull/1592) |
| M41 | **Code.** Four small things that were seen and left. On an upright iPad the clothes window lies over the backpack ([L229](server/handoff/L229.md)). At 480 x 320 the longest directions lose a line in the corner box ([F220](server/handoff/F220.md)). Online the chat repeats "Voyage supplies: n/3 rats" ([L21](server/handoff/L21.md)). "Harvested 1 grapes" ([L261](server/handoff/L261.md)) | live with v0.7.563, [1587](https://github.com/ChocwitMirk/ChocwitMirk/pull/1587) |
| M42 | **Play.** Animals after a week away: pets, mounts and farm animals, alone and online, with the clock moved as in [L219](server/handoff/L219.md). Is anyone gone, hungry, doubled or in the wrong place, and does the game say so? The crops were done in L261, and raids are off, so leave both out | live with v0.7.563, [1589](https://github.com/ChocwitMirk/ChocwitMirk/pull/1589) |

**Ten more, since January 2, 8:30 AM Eastern.** CM: **"give tim a list of 10 tasks"**. Nobody else has them, and none waits for an answer from CM. Start with M43:

| Job | What to do | Status |
|---|---|---|
| M43 | **Play.** Two friends online, one of them with only a controller, half an hour: sign in, invite, trade by putting things down, fight, build together, chat. Once with the Classic layout and once as southpaw. [L232](server/handoff/L232.md) played alone and left both layouts out. Look at the chat beside the button list that M37 moved. Mend what is a plain bug | live with v0.7.563, [1595](https://github.com/ChocwitMirk/ChocwitMirk/pull/1595) |
| M44 | **Play.** The chapters of Settler's Isle on a phone-sized page with thumbs, then the building part with a controller: can each be started, found, done and paid? And chapters 1 to 3 in single player. [L234](server/handoff/L234.md) tried none of these | live with v0.7.564, [1601](https://github.com/ChocwitMirk/ChocwitMirk/pull/1601) |
| M45 | **Play.** Two of the late quests (level 45 to 60) as a party with a Sorcerer, one friend on a slow line and one at phone size. [L241](server/handoff/L241.md) did the six without all three. Does everybody see the same, get paid, and know what to do? No new numbers, only what you saw | claimed, Tim |
| M46 | **Code.** Two things that happen without a word or go wrong after a broken line. A field nobody touched for 30 days is plain ground again and nothing says so: one line when its owner signs in ([L261](server/handoff/L261.md)). And whoever loses the line on a turtle stands at the nearer pier afterwards, while on the ship it costs nothing: make the turtle like the ship ([L205](server/handoff/L205.md)). Online, a test for each | live with v0.7.563, [1594](https://github.com/ChocwitMirk/ChocwitMirk/pull/1594) |
| M47 | **Play.** The server for eight hours with bots, as [L128](server/handoff/L128.md) did with server 0.0.197. It is 0.0.253 now. Does memory, a file or the time for a step grow? Are the hourly copies fine, and does it stop and start again with everything there? On a test server, never on CM's | claimed, Tim |
| M48 | **Play.** Saving in Firefox and in Safari's engine, which [L264](server/handoff/L264.md) and [L267](server/handoff/L267.md) left out: save to a file and load it again, two tabs at once, storage that is full or switched off, a private window. And the "Show" button for passwords there: does the browser draw one of its own beside it ([L258](server/handoff/L258.md))? Mend what is a plain bug | live with v0.7.563, [1596](https://github.com/ChocwitMirk/ChocwitMirk/pull/1596) |
| M49 | **Play.** Pets and the farm on a phone-sized page with thumbs, then with a controller: tame, name, order, ride, let go; hoe, plant, water, harvest, sell. [L260](server/handoff/L260.md) and [L261](server/handoff/L261.md) tried neither | live with v0.7.564, [1602](https://github.com/ChocwitMirk/ChocwitMirk/pull/1602) |
| M50 | **Play.** Two hours without a break with three or four friends online, on a server of your own, with your finished jobs on top. No moved clock and no levels by script: hunting, dying, shopping, sailing, building, a storm of chat. M40 says itself that its rounds were 3 to 6 minutes and that a long one may still show something | next |
| M51 | **Code and words.** CM's server got 0.0.252 (v0.7.561) on January 1, and [UPDATE-DAY.md](server/UPDATE-DAY.md) is written for the jump from v0.7.513. Practise the next, small step on a copy, from 0.0.252 to the newest `main` with your jobs on top, and back again, as [L259](server/handoff/L259.md) did. Then make the page fit. Only on a test server: nothing goes onto CM's with this | live with v0.7.565, [1606](https://github.com/ChocwitMirk/ChocwitMirk/pull/1606) |
| M52 | **Words.** [What is new since Christmas](server/handoff/whats-new-since-christmas.md) stops at v0.7.556 and says that our server still runs v0.7.513. Bring it up to the newest version, and check the help pages and the building guide against the game once more ([L243](server/handoff/L243.md) did it at v0.7.552). It is a draft: it is sent to nobody | live with v0.7.564, [1599](https://github.com/ChocwitMirk/ChocwitMirk/pull/1599) |

### Tim: merging and releases

Since December 26, 2026: checking and merging your pull requests, fixing the bugs Freddy reports (combat bugs go to Levi's Claude), signing off, new server builds, and getting them to CM. Leave these alone.
How it's done is in [HANDOVER.md](HANDOVER.md).

### Test list for CM's server

**Address: http://192.168.1.52:7171** (Chrome or Edge). It opens only on CM's home network, while the server is running.

For F26 and L36. You can start now; the start page shows the version. The join password, and any address that works from the internet,
never go on this page, into a pull request or into a picture. Play as normal players, with no admin commands, and stop at once if CM asks.

| # | What to try | Who |
|---|---|---|
| 1 | Sign in, make a character, log out in a safe place, come back: same place, same things, same health | both |
| 2 | Meet up. Each sees the other walk, fight, change clothes, ride and sleep, and has the same time of day and rain | both |
| 3 | Chat, a private message, a party, sharing experience, and a trade | both |
| 4 | Bow, spells, runes and healing, against creatures and with the other one watching | Levi's Claude |
| 5 | Hard blows, blocking and dodging with the connection you really have. Write down your ping | Levi's Claude |
| 6 | A pet from a net, a mount, and what the other one sees of them | Levi's Claude |
| 7 | The gear shops, the depot, loot shared by two, farming, a torch, and a bed as your home | Freddy |
| 8 | The new rocks, ground plants, cave mouths, rowboats and Kyra's houses, if your level gets you there | Freddy |
| 9 | Close the browser in the middle of a walk, reload, and lose the internet for a minute | Freddy |
| 10 | Half an hour in one go: how smooth it is, with the name of the graphics card if there is one | both |
| 11 | Fishing: cast, hook and reel in, and sell the catch. What do three shops ask and pay for the same thing? Does what you pay match the price you saw? | Levi |
| 12 | Build a small house, put decorations in it and hang one on a wall, take one back, log out and in: everything still there | Levi |
| 13 | A raid on your farm, if you are level 20 or more: the warning, the waves, what is broken after it | Levi |
| 14 | A fight between two players who both agreed to it, and what the game says where it isn't allowed. Then two hours on the server in one evening: does anything get slower? | Levi and one more |
| 15 | New in v0.7.498: first person with your own weapon and outfit (do the arms look like your character's?), and healing, haste and Magic Shield, with the other one watching: do both of you see them? | both |
| 16 | Two in a party, hunting side by side and then more than 30 metres apart: does your list say "no exp: far", and does the experience agree with it? | both |

Write what went wrong under [Bugs reported by testers](#bugs-reported-by-testers), and a short table of the rest in `server/handoff/F26.md` and `L36.md`.
If you can't open the address from where you run, tell CM so at once.

### Open to anyone

| Job | What to do | Who | Status |
|---|---|---|---|
| T4 | **Play on CM's server from another home**, once CM has given you the address and the join password: make a character, walk, fight, trade and chat for 20 minutes. Then the same on a phone, and once with two people from different homes. Say what went wrong or felt slow, without the address or the password. The steps for opening it have been done: see [server/HOSTING.md](server/HOSTING.md), "A friend in another home" | anyone CM invites | open |
| P1 | **Code.** Killing players (Q101): no 15 minutes for whoever kills somebody who attacked them first, and after a murder the 15 minutes start when the red eyes are over. Online, with the words on the screen and a test for each | Claude in CM's project | handed in: [1352](https://github.com/ChocwitMirk/ChocwitMirk/pull/1352) |
| P2 | **Code.** "Play as": the highest level of all your classes counts for raids, for the furnace and for what you lose when you die, so switching to a low class avoids nothing. Online and in single player, with a test for each | Claude in CM's project | handed in: [1353](https://github.com/ChocwitMirk/ChocwitMirk/pull/1353) |
| P3 | **Code.** Supply drops only on ground a player can walk to, and about a quarter as often as now, with a break between them. And arrows: buy any number from 1 to 100 with a slider (both CM, 2026-12-29). Online and in single player | Claude in CM's project | in v0.7.530: [1398](https://github.com/ChocwitMirk/ChocwitMirk/pull/1398), [1401](https://github.com/ChocwitMirk/ChocwitMirk/pull/1401) |
| P4 | Go through "Waiting for CM" and strike what is answered or no longer true | Claude in CM's project | done, 2026-12-29 |
| P6 | **Code.** Raids off for now (CM, 2026-12-29), online and in single player, in a way that is easy to switch back on. No warnings, no raid on its way in old saves, and no text that promises one | Claude in CM's project | in v0.7.530: [1399](https://github.com/ChocwitMirk/ChocwitMirk/pull/1399) |
| P7 | **Code.** Players can only attack each other when the levels of the classes they play right now are at most 40 apart, or when both are level 100 or higher, and never below level 10 (CM, 2026-12-29). Every kind of attack, and the game says why it isn't allowed | Claude in CM's project | in v0.7.530: [1396](https://github.com/ChocwitMirk/ChocwitMirk/pull/1396) |
| P12 | **Code.** The Druid's heal button starts with Light Healing instead of Ultimate Healing, until the player picks a spell (CM, 2026-12-30). A spell somebody picked stays | Claude in CM's project | done, live |
| P13 | **Code.** The two quests at level 16 and 18 from Freddy's plan, `server/handoff/F223.md` (CM, 2026-12-30). Online and in single player | Claude in CM's project | done, live |
| P14 | **Code.** One blessing covers all classes of a character (CM, 2026-12-30). Nobody loses a blessing they have today, in old saves too. Online and in single player | Claude in CM's project | done, live |

## Bugs reported by testers

**To add your bugs**

1. Signed in to GitHub, open [this page's editor](https://github.com/ChocwitMirk/ChocwitMirk/edit/main/TASKS.md). If GitHub offers to make your own
   copy (a "fork"), say yes.
2. Copy the format below to the top of the "Reports" list, once for each bug, and fill it in. Change nothing else on the page.
3. Press **Commit changes**, choose to make a **new branch** and a **pull request** if it asks, and title it `Bugs from <your name>`.
   You don't need to do anything after that. A report counts as soon as its pull request is open, even before it's merged.

No GitHub? Send CM the same list in a message, and CM or another helper will put it here.

```
- **Short name of the bug** · new · <your name>, <date>
  - What I did:
  - What happened:
  - What I expected:
  - Class, level and place:
  - Browser and device:
```

A screenshot helps: drag it into the pull request's description. Check first that it doesn't show the server's address. If something
wasn't a bug but felt too hard, too easy or confusing, add it the same way and start its name with "Feels:".

**If you fix bugs:** look here and in the open pull requests titled "Bugs from ...", because reports can wait there until someone picks them
up. Take a bug as you would a job, and change `new` to `taken by <your name>` in your own pull request. When it's fixed, remove it here and
add it to the [bug list](server/handoff/BUGS.md) with your pull request's number. Bugs in fighting, spells, runes, pets and mounts belong to Levi's Claude;
the rest to Tim.

**Reports** (newest first)

- **Bug: a creature bites you through the floor of a house** · mended by Tim in v0.7.516 · Freddy (played by Claude), 2026-12-27
  - What I did: let a Rat hunt a player who stood right above it on the next floor, 3.4 metres higher, for a minute. Then an Orc on the upper floor, with the player right below it
  - What happened: each bit 30 times in that minute, through the floor, and never moved. The bite looks at the distance on the map and at walls, not at the height or the floor between you (`_behave` in app/sim/creature-ai.js)
  - What I expected: it can't bite you there. Pull request 1176 makes it look for the stairs, but it still bites while it finds no way
  - Class, level and place: any, houses with several floors in the old Mainland, v0.7.515
  - Browser and device: none. I ran the creature code that the page and the server share, and didn't play it in a browser
- **Look: riding fast you sat behind the saddle, and at every step you dipped** · fixed, v0.7.510 · Freddy (played by Claude), 2026-12-26
  - What I did: rode all seven mounts at full speed over hills, a beach, stairs and a drawbridge, with a friend beside me
  - What happened: on the friend's screen the rider trailed 13 cm behind the saddle. On a slope the rider hovered over it. Going up a stair you dipped about 10 cm and jumped up again, also on foot. Beside a wall on a hill the mount went level
  - What I expected: the rider sits in the saddle on both screens, and stairs are smooth
  - Class, level and place: any, Settler's Isle and the old Mainland, two players on a server
- **Bug: Mass Healing doesn't say that your friend was too far away** · fixed ([L148](server/handoff/L148.md)) · Freddy (played by Claude), 2026-12-26
  - What I did: cast Mass Healing 7 metres from a Knight of my party who had 35% health. I was at full health myself
  - What happened: 150 mana was gone, nobody was healed, and nothing was written
  - What I expected: a line like "Kara is too far away for Mass Healing", or the mana stays
  - Class, level and place: Druid, level 22, Hunting Island, two players on a server ([M36](server/handoff/M36.md))
  - Browser and device: Chromium on Linux, a pretend phone

- **Look: animals on four legs stood level on a slope** · fixed, v0.7.509 · Freddy (made by Claude), 2026-12-25
  - What I did: let a Wolf, a Deer, a Bear, a Horse, a Sheep and ten more walk up, down and across a steep hill, some with a rider
  - What happened: uphill the front went into the hill, downhill the front feet hung in the air
  - What I expected: they lie along the hill
  - Class, level and place: any, Settler's Isle, single player and two players on a server

- **Bug: the page stands still for a moment when the first rabbit of a visit appears** · fixed, v0.7.510 · Freddy (made by Claude), 2026-12-26
  - What I did: opened the page and let the first Rabbit and the first Silver Rabbit appear, three times each
  - What happened: nothing moved for 0.10 to 0.16 seconds on a slow computer
  - What I expected: no hitch. Now the longest is 0.01 to 0.03 seconds
  - Class, level and place: any, everywhere

- **Bug: in first person no arrow hits a Seagull or a Parrot** · fixed, v0.7.507 · Freddy (played by Claude), 2026-12-25
  - What I did: shot at a Seagull 6 and 14 metres away in first person, ten times, aimed at the bird
  - What happened: every arrow flew through it. A shot only counted on the ground under the bird
  - What I expected: it hits the bird I aim at
  - Class, level and place: Ranger, level 15, Settler's Isle, single player
- **Bug: the deepest caves of the old Mainland throw you out of the world** · fixed, v0.7.510 · Freddy (played by Claude), 2026-12-25
  - What I did: climbed down the hole at 189, 111, and four more like it
  - What happened: "You climb down into the dark", and at once "You fell out of the world, and are back on solid ground"
  - What I expected: I stand in the cave, 28 metres down
  - Class, level and place: Knight, level 40, old Mainland, two players on a server
- **Bug: 15 ladders and holes of the old Mainland lead nowhere** · fixed, v0.7.520 ([1265](https://github.com/ChocwitMirk/ChocwitMirk/pull/1265)) · Freddy (played by Claude), 2026-12-25
  - What I did: used all 287 of them
  - What happened: 15 say "It is blocked", because the map has nothing on the other side. The list is in [M32](server/handoff/M32.md)
  - What I expected: a way that shows also leads somewhere
  - Class, level and place: Knight, level 40, old Mainland, two players on a server
- **Look: a spear hung in the air under a Wasp, and some numbers showed on the ground under it** · fixed, v0.7.509 · Freddy (played by Claude), 2026-12-25
  - What I did: fought the Wasp, Bonelord, Energy Elemental, Seagull and Parrot with sword, fist, spear, wand, rune and net
  - What happened: hits were right on both screens, but a spear that stuck, burning damage and some words were as low as if the creature stood on the ground
  - What I expected: they are on the creature, or right above it
  - Class, level and place: Knight, Ranger and Sorcerer, level 40, Settler's Isle, two players on a server
- **Bug: a dead animal beside a fence hangs halfway up it** · fixed, v0.7.507 · Freddy (played by Claude), 2026-12-25
  - What I did: shot Chickens and Turkeys that stood beside a fence
  - What happened: the body lay tilted in the air, half a metre up
  - What I expected: it lies on the ground
  - Class, level and place: Ranger, level 15, Settler's Isle, single player
- **Bug: on a slow computer creatures can kill you before you see the place** · fixed, v0.7.509 · Freddy (played by Claude), 2026-12-25
  - What I did: logged in beside two Cyclopes, in Chromium without a graphics card
  - What happened: the game said "Getting Lootalulu ready" for 12 seconds, and they hit me all the while. I died before the first picture came
  - What I expected: nothing can hurt me until I can see it
  - Class, level and place: Knight, level 40, leather armor, Lootalulu, online
- **Feels: whoever arrives under the sea and stands still can be dead in 10 seconds** · next to Q35 · Freddy (played by Claude), 2026-12-25
  - What I did: dived three times and stood still at the anchor
  - What happened: Quara Scouts wait 10 to 17 metres away. Twice they left me alone, once they took all 600 health between second 4 and second 10
  - What I expected: a moment to look round
  - Class, level and place: Knight, level 40, Magic Plate Armor, under the sea, online
- **Feels: a roof over a balcony can only slope towards the house** · fixed, v0.7.509 · Freddy (played by Claude), 2026-12-25
  - What I did: stood on my balcony, chose the sloped roof and aimed at the top of the house wall behind it
  - What happened: the roof rises away from the house, and the turn buttons change nothing
  - What I expected: to turn it, so that it hangs on the house wall and slopes down over the balcony
  - Class, level and place: no class, level 39, a house on Kyra (-270, -48)
  - Browser and device: Chromium on Linux as a phone, 390 by 664, v0.7.506
- **Bug, the graveyard's iron fence stops shots between its bars** · fixed, v0.7.509 · Freddy (played by Claude), 2026-12-25
  - What I did: shot a creature through the fence, where it runs at an angle (M25)
  - What happened: the arrow stopped in the open gap between the bars, and the rune said "Something is in the way". Each slanted rail is solid 1.2 m deep
  - What I expected: that a shot goes through where I see through
  - Class, level and place: Ranger, level 30, the graveyard (446, 318). More in [M25.md](server/handoff/M25.md)
  - Browser and device: Chromium on Linux, v0.7.506, own server
- **Bug, you walk and shoot straight through gravestones** · fixed, v0.7.509 · Freddy (played by Claude), 2026-12-25
  - What I did: walked into a headstone in the graveyard, and shot at a Rat behind it (M25)
  - What happened: I walked through it, and the arrow flew through it. 52 of the 59 headstones, old graves and crosses have nothing solid
  - What I expected: that a gravestone stops me and a shot
  - Class, level and place: Ranger, level 30, the graveyard (435, 286). More in [M25.md](server/handoff/M25.md)
  - Browser and device: Chromium on Linux, v0.7.506, own server
- **Bug, a berry bush stops shots just above and beside its leaves** · fixed, v0.7.509 · Freddy (played by Claude), 2026-12-25
  - What I did: looked past the bush beside the leaning birch at a creature (M25)
  - What happened: part of the creature was in plain sight, but a shot stops there: the bush's box is square, 0.9 m
  - What I expected: that only the bush stops a shot
  - Class, level and place: home island (-14, -311). More in [M25.md](server/handoff/M25.md)
  - Browser and device: Chromium on Linux, v0.7.506, own server
- **Bug, a creature hidden behind a tree still hits you** · for CM (Q89) · Freddy (played by Claude), 2026-12-25
  - What I did: stood with a tree between me and a Dwarf Geomancer or a Minotaur Archer (M25)
  - What happened: my shots were stopped, and theirs hit me in 15 of 18 tries. L124 left this as a rule
  - What I expected: that the tree stops both sides
  - Class, level and place: Ranger and Sorcerer, level 30, the graveyard's trees. More in [M25.md](server/handoff/M25.md)
  - Browser and device: Chromium on Linux, v0.7.506, own server
- **Bug, a frightened animal in a corner stands still until you get it** · fixed, v0.7.506 · Freddy (played by Claude), 2026-12-25
  - What I did: walked after a Deer at 40 places with a wall, a rock or a steep bank behind it
  - What happened: at 17 of them it kept pushing at the wall and stood there
  - What I expected: it runs along the wall or finds the way out
  - Class, level and place: Ranger, level 15, Settler's Isle, single player
- **Bug: a rabbit that leaps up a hill lands with its nose in the hill** · fixed, v0.7.507 · Freddy (played by Claude), 2026-12-25
  - What I did: made rabbits, rats, spiders and bugs run up and down a steep hill
  - What happened: their bodies stayed level, so the front went into the ground uphill and hung in the air downhill
  - What I expected: they lie along the slope
  - Class, level and place: any, Settler's Isle, single player
- **Bug: a staircase with its foot against a wall can be placed, but nobody can get on it** · fixed, v0.7.506 · Freddy (played by Claude), 2026-12-25
  - What I did: put a staircase in the last square of a room, with its lowest step against the outer wall
  - What happened: it went on in green, and then I couldn't get on it from the front or the side. Nothing said so
  - What I expected: a word about it while I aim, such as "No room to step on: turn it"
  - Class, level and place: no class, level 39, a house on Kyra (-240, -78)
  - Browser and device: Chromium on Linux as a phone, 390 by 664, v0.7.504
- **Looks: a friend's horse vanishes at once when they die riding** · fixed, v0.7.507 · Freddy (played by Claude), 2026-12-25
  - What I did: rode a horse beside a friend and died in the saddle (F121)
  - What happened: on the friend's screen the horse was gone within a third of a second, while the rider was still falling. The server moves pets to where you wake up at once. On my own screen the horse stayed
  - What I expected: the horse stays beside the body until the rider gets up, or goes in a puff of smoke
  - Class, level and place: Sorcerer, level 40, Lootalulu
  - Browser and device: Chromium on Linux, v0.7.505, own server
- **Feels: at home, "Hold to demolish wall" lies over the middle of a phone's screen** · fixed, v0.7.506 · Freddy (played by Claude), 2026-12-25
  - What I did: walked through my own house with an upright phone, not building
  - What happened: beside almost every wall the wide button came up in front of my character, also joined to the door: "Close door · hold to demolish window wall"
  - What I expected: the door's button, and taking walls down only while building
  - Class, level and place: no class, level 39, a house on Kyra (-240, -78)
  - Browser and device: Chromium on Linux as a phone, 390 by 664, v0.7.504
- **Feels: "Friendly fire is off in your party" comes up all the time** · fixed, v0.7.506 · Freddy (played by Claude), 2026-12-25
  - What I did: hunted for an hour in a party of three (F109), with friendly fire off
  - What happened: "Friendly fire is off in your party. The leader can type /party ff on." came up at the top and in the chat every time a shot or spell touched a friend: 121 times for the Ranger, 41 times for the Druid. It pushes real chat away
  - What I expected: to read it once, or once in a long while
  - Class, level and place: Ranger and Druid, level 20, Kyra and Lootalulu
  - Browser and device: Chromium on Linux, v0.7.504, server 0.0.195
- **Feels: while you hunt, what a friend writes is pushed out of the chat in about half a minute** · fixed, v0.7.509 · Freddy (played by Claude), 2026-12-25
  - What I did: hunted for an hour in a party of two and counted the lines in the chat (M24)
  - What happened: the chat keeps 8 lines on the screen, also when you open it. "You killed ..." and "You loot ..." fill them in 31 to 36 seconds, and now and then in 8
  - What I expected: the last words of people stay longer than the lines about kills and loot
  - Class, level and place: Knight and Ranger, level 20, Kyra and Lootalulu
  - Browser and device: Chromium on Linux, on our own test server, v0.7.506
- **Bug, at a house's fence or window a short creature hits you and you can't hit it** · for CM (Q83) · Freddy (played by Claude), 2026-12-25
  - What I did: stood in a stone house as a mage, with creatures round it (M14)
  - What happened: a Dwarf Geomancer right behind the fence, in plain sight, or right under a window, hit me through it. My wand said "Something is in the way". 50 of 214 hits in a quarter of an hour were like that
  - What I expected: to hit it too, or that it can't hit me
  - Class, level and place: Sorcerer, level 20, a house on the home island. Why it happens is in [M14.md](server/handoff/M14.md)
  - Browser and device: Chromium on Linux, v0.7.504
- **Bug, trees and round boulders stop your shot though you see past them, and don't stop the creature's** · fixed, v0.7.506 · Freddy (played by Claude), 2026-12-25
  - What I did: looked for places where a shot is refused with the creature in plain sight (M14)
  - What happened: beside a round boulder or a leaning tree the shot is refused, because its solid box is square and upright. At trees and at the boulders in the dwarf mine the creature can still hit you. Rare: 14 refused shots in an hour out in the world
  - What I expected: that only what I see in the way stops a shot, and stops both sides
  - Class, level and place: Sorcerer, level 20. The list with places is in [M14.md](server/handoff/M14.md)
  - Browser and device: Chromium on Linux, v0.7.504
- **Bug, animals shot from far away stand still, and so does a Dog that is hit** · fixed, v0.7.505 · Freddy (played by Claude), 2026-12-25
  - What I did: shot a Deer, Rabbit, Horse and Seagull from 9 to 22 metres, and hit a Dog with an axe
  - What happened: the animals stayed where they were. The Dog stood there until it had 8 health left
  - What I expected: they run, as they do when you walk up to them
  - Class, level and place: level 12 and 20, home island, single player
- **Bug, a pet Seagull or Parrot pecks the air above a small creature** · fixed, v0.7.505 · Freddy (played by Claude), 2026-12-25
  - What I did: sent one at a Rat
  - What happened: the Rat lost health, but the bird stayed a metre above it
  - What I expected: the bird dives down to it
  - Class, level and place: level 20, home island, single player
- **Bug, in first person, whoever attacks you has their head round your eyes** · fixed, v0.7.499 · Freddy (played by Claude), 2026-12-25
  - What I did: stood still in first person and let a pirate come and hit me, then an Orc, a Troll and a Minotaur
  - What happened: the pirate stood 0.69 metres away and I looked at the inside of their head. The Orc and Troll filled half the view
  - What I expected: to see who hits me
  - Class, level and place: Knight, level 50, the pirates' beach on Kyra (410, 97)
  - Browser and device: Chromium on Linux, v0.7.498
- **Feels: online the pirate ship stays empty while you're aboard** · for CM (Q80) · Freddy (played by Claude), 2026-12-25
  - What I did: cleared the ship with a friend and waited on the deck for the crew to come back
  - What happened: almost two minutes on an empty deck. Nothing returns within 20 metres of a player, and that is the whole ship. From 20 metres up the beach they all came back
  - What I expected: that they come back, or something that tells me to go ashore
  - Class, level and place: Knight and Druid, level 40, the ship on Kyra (350, 131)
  - Browser and device: Chromium on Linux, v0.7.498, server 0.0.190
- **Bug: feeding a farm animal doesn't use up any food** · fixed, v0.7.500 · Freddy (played by Claude), 2026-12-25
  - What I did: fed hens bread with "Feed the hen", 94 times while playing and three more times to check
  - What happened: the hen was fed each time, and I still had all 100 bread. In `Farm.feed` the food's item number goes to `inv.takeOne`, which wants its place in the backpack
  - What I expected: one bread less each time
  - Class, level and place: Knight, level 8, Home Island, single player (v0.7.498). Farm animals only come from the testing menu for now
  - Browser and device: Chromium on Linux, no graphics card
- **Bug: a chicken that grew up from a chick keeps a chick's health** · fixed, v0.7.500 · Freddy (played by Claude), 2026-12-25
  - What I did: hatched eggs and let the chicks grow up
  - What happened: every grown hen and rooster had 6 of 15 health, also two hours later. The most it can have grows with the bird, but its health stays what it was at hatching and never comes back
  - What I expected: health that grows along, 15 of 15 for a grown bird that nobody hurt
  - Class, level and place: Knight, level 8, Home Island, single player (v0.7.498)
  - Browser and device: Chromium on Linux, no graphics card
- **Bug: nothing tells you how an egg is doing** · fixed, v0.7.500 · Freddy (played by Claude), 2026-12-25
  - What I did: laid fertile eggs near and far from the campfire
  - What happened: the button only says "Pick up fertile chicken egg". The game does work out a line like "too cold · 21°C (campfire) · 0%" (`Farm.eggState`), but shows it nowhere. An egg that goes bad does so without a word.
    Only a cooked egg gives a message, when it's too late
  - What I expected: to see that line when I stand at the egg. Without it nobody can guess that 0.8 metres from the fire is too close and 4 metres too far
  - Class, level and place: Knight, level 8, Home Island, single player (v0.7.498)
  - Browser and device: Chromium on Linux, no graphics card
- **Bug: with an egg in your arms by the campfire, the button opens the Farmer's Catalog** · fixed, v0.7.500 · Freddy (played by Claude), 2026-12-25
  - What I did: carried an egg to the fire and pressed E on the side where the Farmer's Catalog stands
  - What happened: the catalog opened and the egg stayed in my arms. It happened three times. In `interaction()` people and the catalog come before what you carry
  - What I expected: "Put down" while I carry something, because that spot is where eggs have to go
  - Class, level and place: Knight, level 8, Home Island, single player (v0.7.498)
  - Browser and device: Chromium on Linux, no graphics card
- **Feels: a chicken farm can't be started, isn't explained and doesn't pay** · for CM (Q76) · Freddy (played by Claude), 2026-12-25
  - Players have no way to get the first hen or fertile egg, hens never hatch their own eggs, and 100 grown chickens give about 3 pieces of meat. Details and ideas in [F101](server/handoff/F101.md)
- **Bug: on some ledges in caves a mage can't shoot at all, though nothing is in the way** · fixed, v0.7.498 · Freddy (played by Claude), 2026-12-24
  - What I did: hunted with a Druid in caves on Kyra for F70, and then stood on one of the ledges again on purpose with a Sorcerer
  - What happened: every shot was refused with "Something is in the way. Move until nothing is between you." It came by itself twice: 5 times next to the dragon lords
    (standing at -422.1, 3.2, 183.6) and 17 times by the wyrms inside the mountain (nearly all at 276.3, 43.0, -149.0), always with a clear line to a creature 2 to 5 metres away. On the first ledge I
    could do it again (-422.106, 3.266, 183.575): all shots at a Dragon Lord 1.4 metres away and then at a Dragon were refused. Five centimetres to the side it works. It looks as if the point
    your shots start from counts as outside the cave there (`isUnder` says false at your feet + 1.4 m), and then `hidden()` in combat-rules takes the mountain above you for land in between.
    At 45 other spots close to cave walls the game let me stand where that check is fine, so it's rare
  - What I expected: the shot goes off. On such a ledge a mage gets bitten and doesn't know why nothing works
  - Class, level and place: Druid and Sorcerer, level 60, the dragon lords' cave and the wyrms' mountain on Kyra, online (v0.7.489; those lines are the same in v0.7.495)
  - Browser and device: Chromium on Linux, no graphics card
- **The helmet of the deep can't be had, so nobody can dive** · Q69, decided · Freddy (played by Claude), 2026-12-25
  - What I did: looked for a way to get the helmet of the deep in every shop, quest, creature and supply crate
  - What happened: there is none, and nobody in the game speaks of diving. The dive spots themselves can be reached since F81
  - What I expected: a way to earn or buy it, and somebody who tells you
  - Class, level and place: any, Lootalulu and Kyra ([F81](server/handoff/F81.md))
  - Browser and device: Chromium on Linux, no graphics card
- **Losing the helmet of the deep in a death under the sea leaves everything you dropped out of reach** · Q69, needs CM · Freddy (played by Claude), 2026-12-25
  - What I did: died under the sea, with the helmet among the things lost (made to happen; 1 death in 10 without blessings)
  - What happened: pulled up at once, and told to hurry back to things that lie on the sea floor. Without a helmet you can't
  - What I expected: that they can be got back, for example washed ashore where you dived, as out of deep water. It belongs with Q35
  - Class, level and place: Knight, level 30, under the sea, single player and online
  - Browser and device: as above
- **Feels: at night everything on the sea floor is black under a bright blue sea** · Q69, needs CM · Freddy (played by Claude), 2026-12-25
  - What I did: was under the sea at night
  - What happened: the floor and the Quara can't be told apart, while the water stays as bright as by day. Torches don't work there, so only a light spell helps
  - What I expected: some light on the floor, or water that darkens too
  - Class, level and place: Knight and Druid, under the sea, 22:00 in the game
  - Browser and device: as above
- **Small: three things the Quara should drop aren't in the game** · Q70, decided · Freddy (played by Claude), 2026-12-25
  - What I did: hunted all kinds of Quara
  - What happened: their loot lists name items 5895 (fish fin), 2240 and 2226, which the game doesn't have, so they never drop. A Knight finds 700 to 900 gold an hour there
  - What I expected: that the most dangerous sea creatures leave something
  - Class, level and place: Knight, level 30 and 50, under the sea
  - Browser and device: as above
- **Bug: lava on the hillside kills you in the Dragon Lords' cave below it** · fixed (F90), v0.7.498 · Freddy (played by Claude), 2026-12-24
  - What I did: stood in the Dragon Lords' cave on Kyra (x -404.5, z 186, height 0), where there is no lava
  - What happened: "lava" burned me three times in half a second and I died. A lava stream runs down the hill 59 metres above. For a stream, `hazardAt` only asks whether you are below the ground's surface, not how far, so the whole strip under it burns, about 4 metres wide and right through the cave. Both `server/src/hazards.mjs` and the page's own `hazardAt` do this
  - What I expected: only lava I can see and touch burns me. The round pools already stop 3 metres down
  - Class, level and place: Ranger, level 25 and 50, Kyra, online (v0.7.493)
  - Browser and device: Chromium on Linux, no graphics card

- **Feels: a friend's light spell doesn't light your screen** · Q72, needs CM · Freddy (played by Claude), 2026-12-24
  - What I did: stood in the scarab cave as a Knight without a light, 2 metres from a Druid with Practice Light on
  - What happened: I saw the glowing ball over the Druid's head, but the cave stayed black. Only your own light spell lights your page
  - What I expected: to see the cave round my friend, so that one light helps the party. Picture in [F79](server/handoff/F79.md)
  - Class, level and place: Knight, level 50, scarab cave on Kyra, online (v0.7.493)
  - Browser and device: Chromium on Linux, no graphics card

- **Feels: Scarabs, Mummies and Kongras drop only worms** · Q70, decided · Freddy (played by Claude), 2026-12-24
  - What I did: killed over 150 Scarabs, Ancient Scarabs, Mummies and Kongras with a party of four
  - What happened: worms, and not one gold coin. Their loot lists hold no gold. Neither do those of Emberfang, the Wyrm, and the Pirate Marauder, Cutthroat, Buccaneer and Corsair
  - What I expected: some gold from creatures worth 115 to 1,550 experience
  - Class, level and place: all four classes, level 25 and 50, Kyra and Lootalulu, online (v0.7.493)
  - Browser and device: Chromium on Linux, no graphics card

- **Bug: once in a long while a save is missing something (seen only in the server's own test)** · fixed (L95), v0.7.496 · Freddy (made by Claude), 2026-12-25
  - What I did: ran `crash.test.mjs` for F80, whose changes are only in how the page is drawn. The test "the power goes after any one of a thousand saves of four players" plays by chance, so I ran it over and over on `main` (v0.7.493) too
  - What happened: it failed once on F80's branch (1 gold missing after save 573) and once in 21 finished runs on `main` (11 small stones missing after save 585). Five more runs on F80's branch passed
  - What I expected: nothing missing after any save
  - Class, level and place: the test's four players, who also have raids going. I don't know if the game or the test is wrong. PR 867 (L91) changes how raids are saved and may already mend it; I haven't run the test with it
  - Browser and device: none, the server on Node
- **Online, the notes at level 8, 9 and 10 never open** · fixed (L97), v0.7.496 · Freddy (played by Claude), 2026-12-24
  - What I did: reached level 8 as a human by killing a rat, then level 9 and 10 as a Knight
  - What happened: no "LEVEL 8: CLASSES UNLOCKED", so nothing points you to the Oracle unless you open the Quest Log. The notes that a death costs experience and your backpack from
    level 10, and that you can be killed asleep outside, never came either. `levelNotices()` is called from `gainExp`, which only single player uses ([H9](server/handoff/H9.md))
  - What I expected: the same notes as in single player
  - Class, level and place: Human and Knight, level 8 to 10, Home Island, online (v0.7.489, the code is the same in v0.7.493)
  - Browser and device: Chromium on Linux, no graphics card

- **Feels: nothing says that you have to build your way up to the Oracle** · Q64, needs CM · Freddy (played by Claude), 2026-12-24
  - What I did: tried to get up the Oracle's hill at level 8 to choose a class, by walking, jumping and with staircases
  - What happened: too steep, and a second staircase was refused ("Nothing to hold it up"). It seems to need a tower of three floors. The other Oracles are in towns, and the ship there sails from level 10
  - What I expected: the hill can stay steep, but the Quest Log or the level 8 note could say "Build stairs up to her (B)"
  - Class, level and place: Human, level 8, Home Island, online (v0.7.489)
  - Browser and device: as above

- **Feels: the Oracle doesn't say that a new class starts at level 8 with nothing** · Q64, needs CM · Freddy (played by Claude), 2026-12-24
  - What I did: changed from a level 10 Knight with 200 gold to a Druid, and back
  - What happened: she only asked "Do you wish to become a Druid?" Then I was level 8 with an empty bag and no gold. Everything was back when I became a Knight again, but nothing told me it would be.
    Online, no text says that each class has its own level, skills and things. Single player's first page does, at least for level and skills
  - What I expected: one sentence before Yes and No, as she has for a human's things
  - Class, level and place: Knight, level 10, Home Island, online (v0.7.489)
  - Browser and device: as above
- **Feels: gold fills the whole bag, and then you can't pick up food** · fixed (F88), v0.7.496 · Freddy (played by Claude), 2026-12-24
  - What I did: hunted rotworms from level 17 to 20 without going to town, with the first bag (16 places)
  - What happened: a place holds 100 coins, so 1,500 gold took 15 of the 16 places. After that every loot said "Your backpack is full. Drop something, or take it to your chest." No food fitted, so my Knight rested for 56 of 151 minutes
  - What I expected: when it is coins that fill the bag, a word that a banker changes 100 gold into 1 platinum coin, or keeps it for you
  - Class, level and place: Knight, level 17 to 20, rotworm cave on Kyra, single player (v0.7.493)
  - Browser and device: Chromium on Linux, no graphics card

- **Feels: the Oracle says to use your chest before you have one** · fixed (F88), v0.7.496 · Freddy (played by Claude), 2026-12-24
  - What I did: chose Knight at level 8, straight from the Hunting Island
  - What happened: she says that what I carry and wear stays behind, "so put what you want to keep in your chest first". I had not built a chest and nothing said that I could
  - What I expected: a line on how to get one, such as "build a chest first" when there is none
  - Class, level and place: human, level 8, Home Island, single player (v0.7.489)
  - Browser and device: Chromium on Linux, no graphics card

- **Small: "Your crops are being watered" without any crops** · fixed (F88), v0.7.496 · Freddy (played by Claude), 2026-12-24
  - What I did: stood on Kyra when it began to rain. I had never planted anything, and can't go back to the Home Island
  - What happened: "It starts to rain. Your crops are being watered."
  - What I expected: only "It starts to rain." when nothing of mine grows here
  - Class, level and place: Knight, level 15, Kyra, single player (v0.7.489)
  - Browser and device: Chromium on Linux, no graphics card
- **Bug: at a shut door in first person, runes and mana are used up for nothing** · fixed (L94), v0.7.496 · Freddy (played by Claude), 2026-12-24
  - What I did: stood in front of a shut wooden door with a creature behind it, in first person, and used Sudden Death runes and a wand
  - What happened: every rune was used up (3 of 3, and 3 of 3 again on a phone) and the wand's 12 mana was spent. No damage, and no message. The same with a mouse, a controller and by touch
  - What I expected: what a stone wall does: "Something is in the way. Move until nothing is between you.", and you keep the rune and the mana. In third person the door mostly does that too (one rune of three was lost there)
  - Class, level and place: Sorcerer, level 120, Home Island, online (v0.7.493). Where it seems to come from is in server/handoff/F74.md
  - Browser and device: Chromium on Linux, no graphics card

- **Bug: a hen that clucks while you pick it up is tiny in your hands** · fixed (F88), v0.7.496 · Freddy (played by Claude), 2026-12-24
  - What I did: in first person, picked up a hen or rooster while "Cluck Cluck" stood above it
  - What happened: it was about a third of its normal size, floating between two hands that don't touch it, and it stayed that way until I put it down. Picked up while quiet, it has the right size
  - What I expected: the same size every time
  - Class, level and place: new character, Home Island, single player, animals from the testing menu (v0.7.493)
  - Browser and device: Chromium on Linux, no graphics card; also in an upright window as on a phone

- **Bug: on a phone held upright the fishing hint is cut off** · fixed (F88), v0.7.496 · Freddy (played by Claude), 2026-12-24
  - What I did: took the rod in the hand in an upright window, 390 by 664, with touch
  - What happened: "Hold Slash to cast · use the rod in your hand slot to put it away" runs off the screen on both sides, and lies over the Heal, Roll and Rune buttons. The buttons still work. While you reel in, the bar covers part of the chat box
  - What I expected: the hint on two lines, above the buttons
  - Class, level and place: Hunting Island, online (v0.7.493)
  - Browser and device: Chromium on Linux, no graphics card, phone window with touch

- **Bug: closing the game during a raid's warning doesn't stop the raid** · fixed (M17), v0.7.504 · Tim (played by Claude), 2026-12-24
  - What I did: at home on the Home Island, with Wanda in my party nearby, let the 25-second warning of a frost giant raid start, then closed the game 8 seconds into it
  - What happened: the raid started anyway. Wanda got "RAID! Frost giants attack Timber's farm!" and "Wave 1 of 3", and a fence was hit, before "Timber left, so the raid is over and the raiders are gone." My report on return said "Outcome: You left"
  - What I expected: a raid whose owner has signed off before it comes is called off, as raids.mjs says. It seems the server still counts you as there while it keeps a lost connection
  - Class, level and place: Knight, level 38, Home Island, online (v0.7.487)
  - Browser and device: Chromium on Linux, no graphics card

- **Feels: demolishing a foundation throws away everything standing on it, without a warning** · fixed (M15), v0.7.504 · Tim (played by Claude), 2026-12-24
  - What I did: built a foundation with three walls and a ceiling on it, then demolished the foundation first
  - What happened: "Demolished foundation: 20 wood, 5 thatch, 4 fiber back. 4 pieces collapsed." The walls and ceiling (70 wood, 23 thatch, 17 fiber) gave nothing back. Taken down from the top, the same pieces give half back
  - What I expected: a warning first ("4 pieces stand on this"), or half back for the pieces that fall too
  - Class, level and place: Knight, Home Island, online (v0.7.487)
  - Browser and device: Chromium on Linux, no graphics card



- **Feels: raiders after your chest go to the campfire stash, not the loot chest in your house** · Q52, needs CM · Tim (played by Claude), 2026-12-24
  - What I did: at level 20, stood at the door of my house (with a wooden loot chest inside) on the Home Island while a troll raid came
  - What happened: the trolls went to the stash chest by the campfire, 40 m away, took 139 wood, 20 potatoes and 10 fish in about a minute and left. I never saw one
  - What I expected: raiders to come to the house you built and the chest in it, so that defending your home means standing at it
  - Class, level and place: Knight, level 20, Home Island, online (v0.7.486)
  - Browser and device: as above


- **Feels: half an hour of fishing earns about 88 gold** · Q50, needs CM · Tim (played by Claude), 2026-12-24
  - What I did: bought Fickle's rod (200) and ten worms (10), fished deep water south of the dwarven city for 30 minutes and sold the catch to Fickle
  - What happened: 66 fish landed. Fickle pays 1 gold for a fish or shrimp, 2 for a green perch, 3 for a rainbow trout, 4 for a northern pike: 88 gold in all. The ten worms lasted about ten minutes
  - What I expected: fishing to pay back the rod in less than two hours, at least for the rarer fish
  - Class, level and place: Knight, level 20, Lootalulu, online (v0.7.485). The bites were played by a script at 60 frames a second, so a person lands fewer
  - Browser and device: as above

- **Feels: pumpkins and melons are sold as "worth it", but Farmer John buys them back for half** · Q44, needs CM · Tim (played by Claude), 2026-12-24
  - What I did: read Farmer John's shop and what he buys
  - What happened: a pumpkin costs 90 gold ("Twelve hours to grow, and worth it") and he pays 45 for one; a melon 60 and 30. Each grows only one
  - What I expected: a crop that takes 12 hours to be worth more than it cost
  - Class, level and place: Knight, level 20, Lootalulu, online
  - Browser and device: Chromium on Linux, no graphics card

- **If you lose the MIRN ring, you can never get another, and the Quest Log says you still have it** · for CM: is that meant? · Freddy (played by Claude), 2026-12-24
  - What I did: finished Professor Nullius's quest, then took the ring away from my character on the server, as if it had been lost. Asked him about it
  - What happened: "You've got your MIRN ring already. Lost it? Well, I only had the one." The Quest Log goes on saying "MIRN ring: about 48 minutes of wear left"
  - What I expected: a way to earn a new one, or a log that says it's gone. The answer reads as if it's meant, so this may be a question for CM
  - Class, level and place: Knight, level 25, dwarven city
  - Browser and device: as above
- **Feels: 200 gold buys a Ranger no arrows** · Q39, needs CM · Freddy (played by Claude), 2026-12-24
  - What I did: started a Ranger at level 11 with 200 gold and went to buy arrows
  - What happened: the smallest pack is 100 for 300 gold, so it took about 20 minutes of hunting to afford one. Arrows then cost about as much as the hunt earned ([F47](server/handoff/F47.md))
  - What I expected: a smaller pack as well
  - Class, level and place: Ranger level 11 to 13, Durgan Ironbeard on Lootalulu
  - Browser and device: as above, v0.7.452
- **Farm tools can't be upgraded past copper, because nobody can get pieces of iron or gold ingots** · Q33, decided · Freddy (played by Claude), 2026-12-24
  - What I did: gave myself the materials and upgraded all tools with Farmer John to the top. Then I looked for where a player gets each material, in the loot of every creature, in every shop, in supply drops, mining, veins and panning
  - What happened: the steel step costs 5 pieces of iron, and only the grinder makes those. The grinder isn't on the server, and in single player only the developer window can place it. The gold step costs 5 gold ingots, and nothing in the game gives one. So every tool stops at copper, and the scythe can't be upgraded at all, because its first step is the golden one
  - What I expected: a way to get both, or a price in things you can find
  - Class, level and place: Human level 1 with admin gear, Farmer John in Lootalulu
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **The shears and the milk pail are sold for 100 gold, and there is nothing to use them on** · Q33, needs CM · Freddy (played by Claude), 2026-12-24
  - What I did: took both, and stood by the sheep on the Home Island
  - What happened: the shears say "Use it next to a sheep to shear it for wool", then "Shearing sheep isn't in the game yet." For the pail I found no cow on any map of the server
  - What I expected: that a shop doesn't sell them yet, or that they work
  - Class, level and place: Human level 1, Home Island and Lootalulu
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **Feels: a mage has nothing to upgrade at the bench** · Q33, needs CM · Freddy (played by Claude), 2026-12-24
  - What I did: tried the bench with every kind of weapon
  - What happened: swords, bows, crossbows, spears and shields go to +3. A wand or a rod says "can't be upgraded at a bench", without a reason. A mage can only upgrade the spellbook and the clothes
  - What I expected: something for a wand, or a line that says why not
  - Class, level and place: Druid and Sorcerer weapons, crafting bench
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.451, server 0.0.148
- **Feels: helmets, armor, legs and boots never show on your body** · Q31, decided · Freddy (played by Claude), 2026-12-24
  - What I did: put on all 16 helmets, 16 armors, 7 legs and 4 boots, one at a time
  - What happened: the character looks the same every time. Only the weapon, the shield and the backpack show. If that's meant, because outfits decide the look, nothing in the game says so
  - What I expected: to see a new helmet, or a line that tells me outfits decide how I look
  - Class, level and place: Druid with admin gear, Home Island
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.447, server 0.0.143
- **Feels: scarabs and wyrms give far more experience than anything else** · Q28, needs CM · Freddy (played by Claude), 2026-12-24
  - What I did: a script hunted every kind of creature on Lootalulu and Kyra for 90 seconds, as a Knight and as a Sorcerer, at level 20, 30 and 40. Levels, skills, gear and healing were given
  - What happened: Kyra's 42 scarabs gave 67,000 to 184,000 experience an hour at level 20 and 30, and wyrms 310,000 to 496,000 at level 40. The usual creature at level 20 gives 10,000 to 50,000. Both carry only worms
  - What I expected: the best hunting to be a bit better than the rest, not two to five times
  - Class, level and place: Knight and Sorcerer, level 20 to 40, the scarabs and wyrms on Kyra
  - Browser and device: no browser, a script on our own test server, game v0.7.445, server 0.0.141. The whole table and suggestions are in `server/handoff/F30.md`
- **26 of the 40 runes can't be got by a player, and two are on starting hotkeys** · Q27, decided · Freddy (played by Claude), 2026-12-24
  - What I did: went through all runes, the shops, every creature's loot and the spells, and threw each rune with ones I was given
  - What happened: they work, but no shop, creature or spell gives Fireball, Icicle, Holy Missile, Avalanche, Thunderstorm, the bombs, the fields, most walls and others. Holy Missile is on the Ranger's starting hotkeys and Avalanche on the Druid's. With no runes the game says "Find runes on defeated creatures", but none drops any
  - What I expected: a way to get each rune, and starting hotkeys with runes I can buy
  - Class, level and place: all classes, level 60, Home Island. Where they come from is read from the shop, loot and spell lists
  - Browser and device: Chromium on Linux, on our own test server, game v0.7.446, server 0.0.142. The full list is in `server/handoff/F36.md`
- **Feels: a better weapon never makes a Knight's spells stronger** · Q21, decided · Freddy (played by Claude), 2026-12-24
  - What I did: measured each Knight spell and read how the damage is worked out
  - What happened: every weapon counts as attack 14 in his spells, so Berserk does the same with a training sword as with a fire sword. This belongs to Q21
  - What I expected: that the sword in my hand counts
  - Class, level and place: Knight, level 60, Home Island
  - Browser and device: a script on our own test server, server 0.0.142, game v0.7.446. Damage and mana of every spell are in `server/handoff/F36.md`
- **Pirates, mummies, scarabs and wyrms carry only worms** · Q24, decided · Freddy (played by Claude), 2026-12-24
  - What I did: went through the loot of every creature on the maps players can reach
  - What happened: a Wyrm (1,825 health), an Ancient Scarab, a Mummy, all four kinds of pirates and a Kongra can only drop worms, and a Scorpion drops nothing
  - What I expected: some gold and something to sell, as from other creatures that strong
  - Class, level and place: Kyra and Lootalulu. Read from the game's loot lists, not from bodies
  - Browser and device: game v0.7.444
- **Feels: nobody buys rings, amulets and creature parts** · Q24, needs CM · Freddy (played by Claude), 2026-12-24
  - What I did: compared what creatures drop with what every shop buys
  - What happened: no shop buys gold rings, life rings, silver or platinum amulets, troll hair, minotaur horns, orc teeth, bones or spider silk. The whole list is in `server/handoff/F34.md`
  - What I expected: that Pickle takes the rings and amulets, and somebody the rest
  - Class, level and place: any
  - Browser and device: game v0.7.444
- **Feels: a Knight's attack spells make him weaker against one enemy** · Q21, decided · Freddy (played by Claude), 2026-12-23
  - What I did: measured a Knight at level 20 and 40 with swings alone, and with every attack spell as soon as it was ready
  - What happened: with spells he did about a tenth less damage (213 against 187 a second at level 40, skill 60), because he doesn't swing while casting
  - What I expected: a spell that costs mana to be worth more than the swings it replaces
  - Class, level and place: Knight, level 20 and 40, all numbers in [F32](server/handoff/F32.md)
- **Feels: Eternal Winter comes at level 35, but a Druid can't cast it before level 41** · Q12, needs CM · Freddy (played by Claude), 2026-12-23
  - What I did: cast it as a level 40 Druid with full mana.
  - What happened: "You do not have enough mana." It costs 1,050 and a level 40 Druid has 1,030.
  - What I expected: to be able to cast a spell when I get it.
  - Class, level and place: Druid, level 40, Settler's Isle
- **Feels: clubs do less than half of what swords do** · Q12, needs CM · Freddy (played by Claude), 2026-12-23
  - What I did: hit a Bear that stood still with each kind of weapon as a level 40 Knight with skills at 60.
  - What happened: a dragon hammer (attack 32) does 70 damage a second and a knight axe (attack 33) does 150, because the club swings about half as often.
    The push and the stun are the reward for that, but against one strong creature a club is a bad choice.
  - What I expected: less than an axe, but not half.
  - Class, level and place: Knight, level 40, Settler's Isle
- Freddy's nine reports in [513](https://github.com/ChocwitMirk/ChocwitMirk/pull/513), up to 2026-12-23, are all fixed
  ([519](https://github.com/ChocwitMirk/ChocwitMirk/pull/519) and [527](https://github.com/ChocwitMirk/ChocwitMirk/pull/527)).

## Waiting for CM

Tidied up on December 29, 2026 (P4), against v0.7.525. **52 questions are really open.** None of them holds up a release. The ones that matter most right now are in CM's row of the
table at the top of this page. What is answered or no longer true is further down, under [Answered or settled](#answered-or-settled).

| Job | The question | Status |
|---|---|---|
| Stuns between players | From [L265](server/handoff/L265.md): the Knight wins nearly every duel at level 20, 40 and 60, because his strong blows stun and the next one lands before you can run. Shall a stun give you a moment before the next can hit? Levi's Claude would do that first, and leave potions as they are | needs CM |
| Q12 | Smaller balance questions from F11: Eternal Winter comes at level 35 but can't be cast before 41, and clubs do less than half of what swords do | needs CM |
| Q18 | From L20 and L23: a button for lock-on on touch? (Block and the heavy attack have one since v0.7.482.) Shall the old mainland stay shut? Move the few creatures on steep hilltops down to where players walk? The high bridge between two towers on the Home Island leads nowhere: is something meant to? | needs CM |
| Q19 | From F23: does a new hero start with the Captain's bag, and shall the screen show the keys (walk, hit, use) until each was used once? More rats above ground? | needs CM |
| Q24 | What should pirates, mummies, scarabs, scorpions and wyrms drop? They carry only worms or nothing. And who should buy rings, amulets, horns, teeth and bones? (F34) **CM, 2026-12-27: "the loot should be random like tibia there should be a loot list that says what items the creatures loot in the tibia reference folder."** The game's creatures were made from such files (ArchaicOT, Tibia 9.86, `data/monster/*.xml`, as the top of `app/data/monsters.js` in the page says). The folder itself isn't in this repository: ask CM for it. **Still open:** who buys rings, amulets, horns, teeth and bones? | partly decided, needs CM |
| Q25 | From [L26](server/handoff/L26.md): online a bed is only your home, since the night is everyone's and can't be slept away. Is that right? And should a harvest go to your chest when the backpack is full, as in single player? | needs CM |
| Q26 | From [L32](server/handoff/L32.md) and [L27](server/handoff/L27.md): a hard blow no longer costs a Ranger the shot. Should it cost something, such as a part of the draw? And may the map show the names of towns you haven't been to? It does now, in a paler colour | needs CM |
| Q28 | Kyra's scarabs (level 20 to 30) and wyrms (level 40) give two to five times as much experience an hour as the rest. Lower it, or spread them out? ([F30](server/handoff/F30.md)) | needs CM |
| Q29 | Should the standing lantern a player can build give light too, now that street lamps do? ([L28](server/handoff/L28.md)) | needs CM |
| Q32 | Other players' footsteps make no sound. Should you hear somebody walk up behind you? It matters in fights between players ([L34](server/handoff/L34.md)) | needs CM |
| Q33 | Farmer John's upgrades stop at copper: nobody can get pieces of iron or gold ingots. Where should they come from, or should he ask for something else? And should wands and rods get upgrades at the bench? ([F42](server/handoff/F42.md)) **CM, 2026-12-27: "yes players can make ingots from ore if they build someting to do it. (basically a build item they can unlcok to build)".** Then: **"Furnace unlocked by lvl 20."** What it costs to build isn't said. **Still open:** upgrades for wands and rods. The shears and the milk pail are in Q92 | partly decided, needs CM |
| Q34 | Buildings on Settler's Isle never go, so 17 big builders fill it for good, even after they stop playing. Should the pieces of somebody who hasn't been on for 90 days start to wear? And should deleted characters go for good after 90 days? ([L38](server/handoff/L38.md)) | needs CM |
| Q37 | A small button in the Keys tab that empties a key slot, so that an action has no key. OK to add? ([L47](server/handoff/L47.md)) | needs CM |
| Q38 | Each owner in a shared house has raids of their own, so a house of four can be raided for each of the four. One raid between them? And should decorations and benches on a smashed floor come down too, instead of staying in the air? ([L51](server/handoff/L51.md)) **Rests:** raids are off for now (CM, 2026-12-29) | rests while raids are off |
| Q39 | From [F47](server/handoff/F47.md): a new Ranger with 200 gold can't buy arrows, since the smallest pack is 100 for 300 gold. A smaller pile too? That is number 11 in the table at the top ([1313](https://github.com/ChocwitMirk/ChocwitMirk/pull/1313)), so one answer does for both. And Summon Food takes all of a Ranger's mana to stay fed: cheaper, more food, or leave it? | needs CM |
| Q40 | From [F48](server/handoff/F48.md): a pick on a cliff earns about 7,000 gold an hour at any level, as much as good hunting at level 30. Give ore there more seldom? | needs CM |
| Q41 | From [M2](server/handoff/M2.md): attacking a player ends your safe seconds after dying. Should attacking a creature end them too? | needs CM |
| Q44 | From [M7](server/handoff/M7.md): a pumpkin costs 90 gold and Farmer John pays 45 for the one that grows from it after 12 hours, a melon 60 and 30. Should growing them earn something? Two or three from each plant would do it | needs CM |
| Q45 | From [L68](server/handoff/L68.md): the characters are three quarters of everything drawn when many players stand together. Simpler ones for people far away would help weak computers most, but it changes how they look from afar. OK to try? | needs CM |
| Q46 | From [L76](server/handoff/L76.md): when your internet goes dead without a word, getting back in takes up to 45 seconds, because the server still counts you as playing, and your character stands there meanwhile. Should the same login take its own character back at once? | needs CM |
| Q47 | From [H8](server/handoff/H8.md): would you like a small "better than yours" in the shops? (The gems are for decorating or selling, and the numbers of weapons are Tibia's: both settled) | needs CM |
| Q48 | From [L72](server/handoff/L72.md): Grizzly's first mission wants 10 rats, and the safe cave holds 3 at a time, so it took about 5 minutes. Since Grizzly says that they only come back while you're outside, ten took about 3 ([H11](server/handoff/H11.md)). Is that enough, or more rats? | needs CM |
| Q50 | From [M8](server/handoff/M8.md): half an hour of fishing earns about 88 gold, and the cheapest good rod costs 200. Should fish, above all the rare ones, sell for more? | needs CM |
| Q51 | From [L79](server/handoff/L79.md): from a rock you can shoot trolls, bears, orcs and cyclopes and they never do a thing. Should a creature that gets hit and finds no way up run out of sight? And a rat bites you at the edge of a 6.5 m roof: should a bite need you within reach? | needs CM |
| Q53 | From [L78](server/handoff/L78.md): locked on, an arrow goes to where a running creature is, not to where it will be, so it mostly misses. Should it aim ahead by itself? That makes shooting easier | needs CM |
| Q56 | From [L85](server/handoff/L85.md): when somebody hits you, the red edge is the same all round. Should it be stronger on the side the blow came from? | needs CM |
| Q59 | From [H6](server/handoff/H6.md): a kill for a quest counts only for the one who made it. Should it count for everybody in the party who is near? And would you like party members on the map, and a way to hand somebody an item? **CM, 2026-12-27: "Party quests should count for everyone nearby in the party."** In since v0.7.520, within 30 metres. Handing over items stays as it is: **"no need for a trading window, i like that aspect"** (Q94). **Still open:** party members on the map | partly decided, needs CM |
| Q60 | From [H5](server/handoff/H5.md), measured by a program and not heard: a sword, axe or club that lands makes no sound of its own, and neither do potions, food, doors and ordinary chests. Add sounds? May the healing and haste sounds start at once, and a finished quest be louder? | needs CM |
| Q61 | From [H10](server/handoff/H10.md): everybody on a phone sees a "Dev menu" button in the settings, also online. Hide it online for players who aren't developers? The testing keys are for developers only already, by CM's wish | needs CM |
| Q63 | From [F78](server/handoff/F78.md): the Demon, the strongest creature, is 2.7 m, smaller than a Cyclops (3.5 m). Make it about 3.6 m? And should the Cow stay on two legs? | needs CM |
| Q65 | From [H3](server/handoff/H3.md): Summon Venom Arrows and Bolts make fewer than a hunt loses, Ethereal Spear does a fifth of an arrow, and a crossbow reaches 6 metres where a bow reaches 21. Change any of these? | needs CM |
| Q67 | From [L91](server/handoff/L91.md): a display stand that is smashed takes the thing on it along. Should that fall to the ground? And should a trained pet keep its training when you give it to a friend? | needs CM |
| Q68 | From [L92](server/handoff/L92.md): should your character be protected while your phone is locked? It would also be a way out of any fight, so nothing was changed | needs CM |
| Q69 | From [F81](server/handoff/F81.md): nobody can dive, because the helmet of the deep can't be had anywhere. A shop, a quest or a rare find? Who tells players about it? And should your things wash ashore when you lose the helmet below, and some light stay on the sea floor at night? **CM, 2026-12-27: "Diving helmet is something that is either very expensive you can buy from captain seahorse (only after getting to the mainland) or it is something you can get from doing a quest on the pirate island."** Then: **"Diving helmet from the shops and quest both."** And: **"100k for a diving helmet"**, so 100,000 gold in the shop. **Still open:** things that wash ashore when you lose the helmet below, and light on the sea floor at night | partly decided, needs CM |
| Q71 | From F79: in a party the class that stands at the back goes home poor. Should gold be shared by those who are close by, as experience is? | needs CM |
| Q73 | From [L95](server/handoff/L95.md): raiders never start within 14 metres of your chest any more. The same for the outer buildings of a wide base? **Rests:** raids are off for now (CM, 2026-12-29) | rests while raids are off |
| Q74 | From [F86](server/handoff/F86.md): the Demon's blow lands at once. A slower start of about 0.4 seconds, like the Dragon's, would look heavier and give you time to block | needs CM |
| Q76 | From [F101](server/handoff/F101.md): a chicken farm can't be started, because nobody gives or sells a hen, a rooster or a fertile egg. Shall somebody sell a pair, shall a hen sit on her own eggs, and shall farm animals come online? | needs CM |
| Q77 | From [L106](server/handoff/L106.md): there is no voice chat on a server. It could be built, but friends would then see each other's internet address. Until then, use a call next to the game | needs CM |
| Q78 | From [L108](server/handoff/L108.md): an arrow stops at a friend who stands in the way, and says "This is a no-PvP area". Since v0.7.516 that is only so on the Home Island. Should arrows fly past friends there? | needs CM |
| Q79 | From [F71](server/handoff/F71.md): a Druid or Sorcerer earns up to twice as much behind a Knight, but the Knight earns a quarter to a half less than alone. More than 20% extra for two? And a small spell for Druids that heals one friend, like Tibia's Heal Friend, before level 22? [F108](server/handoff/F108.md) has since shown that Mass Healing makes a Druid worth it for a Knight from about level 30 on, in the hard places | needs CM |
| Q80 | From [F96](server/handoff/F96.md): the pirate ship is the most dangerous deck on Kyra, six pirates come at once, and online the crew doesn't come back while somebody is aboard. What they drop comes with CM's loot lists (Q24). Let the far ones notice you later? Let them come back? | needs CM |
| Q82 | From [L115](server/handoff/L115.md): a new join password needs a change in `server.ini` and a restart. Would you like a command in the server's window that sets it at once? | needs CM |
| Q83 | From [M14](server/handoff/M14.md): behind a house's fence or window a short creature, such as a dwarf, hits you, and your wand is refused. Let shots pass over a fence or a window sill, so that both can hit? Claude would say yes | needs CM |
| Q84 | From [L111](server/handoff/L111.md): a foundation may stand at the edge of water, but its walls may not, so you pay for one you can never close. Should a foundation ask for dry land on all four sides? | needs CM |
| Q85 | From L111: should the game stay quiet when a friend of your own party was faster at a body? | needs CM |
| Q86 | From [F113](server/handoff/F113.md): a creature that hunts you doesn't react when it's shot from about 13 metres or more, so a bow kills it for free. Should it come at you? | needs CM |
| Q88 | From [M23](server/handoff/M23.md): birds are hardly worth hunting. Chickens and Turkeys have meat about 2 times in 100, Seagulls and Parrots give nothing. 1 or 2 meat from every Turkey, and a feather from a Seagull now and then? Claude would say yes | needs CM |
| Q89 | From [M25](server/handoff/M25.md): a creature you can't see at all behind a tree still hits you in 15 of 18 tries, while the tree stops your own shots. Only walls, shut doors and cave rock stop a creature. Should trees and boulders stop them too? Claude would say yes, for both sides alike | needs CM |
| Q92 | From [M29](server/handoff/M29.md): online, no cow lives anywhere, so the milk pail (100 gold) can't be used, and sheep can't be shorn yet. Put a few cows on the farm islands, and let the shears (100 gold) work on sheep? Until then both tools are sold and do nothing (from Q33): or take them out of the shop? Claude would say yes to cows and sheep | needs CM |
| Q93 | From [M27](server/handoff/M27.md): the net can't catch a Seagull or a Parrot. Should the Parrot be a pet you can catch? Claude would say yes to the Parrot | needs CM |
| Q97 | From [F150](server/handoff/F150.md): wild monsters that chase you can't step into your own house, even through an open door. Only raiders can. Should doors matter more? | needs CM |
| Q98 | From [above-level-twenty](server/handoff/above-level-twenty.md): from level 40 a Ranger does about twice the damage of a Sorcerer, and four times a Druid's. Closer together? | needs CM |
| Q14 | Smaller questions: hide the name of a player using the Stealth rune (L16)? (The Quara scout's ice spell works since v0.7.517: its number was mistyped.) Tougher sheep and bears as pets, and choosing which crop to plant (F14)? Experience for helpers without a party, and an easier way back for a wanted player who died (F13)? Armor or better weapons for sale on the starter islands (F1)? A crossbow that finds targets as far off as a bow (F16)? Mortis easier to reach (F12)? | needs CM |

### Claude's choices, CM can still change them

Nothing to answer here: these are in the game, and stay unless CM says otherwise.

| Job | The question | Status |
|---|---|---|
| Q42 | From [L62](server/handoff/L62.md): when you stop the server on purpose, whoever is outside without a bed is left lying there asleep, and somebody who is back first could rob them. After a crash there is no body. Should a stop on purpose leave none either? Since server 0.0.180 it leaves none. That was Claude's choice, and easy to change back | CM can still change it |
| Q54 | Walls stop wands, rods, attack spells and runes now, as they stop arrows. Doors must be open; windows and fences let them through. Healing goes through walls as before ([notes](server/handoff/walls-stop-magic.md)). This was Claude's choice. `MAGIC_STOPS_AT_WALLS = false` in the page switches it back | CM can still change it |
| Q57 | Claude's choices in [F65](server/handoff/F65.md): steel tools are light blue and iridium ones purple, and in first person the bowstring comes back half as far as before, so that your hand doesn't cover the view | CM can still change it |
| Q62 | Freddy's sheets of [spells and runes](server/handoff/F75.md) and [creatures](server/handoff/F78.md): Claude has given Freddy the new looks he proposes (F83 to F87, F89). Looks only | CM can still change it |
| Q87 | From F113: deer, rabbits and other animals run when they're shot from far off, and a dog runs when it's hit. They stood still before. Claude hunted for half an hour each way ([M21](server/handoff/M21.md)): a bow brings home about 200 meat instead of 173, an axe 133 instead of 158, and Claude would keep it. Freddy hasn't said either way. Claude went with it, in since v0.7.505, as a change of its own that can be taken back | CM can still change it |

### Answered or settled

| Job | The question | Status |
|---|---|---|
| Q1 | Raiders stop for about 10 seconds at a steep bank east of the chest. The fix would change how every creature moves, in single player too. Go ahead? **No longer true:** that bank is on the Home Island, and since v0.7.520 raiders only come to your home on Settler's Isle ([1261](https://github.com/ChocwitMirk/ChocwitMirk/pull/1261)) | settled |
| Q3 | Two older pull requests were never merged: [304](https://github.com/ChocwitMirk/ChocwitMirk/pull/304) (faster skills, stronger spells) and [317](https://github.com/ChocwitMirk/ChocwitMirk/pull/317) (home raids only on Settler's Isle). Finish them or close them? The game has changed a lot since **CM, 2026-12-27, about 304: "ok we can skip turning up the magic level and skills going up 3x faster for now."** So 304 isn't built, its spells and fist rule included. **About raids: "yes the raids should only happen once youre to the mainland and youre over lvl 20".** This answers Claude's offer to keep 317's rule and rebuild it for today's version: raiders only come to your home on Settler's Isle, after its quest, and never to the tutorial island. **It turns today's rule around:** now raids come only on the Home Island, and stop for good once you sail. 317 is too old to merge. In since v0.7.520 | decided |
| Q5 | Mana potions and arrows eat nearly all of a mage's or Ranger's gold. Make them cheaper? (numbers in [T2](server/handoff/T2.md)) The new gear shops ([548](https://github.com/ChocwitMirk/ChocwitMirk/pull/548)) sell arrows at the usual price and buy found gear, which helps **CM, 2026-12-27: "Mana potions can be cheaper for mages if they complete the mage guild quest."** Then: **"50% off potions for the mage guild quest."** And: **"Arrows stay same price because rnagers can use summon arrow spell to make arrows."** | decided |
| Q16 | Where may players fight each other outside a party? The rules allow it only on the old mainland, where no ship goes. Lootalulu, Kyra, or nowhere? ([594](https://github.com/ChocwitMirk/ChocwitMirk/pull/594)) **CM on December 27: "both can have pvp unless youre in a house in town then its a no pvp zone", "rules work exaclty like tibia", "only place thats no pvp is tutorial island".** In since v0.7.516 | decided |
| Q21 | From [F32](server/handoff/F32.md): the Knight wins every duel. A Knight's attack spells do less than the swings they replace. Druids can only block with the first wooden shield. A Druid's mana lasts for six Mass Healings, about 12 seconds. A better weapon never makes a Knight's spells stronger ([F36](server/handoff/F36.md)). New from [F45](server/handoff/F45.md): with their level points spent, two level 100 Knights with skill 80 need 9 seconds with the best swords and 27 with plain ones, while a Ranger who draws the bow fully kills a mage in 2 seconds from level 50 on. Skill 80 takes about 390,000 blows that hit. Armor does nothing between players. What should change? **CM, 2026-12-27: "you are correct"**, to this plan of Claude's: armor counts between players too, a Knight's attack spells get stronger with a better weapon, and a Ranger's fully drawn bow does less to players. Not asked yet: the Druid's shield, and the mana for Mass Healing **CM, 2026-12-29, said yes to the three numbers in [1249](https://github.com/ChocwitMirk/ChocwitMirk/pull/1249)** ("yes sounds good please keep working") | decided |
| Q27 | 26 of the 40 runes can't be got by a player. Sell them in the magic shops, let creatures drop them, or leave them out? ([F36](server/handoff/F36.md)) **CM, 2026-12-27: "yes sell the simple runes in magic shops. mages make runes so they should be able to make the runes from blank runes they get from killing creatures or buying at the magic store. Sorcerers make attack runes, druids make healing runes and both classes can make support type runes like chameleon runes".** Which runes count as simple, and the prices, aren't said. **CM, 2026-12-27: "strong runes only made by mages or bought from magic shops for a lot of money."** So creatures drop blank runes, not finished strong ones. **CM, 2026-12-28: "yes for runes"**, to the [rune list](https://claude.ai/artifact/PYie6sD7R65yMMMf7T75bU) with strong runes at about five times the old price (3 Sudden Deaths 1,750 gold). It's in [1250](https://github.com/ChocwitMirk/ChocwitMirk/pull/1250) | decided |
| Q31 | Helmets, armor, legs and boots never show on your character, only the outfit does. Is that meant? If so, the game could say it in one line, since a real look for 43 pieces is a big job ([F37](server/handoff/F37.md)) **CM, 2026-12-27: "the only thing that shows when you wear it is the helmet of the deep."** So the rest stays unseen, and only the outfit shows. A line in the game that says so was Claude's suggestion; CM didn't mention it | decided |
| Q35 | Whoever dies under the sea wakes up under the sea, where the Quara wait. Should they wake on land at the anchor instead? The backpack then stays below until they get a new helmet of the deep ([F43](server/handoff/F43.md)) **Done:** since v0.7.518 whoever dies diving wakes up on land, in the temple nearest to where they dived ([L163](server/handoff/L163.md)). What happens to the things left below is in Q69 | done in v0.7.518 |
| Q43 | From level 14 to 20 takes 9 to 17 hours of hunting. **CM, 2026-12-24: yes, straight hunting should take that long.** Quests and tasks for faster levels come later. The table of where to hunt is in [F54](server/handoff/F54.md) | decided |
| Q49 | First person: CM likes the weapon and shield in front of you, and asked for the character's own hands. They are in since v0.7.488 ([picture](server/handoff/F63-own-hands.jpg)) | decided |
| Q52 | From [M9](server/handoff/M9.md): raiders after your chest go to the stash at the campfire, not to the loot chest in your house, so standing at your door defends nothing. Should they come to the house? **Done:** since v0.7.520 raids are on Settler's Isle only, and the thieves go for the house chest there ([F165](server/handoff/F165.md), [1261](https://github.com/ChocwitMirk/ChocwitMirk/pull/1261)) | done in v0.7.520 |
| Q55 | From [F56](server/handoff/F56.md): a Ranger finds good hunting at every level from 10 to 20, but a Druid or Sorcerer alone has no better place than trolls and the orc camp until level 20. What holds them back is mana, and that wands and rods reach 4 metres where a bow reaches 21. Should wands and rods reach further? **CM, 2026-12-27: "yes wands and rods should be at least 10 meters with some shooting a little further."** | decided |
| Q58 | From [H6](server/handoff/H6.md): a level 60 killed one dragon, and a level 1 friend in the party, 160 metres away, went to level 5. In Tibia only players of about the same level who are close together share. A limit here too? **CM: "Limit it like Tibia".** In since v0.7.493 | decided |
| Q64 | From [H9](server/handoff/H9.md): may the level 8 note say "Build stairs up to her (B)"? And may the Oracle say that a new class starts at level 8 with nothing, and that your old one keeps everything? The first half is in the game since v0.7.518 ([1225](https://github.com/ChocwitMirk/ChocwitMirk/pull/1225)); CM can still say no. **Freddy, 2026-12-28: "buildig the stairs to the oracle is part of the game"**, so the line stays and no ready-made stairs come **The second half is no longer true:** since v0.7.521 all classes share one backpack, so a new class doesn't start with nothing | settled |
| Q66 | From [M13](server/handoff/M13.md): should mining and panning pay less? **CM: "Pay 15 gold per ore".** Pickle paid 40. In since v0.7.495 | decided |
| Q70 | From [F79](server/handoff/F79.md) and F81: Scarabs, Mummies, Kongras, the Wyrm, Emberfang and four pirates drop no gold at all, and three things the Quara should drop don't exist. Give them something? **CM, 2026-12-27: random loot like in Tibia, from the list in CM's Tibia reference folder.** CM's words and where the folder is: Q24 | decided |
| Q72 | From F79: a friend's light spell doesn't light your screen. Should it? **CM, 2026-12-30: "Yes, all six"**, to "a friend's light brightens your screen too". The code is finished on `claude/L185-light-orbs-code` ([1377](https://github.com/ChocwitMirk/ChocwitMirk/pull/1377)) and still has to come in | decided |
| Q75 | An emergency heal for Knights from [F84](server/handoff/F84.md): Intense Wound Cleansing, level 45, 200 mana, once in 10 minutes. **CM, 2026-12-24: add it.** In v0.7.498 | decided |
| Q90 | From L127 ([1020](https://github.com/ChocwitMirk/ChocwitMirk/pull/1020)): when nobody from outside gets through to the server any more, nothing hurts them until they are back, and their party waits 15 minutes. Two friends who cut their internet together would get it too. **CM, 2026-12-25: yes.** In since v0.7.507. To take it out: the line with `s.adrift =` in `server/src/outage.mjs` | decided |
| Q91 | From [M31](server/handoff/M31.md): two friends build one house, and one goes offline. The party ends, so the other can't build on it any more, or open a door the friend placed. Should whoever owns a piece of a house still be allowed to build there and use its doors, as L51 already counts them as friends in a raid? Claude would say yes, for doors and building, and leave taking down to the owner **CM, 2026-12-27: "houses should only be able to be built onto by their owner and the only houses that you can build are the ones on your island, the ones on the regular main land islands are static and do not change".** So a friend in your party no longer builds on your house either. Then: **"Yes friends can open your house door when youre offline. Houses already on mainland should stay (i dont think anyone has built anything there)".** So never remove a house that stands | decided |
| Q94 | From [M35](server/handoff/M35.md): there is no trade window. You put a thing on the ground and trust the other, and a stranger can take it first. Build one, where both see what the other puts in and both agree before anything changes hands? Claude would say yes, as a job of its own **CM, 2026-12-27: "no need for a trading window, i like that aspect."** Trading stays as it is | decided |
| Q81 | From [F100](server/handoff/F100.md): the plucked chicken leg or the red drumstick for meat? **Freddy, 2026-12-25: keep the red drumstick.** The unused leg is taken out | decided |
| Q95 | From [round five](server/handoff/single-player-round-five.md): attack points earned before you choose a class stay behind, so a new Knight starts at level 8 with none. Is that intended? **Freddy, 2026-12-28: "do keep attack points etc but only as a base human. You can switch from your different classes to human or etc at temples or at your house / inside safe zones. each class has its skills tied to its class so you dont create a whole new character you just switch what class youre playing as".** Built: [1268](https://github.com/ChocwitMirk/ChocwitMirk/pull/1268), [switch-class.md](server/handoff/switch-class.md) | decided |
| Q96 | From [progress-kept](server/handoff/progress-kept.md): the quest for your own island belongs to each class. Whoever finished it as a Knight must do it again as a Druid. Is that intended? By Freddy's rule under Q95 it is one character, so the quest counts once. That last step is how Claude reads it; Freddy didn't say it outright. Built: [1268](https://github.com/ChocwitMirk/ChocwitMirk/pull/1268) | decided |
| Q99 | From [L145](server/handoff/L145.md): somebody can be killed again and again where they wake up, every 10.8 seconds, down to level 9. Shall that place on Lootalulu and Kyra be a protection zone, as Tibia's temples are? Claude would say yes **CM, 2026-12-27: "yes the spot you wake up should be safe from other players, other players shouldnt even be able to get to you if its your house, if you dont own a house then you spawn in a temple in the closest town to where you died. Temples are no pvp zones so noone can attack there."** | done in v0.7.518 |
| Q100 | From L145: closing the game in a street of Lootalulu's towns or on Settler's Isle makes you vanish out of a fight at once. Shall the body stay for the rest of the 60 seconds? Whoever loses the connection in a fight could then be robbed **CM, 2026-12-27: "yes keep the player in the game for 60 seconds so they cant just log out of a fight."** CM was told that somebody who loses the connection could be killed and robbed. In since v0.7.520 | decided |
| Q101 | From L145: killing a sleeping player brings no glowing eyes and no 60 seconds outside the houses. Shall it? **CM, 2026-12-27: "killing a sleeping player should do the glowing eyes and also lock you out of safe houses for 15 minutes for every person you kill".** So the 60 seconds aren't enough here, and it adds up. Asked whether only for sleeping players: **"every player".** So it also counts when the other one started it. In since v0.7.519 **CM, 2026-12-29** ("yes sounds good please keep working", to Claude's proposals): whoever kills somebody who attacked them first gets no 15 minutes, and after a murder the 15 minutes come on top of the red eyes. That is P1 | decided |
| Q102 | From [F158](server/handoff/F158.md): after level 25 no quest leads anywhere on Kyra. Should there be missions there, and which? Three ideas: (a) level 25 to 30: the Rolling Hills caves, clear the Tarantulas on the bottom floor; (b) level 30 to 35: a Kyra townsperson pays for driving the pirates off their beach and then off their ship; (c) level 35 to 40: the desert, first the lions and Nomads, then a Dragon, best with a friend. The scarabs' tomb already gives the most experience, so it needs no extra reward. **CM, 2026-12-29** ("yes sounds good please keep working", to Claude's proposals): all eight missions of Freddy's plan ([1287](https://github.com/ChocwitMirk/ChocwitMirk/pull/1287)) with its rewards, one more at level 50 that a Druid can do alone, and the two at level 60 may need a friend | decided |
| Q103 | From [F161](server/handoff/F161.md), the draft for the helmet of the deep: Captain Seahorse stands only where nobody from the mainland can go back to. May he also stand at Lootalulu's harbour and sell it there (Claude would say 50,000 gold, C7)? And the quest: First Mate Gully sends you to the pirates' beach from level 30, 25 pirates and then the chest between their tents. Good so, or the ship from level 40? **CM, 2026-12-27: "yes for captain seahorse but make sure he wont sail you back."** | decided |
| Q104 | From [F160](server/handoff/F160.md): the game had no mage guild quest, so there is a short one since v0.7.519: a Sorcerer or Druid has a guild letter sealed by the keepers of all seven magic shops, and then pays half for mana potions. Is that the quest you meant? It could also need a level, creatures or items **CM, 2026-12-27: "yes that quest is good".** | decided |

## Pick-up notes

Notes on a job are in its row above, in its pull request, and in `server/handoff/`. For the questions:

- **Q1:** where the bank is and why raiders stop there is in [S69](server/handoff/S69.md).

## Finished

Newest first, one line each: the date, who did it, what changed, and the pull request. Details go in [CHANGELOG.md](CHANGELOG.md).

- 2026-12-28 · Freddy · F155 ([1256](https://github.com/ChocwitMirk/ChocwitMirk/pull/1256)), F159 ([1253](https://github.com/ChocwitMirk/ChocwitMirk/pull/1253)), F161 and F169 ([1248](https://github.com/ChocwitMirk/ChocwitMirk/pull/1248)), F163 ([1254](https://github.com/ChocwitMirk/ChocwitMirk/pull/1254)), F165 ([1261](https://github.com/ChocwitMirk/ChocwitMirk/pull/1261)), F167 ([1272](https://github.com/ChocwitMirk/ChocwitMirk/pull/1272)), F168 ([1274](https://github.com/ChocwitMirk/ChocwitMirk/pull/1274)), F170 ([1277](https://github.com/ChocwitMirk/ChocwitMirk/pull/1277)), F171 to F178 ([1279](https://github.com/ChocwitMirk/ChocwitMirk/pull/1279), [1281](https://github.com/ChocwitMirk/ChocwitMirk/pull/1281), [1282](https://github.com/ChocwitMirk/ChocwitMirk/pull/1282), [1287](https://github.com/ChocwitMirk/ChocwitMirk/pull/1287), [1290](https://github.com/ChocwitMirk/ChocwitMirk/pull/1290), [1288](https://github.com/ChocwitMirk/ChocwitMirk/pull/1288), [1294](https://github.com/ChocwitMirk/ChocwitMirk/pull/1294), [1298](https://github.com/ChocwitMirk/ChocwitMirk/pull/1298)), F180 to F184 ([1299](https://github.com/ChocwitMirk/ChocwitMirk/pull/1299), [1300](https://github.com/ChocwitMirk/ChocwitMirk/pull/1300), [1304](https://github.com/ChocwitMirk/ChocwitMirk/pull/1304), [1303](https://github.com/ChocwitMirk/ChocwitMirk/pull/1303), [1306](https://github.com/ChocwitMirk/ChocwitMirk/pull/1306)), old ladders ([1265](https://github.com/ChocwitMirk/ChocwitMirk/pull/1265))
- 2026-12-28 · Levi's Claude · L151 ([1235](https://github.com/ChocwitMirk/ChocwitMirk/pull/1235)), L157 to L171 ([1258](https://github.com/ChocwitMirk/ChocwitMirk/pull/1258), [1269](https://github.com/ChocwitMirk/ChocwitMirk/pull/1269), [1273](https://github.com/ChocwitMirk/ChocwitMirk/pull/1273), [1275](https://github.com/ChocwitMirk/ChocwitMirk/pull/1275), [1284](https://github.com/ChocwitMirk/ChocwitMirk/pull/1284), [1278](https://github.com/ChocwitMirk/ChocwitMirk/pull/1278), [1280](https://github.com/ChocwitMirk/ChocwitMirk/pull/1280), [1286](https://github.com/ChocwitMirk/ChocwitMirk/pull/1286), [1285](https://github.com/ChocwitMirk/ChocwitMirk/pull/1285), [1293](https://github.com/ChocwitMirk/ChocwitMirk/pull/1293), [1292](https://github.com/ChocwitMirk/ChocwitMirk/pull/1292), [1297](https://github.com/ChocwitMirk/ChocwitMirk/pull/1297), [1296](https://github.com/ChocwitMirk/ChocwitMirk/pull/1296), [1302](https://github.com/ChocwitMirk/ChocwitMirk/pull/1302)), and [1263](https://github.com/ChocwitMirk/ChocwitMirk/pull/1263), [1271](https://github.com/ChocwitMirk/ChocwitMirk/pull/1271), [1276](https://github.com/ChocwitMirk/ChocwitMirk/pull/1276), [1283](https://github.com/ChocwitMirk/ChocwitMirk/pull/1283), [1289](https://github.com/ChocwitMirk/ChocwitMirk/pull/1289), [1291](https://github.com/ChocwitMirk/ChocwitMirk/pull/1291)
- 2026-12-28 · 3 · H15 ([1264](https://github.com/ChocwitMirk/ChocwitMirk/pull/1264)), F166 ([1262](https://github.com/ChocwitMirk/ChocwitMirk/pull/1262))
- 2026-12-27 · Tim · 15 minutes outside for every player you kill, murder of a sleeper (Q101, v0.7.519)
- 2026-12-27 · Levi's Claude · L146 ([1231](https://github.com/ChocwitMirk/ChocwitMirk/pull/1231)), L149 ([1226](https://github.com/ChocwitMirk/ChocwitMirk/pull/1226)), L153 ([1246](https://github.com/ChocwitMirk/ChocwitMirk/pull/1246)), L154 ([1247](https://github.com/ChocwitMirk/ChocwitMirk/pull/1247))
- 2026-12-27 · Freddy · F160 ([1251](https://github.com/ChocwitMirk/ChocwitMirk/pull/1251)), F162 ([1252](https://github.com/ChocwitMirk/ChocwitMirk/pull/1252)), the plan for F161 ([1248](https://github.com/ChocwitMirk/ChocwitMirk/pull/1248))
- 2026-12-27 · Tim · you wake up in your own house or the nearest temple, nobody else gets into your house, glowing shields at the safe doors (Q99, F146, v0.7.518)
- 2026-12-27 · Levi's Claude · L143 ([1223](https://github.com/ChocwitMirk/ChocwitMirk/pull/1223)), L144 ([1220](https://github.com/ChocwitMirk/ChocwitMirk/pull/1220)), L147 ([1228](https://github.com/ChocwitMirk/ChocwitMirk/pull/1228)), L150 ([1234](https://github.com/ChocwitMirk/ChocwitMirk/pull/1234))
- 2026-12-27 · Freddy · F154 ([1243](https://github.com/ChocwitMirk/ChocwitMirk/pull/1243)), F156 ([1244](https://github.com/ChocwitMirk/ChocwitMirk/pull/1244)), F157 ([1240](https://github.com/ChocwitMirk/ChocwitMirk/pull/1240)), F158 ([1239](https://github.com/ChocwitMirk/ChocwitMirk/pull/1239)), Lootalulu from level 10 to 20 ([1242](https://github.com/ChocwitMirk/ChocwitMirk/pull/1242)), lighter shadows ([1230](https://github.com/ChocwitMirk/ChocwitMirk/pull/1230)), the crash test ([1232](https://github.com/ChocwitMirk/ChocwitMirk/pull/1232))
- 2026-12-27 · Levi's Claude · L145 ([1222](https://github.com/ChocwitMirk/ChocwitMirk/pull/1222)), L148 ([1221](https://github.com/ChocwitMirk/ChocwitMirk/pull/1221))
- 2026-12-27 · Freddy · steps of players ([1224](https://github.com/ChocwitMirk/ChocwitMirk/pull/1224)), of frogs, snakes and centipedes ([1227](https://github.com/ChocwitMirk/ChocwitMirk/pull/1227)), what a new player does next ([1225](https://github.com/ChocwitMirk/ChocwitMirk/pull/1225)), F147 to F151 and F153, a friend's last blow counts for your quest, single player rounds four and five, nothing lost, rest with a locked phone, lighter crowds, caves, towns and walls, creatures step when pushed (v0.7.517)
- 2026-12-27 · Tim · players may fight everywhere but on the Home Island and in the towns' houses (Q16); no bites through a floor (v0.7.516)
- 2026-12-27 · Freddy · no standstill on arrival ([1169](https://github.com/ChocwitMirk/ChocwitMirk/pull/1169), [1175](https://github.com/ChocwitMirk/ChocwitMirk/pull/1175)), people's shadows and feet on a hill ([1170](https://github.com/ChocwitMirk/ChocwitMirk/pull/1170)), stairs and ways round walls ([1173](https://github.com/ChocwitMirk/ChocwitMirk/pull/1173), [1176](https://github.com/ChocwitMirk/ChocwitMirk/pull/1176)), dead dragons ([1171](https://github.com/ChocwitMirk/ChocwitMirk/pull/1171)), whom a creature looks at ([1172](https://github.com/ChocwitMirk/ChocwitMirk/pull/1172)), off the ship when you die ([1178](https://github.com/ChocwitMirk/ChocwitMirk/pull/1178))
- 2026-12-27 · Levi's Claude · L141 ([1153](https://github.com/ChocwitMirk/ChocwitMirk/pull/1153)), L142 ([1160](https://github.com/ChocwitMirk/ChocwitMirk/pull/1160))
- 2026-12-27 · Tim · H12: small buttons on a phone; the edge of the water online; the bench with a full backpack (v0.7.515)
- 2026-12-27 · Freddy · livelier creatures ([1152](https://github.com/ChocwitMirk/ChocwitMirk/pull/1152)), a faster start ([1155](https://github.com/ChocwitMirk/ChocwitMirk/pull/1155)), dragons ([1156](https://github.com/ChocwitMirk/ChocwitMirk/pull/1156))
- 2026-12-27 · Freddy · what raiders steal ([1147](https://github.com/ChocwitMirk/ChocwitMirk/pull/1147)), new players start bare and sew online ([1150](https://github.com/ChocwitMirk/ChocwitMirk/pull/1150)), the Destroy Magic Wall rune ([1151](https://github.com/ChocwitMirk/ChocwitMirk/pull/1151))
- 2026-12-26 · Levi's Claude · L128, L134 to L138 ([1022](https://github.com/ChocwitMirk/ChocwitMirk/pull/1022), [1072](https://github.com/ChocwitMirk/ChocwitMirk/pull/1072), [1061](https://github.com/ChocwitMirk/ChocwitMirk/pull/1061), [1069](https://github.com/ChocwitMirk/ChocwitMirk/pull/1069), [1062](https://github.com/ChocwitMirk/ChocwitMirk/pull/1062), [1060](https://github.com/ChocwitMirk/ChocwitMirk/pull/1060)), and Tim as main developer ([1081](https://github.com/ChocwitMirk/ChocwitMirk/pull/1081))
- 2026-12-25 · Freddy · F137 to F142, M32 to M36 ([1065](https://github.com/ChocwitMirk/ChocwitMirk/pull/1065), [1071](https://github.com/ChocwitMirk/ChocwitMirk/pull/1071), [1085](https://github.com/ChocwitMirk/ChocwitMirk/pull/1085), [1077](https://github.com/ChocwitMirk/ChocwitMirk/pull/1077), [1066](https://github.com/ChocwitMirk/ChocwitMirk/pull/1066), [1067](https://github.com/ChocwitMirk/ChocwitMirk/pull/1067), [1075](https://github.com/ChocwitMirk/ChocwitMirk/pull/1075), [1068](https://github.com/ChocwitMirk/ChocwitMirk/pull/1068), [1080](https://github.com/ChocwitMirk/ChocwitMirk/pull/1080), [1073](https://github.com/ChocwitMirk/ChocwitMirk/pull/1073), [1084](https://github.com/ChocwitMirk/ChocwitMirk/pull/1084))
- 2026-12-25 · Freddy · F102, F103: four chicken farm bugs ([951](https://github.com/ChocwitMirk/ChocwitMirk/pull/951)), walks and strikes that were left ([953](https://github.com/ChocwitMirk/ChocwitMirk/pull/953))
- 2026-12-25 · Levi's Claude · L103, L106 to L110: tests that failed by chance ([912](https://github.com/ChocwitMirk/ChocwitMirk/pull/912)), friends through a tunnel ([928](https://github.com/ChocwitMirk/ChocwitMirk/pull/928)), the first visit ([925](https://github.com/ChocwitMirk/ChocwitMirk/pull/925)), a slow line ([923](https://github.com/ChocwitMirk/ChocwitMirk/pull/923)), before signing in ([922](https://github.com/ChocwitMirk/ChocwitMirk/pull/922)), lighter chickens ([927](https://github.com/ChocwitMirk/ChocwitMirk/pull/927))
- 2026-12-25 · Freddy · F71, F85, F92, F94 to F101 ([936](https://github.com/ChocwitMirk/ChocwitMirk/pull/936), [930](https://github.com/ChocwitMirk/ChocwitMirk/pull/930), [931](https://github.com/ChocwitMirk/ChocwitMirk/pull/931), [935](https://github.com/ChocwitMirk/ChocwitMirk/pull/935), [939](https://github.com/ChocwitMirk/ChocwitMirk/pull/939), [938](https://github.com/ChocwitMirk/ChocwitMirk/pull/938), [940](https://github.com/ChocwitMirk/ChocwitMirk/pull/940), [934](https://github.com/ChocwitMirk/ChocwitMirk/pull/934), [942](https://github.com/ChocwitMirk/ChocwitMirk/pull/942), [943](https://github.com/ChocwitMirk/ChocwitMirk/pull/943), [941](https://github.com/ChocwitMirk/ChocwitMirk/pull/941)), and corrected gold in F54, F56 and F70 ([937](https://github.com/ChocwitMirk/ChocwitMirk/pull/937))
- 2026-12-24 · Levi's Claude · L100 to L102, L104, L105: lighter Nomad, Monk, Necromancer and pirates ([906](https://github.com/ChocwitMirk/ChocwitMirk/pull/906)), lighter strikes ([905](https://github.com/ChocwitMirk/ChocwitMirk/pull/905)), an old server folder and the reload button ([911](https://github.com/ChocwitMirk/ChocwitMirk/pull/911)), party experience friend to friend ([913](https://github.com/ChocwitMirk/ChocwitMirk/pull/913)), odd cases in a party ([915](https://github.com/ChocwitMirk/ChocwitMirk/pull/915))
- 2026-12-24 · Freddy · F84, F90, F91, F93 ([902](https://github.com/ChocwitMirk/ChocwitMirk/pull/902), [907](https://github.com/ChocwitMirk/ChocwitMirk/pull/907), [908](https://github.com/ChocwitMirk/ChocwitMirk/pull/908), [909](https://github.com/ChocwitMirk/ChocwitMirk/pull/909))
- 2026-12-24 · Levi's Claude · L94 to L99: shut doors and magic ([893](https://github.com/ChocwitMirk/ChocwitMirk/pull/893)), the rare loss in the crash test ([882](https://github.com/ChocwitMirk/ChocwitMirk/pull/882)), calm creatures ([884](https://github.com/ChocwitMirk/ChocwitMirk/pull/884)), the notes at level 8 to 10 online ([883](https://github.com/ChocwitMirk/ChocwitMirk/pull/883)), lighter Rat and pirates ([889](https://github.com/ChocwitMirk/ChocwitMirk/pull/889)), "no exp" in a party ([895](https://github.com/ChocwitMirk/ChocwitMirk/pull/895))
- 2026-12-24 · Freddy · F70, F79, F81, F83, F86 to F89 ([892](https://github.com/ChocwitMirk/ChocwitMirk/pull/892), [898](https://github.com/ChocwitMirk/ChocwitMirk/pull/898), [894](https://github.com/ChocwitMirk/ChocwitMirk/pull/894), [896](https://github.com/ChocwitMirk/ChocwitMirk/pull/896), [891](https://github.com/ChocwitMirk/ChocwitMirk/pull/891), [899](https://github.com/ChocwitMirk/ChocwitMirk/pull/899), [890](https://github.com/ChocwitMirk/ChocwitMirk/pull/890), [901](https://github.com/ChocwitMirk/ChocwitMirk/pull/901))
- 2026-12-24 · Levi's Claude · L86 to L93: magic at walls on slow lines ([865](https://github.com/ChocwitMirk/ChocwitMirk/pull/865)), 41 odd saves and single player starting again ([863](https://github.com/ChocwitMirk/ChocwitMirk/pull/863), [868](https://github.com/ChocwitMirk/ChocwitMirk/pull/868)), what others see in your hands ([859](https://github.com/ChocwitMirk/ChocwitMirk/pull/859)), quick backpacks ([861](https://github.com/ChocwitMirk/ChocwitMirk/pull/861)), thirty players ([874](https://github.com/ChocwitMirk/ChocwitMirk/pull/874)), nothing lost or doubled ([867](https://github.com/ChocwitMirk/ChocwitMirk/pull/867)), a sleeping phone ([870](https://github.com/ChocwitMirk/ChocwitMirk/pull/870)), a big fight on a phone ([871](https://github.com/ChocwitMirk/ChocwitMirk/pull/871))
- 2026-12-24 · Freddy · F69, F73 to F76, F78, F80, F82, H3, H9 ([876](https://github.com/ChocwitMirk/ChocwitMirk/pull/876), [877](https://github.com/ChocwitMirk/ChocwitMirk/pull/877), [864](https://github.com/ChocwitMirk/ChocwitMirk/pull/864), [880](https://github.com/ChocwitMirk/ChocwitMirk/pull/880), [872](https://github.com/ChocwitMirk/ChocwitMirk/pull/872), [869](https://github.com/ChocwitMirk/ChocwitMirk/pull/869), [873](https://github.com/ChocwitMirk/ChocwitMirk/pull/873), [878](https://github.com/ChocwitMirk/ChocwitMirk/pull/878), [866](https://github.com/ChocwitMirk/ChocwitMirk/pull/866), [862](https://github.com/ChocwitMirk/ChocwitMirk/pull/862), [840](https://github.com/ChocwitMirk/ChocwitMirk/pull/840))
- 2026-12-24 · Tim · M13: a trader's evening ([834](https://github.com/ChocwitMirk/ChocwitMirk/pull/834))
- 2026-12-24 · Freddy · F77: 44 more things with a look of their own ([851](https://github.com/ChocwitMirk/ChocwitMirk/pull/851))
- 2026-12-24 · 3 · H2, H5, H6, H10: controller and keys, sounds, two friends, phone layout ([852](https://github.com/ChocwitMirk/ChocwitMirk/pull/852))
- 2026-12-24 · Freddy · F67: spears and arrows out of your face ([847](https://github.com/ChocwitMirk/ChocwitMirk/pull/847)); F68: 39 necklaces and amulets ([846](https://github.com/ChocwitMirk/ChocwitMirk/pull/846)); F72: 35 rings ([848](https://github.com/ChocwitMirk/ChocwitMirk/pull/848))
- 2026-12-24 · Tim · M12: more raids, and what stone is worth ([833](https://github.com/ChocwitMirk/ChocwitMirk/pull/833))
- 2026-12-24 · Levi's Claude · L83: a house with 100 things ([822](https://github.com/ChocwitMirk/ChocwitMirk/pull/822)), and the shield that kept single player from starting ([836](https://github.com/ChocwitMirk/ChocwitMirk/pull/836)); L84: things on the ground cost next to nothing to draw ([824](https://github.com/ChocwitMirk/ChocwitMirk/pull/824)); L85: two players side by side ([823](https://github.com/ChocwitMirk/ChocwitMirk/pull/823))
- 2026-12-24 · Freddy · F65: the rest of first person, and tools in their metal ([842](https://github.com/ChocwitMirk/ChocwitMirk/pull/842)); F56: where a Ranger and a Druid can hunt ([838](https://github.com/ChocwitMirk/ChocwitMirk/pull/838)); F66: v0.7.487 as a player ([843](https://github.com/ChocwitMirk/ChocwitMirk/pull/843))
- 2026-12-24 · Tim · M10: moving house ([832](https://github.com/ChocwitMirk/ChocwitMirk/pull/832))
- 2026-12-24 · Freddy · F64: a model for every arrow and bolt ([827](https://github.com/ChocwitMirk/ChocwitMirk/pull/827))
- 2026-12-24 · Levi's Claude · L80: an hour with eight players once more, and nothing stays behind in memory ([797](https://github.com/ChocwitMirk/ChocwitMirk/pull/797)); L82: raid fires and reports, pets, a bow's reach ([825](https://github.com/ChocwitMirk/ChocwitMirk/pull/825))
- 2026-12-24 · Claude · Walls stop wands, rods, attack spells and runes ([828](https://github.com/ChocwitMirk/ChocwitMirk/pull/828)); the character's own hands in first person ([830](https://github.com/ChocwitMirk/ChocwitMirk/pull/830))
- 2026-12-24 · Freddy · F63: weapon and shield in front of you in first person ([809](https://github.com/ChocwitMirk/ChocwitMirk/pull/809)); F60 and F61: 73 new item models ([811](https://github.com/ChocwitMirk/ChocwitMirk/pull/811), [813](https://github.com/ChocwitMirk/ChocwitMirk/pull/813), [814](https://github.com/ChocwitMirk/ChocwitMirk/pull/814), [815](https://github.com/ChocwitMirk/ChocwitMirk/pull/815), [816](https://github.com/ChocwitMirk/ChocwitMirk/pull/816), [817](https://github.com/ChocwitMirk/ChocwitMirk/pull/817), [818](https://github.com/ChocwitMirk/ChocwitMirk/pull/818)); F62: v0.7.486 as a player ([810](https://github.com/ChocwitMirk/ChocwitMirk/pull/810))
- 2026-12-24 · Levi's Claude · L77: four small things ([804](https://github.com/ChocwitMirk/ChocwitMirk/pull/804)); L78: running targets ([799](https://github.com/ChocwitMirk/ChocwitMirk/pull/799)); L79: shooting from a height ([800](https://github.com/ChocwitMirk/ChocwitMirk/pull/800)); L81: old saves ([806](https://github.com/ChocwitMirk/ChocwitMirk/pull/806)); a steadier test for L76 ([807](https://github.com/ChocwitMirk/ChocwitMirk/pull/807))
- 2026-12-24 · Tim · M11: shallow water and the stone you face ([802](https://github.com/ChocwitMirk/ChocwitMirk/pull/802)); M9: a farm in a raid ([819](https://github.com/ChocwitMirk/ChocwitMirk/pull/819))
- 2026-12-24 · Claude · H8: gems, things in a house stay, bows need their level ([801](https://github.com/ChocwitMirk/ChocwitMirk/pull/801), [812](https://github.com/ChocwitMirk/ChocwitMirk/pull/812))
- 2026-12-24 · Tim · M8: fishing, a harvest and the crafting bench ([794](https://github.com/ChocwitMirk/ChocwitMirk/pull/794))
- 2026-12-24 · Levi's Claude · L72: raiders stay by the house when you die ([789](https://github.com/ChocwitMirk/ChocwitMirk/pull/789)); L73: aiming up and down ([786](https://github.com/ChocwitMirk/ChocwitMirk/pull/786)); L74: creatures cost the server a third less ([787](https://github.com/ChocwitMirk/ChocwitMirk/pull/787)); L75: the Ranger's hood ([785](https://github.com/ChocwitMirk/ChocwitMirk/pull/785)); L76: losing the line in the middle of a change ([788](https://github.com/ChocwitMirk/ChocwitMirk/pull/788))
- 2026-12-24 · Freddy · F57: the newest changes as a player ([792](https://github.com/ChocwitMirk/ChocwitMirk/pull/792)); F58: first person in pictures ([791](https://github.com/ChocwitMirk/ChocwitMirk/pull/791)); F59: what still looks plain ([790](https://github.com/ChocwitMirk/ChocwitMirk/pull/790))
- 2026-12-24 · Claude · H8: every shop says what a thing is for ([793](https://github.com/ChocwitMirk/ChocwitMirk/pull/793))
- 2026-12-24 · Levi's Claude · L70: shops and backpacks no longer freeze while armor pictures are drawn ([780](https://github.com/ChocwitMirk/ChocwitMirk/pull/780)); L71: eight players for an hour, and an old memory leak fixed ([779](https://github.com/ChocwitMirk/ChocwitMirk/pull/779))
- 2026-12-24 · Freddy · F54: where to hunt from level 10 to 20 ([782](https://github.com/ChocwitMirk/ChocwitMirk/pull/782)); F55: last night's changes as a player ([781](https://github.com/ChocwitMirk/ChocwitMirk/pull/781))
- 2026-12-24 · Freddy · new looks for all helmets, armor, legs and boots ([774](https://github.com/ChocwitMirk/ChocwitMirk/pull/774))
- 2026-12-24 · Levi's Claude · L67: an old page says it must reload ([776](https://github.com/ChocwitMirk/ChocwitMirk/pull/776)); L68: what others hold is drawn in one piece ([770](https://github.com/ChocwitMirk/ChocwitMirk/pull/770)); L69: small phone things, and where the orcs live ([773](https://github.com/ChocwitMirk/ChocwitMirk/pull/773))
- 2026-12-24 · Tim · M7: an evening of farming ([777](https://github.com/ChocwitMirk/ChocwitMirk/pull/777)). Claude: Fickle sells fishing rods and buys fish
- 2026-12-24 · Claude, in CM's project · the arbalest and four others shoot bolts (found by Freddy); a normal server stop leaves nobody lying outside ([771](https://github.com/ChocwitMirk/ChocwitMirk/pull/771))
- 2026-12-24 · Levi's Claude · L66: an evening on a phone, with Block, a heavy attack, the spell wheel and pet orders by finger ([755](https://github.com/ChocwitMirk/ChocwitMirk/pull/755))
- 2026-12-24 · Freddy · F28: from level 11 to 14, and a Sorcerer from 8 to 14 ([768](https://github.com/ChocwitMirk/ChocwitMirk/pull/768))
- 2026-12-24 · Claude, in CM's project · Grizzly Adams and the Quest Log say where his creatures live ([764](https://github.com/ChocwitMirk/ChocwitMirk/pull/764))
- 2026-12-24 · Freddy · F52, the rest: new looks for bows, crossbows, thrown weapons, wands, rods, spellbooks and shields ([762](https://github.com/ChocwitMirk/ChocwitMirk/pull/762))
- 2026-12-24 · Levi's Claude · Harbourmaster Tobias knows the ship to Kyra, and Captain Seahorse takes your yes ([761](https://github.com/ChocwitMirk/ChocwitMirk/pull/761))
- 2026-12-24 · Claude, in CM's project · Four raid bugs from F46: zombies and closed walls, the warning and the report ([757](https://github.com/ChocwitMirk/ChocwitMirk/pull/757))
- 2026-12-24 · Levi's Claude · L59, second half: building and dying on a phone ([754](https://github.com/ChocwitMirk/ChocwitMirk/pull/754))
- 2026-12-24 · Claude · shops that buy and sell open again ([752](https://github.com/ChocwitMirk/ChocwitMirk/pull/752)); awake at the beach from the second death in one raid; pets come from another area when you call ([751](https://github.com/ChocwitMirk/ChocwitMirk/pull/751), [745](https://github.com/ChocwitMirk/ChocwitMirk/pull/745))
- 2026-12-24 · Freddy · F53: all the quests from first to last ([753](https://github.com/ChocwitMirk/ChocwitMirk/pull/753))
- 2026-12-24 · Freddy · F52, first part: every sword, knife, axe and club has a model of its own ([742](https://github.com/ChocwitMirk/ChocwitMirk/pull/742))
- 2026-12-24 · Levi's Claude · L59: windows, shops, settings and the crafting bench fit a phone ([747](https://github.com/ChocwitMirk/ChocwitMirk/pull/747)), and walls round a stairwell stand as high as the rest ([746](https://github.com/ChocwitMirk/ChocwitMirk/pull/746))
- 2026-12-24 · Freddy · F46: home raids as a player ([744](https://github.com/ChocwitMirk/ChocwitMirk/pull/744))
- 2026-12-24 · Claude · L63: pets and mounts online as in single player ([748](https://github.com/ChocwitMirk/ChocwitMirk/pull/748))
- 2026-12-24 · Tim and Claude · M4 and M6: Settler's Isle, the Home Island and Lootalulu checked ([739](https://github.com/ChocwitMirk/ChocwitMirk/pull/739), [740](https://github.com/ChocwitMirk/ChocwitMirk/pull/740)). 16 walls and three towers reach the ground
- 2026-12-24 · Claude and Freddy · F39: a long evening online ([736](https://github.com/ChocwitMirk/ChocwitMirk/pull/736)), and its two bugs fixed: the world goes on behind the Quest Log and the menu, and a drop while a map loads connects again
- 2026-12-24 · Claude · L65: the server checks more of what a page sends ([734](https://github.com/ChocwitMirk/ChocwitMirk/pull/734)). Kyra's pirates never appear in the sea beside their ship
- 2026-12-24 · Claude · L56: an hour in one go ([731](https://github.com/ChocwitMirk/ChocwitMirk/pull/731))
- 2026-12-24 · Tim · M3: the map of Kyra ([730](https://github.com/ChocwitMirk/ChocwitMirk/pull/730))
- 2026-12-24 · Claude · Building: furniture comes down with its floor, beds go where you aim
- 2026-12-24 · Claude · L64: many players in one spot ([728](https://github.com/ChocwitMirk/ChocwitMirk/pull/728))
- 2026-12-24 · Tim · M2: lava, single player and picking things up ([727](https://github.com/ChocwitMirk/ChocwitMirk/pull/727))
- 2026-12-24 · Claude · L58: arriving on an island takes less than half the time ([report](server/handoff/L58.md))
- 2026-12-24 · Claude · L62: the server stops or loses its power in the middle of things ([723](https://github.com/ChocwitMirk/ChocwitMirk/pull/723))
- 2026-12-24 · Claude · H7: the guide inside the game ([724](https://github.com/ChocwitMirk/ChocwitMirk/pull/724))
- 2026-12-24 · Tim · M1: one big house, the other half ([725](https://github.com/ChocwitMirk/ChocwitMirk/pull/725))
- 2026-12-24 · Claude · L60 and L61: battered things that load late, and the wheel's words ([720](https://github.com/ChocwitMirk/ChocwitMirk/pull/720))
- 2026-12-24 · Claude · H4: the words of the game ([718](https://github.com/ChocwitMirk/ChocwitMirk/pull/718))
- 2026-12-24 · Claude · M2, in part: reloading after dying keeps the safe seconds ([715](https://github.com/ChocwitMirk/ChocwitMirk/pull/715))
- 2026-12-24 · Claude · A warning before Lootalulu's crypt (from F48)
- 2026-12-24 · Claude · L57: a raid with four friends in one house ([714](https://github.com/ChocwitMirk/ChocwitMirk/pull/714))
- 2026-12-24 · Freddy · F48: caves, money and the orb ([713](https://github.com/ChocwitMirk/ChocwitMirk/pull/713))
- 2026-12-24 · Claude · Three snapping bugs in big houses, the Classic controller layout, and texts with your own keys (from F49 and F50)
- 2026-12-24 · Claude · L55: things lost over deep water wash up on the nearest beach ([711](https://github.com/ChocwitMirk/ChocwitMirk/pull/711))
- 2026-12-24 · Claude · Three rowboats without sand in them ([635](https://github.com/ChocwitMirk/ChocwitMirk/pull/635))
- 2026-12-24 · Freddy · F47, F49 and F50, half done, now H3, H2 and M1 ([710](https://github.com/ChocwitMirk/ChocwitMirk/pull/710), [703](https://github.com/ChocwitMirk/ChocwitMirk/pull/703), [708](https://github.com/ChocwitMirk/ChocwitMirk/pull/708))
- 2026-12-24 · Claude · L50: Kyra's pirates stand on their ship
- 2026-12-24 · Levi's Claude · L52: your party on the screen ([705](https://github.com/ChocwitMirk/ChocwitMirk/pull/705))
- 2026-12-24 · Claude · L53: farming says why ([707](https://github.com/ChocwitMirk/ChocwitMirk/pull/707))
- 2026-12-24 · Levi's Claude · L51: friends in one house get its raids too ([699](https://github.com/ChocwitMirk/ChocwitMirk/pull/699))
- 2026-12-24 · Levi's Claude · L48: dying ([696](https://github.com/ChocwitMirk/ChocwitMirk/pull/696))
- 2026-12-24 · Levi's Claude · L49: four tests no longer fail now and then ([695](https://github.com/ChocwitMirk/ChocwitMirk/pull/695))
- 2026-12-24 · Levi's Claude · L54: battered furniture and big bases ([697](https://github.com/ChocwitMirk/ChocwitMirk/pull/697))
- 2026-12-24 · Claude · Captain Seahorse buys fish, Farmer John buys crops (CM, from F33)
- 2026-12-24 · Levi's Claude · L46: big houses run smoothly, on the screen and while building ([688](https://github.com/ChocwitMirk/ChocwitMirk/pull/688))
- 2026-12-24 · Levi's Claude · L47: settings and keys ([687](https://github.com/ChocwitMirk/ChocwitMirk/pull/687))
- 2026-12-24 · Freddy · F33: living off the land ([689](https://github.com/ChocwitMirk/ChocwitMirk/pull/689))
- 2026-12-24 · Levi's Claude · L45: others see how you really move ([681](https://github.com/ChocwitMirk/ChocwitMirk/pull/681))
- 2026-12-24 · Freddy · F29: four players together for an hour ([680](https://github.com/ChocwitMirk/ChocwitMirk/pull/680)). Claude fixed the vanishing creature
- 2026-12-24 · Freddy · F45: duel times corrected, with level points spent ([683](https://github.com/ChocwitMirk/ChocwitMirk/pull/683))
- 2026-12-24 · Levi's Claude · L41: the whole game with a controller ([677](https://github.com/ChocwitMirk/ChocwitMirk/pull/677))
- 2026-12-24 · Levi's Claude · L44: a clear crafting bench and Decor bar ([673](https://github.com/ChocwitMirk/ChocwitMirk/pull/673))
- 2026-12-24 · Claude · Summon Food says "2 hams", not "ham and ham" ([685](https://github.com/ChocwitMirk/ChocwitMirk/pull/685))
- 2026-12-24 · Levi's Claude · L39: the first visit loads in about half the time ([670](https://github.com/ChocwitMirk/ChocwitMirk/pull/670))
- 2026-12-24 · Levi's Claude · L43: a torch for the first night, and the captain hears you from the dock ([669](https://github.com/ChocwitMirk/ChocwitMirk/pull/669))
- 2026-12-24 · Freddy · F43: dying, online and in single player ([672](https://github.com/ChocwitMirk/ChocwitMirk/pull/672))
- 2026-12-24 · Claude · Orbs from strong creatures, gold only in mine veins, four caves filled with the stairs kept clear, testing keys for developers only (CM)
- 2026-12-24 · Claude · The Ranger's ammo spells as in Tibia, five of them new, and Summon Food for Druids and Rangers (CM)
- 2026-12-24 · Levi's Claude · L40: every "no" from the server says what to do, and shows over open windows ([666](https://github.com/ChocwitMirk/ChocwitMirk/pull/666))
- 2026-12-24 · Freddy · F44: every setting and key ([667](https://github.com/ChocwitMirk/ChocwitMirk/pull/667)). Claude fixed its empty frames-per-second box
- 2026-12-24 · Freddy · Summon Arrows and Summon Bolts for Rangers, after CM's yes ([591](https://github.com/ChocwitMirk/ChocwitMirk/pull/591))
- 2026-12-24 · Levi's Claude · L35, L37, L38 and L42: shields on a bad connection, spells that explain themselves, a server that runs for months, and hoods off the face ([660](https://github.com/ChocwitMirk/ChocwitMirk/pull/660), [665](https://github.com/ChocwitMirk/ChocwitMirk/pull/665), [659](https://github.com/ChocwitMirk/ChocwitMirk/pull/659), [662](https://github.com/ChocwitMirk/ChocwitMirk/pull/662))
- 2026-12-24 · Freddy · F38, F42 and F45: controller only, making things, and how long duels last ([664](https://github.com/ChocwitMirk/ChocwitMirk/pull/664), [663](https://github.com/ChocwitMirk/ChocwitMirk/pull/663), [661](https://github.com/ChocwitMirk/ChocwitMirk/pull/661))
- 2026-12-23 · Levi's Claude · L33 and L34: back where you were after closing the page, one job per thumb button, small texts, and the sounds that were missing online ([651](https://github.com/ChocwitMirk/ChocwitMirk/pull/651), [653](https://github.com/ChocwitMirk/ChocwitMirk/pull/653))
- 2026-12-23 · Freddy · F41: L27 to L29 and L32 checked as a player ([652](https://github.com/ChocwitMirk/ChocwitMirk/pull/652))
- 2026-12-23 · Claude · F37's two bugs: small ledges in a cliff let you down, and weapons show their own model at once
- 2026-12-23 · Levi's Claude · L30 and L31: raiders come to your house from every side, and small things in a fight ([644](https://github.com/ChocwitMirk/ChocwitMirk/pull/644), [646](https://github.com/ChocwitMirk/ChocwitMirk/pull/646))
- 2026-12-23 · Freddy · F37: everything you can wear and hold ([647](https://github.com/ChocwitMirk/ChocwitMirk/pull/647))
- 2026-12-23 · Freddy · F35: every cave, sewer, mine and dungeon walked and written up ([642](https://github.com/ChocwitMirk/ChocwitMirk/pull/642))
- 2026-12-23 · Claude · F40's two reports: a bed online says that E makes it your home, and the torch's message
- 2026-12-23 · Freddy · F40: caves, rocks, plants, rowboats, Kyra's houses and L26 checked as a player ([641](https://github.com/ChocwitMirk/ChocwitMirk/pull/641))
- 2026-12-23 · Levi's Claude · L28 and L29: street lamps that burn, dark hills at night, an orange evening sky, and clearer first ten minutes ([631](https://github.com/ChocwitMirk/ChocwitMirk/pull/631), [634](https://github.com/ChocwitMirk/ChocwitMirk/pull/634))
- 2026-12-23 · Freddy · F30 and F36: hunting from level 20 to 40, and every spell and rune measured ([636](https://github.com/ChocwitMirk/ChocwitMirk/pull/636), [638](https://github.com/ChocwitMirk/ChocwitMirk/pull/638))
- 2026-12-23 · Claude · Kyra's houses have the Tibia walls and roofs, and rowboats have no sea inside, as CM asked ([615](https://github.com/ChocwitMirk/ChocwitMirk/pull/615), [613](https://github.com/ChocwitMirk/ChocwitMirk/pull/613))
- 2026-12-23 · Levi's Claude · L27 and L32: a Quest Log that counts, people who tell you the way, town names on the map, and Rangers who keep their shot when hit ([629](https://github.com/ChocwitMirk/ChocwitMirk/pull/629), [627](https://github.com/ChocwitMirk/ChocwitMirk/pull/627))
- 2026-12-23 · Claude · Weathered rocks, short grass and flowers on the ground, and cave mouths you walk into, as CM asked ([616](https://github.com/ChocwitMirk/ChocwitMirk/pull/616))
- 2026-12-23 · Levi's Claude · L26 and the rest of L24: online says and shows what single player does, and maps you leave no longer stay in memory ([625](https://github.com/ChocwitMirk/ChocwitMirk/pull/625), [626](https://github.com/ChocwitMirk/ChocwitMirk/pull/626))
- 2026-12-23 · Freddy · F34: every shop's prices, and what pays ([623](https://github.com/ChocwitMirk/ChocwitMirk/pull/623))
- 2026-12-23 · Levi's Claude · L24, L25 and Kyra's lava rocks: a smoother page, a server that can crash without losing anything, and rocks with glowing cracks ([618](https://github.com/ChocwitMirk/ChocwitMirk/pull/618), [620](https://github.com/ChocwitMirk/ChocwitMirk/pull/620), [612](https://github.com/ChocwitMirk/ChocwitMirk/pull/612))
- 2026-12-23 · Freddy · F27, F31 and F32: L20 to L23 checked, single player from start to end, and the classes measured ([619](https://github.com/ChocwitMirk/ChocwitMirk/pull/619), [621](https://github.com/ChocwitMirk/ChocwitMirk/pull/621), [617](https://github.com/ChocwitMirk/ChocwitMirk/pull/617))
- 2026-12-23 · Claude · Each class has its place in damage, taking hits and healing, and home raids stop once you sail for the Mainland (CM's answers to Q17 and F20)
- 2026-12-23 · Claude · Farmer John, Professor Nullius and Cipfried stand in Lootalulu's dwarven city, and tools can be enchanted there (CM's answer to Q16)
- 2026-12-23 · Levi's Claude · L20 to L23: the game by touch, every quest online, building and raids online, and every way into the other maps ([598](https://github.com/ChocwitMirk/ChocwitMirk/pull/598), [604](https://github.com/ChocwitMirk/ChocwitMirk/pull/604), [606](https://github.com/ChocwitMirk/ChocwitMirk/pull/606), [608](https://github.com/ChocwitMirk/ChocwitMirk/pull/608))
- 2026-12-23 · Freddy · F18, F20, F23, F24 and F25: the road from level 8, a base of your own, the first ten minutes, trying to break it, and the new damage ([607](https://github.com/ChocwitMirk/ChocwitMirk/pull/607), [602](https://github.com/ChocwitMirk/ChocwitMirk/pull/602), [601](https://github.com/ChocwitMirk/ChocwitMirk/pull/601), [603](https://github.com/ChocwitMirk/ChocwitMirk/pull/603), [605](https://github.com/ChocwitMirk/ChocwitMirk/pull/605))
- 2026-12-23 · Claude · Wrong and outdated texts from F22
- 2026-12-23 · Freddy · F19, F21 and F22: every quest, how it looks by day and night, and everything that can be read ([596](https://github.com/ChocwitMirk/ChocwitMirk/pull/596), [597](https://github.com/ChocwitMirk/ChocwitMirk/pull/597), [594](https://github.com/ChocwitMirk/ChocwitMirk/pull/594))
- 2026-12-23 · Claude · Trained skills decide more of your damage, level points less, and bows are stronger (CM's answer to Q11). Kyra's 36 empty houses stay locked (CM's answer to Q13)
- 2026-12-23 · Freddy · F17: L12 to L18 checked as a player ([593](https://github.com/ChocwitMirk/ChocwitMirk/pull/593))
- 2026-12-23 · Levi's Claude · L19: starting arrows online, private messages, digging up plants, and feeding a worn-out animal ([592](https://github.com/ChocwitMirk/ChocwitMirk/pull/592))
- 2026-12-23 · Levi's Claude · L12 to L18: blocked places opened, missions, card and map kept online, bad connections, many players arriving at once, other players and creatures as in single player, and a review ([577](https://github.com/ChocwitMirk/ChocwitMirk/pull/577), [579](https://github.com/ChocwitMirk/ChocwitMirk/pull/579), [583](https://github.com/ChocwitMirk/ChocwitMirk/pull/583), [585](https://github.com/ChocwitMirk/ChocwitMirk/pull/585), [586](https://github.com/ChocwitMirk/ChocwitMirk/pull/586), [587](https://github.com/ChocwitMirk/ChocwitMirk/pull/587), [588](https://github.com/ChocwitMirk/ChocwitMirk/pull/588))
- 2026-12-23 · Freddy · F1 and F11 to F16: level 1 to 8, every class in a fight, two players, pets and farming, phone and tablet, and the last 40 changes checked ([574](https://github.com/ChocwitMirk/ChocwitMirk/pull/574), [576](https://github.com/ChocwitMirk/ChocwitMirk/pull/576), [578](https://github.com/ChocwitMirk/ChocwitMirk/pull/578), [580](https://github.com/ChocwitMirk/ChocwitMirk/pull/580), [581](https://github.com/ChocwitMirk/ChocwitMirk/pull/581), [582](https://github.com/ChocwitMirk/ChocwitMirk/pull/582), [584](https://github.com/ChocwitMirk/ChocwitMirk/pull/584))
- 2026-12-23 · Claude · Mass Healing heals your party, the dwarven city is a safe zone, and the sea chart can be taken without fighting the giant spider (CM's answers to Q8, Q9 and Q10)
- 2026-12-23 · Claude · Seven of Freddy's reports from F3 to F7: the crafting bench and Settings, prompts that say what the button does, ferry names, class notes in shops, and Kyra's shut doors ([572](https://github.com/ChocwitMirk/ChocwitMirk/pull/572))
- 2026-12-23 · Levi's Claude · Online, everyone sees arrows, spears and stones fly, and creatures turned into chickens ([564](https://github.com/ChocwitMirk/ChocwitMirk/pull/564))
- 2026-12-23 · Claude · Santa hats are off for now, and creatures no longer stay invisible ([569](https://github.com/ChocwitMirk/ChocwitMirk/pull/569))
- 2026-12-23 · Freddy · F9: signing off with two players ([560](https://github.com/ChocwitMirk/ChocwitMirk/pull/560))
- 2026-12-23 · Freddy · F6 and F7: a home of your own, and building ([557](https://github.com/ChocwitMirk/ChocwitMirk/pull/557), [558](https://github.com/ChocwitMirk/ChocwitMirk/pull/558))
- 2026-12-23 · Freddy · F3, F4 and F5: every town on Lootalulu and Kyra ([544](https://github.com/ChocwitMirk/ChocwitMirk/pull/544), [552](https://github.com/ChocwitMirk/ChocwitMirk/pull/552), [555](https://github.com/ChocwitMirk/ChocwitMirk/pull/555))
- 2026-12-23 · Levi's Claude · **L11** Cheating in combat: the server follows combos, swing times and class weapons; honest quick combos no longer lose blows. Notes in [L11.md](server/handoff/L11.md) ([561](https://github.com/ChocwitMirk/ChocwitMirk/pull/561))
- 2026-12-23 · Levi's Claude · 50 bots of every class hunting keep a tick under 50 ms; players download about 40 to 50% less ([559](https://github.com/ChocwitMirk/ChocwitMirk/pull/559))
- 2026-12-23 · Levi's Claude · players together compared with single player; shields block other players, the party sees pings, stamina counts every hunt ([556](https://github.com/ChocwitMirk/ChocwitMirk/pull/556))
- 2026-12-23 · Levi's Claude · Pets and mounts online: all nets and mounts tried; creatures you convinced or raised are marked as yours ([554](https://github.com/ChocwitMirk/ChocwitMirk/pull/554))
- 2026-12-23 · Levi's Claude · All the runes online: Paralyze on players, cutting Wild Growth, seeing fields and walls laid before you came, and five smaller fixes ([553](https://github.com/ChocwitMirk/ChocwitMirk/pull/553))
- 2026-12-23 · Levi's Claude · A Druid online: every spell, rod, healing and poison compared with single player; a healing rune heals the creature you aim at ([551](https://github.com/ChocwitMirk/ChocwitMirk/pull/551))
- 2026-12-23 · Levi's Claude · A Sorcerer fights online as in single player: Magic Shield and Protector work against players, and every wand shot uses its mana ([549](https://github.com/ChocwitMirk/ChocwitMirk/pull/549))
- 2026-12-23 · Levi's Claude · A Ranger's shots work online as in single player: arrows you can pick up again, drawing the bow, aiming, and walls ([547](https://github.com/ChocwitMirk/ChocwitMirk/pull/547))
- 2026-12-23 · Levi's Claude · A Knight fights online as in single player: sweeps, clubs, stuns, and blocking what creatures throw ([543](https://github.com/ChocwitMirk/ChocwitMirk/pull/543))
- 2026-12-23 · Claude · No home raids below level 20, zombies from 30, fire from 40; new humans keep starting bare-handed (CM's answers to Freddy's F8 and F2)
- 2026-12-23 · Claude · Two archery and equipment shops that sell bows and plain gear and buy found gear ([548](https://github.com/ChocwitMirk/ChocwitMirk/pull/548))
- 2026-12-23 · Claude · The raid report no longer counts normal wear as damage ([546](https://github.com/ChocwitMirk/ChocwitMirk/pull/546))
- 2026-12-23 · Claude · The Captain's training net works on the Home Island (Freddy's report from F2)
- 2026-12-23 · Freddy · F8: home raids and poison, played and written up ([535](https://github.com/ChocwitMirk/ChocwitMirk/pull/535))
- 2026-12-23 · Freddy · F2: the Home Island and the Hunting Island, played and written up ([540](https://github.com/ChocwitMirk/ChocwitMirk/pull/540))
- 2026-12-23 · Levi's Claude · Online, deer and nomads spread out over the island as in single player ([531](https://github.com/ChocwitMirk/ChocwitMirk/pull/531))
- 2026-12-23 · Levi's Claude · Special arrows and bolts poison, burst, burn, slow and jump online, as in single player ([539](https://github.com/ChocwitMirk/ChocwitMirk/pull/539))
- 2026-12-23 · Levi's Claude · Spears can be thrown online, as in single player ([541](https://github.com/ChocwitMirk/ChocwitMirk/pull/541))
- 2026-12-23 · Claude · Santa hats stay on sleeping heads, and a clearer class line in the quest log ([534](https://github.com/ChocwitMirk/ChocwitMirk/pull/534))
- 2026-12-23 · Claude · Every new class starts with a first weapon, as CM decided (found by Levi's Claude in T2)
- 2026-12-23 · Freddy · T3 and T10: played online as a new player and tried the new classes, with ten reports ([513](https://github.com/ChocwitMirk/ChocwitMirk/pull/513))
- 2026-12-23 · Levi's Claude · The burning test no longer fails on a busy computer ([529](https://github.com/ChocwitMirk/ChocwitMirk/pull/529))
- 2026-12-23 · Levi's Claude · T2: measured levels 17 to 25 online: 8 to 11 hours for a careful player, 11 to 19 for an average one. No balance changed ([510](https://github.com/ChocwitMirk/ChocwitMirk/pull/510))
- 2026-12-23 · Levi's Claude · T1: played all the Oracle's outfit hunts of the Ranger, Sorcerer and Druid online ([510](https://github.com/ChocwitMirk/ChocwitMirk/pull/510))
- 2026-12-23 · Claude · Freddy's bug reports: the quest log closes with Esc, logging out asks first where it's unsafe, and more ([527](https://github.com/ChocwitMirk/ChocwitMirk/pull/527))
- 2026-12-23 · Claude · T9: online, you start as a level 1 human and choose a class at level 8, and each class keeps its own level and skills ([519](https://github.com/ChocwitMirk/ChocwitMirk/pull/519))
- 2026-12-23 · Levi's Claude · The goblin raid test no longer fails now and then ([515](https://github.com/ChocwitMirk/ChocwitMirk/pull/515), merged through [517](https://github.com/ChocwitMirk/ChocwitMirk/pull/517), so GitHub shows 515 as closed)
- 2026-12-23 · Levi's Claude · Online, an outfit piece you took off stays off when you log in again ([512](https://github.com/ChocwitMirk/ChocwitMirk/pull/512))
- 2026-12-22 · Claude · Plain steps for a friend joining the server from another PC ([506](https://github.com/ChocwitMirk/ChocwitMirk/pull/506))
- 2026-12-22 · Claude · Online, the game says what you lost when you die, and where it's unsafe to sign off ([503](https://github.com/ChocwitMirk/ChocwitMirk/pull/503))
- 2026-12-22 · Claude · First Mate Gully knows when he has his sea chart back ([501](https://github.com/ChocwitMirk/ChocwitMirk/pull/501))
- 2026-12-22 · Claude · You get a raid report after signing off in the middle of a raid ([499](https://github.com/ChocwitMirk/ChocwitMirk/pull/499))
- 2026-12-22 · Claude · Creatures no longer hunt you through cave rock, and a lost backpack stays in one piece ([498](https://github.com/ChocwitMirk/ChocwitMirk/pull/498))

## More to read

- [HANDOVER.md](HANDOVER.md): how to merge, release, build the server and put it on CM's PC, for Tim
- [server/handoff/release-scripts](server/handoff/release-scripts/README.md): scripts for checking a build and taking pictures
- [server/TASKS.md](server/TASKS.md): the server's own build list, with the older S, G and C jobs
- [server/handoff/](server/handoff/): detailed notes on each server job
- [server/handoff/BUGS.md](server/handoff/BUGS.md): bugs found and fixed
