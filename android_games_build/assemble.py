#!/usr/bin/env python3
"""Package a local Android WebView wrapper and bundled game assets into an unsigned APK."""
import argparse
from pathlib import Path
import struct
import zipfile
import hashlib

def add(zf, name, data, stored=False):
    assert not name.startswith('/') and '..' not in name.split('/')
    info=zipfile.ZipInfo(name, (2026,12,20,0,0,0))
    info.create_system=3
    info.external_attr=0o100644 << 16
    info.compress_type=zipfile.ZIP_STORED if stored else zipfile.ZIP_DEFLATED
    if stored:
        # Use a well-formed ZIP extra field to align stored data to 4 bytes.
        off=zf.fp.tell()+30+len(name.encode('utf-8'))
        n=(-off)%4
        if n: info.extra=struct.pack('<HH',0xA11E,n)+bytes(n)
    zf.writestr(info,data,compresslevel=None if stored else 9)

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--manifest',type=Path,required=True)
    ap.add_argument('--dex',type=Path,required=True)
    ap.add_argument('--assets',type=Path,required=True)
    ap.add_argument('--output',type=Path,required=True)
    ap.add_argument('--resources',type=Path)
    ap.add_argument('--resource-dir',type=Path)
    args=ap.parse_args()
    manifest=args.manifest.read_bytes();dex=args.dex.read_bytes()
    assert manifest[:2]==b'\x03\x00', "binary XML required"
    assert dex.startswith(b'dex\n035\x00'), 'DEX 035 required'
    files=sorted(f for f in args.assets.rglob('*') if f.is_file())
    assert (args.assets/'index.html').is_file()
    assert files
    with zipfile.ZipFile(args.output,'w',allowZip64=False) as zf:
        add(zf,'AndroidManifest.xml',manifest,True)
        add(zf,'classes.dex',dex,True)
        if args.resources:
            add(zf,'resources.arsc',args.resources.read_bytes(),True)
        if args.resource_dir:
            for f in sorted(args.resource_dir.rglob('*')):
                if f.is_file():
                    add(zf,'res/'+f.relative_to(args.resource_dir).as_posix(),f.read_bytes(),True)
        for f in files:
            add(zf,'assets/'+f.relative_to(args.assets).as_posix(),f.read_bytes(),
                f.suffix.lower() in ('.webp','.png','.jpg','.jpeg','.ogg','.mp3'))
    with zipfile.ZipFile(args.output) as zf:
        assert zf.testzip() is None
        assert zf.read('AndroidManifest.xml')==manifest
        assert zf.read('classes.dex')==dex
        for f in files:
            assert zf.read('assets/'+f.relative_to(args.assets).as_posix())==f.read_bytes()
        for e in zf.infolist():
            if e.compress_type==zipfile.ZIP_STORED:
                with args.output.open('rb') as fp:
                    fp.seek(e.header_offset+26)
                    namelen, extralen=struct.unpack('<HH',fp.read(4))
                    assert (e.header_offset+30+namelen+extralen)%4==0, e.filename
    print(f'Assembled {args.output.name}: {len(files)} local assets, {args.output.stat().st_size} bytes, SHA-256 {hashlib.sha256(args.output.read_bytes()).hexdigest()}')
if __name__=='__main__':main()
