#!/usr/bin/env bash
# Reproducible cuts from the 10.0 original ImageGen PNG masters; ImageMagick.
set -euo pipefail
cd "$(dirname "$0")/.."
src=artwork-originals/v10-atlases
cut4(){
 local atlas="$1" col="$2" row="$3" prefix="$4"; shift 4
 local width height i=0 name x y w h
 read -r width height <<< "$(identify -format '%w %h' "$src/$atlas.png")"
 for name in "$@"; do
  if ((i%2)); then x=$col; w=$((width-col)); else x=0; w=$col; fi
  if ((i/2)); then y=$row; h=$((height-row)); else y=0; h=$row; fi
  convert "$src/$atlas.png" -crop "${w}x${h}+${x}+${y}" +repage -gravity center -resize '512x768^' -extent 512x768 -strip -quality 89 "dist/$prefix$name.webp"
  i=$((i+1))
 done
}
cut4 covers-puzzle 512 768 '' nonogram domino flood crown
cut4 covers-strategy 512 768 '' rotation auction clockwork dockyard
cut4 covers-action 512 768 '' thread orbitfall windrace rescue
# The puzzle scene atlas has a slightly off-center horizontal seam.
cut4 scenes-puzzle 512 732 scene- nonogram domino flood crown
cut4 scenes-strategy 543 724 scene- rotation auction clockwork dockyard
cut4 scenes-action 512 768 scene- thread orbitfall windrace rescue
convert "$src/hero.png" -resize 1360x -strip -quality 90 dist/dream-map.webp
cut9(){
 local atlas="$1" low="$2" x1="$3" xx2="$4" y1="$5" yy2="$6"; shift 6
 local width height i=0 name x y w h x2 y2
 read -r width height <<< "$(identify -format '%w %h' "$src/$atlas.png")"
 for name in "$@"; do
  local xs=(0 "$x1" "$xx2" "$width") ys=(0 "$y1" "$yy2" "$height"); x=${xs[i%3]}; x2=${xs[i%3+1]}; y=${ys[i/3]}; y2=${ys[i/3+1]}; w=$((x2-x)); h=$((y2-y))
  convert "$src/$atlas.png" -crop "${w}x${h}+${x}+${y}" +repage -channel A -level "${low}%,100%" +channel -trim +repage -resize '310x310>' -background none -gravity center -extent 336x336 -strip -define webp:alpha-quality=100 -quality 90 "dist/sprite-$name.webp"
  i=$((i+1))
 done
}
cut9 sprites-one 10 420 840 394 777 paper-fox paper-tile honey-domino honey-bee paint-dragon ink-drop crown-owl royal-crown greenhouse-hare
cut9 sprites-two 10 418 836 390 790 crop-wheat crop-flower crop-berry auction-fox auction-gem clock-mouse clock-gear harbor-otter cargo-sailboat
cut9 sprites-three 10 435 840 378 723 thread-bird thread-ring comet-rabbit stardust-gem wind-fox wind-flag rescue-balloon rescue-bunny rescue-basket
