#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
src=artwork-originals/v13-atlases
cut4(){ local atlas="$1";shift; local w h j=0 x y a b
read -r w h <<< "$(identify -format '%w %h' "$src/$atlas.png")"
for name in "$@";do x=$((w*(j%2)/2+2));y=$((h*(j/2)/2+2));a=$((w*(j%2+1)/2-x-2));b=$((h*(j/2+1)/2-y-2));convert "$src/$atlas.png" -crop "${a}x${b}+${x}+${y}" +repage -resize '900x900>' -strip -quality 90 "dist/$name.webp";j=$((j+1));done;}
cut9(){ local atlas="$1";shift; local w h j=0 x y a b; local -a cleanup
read -r w h <<< "$(identify -format '%w %h' "$src/$atlas.png")"
for name in "$@";do x=$((w*(j%3)/3+3));y=$((h*(j/3)/3+3));a=$((w*(j%3+1)/3-x-3));b=$((h*(j/3+1)/3-y-3));cleanup=();if [[ "$atlas" == characters && "$name" == forge-owl ]];then cleanup=(-channel A -level "72%,93%" +channel);elif [[ "$atlas" == equipment || "$atlas" == characters ]];then cleanup=(-alpha off -alpha set -fuzz 13% -fill none -draw "color 0,0 floodfill" -draw "color $((a-1)),0 floodfill" -draw "color 0,$((b-1)) floodfill" -draw "color $((a-1)),$((b-1)) floodfill");fi;convert "$src/$atlas.png" -crop "${a}x${b}+${x}+${y}" +repage "${cleanup[@]}" -channel A -level '10%,100%' +channel -trim +repage -resize '310x310>' -background none -gravity center -extent 336x336 -strip -define webp:alpha-quality=100 -quality 90 "dist/sprite-$name.webp";j=$((j+1));done;}
cut4 forgework forge-furnace forge-anvil forge-quench forge-finish
cut4 forgeworld forge-district0 forge-district1 forge-district2 forge-district3
# Cards follow original atlas panel order.
cut4 deep0 elite-domino elite-observatory elite-dockyard elite-rotation
cut4 deep1 elite-convoy elite-cargo elite-bridges elite-sudoku
cut9 metalicons forge-ore0 forge-ore1 forge-ore2 forge-ore3 forge-ingot0 forge-ingot1 forge-ingot2 forge-ingot3 forge-gem
cut9 equipment forge-blade0 forge-blade1 forge-blade2 forge-blade3 forge-hammer forge-staff forge-shield forge-medallion forge-crown
cut9 characters forge-fox forge-rabbit forge-bear forge-owl forge-deer forge-otter forge-panda forge-cat forge-raccoon
cut9 contracts forge-bronze forge-silver forge-gold forge-scroll forge-coins forge-blueprint forge-flame forge-droplet forge-prism
cut9 pactrelics pact-hammer pact-shield pact-merchant pact-phoenix pact-vault pact-leaf pact-hourglass pact-prism pact-scale
convert "$src/forgehero.png" -resize 1440x -strip -quality 90 dist/forge-hero.webp
convert "$src/pact.png" -resize 1440x -strip -quality 90 dist/forge-pact.webp
