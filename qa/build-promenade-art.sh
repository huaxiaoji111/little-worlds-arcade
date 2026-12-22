#!/usr/bin/env bash
# Reproduce web assets from the preserved ImageGen masters with ImageMagick.
set -euo pipefail
cd "$(dirname "$0")/.."
src=artwork-originals/v11-atlases
cut4(){
 local atlas="$1" col="$2" row="$3" prefix="$4"; shift 4
 local width height i=0 x y w h name
 read -r width height <<< "$(identify -format '%w %h' "$src/$atlas.png")"
 for name in "$@"; do
  if ((i%2)); then x=$col; w=$((width-col)); else x=0; w=$col; fi
  if ((i/2)); then y=$row; h=$((height-row)); else y=0; h=$row; fi
  # Retain the whole painting, then let the responsive card or canvas crop.
  convert "$src/$atlas.png" -crop "${w}x${h}+${x}+${y}" +repage -resize '850x850>' -strip -quality 90 "dist/$prefix$name.webp"
  i=$((i+1))
 done
}
cut9(){
 local atlas="$1" x1="$2" x2="$3" y1="$4" y2="$5"; shift 5
 local width height i=0 name x y w h
 read -r width height <<< "$(identify -format '%w %h' "$src/$atlas.png")"
 local xs=(0 "$x1" "$x2" "$width") ys=(0 "$y1" "$y2" "$height")
 for name in "$@"; do
  x=${xs[i%3]}; y=${ys[i/3]}; w=$((xs[i%3+1]-x)); h=$((ys[i/3+1]-y))
  convert "$src/$atlas.png" -crop "${w}x${h}+${x}+${y}" +repage -channel A -level '12%,100%' +channel -trim +repage -resize '310x310>' -background none -gravity center -extent 336x336 -strip -define webp:alpha-quality=100 -quality 90 "dist/sprite-$name.webp"
  i=$((i+1))
 done
}
# The centers are based on inspection of each actual original.
cut4 cover0 631 623 '' luminaries crystalpath inksum mirrorloom
cut4 cover1 724 543 '' parcels tideforge orchard banquet
cut4 cover2 630 623 '' cometcourier moonstone leafglider sparkfest
cut4 scene0 768 512 scene- luminaries crystalpath inksum mirrorloom
cut4 scene1 724 543 scene- parcels tideforge orchard banquet
cut4 scene2 768 512 scene- cometcourier moonstone leafglider sparkfest
cut9 sprites0 447 873 382 765 moth-lantern amber-lamp crystal-drop crystal-valve ink-spirit ink-seal gold-mirror teal-prism snow-raccoon
cut9 sprites1 435 855 397 791 snow-parcel tide-gear coral-machine orchard-hedgehog apple-crate dragon-chef dragon-soup dragon-dish winged-fox
cut9 sprites2 512 1024 341 680 celestial-gate violet-comet moon-otter river-lantern moon-pebble leaf-panda wind-feather festival-rabbit spark-orb
convert "$src/hero.png" -resize 1440x -strip -quality 90 dist/promenade-map.webp
# The lower-left soup has a narrower clean crop than the other sprite cells.
convert "$src/sprites1.png" -crop '408x425+0+791' +repage -channel A -level '12%,100%' +channel -trim +repage -resize '310x310>' -background none -gravity center -extent 336x336 -strip -define webp:alpha-quality=100 -quality 90 dist/sprite-dragon-soup.webp
