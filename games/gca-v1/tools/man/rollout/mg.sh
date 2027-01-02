cd /home/user/chocwitmirk; git fetch -q origin main; git merge --no-edit origin/main | tail -3; python3 /tmp/w/mg.py && ! grep -nE '^(<<<<<<<|>>>>>>>)' CHANGELOG.md games/gca-v1/index.html && git add -A && git commit -q --no-edit -m "Merge main into the characters and animals update

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_016CG7T7enQCNhf2U2JUu6TY"
git status -s | head; grep -n '^## ' CHANGELOG.md | head -5; grep -n '^const VERSION\|^<title>' games/gca-v1/index.html | cut -c1-420; git diff --stat origin/main
