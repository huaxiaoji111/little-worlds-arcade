# 11.0 art sources

Generated specifically for 11.0, no existing game artwork reused in the new set. Original PNGs preserved in `artwork-originals/v11-atlases`; `bash qa/build-promenade-art.sh` makes the shipped WebP at the recorded hand-inspected seams. Transparent sprite atlas images retain alpha, with nearly-transparent fringe removed. The lower-left soup has a separate crop to avoid a neighbor sliver.

| Atlas | Runtime assets |
|---|---|
| cover0 / scene0 | luminaries, crystalpath, inksum, mirrorloom |
| cover1 / scene1 | parcels, tideforge, orchard, banquet |
| cover2 / scene2 | cometcourier, moonstone, leafglider, sparkfest |
| sprites0 | moth-lantern, amber-lamp, crystal-drop, crystal-valve, ink-spirit, ink-seal, gold-mirror, teal-prism, snow-raccoon |
| sprites1 | snow-parcel, tide-gear, coral-machine, orchard-hedgehog, apple-crate, dragon-chef, dragon-soup, dragon-dish, winged-fox |
| sprites2 | celestial-gate, violet-comet, moon-otter, river-lantern, moon-pebble, leaf-panda, wind-feather, festival-rabbit, spark-orb |
| hero | promenade-map |

All 52 cuts are loaded by the actual catalog, gameplay, dialogue or theme. The original hero is shared with the 11.0 expedition banner and theme. The WebP art payload is bundled offline and in the APK.
