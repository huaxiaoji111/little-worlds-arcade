#!/usr/bin/env bash
# Reproduce web assets from the preserved ImageGen masters with ImageMagick.
set -euo pipefail
cd "$(dirname "$0")/.."
src=artwork-originals/v12-atlases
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
cut4 elite0 768 512 elite- luminaries crystalpath inksum mirrorloom
cut4 elite1 768 512 elite- parcels tideforge orchard banquet
cut4 elite2 768 512 elite- cometcourier moonstone leafglider sparkfest
cut4 routes 768 512 route- logic trade sky cosmos
cut9 relics0 421 840 398 795 master-sun master-portal master-scroll master-mirror master-parcel master-core master-basket master-bowl master-wing
cut9 relics1 418 836 414 832 master-stone master-feather master-spark master-bronze master-silver master-gold master-shield master-stamina master-compass
convert "$src/hero.png" -resize 1440x -strip -quality 90 dist/master-map.webp
