# usage: winrun.sh <seconds>   (in the exe's folder)
env -i HOME=/tmp/wh PATH=$PATH WINEDEBUG=-all WINEPREFIX=/tmp/wp2 timeout --foreground $1 /usr/lib/wine/wine64 ./LootingLegendsServer.exe
