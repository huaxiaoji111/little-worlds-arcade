#!/usr/bin/env python3
"""Build a minimal, SDK-free Android binary XML manifest; validates its result.
Android resource IDs from AOSP frameworks/base/core/res/res/values/public-final.xml.
No external files or dependencies needed. Output contains no requested permissions.
"""
import argparse
import struct as st
from pathlib import Path
from xml.etree.ElementTree import Element, SubElement, tostring, register_namespace

NO_INDEX = 0xffffffff
ANDROID_NS = 'http://schemas.android.com/apk/res/android'
RES_XML = 0x0003
RES_STRING_POOL = 0x0001
RES_XML_RESOURCE_MAP = 0x0180
RES_XML_START_NAMESPACE = 0x0100
RES_XML_END_NAMESPACE = 0x0101
RES_XML_START_ELEMENT = 0x0102
RES_XML_END_ELEMENT = 0x0103
TYPE_REFERENCE = 0x01
TYPE_STRING = 0x03
TYPE_INT_DEC = 0x10
TYPE_INT_BOOLEAN = 0x12

# Public API resource IDs; namespace mapping is required in AXML because framework
# reads manifest attributes via these IDs, not merely their string names.
RID = {
    'theme': 0x01010000,
    'label': 0x01010001,
    'icon': 0x01010002,
    'name': 0x01010003,
    'exported': 0x01010010,
    'screenOrientation': 0x0101001e,
    'minSdkVersion': 0x0101020c,
    'versionCode': 0x0101021b,
    'versionName': 0x0101021c,
    'targetSdkVersion': 0x01010270,
    'allowBackup': 0x01010280,
    'hardwareAccelerated': 0x010102d3,
}
THEME = 0x0103022f # android:style/Theme.Material.NoActionBar.Fullscreen
ACTIVITY = 'com.nxarcade.shell.MainActivity'
ENTRIES = {
    'littleworlds': ('com.nxarcade.littleworlds', '微光游乐场'),
    'littleworlds-preview': ('com.nxarcade.littleworlds.preview', '微光游乐场·预览'),
    'starcore': ('com.nxarcade.starcore', '星核失控'),
    'midnightelixirs': ('com.nxarcade.midnightelixirs', '喵术炼金铺'),
}

def p(fmt, *args):
    return st.pack('<'+fmt, *args)

def chunk(kind, fixed, body=b''):
    return p('HHI',kind,8+len(fixed),8+len(fixed)+len(body))+fixed+body

def len8(i):
    if i<0 or i>0x7fff: raise ValueError('UTF8 pool string too long')
    return bytes([i]) if i<0x80 else bytes([0x80 | (i>>8), i & 0xff])

