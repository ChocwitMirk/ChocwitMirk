# Plushie Punch-Out: working on it together

3, L and the other developers all work on this game, most of them through Claude. This folder on `main` is the one real copy.

Before you start:
1. Fetch `main` and branch from it. Never build from an older copy, a chat attachment or another project's folder.
2. Read `CHANGELOG.md` here: what changed lately, and "Being worked on now". Add your line to that table and push it, so nobody does the same work twice.

While you work:
- Change only what your job needs. Never replace this whole folder with a build of your own: that deletes other people's files.
- Fighters and arenas are remembered by number in saves and online play. Add new ones at the end of their list and never reorder.
- All scripts share one global scope, so a new top-level name must not exist in any other file.
- Online play sends each snapshot in at most 4096 bytes, and `KINDS` in `js/net.js` lists every prop that travels.
- After changing a js or css file, run `python3 tools/plushie-punch-out/claude_version.py --tags`, so browsers load the new file.
- If two people changed or built the same thing, keep both and ask 3 and L which one stays.

Before it goes live:
1. Fetch `main` again and merge. Look at `git diff --stat origin/main`: it should list only your files and delete nothing.
2. Test the merged game, not just your part.
3. Add an entry to `CHANGELOG.md` here (who asked, in their words; what changed; files; what you tested and didn't; rollback revision), a short one in the root `CHANGELOG.md`, and take your line out of the table.

The game also exists as a page on claude.ai, owned by 3. Never edit that copy by hand. `python3 tools/plushie-punch-out/claude_version.py <new folder>` makes it from this folder, and 3's Claude updates it after each release.
