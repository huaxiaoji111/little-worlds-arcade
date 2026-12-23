#!/usr/bin/env python3
"""Build a standalone HTML and/or Android APK from the editable source."""
from pathlib import Path
import subprocess, sys, argparse
ROOT=Path(__file__).resolve().parent
TOOLS=ROOT/'android_games_build'
OUT=ROOT/'build-output'
def run(*args):
    subprocess.run([sys.executable,*map(str,args)],cwd=ROOT,check=True)
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('target',choices=['web','apk','all'],default='all',nargs='?')
p.add_argument('--keydir',type=Path,default=ROOT/'.local-signing',help='Private signing key directory; generate locally if absent. Keep it safe; never commit it.')
p.add_argument('--preview',action='store_true',help='Use the isolated preview application ID; can coexist with the official original package.')
args=p.parse_args()
OUT.mkdir(exist_ok=True)
if args.target in ('web','all'):
    run(ROOT/'bundle.py','--output',OUT/'微光游乐场16.0-晶潮遗城网页版.html')
if args.target in ('apk','all'):
    manifest=OUT/'AndroidManifest.xml'; unsigned=OUT/'littleworlds-unsigned.apk'
    signed=OUT/'微光游乐场16.0-晶潮遗城-自签名.apk'
    run(TOOLS/'manifest_builder.py','littleworlds-preview' if args.preview else 'littleworlds',manifest)
    run(TOOLS/'dex_builder.py')
    run(TOOLS/'assemble.py','--manifest',manifest,'--dex',TOOLS/'classes.dex','--assets',ROOT/'dist','--output',unsigned)
    run(TOOLS/'apk_sign.py','sign',unsigned,signed,args.keydir.resolve())
    run(TOOLS/'verify_apk.py',signed)
