from pathlib import Path
import re, json, base64, argparse
root=Path(__file__).parent/'dist'
def artmap(path):
    return {p.stem:'data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode() for p in sorted(path.glob('*.webp'))}
def jsobj(v): return json.dumps(v,ensure_ascii=True,separators=(',',':')).replace('<',r'\u003c')
def render(path,legacy=False):
    html=(path/'index.html').read_text(encoding='utf-8')
    imgs=artmap(path)
    varprefix='legacy-art-' if legacy else 'arcade-art-'
    vars=':root{'+''.join('--'+varprefix+k+':url('+v+');' for k,v in imgs.items())+'}'
    # The JS map serves dynamically loaded images, with CSS variables referencing the same URLs.
    # CSS vars are initialized from the JS map to avoid duplicating megabytes of base64.
    varjs='Object.entries(window.ARCADE_IMAGES).forEach(([k,v])=>document.documentElement.style.setProperty("--'+varprefix+'"+k,"url("+v+")"));'
    loader='<script>window.ARCADE_IMAGES='+jsobj(imgs)+';'+varjs
    if not legacy:
        loader+='window.ARCADE_LEGACY_HTML='+jsobj({k:render(path/'legacy'/k,True) for k in ['starcore','alchemy']})+';'
    loader+='</script>'
    html=re.sub(r'<link\s+rel="preload"[^>]*>', '',html)
    def css(m):
        css=(path/m[1]).read_text(encoding='utf-8')
        css=re.sub(r'url\(\s*[\'"]?(?:\./)?([\w.-]+)\.webp[\'"]?\s*\)',lambda p:'var(--'+varprefix+p[1]+')',css)
        return '<style>'+css+'</style>'
    def js(m):
        s=(path/m[1]).read_text(encoding='utf-8')
        s=re.sub(r"""(['"])(?:\./)?([\w.-]+)\.webp\1""", lambda p:'window.ARCADE_IMAGES['+json.dumps(p[2])+']' if p[2] in imgs else p[0],s)
        assert not re.search(r'</script',s,re.I)
        return '<script>'+s+'</script>'
    html=re.sub(r'<link\s+rel="stylesheet"\s+href="([^"]+)"\s*/?>',css,html)
    html=re.sub(r'<script\s+src="([^"]+)"\s*></script>',js,html)
    html=html.replace('</head>',loader+'</head>',1)
    assert not re.search(r'<script\s+src=|<link\s+rel="stylesheet"',html)
    return html
parser=argparse.ArgumentParser(description='Build standalone offline HTML')
parser.add_argument('--output',type=Path,default=Path(__file__).parent/'build-output'/'微光游乐场6.0-二十五界奇旅网页版.html')
p=parser.parse_args().output
p.parent.mkdir(parents=True,exist_ok=True)
p.write_text(render(root),encoding='utf-8')
print(p.name,p.stat().st_size)
