# A friend's last blow counts for your quest on Settler's Isle

**Done.** The smugglers, bears and trolls on Settler's Isle and the giant spider of the sea chart are woken for one player. Online, only whoever gave the last blow was credited. When a friend helped, the kill counted for nobody, and the creatures came back.

Now it counts for the player they were woken for, as long as that player is in the same area. It still counts for whoever gives the last blow too, if they are at the same point of the quest. A friend at another chapter gets nothing. The change is in `killed` and `counts` in `server/src/hq.mjs`; the page is unchanged.

Checked: `server/test/hq.test.mjs` plays it with a friend (it fails without the change). Also played with two real pages: camps cleared by a friend, a line lost halfway (the count stays, and only the rest come back), and the lighthouse lit.

**Left alone.** Grizzly's missions, the voyage rats and the add-on hunts still count for the last blow only. Whether those should count for a whole party is question Q59, which waits for CM.

**Also looked at, nothing wrong:** magic shield, light, haste and a disguise come back after a lost line, on your screen and your friend's. A creature you convinced or raised goes when your line drops, as when you log out; that is how it was written.

**Next:** nothing needed here.
