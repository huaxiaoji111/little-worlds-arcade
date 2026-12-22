#!/usr/bin/env python3
"""Snapshot, test, build and verify Little Worlds 6.0. No private keys in project ZIP."""
from __future__ import annotations
from pathlib import Path
import argparse, hashlib, json, os, re, shutil, struct, subprocess, sys, tempfile, zipfile

ROOT = Path(__file__).resolve().parent
NAME = "微光游乐场6.0-二十五界奇旅"
WEB = NAME + "网页版.html"
APK = NAME + "安卓版.apk"
ARCHIVE = "微光游乐场6.0-完整工作工程包.zip"
NEW = ("sail","air","cards","tea","rail","mosaic","orbit","forge","ruins","gardenlife")
RUNTIME_EXTS = {".html",".js",".css",".webp",".png",".jpeg",".jpg",".ogg",".wav",".mp3",".svg",".json",".woff2"}
PARTS_SKIP = {"__pycache__","build-output",".local-signing","private-signing","node_modules",".git"}
TEST_EXTS = {".js",".cjs",".mjs"}
BANNED_EXTS = {".pem",".key",".p12",".pfx",".jks",".keystore"}

def digest(p: Path):
    h=hashlib.sha256()
    with p.open("rb") as f:
        for part in iter(lambda:f.read(1024*1024),b""): h.update(part)
    return h.hexdigest()

def run(args, cwd, *, timeout=240, log=None):
    print("+", " ".join(map(str,args)),flush=True)
    p=subprocess.run(list(map(str,args)),cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, encoding="utf-8", errors="replace", timeout=timeout)
    if log:
        log.parent.mkdir(parents=True,exist_ok=True)
        log.write_text(p.stdout,encoding="utf-8")
    print(p.stdout.strip(),flush=True)
    if p.returncode: raise RuntimeError(f"Command failed ({p.returncode}): {args[1] if len(args)>1 else args[0]}")
    return p.stdout

def allowed(p:Path,root:Path):
    return p.is_file() and not p.is_symlink() and not any(x in PARTS_SKIP or x.startswith(".") for x in p.relative_to(root).parts) and p.suffix.lower() not in BANNED_EXTS and not p.name.startswith("__")

def copy_tree(src:Path,dst:Path,*,exts=None):
    for p in sorted(src.rglob("*")):
        if not allowed(p,src) or exts is not None and p.suffix.lower() not in exts: continue
        rel=p.relative_to(src);d=dst/rel;d.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,d)

def copy_snapshot(stage, source_dist):
    stage.mkdir(parents=True,exist_ok=True)
    copy_tree(source_dist,stage/"dist",exts=RUNTIME_EXTS)
    for n in ("android_games_build","artwork-originals","qa","tests","docs"):
        exts={
          "android_games_build":{".py",".dex",".der",".xml"},
          "artwork-originals":{".png",".webp",".jpg",".jpeg"},
          "qa":TEST_EXTS|{".txt",".md",".json"},
          "tests":TEST_EXTS|{".txt",".md",".json"},
          "docs":{".md",".json",".txt"},
        }[n]
        if (ROOT/n).is_dir():copy_tree(ROOT/n,stage/n,exts=exts)
    for p in ROOT.iterdir():
        if p.is_file() and not p.is_symlink() and (p.name.startswith("test-") and p.suffix in TEST_EXTS or p.name.endswith("-results.txt") or p.name.endswith("-audit.txt") or p.name in {"README.md","requirements-build.txt","bundle.py","build.py","package_v6.py","preflight.cjs",".gitignore"}):
            shutil.copy2(p,stage/p.name)

def png_dims(path:Path):
    with path.open("rb") as f: header=f.read(24)
    if len(header)!=24 or header[:8]!=b"\x89PNG\r\n\x1a\n" or header[12:16]!=b"IHDR":raise ValueError(f"Invalid source PNG: {path.name}")
    return struct.unpack(">II",header[16:24])

