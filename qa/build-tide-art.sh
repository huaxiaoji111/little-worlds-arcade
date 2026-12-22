#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
src=artwork-originals/v16-atlases
split4(){ local atlas="$1";shift; local w h j=0 x y a b
read -r w h <<< "$(identify -format '%w %h' "$src/$atlas.png")"
for name in "$@";do x=$((w*(j%2)/2+2));y=$((h*(j/2)/2+2));a=$((w*(j%2+1)/2-x-2));b=$((h*(j/2+1)/2-y-2));magick "$src/$atlas.png" -crop "${a}x${b}+${x}+${y}" +repage -resize '950x950>' -strip -quality 87 "dist/$name.webp";j=$((j+1));done;}
split9(){ local atlas="$1" base="$2" w h x y a b cx cy; local -a xs ys
read -r w h <<< "$(identify -format '%w %h' "$src/$atlas.png")"
xs=(0 333 667 1000);ys=(0 333 667 1000)
case "$atlas" in
 crew) ys=(0 312 650 1000);;
 foes) ys=(0 324 650 1000);;
 mechanisms) ys=(0 320 650 1000);;
esac
for j in {0..8};do cx=$((j%3));cy=$((j/3));x=$((w*xs[cx]/1000+1));y=$((h*ys[cy]/1000+1));a=$((w*xs[cx+1]/1000-x-1));b=$((h*ys[cy+1]/1000-y-1))
magick "$src/$atlas.png" -crop "${a}x${b}+${x}+${y}" +repage -alpha set -fuzz 9% -fill none -draw "color 0,0 floodfill" -draw "color $((a-1)),0 floodfill" -draw "color 0,$((b-1)) floodfill" -draw "color $((a-1)),$((b-1)) floodfill" -fuzz 3% -transparent '#ff00ff' -trim +repage -resize '285x285>' -background none -gravity center -extent 310x310 -strip -define webp:alpha-quality=100 -quality 89 "dist/sprite-tide-$base$j.webp"
done;}
split4 ruins tide-zone0 tide-zone1 tide-zone2 tide-zone3
split4 deep tide-zone4 tide-zone5 tide-zone6 tide-zone7
split9 crew crew
split9 foes foe
split9 tools tool
split9 mechanisms mechanism
split9 gliders glider
for n in hero race;do magick "$src/$n.png" -resize '1360x1360>' -strip -quality 88 "dist/tide-$n.webp";done
