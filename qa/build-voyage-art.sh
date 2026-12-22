#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
src=artwork-originals/v14-atlases
split4(){ local atlas="$1";shift; local w h j=0 x y a b
read -r w h <<< "$(identify -format '%w %h' "$src/$atlas.png")"
for name in "$@";do x=$((w*(j%2)/2+2));y=$((h*(j/2)/2+2));a=$((w*(j%2+1)/2-x-2));b=$((h*(j/2+1)/2-y-2));magick "$src/$atlas.png" -crop "${a}x${b}+${x}+${y}" +repage -resize '900x900>' -strip -quality 87 "dist/$name.webp";j=$((j+1));done;}
split9(){ local atlas="$1" base="$2" w h x y a b
read -r w h <<< "$(identify -format '%w %h' "$src/$atlas.png")"
for j in {0..8};do x=$((w*(j%3)/3+3));y=$((h*(j/3)/3+3));a=$((w*(j%3+1)/3-x-3));b=$((h*(j/3+1)/3-y-3))
magick "$src/$atlas.png" -crop "${a}x${b}+${x}+${y}" +repage -alpha set -fuzz 9% -fill none -draw "color 0,0 floodfill" -draw "color $((a-1)),0 floodfill" -draw "color 0,$((b-1)) floodfill" -draw "color $((a-1)),$((b-1)) floodfill" -trim +repage -resize '285x285>' -background none -gravity center -extent 310x310 -strip -define webp:alpha-quality=100 -quality 89 "dist/sprite-$base$j.webp"
done;}
split4 voyage-regions voyage-region0 voyage-region1 voyage-region2 voyage-region3
split4 voyage-deep voyage-region4 voyage-region5 voyage-region6 voyage-region7
split4 lab-scenes voyage-lab0 voyage-lab1 voyage-lab2 voyage-lab3
split9 voyage-crew voyage-crew
split9 voyage-enemies voyage-foe
split9 voyage-supplies voyage-supply
split9 voyage-museum voyage-relic
split9 lab-tools voyage-tool
for name in voyage-hero voyage-port;do magick "$src/$name.png" -resize '1300x1300>' -strip -quality 87 "dist/$name.webp";done