def update_art_index(stage:Path, smoke:bool):
    # Legacy hero images reuse the art shown on the game card.
    aliases={"legacy/alchemy/hero":"alchemy","legacy/starcore/hero":"starcore"}
    for key in NEW:
        if not smoke and not (stage/"artwork-originals"/(key+".png")).exists():raise RuntimeError(f"Missing original for {key}")
    rows=[]
    orig=set()
    for p in sorted((stage/"dist").rglob("*.webp")):
        rel=p.relative_to(stage/"dist").as_posix()
        stem=rel.removesuffix(".webp");source=aliases.get(stem,stem)+".png"
        path=stage/"artwork-originals"/source
        if not path.is_file(): raise RuntimeError(f"Missing matching PNG for {rel}")
        w,h=png_dims(path);rows.append(f"| {rel} | artwork-originals/{source} | {w} × {h} |");orig.add(source)
    missing={p.relative_to(stage/"artwork-originals").as_posix() for p in (stage/"artwork-originals").rglob("*.png")}-orig
    unused="\n\n其他原始编辑素材（不在运行文件中）："+", ".join(sorted(missing)) if missing else ""
    txt=f"# 美术素材索引\n\n{len(rows)} 张实际运行 WebP 对应 {len(orig)} 张高清原始 PNG（经典游戏封面共享原图）。原始素材只用于编辑，不进入 APK。\n\n| 运行素材（dist/） | 原始素材 | 原图分辨率 |\n|---|---|---|\n"+"\n".join(rows)+unused+"\n"
    (stage/"docs").mkdir(exist_ok=True)
    (stage/"docs"/"artwork-index.md").write_text(txt,encoding="utf8")
    return len(rows),len(orig)

def preflight(stage, smoke):
    for p in sorted((stage/"dist").rglob("*.js")):
        run(["node","--check",p.relative_to(stage)],stage,timeout=30)
    out=run(["node","preflight.cjs",15 if smoke else 25],stage,log=stage/"docs/integration-validation.txt")
    # Readable standalone source must be entirely local.
    html=(stage/"dist/index.html").read_text(encoding="utf8")
    if not smoke and "6.0" not in html:
        raise RuntimeError("6.0 index not yet integrated")
    return out.strip()

def test_all(stage:Path, smoke:bool):
    docs=stage/"docs"/"regression"
    tests=sorted(stage.glob("test-*.cjs"))+sorted(stage.glob("test-*.js"))+sorted(stage.glob("test-*.mjs"))
    for d in ("qa","tests"):
        tests.extend(p for p in sorted((stage/d).rglob("*")) if p.is_file() and p.suffix in TEST_EXTS)
    if smoke:
        # Test the old 15-game placeholder minimally for the build stack only.
        tests=[p for p in tests if p.name in {"test-progress.cjs","test-odyssey.cjs"}]
    if not tests: raise RuntimeError("No regression tests discovered")
    results=[]
    for p in tests:
        rel=p.relative_to(stage)
        args=["all","--multi"] if p.name=="audit-actions.cjs" else ["20","200"] if p.name=="crystal-balance.js" else ["--assert"] if p.name=="test-nova-arcade.cjs" else []
        log=docs/(str(rel).replace("/","_")+".txt")
        run(["node",rel,*args],stage,timeout=300,log=log)
        results.append(str(rel))
    (stage/"docs"/"regression-validation.json").write_text(json.dumps({"passed":results,"count":len(results),"note":"程序测试和模拟操作，不等同于实体手机试玩。"} ,ensure_ascii=False,indent=2),encoding="utf8")
    return len(results)

