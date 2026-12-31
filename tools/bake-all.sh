#!/bin/sh
# Hornea todas las esculturas en paralelo.
[ $# -eq 0 ] && npx tsx tools/world/bake-world.ts &
printf '%s\n' ${@:-oyente doblador salobre velo zancuda ines mateo elvira bautista} | xargs -P4 -I{} npx tsx tools/bake.ts {}
wait
