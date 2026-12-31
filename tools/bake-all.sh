#!/bin/sh
# Hornea todas las esculturas en paralelo.
[ $# -eq 0 ] && npx tsx tools/world/bake-world.ts &
printf '%s\n' ${@:-oyente constanza ulloa doblador vidal amalia salobre velo zancuda ines mateo elvira bautista estatua1 estatua2} | xargs -P4 -I{} npx tsx tools/bake.ts {}
wait