def make_release(stage:Path,keydir:Path,smoke:bool):
    py=sys.executable
    docs=stage/"docs";docs.mkdir(exist_ok=True)
    # Same scripts available to end users; no dependency on parent workspace after extraction.
    run([py,"build.py","all","--keydir",keydir],stage,log=docs/"rebuild-validation.txt")
    built=stage/"build-output"
    release=stage/"release";release.mkdir(exist_ok=True)
    shutil.copy2(built/WEB,release/WEB)
    shutil.copy2(built/(NAME+"-自签名.apk"),release/APK)
    shutil.copy2(built/"AndroidManifest.xml",stage/"android_games_build"/"littleworlds_v6_manifest.xml")
    structure=json.loads(run([py,"android_games_build/verify_apk.py",f"release/{APK}"],stage,log=docs/"release-apk-validation.json"))
    sig=json.loads(run([py,"android_games_build/apk_sign.py","verify",f"release/{APK}"],stage,log=docs/"release-signature-validation.json"))
    assert structure["version_code"]==6 and structure["version_name"]=="6.0"
    assert sig["ok"] and sig["apk_sha256"]==structure["sha256"]
    public=stage/"android_games_build/release-public-certificate.der"
    original_fingerprint=digest(public)
    if not smoke and sig["certificate_sha256"]!=[original_fingerprint]:
        raise RuntimeError("Signing certificate differs from prior release identity; refusing to publish APK that cannot upgrade existing installation.")
    # Independent HTML bundle syntax + exact local asset embedding checks.
    web=(release/WEB).read_text(encoding="utf8")
    assert not re.search(r"<script\s+src=|<link\s+rel=[\"']stylesheet",web,re.I)
    assert "window.ARCADE_LEGACY_HTML" in web and "window.ARCADE_IMAGES" in web
    if not smoke:assert "6.0" in web
    # Inlining must not introduce syntax errors even when the original scripts are valid.
    scripts=re.findall(r"<script>(.*?)</script>",web,re.I|re.S)
    assert scripts,"Offline document has no inline JavaScript"
    with tempfile.TemporaryDirectory(prefix="bundle-js-check-") as temp:
        for i,script in enumerate(scripts):
            check=Path(temp)/f"inline-{i:02}.js"
            check.write_text(script,encoding="utf8")
            run(["node","--check",check],stage,timeout=60)
    # Every runtime WebP must be included as a data URL, even nested legacy pages.
    import base64
    for p in (stage/"dist").rglob("*.webp"):
        assert base64.b64encode(p.read_bytes()).decode() in web,p.name
    shutil.rmtree(built)
    # The local build only used the external key directory; it must not be staged.
    for p in stage.rglob("*"):
        if p.is_file() and (p.suffix.lower() in BANNED_EXTS or p.is_symlink() or "private-signing" in p.parts or ".local-signing" in p.parts):
            raise RuntimeError(f"Sensitive or unsupported staging file: {p.name}")
    for d in sorted(stage.rglob("__pycache__"),reverse=True):
        if d.is_dir(): shutil.rmtree(d)
    return structure,sig

def update_readme(stage,images,tests_count):
    p=stage/"README.md";s=p.read_text(encoding="utf8")
    s=s.replace("5.0 · 十五界冒险","6.0 · 二十五界奇旅").replace("5.0 的完整","6.0 的完整").replace("全部 15 款游戏、90 个远征关卡、270 枚远征星章和 45 件藏品","全部 25 款游戏、150 个远征关卡、450 枚远征星章和 75 件藏品")
    s=s.replace("| artwork-originals/ | 27 张原始高清 PNG","| artwork-originals/ | "+str(images[1])+" 张原始高清 PNG")
    point="| dist/legacy/starcore、dist/legacy/alchemy |"
    s=s.replace(point,"| dist/nova-ocean.js | 潮汐航旅、云端航管 |\n| dist/nova-cards-shop.js | 星灵牌局、雾岛茶社 |\n| dist/nova-logic-builder.js | 星轨列车站、梦境拼画 |\n| dist/nova-arcade.js | 引力快航、熔火球场 |\n| dist/nova-rogue-craft.js | 森语遗迹、林间农场 |\n"+point)
    s=s.replace("本包是 5.0 的完整项目快照","本包是 6.0 的完整项目快照")
    s+="\n## 6.0 发布验收\n\n包含新旧游戏的完整源代码。发布构建通过了 "+str(tests_count)+" 个回归测试脚本和集成检查，25 款游戏注册、150 个远征、450 星章、75 藏品以及运行素材完整性均检查通过。详见 docs/ 中的验证结果。\n"
    tests=json.loads((stage/"docs"/"regression-validation.json").read_text(encoding="utf8"))["passed"]
    newtests=[n for n in tests if n not in s]
    if newtests:s+="\n其他新游戏回归命令：\n```bash\n"+"\n".join("node "+n+(" --assert" if n=="test-nova-arcade.cjs" else "") for n in newtests)+"\n```\n"
    s+="\n大厅支持七套主题、搜索筛选，并提供本地进度备份/恢复。更新前可主动导出存档副本；完整工程包不携带任何用户个人进度。\n"
    s+="\n保持原包名和原发行证书，适用于之前版本的覆盖更新；实际兼容性仍取决于 Android 系统与原安装签名，未测试真实手机。\n"
    s+="\n高级发布工具 package_v6.py 需要 Node.js 与构建依赖，用于项目的预检、回归、构建和 ZIP 打包。它默认使用发行证书校验，为防止误签名，拒绝使用不同的证书发布。一般自行构建请使用 build.py。\n"
    p.write_text(s,encoding="utf8")

