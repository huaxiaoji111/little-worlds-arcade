#!/usr/bin/env bash
# Reproduce 9.0 authored asset cuts from original ImageGen PNG atlases; requires ImageMagick.
set -euo pipefail
cd "$(dirname "$0")/.."
src=artwork-originals/v9-atlases
cut4() {
  local atlas="$1" prefix="$2"; shift 2
  local i=0 name x y
  for name in "$@"; do
    x=$((i%2*512)); y=$((i/2*768))
    convert "$src/$atlas.png" -crop "512x768+$x+$y" +repage -strip -quality 88 "dist/$prefix$name.webp"
    i=$((i+1))
  done
}
cut4 puzzle-cover '' bridges sudoku slide maze
cut4 strategy-cover '' balance gridpower convoy observatory
cut4 action-cover '' habitat lander sling rain
cut4 puzzle-scenes scene- bridges sudoku slide maze
cut4 strategy-scenes scene- balance gridpower convoy observatory
cut4 action-scenes scene- habitat lander sling rain
convert "$src/beacon-pair.png" -crop 768x768+80+0 +repage -strip -quality 89 dist/beacon.webp
convert "$src/beacon-pair.png" -crop 1024x768+0+768 +repage -strip -quality 87 dist/scene-beacon.webp
convert "$src/horizon-hero.png" -resize 1360x -strip -quality 90 dist/horizon-map.webp
cut9() {
  local atlas="$1" threshold="$2" upper="$3"; shift 3
  local dims width height i=0 x y x2 y2 w h name
  read -r width height <<< "$(identify -format '%w %h' "$src/$atlas.png")"
  for name in "$@"; do
    x=$((i%3*width/3)); x2=$(((i%3+1)*width/3))
    y=$((i/3*height/3)); y2=$(((i/3+1)*height/3))
    w=$((x2-x)); h=$((y2-y))
    # Remove low-opacity atlas matte while preserving opaque object colors and natural edge falloff.
    convert "$src/$atlas.png" -crop "${w}x${h}+${x}+${y}" +repage -channel A -level "${threshold}%,${upper}%" +channel -trim +repage -resize '320x320>' -background none -gravity center -extent 336x336 -strip -define webp:alpha-quality=100 -quality 90 "dist/sprite-$name.webp"
    i=$((i+1))
  done
}
cut9 sprites-a 10 100 island-node bridge-fox sudoku-owl star-glyph slide-tile artisan-rabbit moon-white moon-purple amber-gem
cut9 sprites-b 88 96 gold-scale grid-crystal village-home caravan-wagon snow-reindeer star-telescope glowing-comet habitat-deer habitat-bird
cut9 sprites-c 10 100 habitat-otter moon-capsule landing-pad swing-cat cloud-ring rain-frog jewel-drop mist-boat moon-pearl
