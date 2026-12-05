# Real Planet Models — Exact Asset Installation

The user supplied two original models in this ChatGPT conversation:

1. `planet_earth (1).glb` → `games/the-museum/assets/planet-earth.glb` (approximately 18.4 MB)
2. `moon.glb` → `games/the-museum/assets/moon.glb` (approximately 1.83 MB)

The staging branch already includes `installRealEarthAndMoon(loader)` in `games/the-museum/museum.js`. It requests these GLBs from the paths above and intentionally leaves the current museum playable if they are not present.

The actual binary files **are NOT committed to GitHub yet**; do not mark this item complete until they are uploaded. Model sizes and textures were inspected in this session; GLBs parsed as valid v2 files. Test in real Chrome after upload, and never replace the full museum with a standalone HTML just to install these models.

**Visual target:** Earth gently levitates above a fitted pedestal and spins once every 300 seconds; Moon sits nearby, rotates on a 420-second cycle and makes a very slow orbit; soft cool-white exhibit light; astronomy and aquarium overall lights slightly dimmer.

**Safe next steps:** Upload the two files to the protected branch, fetch updated head, compare relevant files, test browser/model visibility/collision, then mark ready. If GitHub size policy blocks uploads, use project-approved Git LFS or separate stable asset hosting and update the loader paths; do not silently omit either model.

**Do not alter:** existing `games/the-museum/index.html`, animal scripts, music, Xbox controls, or website bookshelf unrelated to the exact required model change.