def zip_project(stage:Path,archive:Path):
    files=sorted(p for p in stage.rglob("*") if p.is_file())
    for p in files:
        if p.name in ("SHA256SUMS.txt",):raise RuntimeError("Stale checksum list in snapshot")
        if p.suffix.lower() in BANNED_EXTS or p.is_symlink() or any(x in PARTS_SKIP for x in p.relative_to(stage).parts):raise RuntimeError("Forbidden staged file")
    checksums="".join(f"{digest(p)}  {p.relative_to(stage).as_posix()}\n" for p in files)
    (stage/"SHA256SUMS.txt").write_text(checksums,encoding="utf8")
    files.append(stage/"SHA256SUMS.txt")
    with zipfile.ZipFile(archive,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for p in files: z.write(p,"LittleWorlds-6.0/"+p.relative_to(stage).as_posix(),compress_type=zipfile.ZIP_STORED if p.suffix.lower() in {".apk",".png",".webp",".jpg",".jpeg"} else zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
        assert len(z.namelist())==len(files)
        for line in checksums.splitlines():
            sha,rel=line.split("  ",1)
            with z.open("LittleWorlds-6.0/"+rel) as f:
                h=hashlib.sha256()
                for data in iter(lambda:f.read(1024*1024),b""):h.update(data)
            assert h.hexdigest()==sha,rel
    return len(files)

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--smoke",action="store_true",help="Build 15-game placeholder snapshot with an ephemeral local key; publish nothing")
    ap.add_argument("--source-dist",type=Path,default=ROOT/"dist",help="Alternate dist, useful for isolated placeholder smoke")
    ap.add_argument("--keydir",type=Path,default=ROOT.parent/"android_games_build/private-signing",help="Existing original signing identity for release; never included in archive")
    ap.add_argument("--output",type=Path,default=ROOT.parent,help="Output directory for three final deliverables")
    ap.add_argument("--skip-tests",action="store_true",help="For inspection only; only usable with --smoke, never publish untested release")
    args=ap.parse_args()
    if args.skip_tests and not args.smoke: ap.error("--skip-tests is only allowed for smoke build")
    if not args.smoke and not args.keydir.is_dir():ap.error("Original certificate and signing key directory must already exist.")
    with tempfile.TemporaryDirectory(prefix="littleworlds-v6-") as temp:
        tmp=Path(temp);stage=tmp/"LittleWorlds-6.0"
        copy_snapshot(stage,args.source_dist.resolve())
        images=update_art_index(stage,args.smoke)
        integration=preflight(stage,args.smoke)
        tests=0 if args.skip_tests else test_all(stage,args.smoke)
        structure,signature=make_release(stage,(tmp/"ephemeral-signing") if args.smoke else args.keydir.resolve(),args.smoke)
        if not args.smoke:update_readme(stage,images,tests)
        archive=tmp/ARCHIVE
        count=zip_project(stage,archive)
        summary={"smoke":args.smoke,"integration":integration,"test_scripts_passed":tests,"runtime_webp":images[0],"original_art":images[1],"apk_assets":structure["asset_count"],"apk_version":structure["version_name"],"zip_files":count,"artifacts":[{"name":p.name,"bytes":p.stat().st_size,"sha256":digest(p)} for p in [stage/"release"/APK,stage/"release"/WEB,archive]],"signer":signature["certificate_sha256"][0]}
        print(json.dumps(summary,ensure_ascii=False,indent=2),flush=True)
        if args.smoke:
            print("SMOKE PASS: temporary outputs discarded.",flush=True);return
        args.output.mkdir(parents=True,exist_ok=True)
        # Atomic file replacement only after tests, signatures and every archive member hash validate.
        for p in [stage/"release"/APK,stage/"release"/WEB,archive]:
            dst=args.output/p.name
            new=dst.with_suffix(dst.suffix+".new")
            shutil.copyfile(p,new);os.replace(new,dst)
        print("RELEASE PASS: 3 verified artifacts published.",flush=True)
if __name__=="__main__":
    if "LITTLE WORLDS · 6.0" not in (ROOT/"dist/index.html").read_text(encoding="utf8"):
        raise SystemExit("This is the historical 6.0 release tool. Use the current versioned packaging script.")
    main()