def string_pool(strings):
    offsets=[]; data=bytearray()
    for s in strings:
        offsets.append(len(data))
        utf8=s.encode('utf-8')
        data.extend(len8(len(s.encode('utf-16le'))//2))
        data.extend(len8(len(utf8)))
        data.extend(utf8); data.append(0)
    while len(data)%4: data.append(0)
    return chunk(RES_STRING_POOL,p('IIIII',len(strings),0,0x100,28+4*len(strings),0),
                 p('I'*len(offsets),*offsets)+data)

def version_for(package):
    return (16012, '16.0-preview.12') if package.endswith('.preview') else (16, '16.0')

def build_manifest(package, label, icon=None):
    version_code, version_name = version_for(package)
    # Each attribute: (android? namespace, name, Android Res_value type, value).
    # Only mapped names actually used will be in the leading string pool slots.
    def a(name, typ, val): return (ANDROID_NS, name, typ, val)
    def plain(name, val): return (None, name, TYPE_STRING, val)
    app_attrs=[
        a('label', TYPE_STRING, label),
        a('theme', TYPE_REFERENCE, THEME),
        a('allowBackup', TYPE_INT_BOOLEAN, False),
        a('hardwareAccelerated', TYPE_INT_BOOLEAN, True),
    ]
    if icon is not None:
        app_attrs.append(a('icon', TYPE_REFERENCE, icon))
    # Node tuples with child tuples.
    root=('manifest',[
        plain('package', package),
        a('versionCode',TYPE_INT_DEC,version_code),
        a('versionName',TYPE_STRING,version_name),
    ],[
        ('uses-sdk',[a('minSdkVersion',TYPE_INT_DEC,24),a('targetSdkVersion',TYPE_INT_DEC,32)],[]),
        ('application',app_attrs,[
            ('activity',[
                a('name',TYPE_STRING,ACTIVITY),
                a('exported',TYPE_INT_BOOLEAN,True),
                a('screenOrientation',TYPE_INT_DEC,1), # portrait
            ],[
                ('intent-filter',[],[
                    ('action',[a('name',TYPE_STRING,'android.intent.action.MAIN')],[]),
                    ('category',[a('name',TYPE_STRING,'android.intent.category.LAUNCHER')],[]),
                ]),
            ]),
        ]),
    ])
    def walk_attrs(node):
        yield from node[1]
        for child in node[2]: yield from walk_attrs(child)
    mapped_names=sorted({name for ns,name,*_ in walk_attrs(root) if ns==ANDROID_NS},key=RID.__getitem__)
    strings=list(mapped_names)
    index={v:i for i,v in enumerate(strings)}
    def intern(s):
        if s is None: return NO_INDEX
        if s not in index: index[s]=len(strings); strings.append(s)
        return index[s]
    ns_uri=intern(ANDROID_NS); ns_prefix=intern('android')
    def intern_node(node):
        tag, attrs, children=node
        intern(tag)
        for ns,k,typ,v in attrs:
            intern(ns); intern(k)
            if typ==TYPE_STRING: intern(v)
        for child in children: intern_node(child)
    intern_node(root)
    def node_chunk(kind,line,extension):
        return chunk(kind,p('II',line,NO_INDEX),extension)
    ns_start=node_chunk(RES_XML_START_NAMESPACE,1,p('II',ns_prefix,ns_uri))
    ns_end=node_chunk(RES_XML_END_NAMESPACE,11,p('II',ns_prefix,ns_uri))
    def encode_attr(attr):
        ns,name,typ,val=attr
        raw=intern(val) if typ==TYPE_STRING else NO_INDEX
        if typ==TYPE_STRING: data=raw
        elif typ==TYPE_INT_BOOLEAN: data=0xffffffff if val else 0
        else: data=int(val)
        return p('IIIHBBI',intern(ns),intern(name),raw,8,0,typ,data)
    def encode_node(node, line=1):
        tag,attrs,children=node
        # Android framework styleable lookup requires namespaced resource attrs
        # in ascending ID order. Non-resource attrs (e.g. package) are last.
        attrs=sorted(attrs,key=lambda a:(RID[a[1]] if a[0]==ANDROID_NS else 0xffffffff,a[1]))
        encoded=b''.join(map(encode_attr,attrs))
        ext=p('IIHHHHHH',NO_INDEX,intern(tag),20,20,len(attrs),0,0,0)
        start=node_chunk(RES_XML_START_ELEMENT,line,ext+encoded)
        inner=b''.join(encode_node(child,line+1) for child in children)
        end=node_chunk(RES_XML_END_ELEMENT,line,p('II',NO_INDEX,intern(tag)))
        return start+inner+end
    xml_nodes=ns_start+encode_node(root)+ns_end
    map_chunk=chunk(RES_XML_RESOURCE_MAP,b'',p('I'*len(mapped_names),*[RID[name] for name in mapped_names]))
    return chunk(RES_XML,b'',string_pool(strings)+map_chunk+xml_nodes)

def parse_manifest(data):
    """Independent structural decoder to validate generated AXML values and tree."""
    def read(fmt,pos): return st.unpack_from('<'+fmt,data,pos)
    def get_header(pos):
        kind,hs,size=read('HHI',pos)
        assert hs>=8 and size>=hs and pos+size<=len(data) and size%4==0,(kind,hs,size,pos)
        return kind,hs,size
    kind,hs,size=get_header(0)
    assert (kind,hs,size)==(RES_XML,8,len(data))
    pos=8; strings=None; mapping={}; stack=[]; root=None; namespaces=[]
    def value(i): return None if i==NO_INDEX else strings[i]
    def read_length(pos):
        b=data[pos]
        return (((b&127)<<8)|data[pos+1],pos+2) if b&128 else (b,pos+1)
    while pos<len(data):
        kind,hs,size=get_header(pos)
        if kind==RES_STRING_POOL:
            n,styles,flags,start,styles_start=read('IIIII',pos+8)
            assert hs==28 and flags&0x100 and not styles and not styles_start
            offsets=read('I'*n,pos+hs)
            strings=[]
            for off in offsets:
                l1,q=read_length(pos+start+off); l2,q=read_length(q)
                s=data[q:q+l2].decode('utf-8')
                assert data[q+l2]==0 and len(s.encode('utf-16le'))//2==l1
                strings.append(s)
        elif kind==RES_XML_RESOURCE_MAP:
            assert hs==8 and strings
            mapping={strings[i]:r for i,r in enumerate(read('I'*((size-hs)//4),pos+hs))}
        elif kind in (RES_XML_START_NAMESPACE,RES_XML_END_NAMESPACE):
            assert hs==16 and size==24
            prefix,uri=map(value,read('II',pos+hs))
            if kind==RES_XML_START_NAMESPACE: namespaces.append((prefix,uri))
            else: assert namespaces.pop()==(prefix,uri)
        elif kind==RES_XML_START_ELEMENT:
            assert hs==16 and strings and namespaces
            nsidx,nameidx,astart,asz,cnt,idindex,clindex,stindex=read('IIHHHHHH',pos+hs)
            assert astart==asz==20 and size==hs+astart+asz*cnt
            attrs={}; ids=[]
            for i in range(cnt):
                attrpos=pos+hs+astart+asz*i
                ai,an,raw,sz,zero,typ,dat=read('IIIHBBI',attrpos)
                assert sz==8 and zero==0
                ns,name=value(ai),value(an)
                if ns==ANDROID_NS: 
                    assert mapping[name]==RID[name]
                    ids.append(mapping[name])
                assert (ns,name) not in attrs
                if typ==TYPE_STRING:
                    assert value(raw)==value(dat)
                    val=value(dat)
                else:
                    assert raw==NO_INDEX
                    val={TYPE_INT_BOOLEAN:lambda n:'true' if n else 'false',TYPE_REFERENCE:lambda n:f'@0x{n:08x}',TYPE_INT_DEC:str}[typ](dat)
                attrs[f'{{{ns}}}{name}' if ns else name]=val
            assert ids==sorted(ids)
            node=Element(value(nameidx),attrs)
            if stack: stack[-1].append(node)
            else:
                assert root is None; root=node
            stack.append(node)
        elif kind==RES_XML_END_ELEMENT:
            assert hs==16 and size==24 and stack
            ns,tag=map(value,read('II',pos+hs))
            assert stack.pop().tag==tag and ns is None
        else: raise AssertionError('Unknown chunk type '+hex(kind))
        pos+=size
    assert root is not None and pos==len(data) and not stack and not namespaces
    return root

def validate(data, package, label):
    root=parse_manifest(data); a=lambda k:f'{{{ANDROID_NS}}}{k}'
    assert root.tag=='manifest' and root.attrib['package']==package
    version_code, version_name = version_for(package)
    assert root.get(a('versionCode'))==str(version_code) and root.get(a('versionName'))==version_name
    sdk=root.find('uses-sdk')
    assert sdk.get(a('minSdkVersion'))=='24' and sdk.get(a('targetSdkVersion'))=='32'
    app=root.find('application')
    assert app.get(a('label'))==label and app.get(a('allowBackup'))=='false' and app.get(a('hardwareAccelerated'))=='true'
    activity=app.find('activity')
    assert activity.get(a('name'))==ACTIVITY and activity.get(a('exported'))=='true' and activity.get(a('screenOrientation'))=='1'
    assert activity.find('intent-filter/action').get(a('name'))=='android.intent.action.MAIN'
    assert activity.find('intent-filter/category').get(a('name'))=='android.intent.category.LAUNCHER'
    assert not any(n.tag.startswith('uses-permission') for n in root.iter())
    return root

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('game',choices=ENTRIES)
    ap.add_argument('output',type=Path)
    ap.add_argument('--icon-resource',type=lambda s:int(s,0))
    args=ap.parse_args()
    package,label=ENTRIES[args.game]
    manifest=build_manifest(package,label,args.icon_resource)
    decoded=validate(manifest,package,label)
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_bytes(manifest)
    register_namespace('android',ANDROID_NS)
    print('OK:', args.output, len(manifest),'bytes')
    print(tostring(decoded,encoding='unicode'))
if __name__=='__main__': main()
