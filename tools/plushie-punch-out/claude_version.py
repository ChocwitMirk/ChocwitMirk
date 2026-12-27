"""Makes the claude.ai copy of Plushie Punch-Out from the website copy, so both always hold the same game.

    python3 tools/plushie-punch-out/claude_version.py <output folder>
    python3 tools/plushie-punch-out/claude_version.py --tags

The first form writes the claude.ai copy. It differs only in how it loads three.js and the fonts, in three lines
of help text, and in online play: it uses claude.ai's own rooms, the website uses js/room.js and PeerJS.
The second form refreshes the ?v= tags in the website's index.html. Run it after changing any js or css file.
"""
import hashlib, pathlib, re, shutil, sys

GAME = pathlib.Path(__file__).resolve().parents[2] / 'games/plushie-punch-out'
SEARCH = ('A 3D fighting game where every fighter is a stuffed animal: rabbit, bear, chicken, dinosaur, cow, alien, shark, elephant, frog, owl, '
          'octopus, turtle and more, with giant bosses. Combos, specials, x-ray moves, finishers full of stuffing, arenas with traps and hazards, '
          'a tower, two-player, four-player brawls and online play by code, with touch, keyboard and gamepad controls.')
FONTS = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Bowlby+One&display=swap">\n'
TEXT = [('This browser can’t play online. Try an up-to-date Chrome, Safari, Edge or Firefox.', 'Online play only works from the game’s page on claude.ai, while signed in to Claude.'),
        ('Your friend opens this same page and types the code. Everyone needs to keep the game open on screen.', 'Friends need this same game link, and must be signed in to Claude. The game is private until you share it from the page’s Share menu.'),
        ("'not_granted' ? 'Could not connect. Try again in a moment.'", "'not_granted' ? 'This account can’t join online games on this page.'")]


def once(text, pattern, new):
    text, n = re.subn(pattern, lambda _: new, text, flags=re.S)
    if n != 1:
        sys.exit(f'Expected exactly one match, found {n}: {pattern}')
    return text


def tags():
    page = GAME / 'index.html'
    tag = lambda m: f'{m[1]}="{m[2]}?v={hashlib.md5((GAME / m[2]).read_bytes()).hexdigest()[:8]}"'
    page.write_text(re.sub(r'(src|href)="((?:js|css|lib)/[^"?]+)(?:\?v=[0-9a-f]+)?"', tag, page.read_text()))


def claude_copy(out):
    if out.exists():
        sys.exit(f'{out} already exists. Give a new folder.')
    shutil.copytree(GAME, out, ignore=shutil.ignore_patterns('lib', 'fonts', 'room.js', '*.md', 'CREDITS.txt'))
    page = out / 'index.html'
    s = re.sub(r'\?v=[0-9a-f]+"', '"', page.read_text())
    s = once(s, r'<meta name="description".*?<meta name="robots"[^>]*>', f'<meta name="claude:search" content="{SEARCH}">')
    s = once(s, r'(?=<link rel="stylesheet" href="css/game\.css">)', FONTS)
    s = once(s, r'lib/three\.min\.js', 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js')
    s = once(s, r'<script src="lib/peerjs\.min\.js"></script>\n<script src="js/room\.js"></script>\n', '')
    page.write_text(s)
    css = out / 'css/game.css'
    css.write_text(re.sub(r'@font-face\{[^}]*\.\./fonts/[^}]*\}\n?', '', css.read_text()))
    main = out / 'js/main.js'
    s = main.read_text()
    for web, claude in TEXT:
        s = once(s, re.escape(web), claude)
    main.write_text(s)


if len(sys.argv) != 2:
    sys.exit(__doc__)
tags() if sys.argv[1] == '--tags' else claude_copy(pathlib.Path(sys.argv[1]))
