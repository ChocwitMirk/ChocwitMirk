set -e
cd /home/user/chocwitmirk/games/gca-v1; git show cc205518:games/gca-v1/index.html > index.html; python3 /tmp/w/new/hooks.py index.html; python3 /tmp/w/new/inject.py index.html
