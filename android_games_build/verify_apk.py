#!/usr/bin/env python3
"""Independent, SDK-free structural checks for the two NX Arcade APKs.

Does not replace Android PackageManager/ART, apksigner, or real-device testing.
The v2 signer is independently responsible for cryptographic verification.
"""
from __future__ import annotations
import hashlib, struct, sys, zipfile, zlib, re, json
from pathlib import Path, PurePosixPath
from dataclasses import dataclass, field

EXPECTED = {
    "com.nxarcade.littleworlds": ("微光游乐场", Path(__file__).resolve().parent.parent / "dist"),
    "com.nxarcade.littleworlds.preview": ("微光游乐场·预览", Path(__file__).resolve().parent.parent / "dist"),
}
ANDROID = "http://schemas.android.com/apk/res/android"
ACTIVITY = "com.nxarcade.shell.MainActivity"
NO = 0xFFFFFFFF

def ck(test, what):
    if not test:
        raise ValueError(what)

def u16(d,o): return struct.unpack_from("<H",d,o)[0]
def u32(d,o): return struct.unpack_from("<I",d,o)[0]
def u64(d,o): return struct.unpack_from("<Q",d,o)[0]
def s16(d,o): return struct.unpack_from("<h",d,o)[0]
def align4(n): return (n+3)&~3

def uleb(d,o):
    result=0
    for shift in range(0,35,7):
        ck(o<len(d),"Truncated ULEB128")
        v=d[o]; o+=1; result|=(v&127)<<shift
        if v<128: return result,o
    raise ValueError("Invalid ULEB128")

def len8(d,o):
    x=d[o]; o+=1
    if x&128: x=((x&127)<<8)|d[o]; o+=1
    return x,o

def len16(d,o):
    x=u16(d,o); o+=2
    if x&0x8000: x=((x&0x7fff)<<16)|u16(d,o); o+=2
    return x,o

def stringpool(d,off,head,end):
    ck(head>=28,"Truncated XML string pool")
    n,sty,flags,start,styles=struct.unpack_from("<5I",d,off+8)
    ck(off+head+4*(n+sty)<=end,"String pool offset array out of bounds")
    ck(off+start<=end,"String data offset out of bounds")
    strings=[]
    for i in range(n):
        p=off+start+u32(d,off+head+i*4)
        if flags&256:
            nch,p=len8(d,p); nb,p=len8(d,p)
            ck(p+nb<end and d[p+nb]==0,"Broken UTF-8 string pool entry")
            text=d[p:p+nb].decode("utf-8")
            ck(len(text.encode("utf-16-le"))//2==nch,"Wrong UTF-16 length for UTF-8 pool string")
        else:
            nch,p=len16(d,p)
            ck(p+2*nch+2<=end and d[p+2*nch:p+2*nch+2]==b"\0\0","Broken UTF-16 string pool entry")
            text=d[p:p+2*nch].decode("utf-16-le")
        strings.append(text)
    return strings

RES_IDS={
 "label":0x01010001, "name":0x01010003, "exported":0x01010010,
 "screenOrientation":0x0101001e, "versionCode":0x0101021b,
 "versionName":0x0101021c, "minSdkVersion":0x0101020c,
 "targetSdkVersion":0x01010270,
}

@dataclass
class XmlNode:
    name: str
    attrs: dict
    children: list=field(default_factory=list)
    def a(self,name,ns=ANDROID,default=None): return self.attrs.get((ns,name),default)
    def childs(self,name): return [n for n in self.children if n.name==name]
    def one(self,name):
        vals=self.childs(name)
        ck(len(vals)==1,f"Expected exactly one <{name}>")
        return vals[0]

def parse_manifest(d):
    ck(len(d)>=8 and u16(d,0)==3 and u16(d,2)==8 and u32(d,4)==len(d),"Not a complete binary Android XML document")
    strings=[]; resources=[]; stack=[]; roots=[]; namespaces=[]
    def st(i): return None if i==NO else strings[i]
    off=8
    while off<len(d):
        ck(off+8<=len(d),"Truncated XML chunk header")
        kind,head,size=struct.unpack_from("<HHI",d,off)
        end=off+size
        ck(8<=head<=size and size%4==0 and end<=len(d),"Invalid binary XML chunk size")
        if kind==1:
            ck(not strings,"Duplicate XML string pool")
            strings=stringpool(d,off,head,end)
        elif kind==0x0180:
            ck((size-head)%4==0,"Resource map not uint32 aligned")
            resources=list(struct.unpack_from("<"+"I"*((size-head)//4),d,off+head))
            ck(len(resources)<=len(strings),"Resource map exceeds XML string pool")
        elif kind in (0x0100,0x0101):
            ck(head>=16 and off+head+8<=end,"Truncated XML namespace")
            pair=(st(u32(d,off+head)),st(u32(d,off+head+4)))
            if kind==0x0100: namespaces.append(pair)
            else:
                ck(pair in namespaces,"Namespace close without matching open")
                namespaces.remove(pair)
        elif kind==0x0102:
            ext=off+head
            ck(head>=16 and ext+20<=end,"Truncated start-element extension")
            ns,name=st(u32(d,ext)),st(u32(d,ext+4))
            astart,asize,acount,idi,cli,sti=struct.unpack_from("<6H",d,ext+8)
            ck(astart>=20 and asize>=20 and ext+astart+asize*acount<=end,"Attribute array out of bounds")
            attrs={}
            for i in range(acount):
                p=ext+astart+asize*i
                ai,ni,raw=u32(d,p),u32(d,p+4),u32(d,p+8)
                ans,an=st(ai),st(ni)
                vs,res0,vt,v=struct.unpack_from("<HBBI",d,p+12)
                ck(vs==8 and res0==0,"Malformed XML typed value")
                if ans==ANDROID and an in RES_IDS:
                    ck(ni<len(resources) and resources[ni]==RES_IDS[an],
                       f"Incorrect Android resource ID for android:{an}")
                if vt==3: value=st(v)
                elif vt==0x12: value=bool(v)
                elif vt in (0x10,0x11): value=v
                else: value=st(raw) if raw!=NO else v
                ck((ans,an) not in attrs,"Duplicate XML attribute")
                attrs[(ans,an)]=value
            node=XmlNode(name,attrs)
            if stack: stack[-1].children.append(node)
            else: roots.append(node)
            stack.append(node)
        elif kind==0x0103:
            ck(stack and head>=16 and off+head+8<=end,"Unmatched end-element")
            name=st(u32(d,off+head+4))
            ck(stack.pop().name==name,"Mismatched XML element")
        elif kind==0x0104: pass
        else: raise ValueError(f"Unexpected XML chunk 0x{kind:04x}")
        off=end
    ck(not stack and not namespaces and len(roots)==1,"Incomplete XML tree")
    return roots[0]

def version_for(package):
    return (16011, "16.0-preview.11") if package.endswith(".preview") else (16, "16.0")

def validate_manifest(d):
    root=parse_manifest(d)
    ck(root.name=="manifest","Root element is not <manifest>")
    package=root.a("package",None)
    ck(package in EXPECTED,f"Unexpected app package: {package}")
    code,name=version_for(package)
    ck(root.a("versionCode")==code and root.a("versionName")==name,"Manifest version information is incorrect")
    sdk=root.one("uses-sdk")
    ck(sdk.a("minSdkVersion")==24,"Minimum SDK is not Android API 24")
    ck(sdk.a("targetSdkVersion")==32,"Target SDK is not Android API 32")
    ck(not any(n.name.startswith("uses-permission") for n in root.children),"App requests permissions; offline wrapper should need none")
    app=root.one("application")
    ck(app.a("label")==EXPECTED[package][0],"Incorrect application label")
    ck(app.a("allowBackup",default=False)==False,"allowBackup unexpectedly enabled")
    act=app.one("activity")
    ck(act.a("name")==ACTIVITY,"Launcher activity incorrect")
    ck(act.a("exported") is True,"Launcher activity not exported")
    ck(act.a("screenOrientation",default=1)==1,"Launcher not portrait")
    itf=act.one("intent-filter")
    ck(any(n.a("name")=="android.intent.action.MAIN" for n in itf.childs("action")),"Missing MAIN action")
    ck(any(n.a("name")=="android.intent.category.LAUNCHER" for n in itf.childs("category")),"Missing LAUNCHER category")
    return package

def validate_dex(d):
    ck(len(d)>=112 and d[:8]==b"dex\n035\0","classes.dex not expected v035 Dalvik file")
    ck(zlib.adler32(d[12:])&0xffffffff==u32(d,8),"DEX Adler32 mismatch")
    ck(hashlib.sha1(d[32:]).digest()==d[12:32],"DEX SHA1 mismatch")
    fs,hs,endian=u32(d,32),u32(d,36),u32(d,40)
    ck(fs==len(d) and hs==112 and endian==0x12345678,"Invalid DEX header sizes/endian")
    mapoff=u32(d,52)
    datan,datao=u32(d,104),u32(d,108)
    ck(datao%4==0 and datao+datan==fs,"DEX data section incorrectly sized")
    ck(datao<=mapoff<fs and mapoff%4==0,"Invalid DEX map offset")
    fixed=[("string_ids",0x0001,56,4),("type_ids",0x0002,64,4),("proto_ids",0x0003,72,12),("field_ids",0x0004,80,8),("method_ids",0x0005,88,8),("class_defs",0x0006,96,32)]
    desc={}; fixedmap={0x0000:(1,0)}
    for name,typ,h,width in fixed:
        count,off=u32(d,h),u32(d,h+4); desc[name]=(count,off)
        ck((count==0 and off==0) or (count>0 and off>=112 and off%4==0 and off+count*width<=datao),f"Invalid DEX {name} range")
        if count: fixedmap[typ]=(count,off)
    mapsize=u32(d,mapoff); ck(mapoff+4+mapsize*12<=fs,"DEX map truncated")
    entries={}
    for i in range(mapsize):
        typ,unused,count,off=struct.unpack_from("<HHII",d,mapoff+4+i*12)
        ck(typ not in entries and unused==0 and count>0 and off<fs,"Invalid or duplicate DEX map item")
        ck(not entries or off>list(entries.values())[-1][1],"DEX map not strictly sorted by offset")
        entries[typ]=(count,off)
    for typ,val in fixedmap.items(): ck(entries.get(typ)==val,f"DEX map disagrees with header item 0x{typ:04x}")
    ck(entries.get(0x1000)==(1,mapoff),"DEX map does not include itself")
    n,off=desc["string_ids"]; strings=[]
    for i in range(n):
        p=u32(d,off+i*4); ck(datao<=p<fs,"DEX string data points outside data")
        charcount,p=uleb(d,p); e=d.index(b"\0",p)
        # Our wrapper intentionally uses only ASCII strings/descriptors.
        value=d[p:e].decode("utf-8")
        ck(len(value.encode("utf-16-le"))//2==charcount,"DEX string length mismatch")
        strings.append(value)
    ck(strings==sorted(set(strings)),"DEX string IDs unsorted or duplicated")
    n,off=desc["type_ids"]; type_idx=[u32(d,off+4*i) for i in range(n)]
    ck(type_idx==sorted(set(type_idx)) and all(i<len(strings) for i in type_idx),"DEX type IDs invalid or unsorted")
    types=[strings[i] for i in type_idx]
    def typelist(o):
        if o==0:return []
        ck(datao<=o and o%4==0 and o+4<=fs,"Invalid DEX type_list offset")
        n=u32(d,o); ck(o+4+2*n<=fs,"Truncated DEX type_list")
        arr=[u16(d,o+4+2*i) for i in range(n)]
        ck(all(i<len(types) for i in arr),"Bad type_list type_idx")
        return arr
    n,off=desc["proto_ids"]; protos=[]; pkeys=[]
    for i in range(n):
        short,ret,argoff=struct.unpack_from("<III",d,off+12*i)
        ck(short<len(strings) and ret<len(types),"DEX proto index out of bounds")
        args=typelist(argoff)
        pkeys.append((ret,tuple(args))); protos.append((types[ret],tuple(types[x] for x in args)))
        shorty=lambda t: t[0] if t[0] not in "[L" else "L"
        ck(strings[short]==shorty(types[ret])+''.join(shorty(types[x]) for x in args),"Invalid DEX shorty descriptor")
    ck(pkeys==sorted(set(pkeys)),"DEX proto IDs unsorted or duplicated")
    n,off=desc["field_ids"]; fields=[]; fkeys=[]
    for i in range(n):
        c,t,nam=struct.unpack_from("<HHI",d,off+8*i)
        ck(c<len(types) and t<len(types) and nam<len(strings),"DEX field ID index out of bounds")
        fields.append((types[c],strings[nam],types[t]));fkeys.append((c,nam,t))
    ck(fkeys==sorted(set(fkeys)),"DEX field IDs unsorted or duplicated")
    n,off=desc["method_ids"]; methods=[]; mkeys=[]
    for i in range(n):
        c,p,nam=struct.unpack_from("<HHI",d,off+8*i)
        ck(c<len(types) and p<len(protos) and nam<len(strings),"DEX method ID index out of bounds")
        methods.append((types[c],strings[nam],protos[p]));mkeys.append((c,nam,p))
    ck(mkeys==sorted(set(mkeys)),"DEX method IDs unsorted or duplicated")
    n,off=desc["class_defs"]; ck(n==1,"Expected exactly one Activity class in DEX")
    cls,flags,sup,interfaces,source,annotations,data,static_values=struct.unpack_from("<8I",d,off)
    wrapper="L"+ACTIVITY.replace(".","/")+";"
    ck(cls<len(types) and sup<len(types) and types[cls]==wrapper and types[sup]=="Landroid/app/Activity;","DEX wrapper class/superclass mismatch")
    ck(flags&1 and not (flags&0x400),"DEX launcher class must be public and concrete")
    ck(datao<=data<fs,"Invalid DEX class_data pointer")
    o=data; sizes=[]
    for i in range(4): count,o=uleb(d,o); sizes.append(count)
    ck(sizes[2]>=1 and sizes[3]>=1,"DEX missing direct/virtual methods")
    for count in sizes[:2]:
        idx=0
        for i in range(count):
            diff,o=uleb(d,o); acc,o=uleb(d,o); idx+=diff
            ck(idx<len(fields) and fields[idx][0]==wrapper,"DEX encoded field does not belong to wrapper")
            ck(i==0 or diff>0,"Duplicate encoded field")
    declared=[]
    code_calls={}
    code_strings={}
    for count in sizes[2:]:
        idx=0
        for i in range(count):
            diff,o=uleb(d,o); acc,o=uleb(d,o); code,o=uleb(d,o); idx+=diff
            ck(idx<len(methods) and methods[idx][0]==wrapper,"DEX encoded method does not belong to wrapper")
            ck(i==0 or diff>0,"Duplicate encoded method")
            method=methods[idx]
            ck(datao<=code and code%4==0 and code+16<=fs,"Invalid DEX code offset")
            regs,ins,outs,tries,dbg,nwords=struct.unpack_from("<4H2I",d,code)
            ck(regs>=ins and code+16+2*nwords<=fs and nwords>0,"DEX code item truncated")
            arity=len(method[2][1])+sum(t in ("J","D") for t in method[2][1])+(0 if acc&8 else 1)
            ck(ins==arity,"DEX register input count mismatches method signature")
            words=struct.unpack_from("<"+"H"*nwords,d,code+16)
            calls,strrefs=check_instructions(words,regs,outs,methods,fields,types,strings)
            code_calls[method[1]]=calls;code_strings[method[1]]=strrefs;declared.append(method)
    ck((wrapper,"<init>",("V",())) in declared,"DEX Activity constructor not defined")
    ck((wrapper,"onCreate",("V",("Landroid/os/Bundle;",))) in declared,"DEX Activity onCreate(Bundle) not defined")
    needed=[
       ("Landroid/app/Activity;","<init>"), ("Landroid/app/Activity;","onCreate"),
       ("Landroid/webkit/WebView;","<init>"), ("Landroid/webkit/WebView;","loadUrl"),
       ("Landroid/webkit/WebView;","getSettings"), ("Landroid/webkit/WebSettings;","setJavaScriptEnabled"),
       ("Landroid/webkit/WebSettings;","setDomStorageEnabled"),
    ]
    allcalls={(c[0],c[1]) for calls in code_calls.values() for c in calls}
    for m in needed: ck(m in allcalls,f"DEX misses wrapper call: {m}")
    ck(any(c[1]=="setContentView" for c in code_calls["onCreate"]),"DEX onCreate does not attach WebView")
    ck("file:///android_asset/index.html" in code_strings["onCreate"],"DEX does not load bundled local index")
    return {"dex_methods":len(declared),"dex_method_refs":len(methods),"dex_instructions":sum(len(x) for x in code_calls.values())}

def check_instructions(w,regs,outs,methods,fields,types,strings):
    """Strict decode of small wrapper's instruction subset; no verifier type lattice."""
    o=0; starts=set(); branches=[]; calls=[]; strrefs=[]
    def reg(r): ck(r<regs,f"Instruction register v{r} exceeds registers_size {regs}")
    def need(n): ck(o+n<=len(w),"Truncated DEX instruction")
    while o<len(w):
        starts.add(o);ins=w[o]; op=ins&255; a=ins>>8; lo=a&15; hi=a>>4
        if op in (0x00,0x0e): size=1
        elif op in (1,4,7): reg(lo);reg(hi);size=1
        elif op in (2,5,8): need(2);reg(a);reg(w[o+1]);size=2
        elif op in (3,6,9): need(3);reg(w[o+1]);reg(w[o+2]);size=3
        elif op in (0x0a,0x0b,0x0c,0x0d,0x0f,0x10,0x11,0x1d,0x1e,0x27): reg(a);size=1
        elif op==0x12: reg(lo); size=1
        elif op in (0x13,0x15,0x16,0x19): need(2);reg(a);size=2
        elif op in (0x14,0x17): need(3);reg(a);size=3
        elif op==0x18: need(5);reg(a);size=5
        elif op in (0x1a,0x1b):
            size=2 if op==0x1a else 3;need(size);reg(a)
            idx=w[o+1]+(w[o+2]*65536 if size==3 else 0); ck(idx<len(strings),"Bad const-string index");strrefs.append(strings[idx])
        elif op in (0x1c,0x1f,0x22):
            need(2);reg(a);ck(w[o+1]<len(types),"Bad type index");size=2
        elif op in (0x20,0x23):
            need(2);reg(lo);reg(hi);ck(w[o+1]<len(types),"Bad type index");size=2
        elif op in range(0x52,0x60):
            need(2);reg(lo);reg(hi);ck(w[o+1]<len(fields),"Bad field index");size=2
        elif op in range(0x60,0x6e):
            need(2);reg(a);ck(w[o+1]<len(fields),"Bad static field index");size=2
        elif op in range(0x6e,0x73):
            need(3);n=hi; idx=w[o+1]; ck(idx<len(methods) and n<=5 and n<=outs,"Invalid invoke method index/argument count")
            rr=[w[o+2]&15,(w[o+2]>>4)&15,(w[o+2]>>8)&15,w[o+2]>>12,lo]
            for r in rr[:n]:reg(r)
            m=methods[idx];expected=len(m[2][1])+sum(t in ("J","D") for t in m[2][1])+(0 if op==0x71 else 1)
            ck(n==expected,"Invoke argument count mismatches prototype")
            calls.append(m);size=3
        elif op in range(0x74,0x79):
            need(3);idx=w[o+1];start=w[o+2];ck(idx<len(methods) and a<=outs and start+a<=regs,"Invalid invoke/range")
            m=methods[idx];expected=len(m[2][1])+sum(t in ("J","D") for t in m[2][1])+(0 if op==0x77 else 1)
            ck(a==expected,"Invoke/range argument count mismatches prototype")
            calls.append(m);size=3
        elif 0x32<=op<=0x3d:
            need(2);reg(lo if op<0x38 else a)
            if op<0x38:reg(hi)
            delta=struct.unpack("<h",struct.pack("<H",w[o+1]))[0];branches.append(o+delta);size=2
        elif op==0x28:
            delta=struct.unpack("b",bytes([a]))[0];branches.append(o+delta);size=1
        elif op==0x29:
            need(2); branches.append(o+struct.unpack("<h",struct.pack("<H",w[o+1]))[0]);size=2
        elif op==0x2a:
            need(3);branches.append(o+struct.unpack("<i",struct.pack("<HH",w[o+1],w[o+2]))[0]);size=3
        elif op in range(0x90,0xb0):
            need(2);reg(a);reg(w[o+1]&255);reg(w[o+1]>>8);size=2
        elif op in range(0xb0,0xd0):
            reg(lo);reg(hi);size=1
        elif op in range(0xd0,0xd8):
            need(2);reg(lo);reg(hi);size=2
        elif op in range(0xd8,0xe3):
            need(2);reg(a);reg(w[o+1]&255);size=2
        else:
            raise ValueError(f"Unrecognised wrapper opcode 0x{op:02x} at code unit {o}")
        o+=size
    ck(o==len(w),"Instructions do not exactly fill DEX code_item")
    ck(all(t in starts for t in branches),"Branch points into middle/outside of instruction")
    ck(w[-1]&255 in (0x0e,0x0f,0x10,0x11,0x27,0x28),"Wrapper method does not end in return/throw/goto")
    return calls,strrefs

def check_v2(apk):
    # Find EOCD and validate declared central directory before parsing signing block.
    e=apk.rfind(b"PK\x05\x06",max(0,len(apk)-65557))
    ck(e>=0 and e+22+u16(apk,e+20)==len(apk),"Malformed ZIP EOCD")
    ck(u16(apk,e+4)==u16(apk,e+6)==0,"Split ZIP not supported")
    cd=u32(apk,e+16); cds=u32(apk,e+12)
    ck(cd+cds==e and apk[cd:cd+4]==b"PK\x01\x02","ZIP central directory offset mismatch")
    ck(cd>=32 and apk[cd-16:cd]==b"APK Sig Block 42","Missing APK Signing Block")
    blocksize=u64(apk,cd-24); start=cd-blocksize-8
    ck(start>=0 and u64(apk,start)==blocksize and blocksize>=24,"APK Signing Block size mismatch")
    offset=start+8; end=cd-24; vals={}
    while offset<end:
        ck(offset+8<=end,"Truncated signing pair size")
        n=u64(apk,offset);offset+=8
        ck(n>=4 and offset+n<=end,"Malformed signing block pair")
        ident=u32(apk,offset); ck(ident not in vals,"Duplicate signing ID")
        vals[ident]=apk[offset+4:offset+n];offset+=n
    ck(offset==end and 0x7109871a in vals,"No v2 signature ID 0x7109871a")
    v2=vals[0x7109871a]
    def lp(buf,off):
        ck(off+4<=len(buf),"Truncated v2 length")
        n=u32(buf,off);start=off+4;end=start+n
        ck(end<=len(buf),"Truncated v2 length-prefixed value")
        return buf[start:end],end
    signers,p=lp(v2,0);ck(p==len(v2) and len(signers)>0,"Malformed v2 signer list")
    count=0;p=0
    while p<len(signers):
        signer,p=lp(signers,p);s=0
        sd,s=lp(signer,s);sigs,s=lp(signer,s);pub,s=lp(signer,s)
        ck(s==len(signer) and all((sd,sigs,pub)),"Malformed v2 signer")
        digests,t=lp(sd,0);certs,t=lp(sd,t);attrs,t=lp(sd,t)
        ck(t==len(sd) and digests and certs,"Malformed v2 signed data")
        # All signature/digest algorithms in the two lists must match in order.
        def records(blob):
            o=0;result=[]
            while o<len(blob):
                rec,o=lp(blob,o);ck(len(rec)>=8,"Truncated signature/digest record")
                algo=u32(rec,0);value,p2=lp(rec,4);ck(p2==len(rec) and value,"Invalid signature/digest record")
                result.append((algo,value))
            return result
        dr,sr=records(digests),records(sigs)
        ck([x[0] for x in dr]==[x[0] for x in sr],"v2 signature/digest algorithm lists differ")
        ck(any(x[0] in (0x0101,0x0102,0x0103,0x0104,0x0201,0x0202,0x0301) for x in dr),"No supported v2 signature algorithm")
        cert,c=lp(certs,0);ck(cert[:1]==b"\x30" and pub[:1]==b"\x30","Certificate or public key not DER SEQUENCE")
        while c<len(certs): _,c=lp(certs,c)
        count+=1
    ck(count>0,"No v2 signing identity")
    return {"signing_block_bytes":blocksize+8,"v2_signers":count}

def check_assets(z,package):
    label,base=EXPECTED[package]
    expect={f.relative_to(base).as_posix():f for f in base.rglob("*") if f.is_file()}
    assets={n.removeprefix("assets/") for n in z.namelist() if n.startswith("assets/") and not n.endswith("/")}
    ck(set(expect)==assets,"Asset set mismatch: missing="+", ".join(sorted(set(expect)-assets))+" extra="+", ".join(sorted(assets-set(expect))))
    for n in expect:
        ck(z.read("assets/"+n)==expect[n].read_bytes(),f"Packaged asset differs from original game: {n}")
    html=z.read("assets/index.html").decode()
    ck(not re.search(r'(?:src|href)=["\']https?://',html,re.I),"Game HTML includes external HTTP asset dependencies")
    for n in assets:
        if n.endswith((".js",".css",".html")):
            content=z.read("assets/"+n).decode("utf8")
            paths=re.findall(r'''(?:src|href)\s*=\s*["']([^"']+)["']|url\(\s*["']?([^"')]+)''',content)
            for pair in paths:
                value=next((v for v in pair if v),"").strip()
                if value.startswith(("data:","#","mailto:","blob:","/","http:","https:")) or "${" in value:continue
                if not re.search(r"\.(?:png|jpg|jpeg|webp|css|js|html|ogg|wav|mp3|woff2?)\b",value,re.I):continue
                path=str(PurePosixPath(n).parent/PurePosixPath(value.split("?")[0].split("#")[0]))
                ck(path in assets,f"Broken local asset reference: {n} → {value}")
    return {"asset_count":len(assets),"original_asset_bytes":sum(x.stat().st_size for x in expect.values())}

def verify(path):
    raw=path.read_bytes()
    with zipfile.ZipFile(path) as z:
        names=z.namelist()
        ck(len(set(names))==len(names),"Duplicate ZIP entries")
        ck(all(not n.startswith("/") and ".." not in PurePosixPath(n).parts for n in names),"Unsafe ZIP file path")
        ck(z.testzip() is None,"ZIP content CRC mismatch")
        ck("AndroidManifest.xml" in names and "classes.dex" in names,"Missing installable APK metadata or compiled code")
        package=validate_manifest(z.read("AndroidManifest.xml"))
        code,name=version_for(package)
        data={"file":str(path),"package":package,"label":EXPECTED[package][0],"version_code":code,"version_name":name,"bytes":len(raw),"min_sdk":24,"target_sdk":32,"permission_count":0,
              "sha256":hashlib.sha256(raw).hexdigest()}
        data.update(validate_dex(z.read("classes.dex")))
        data.update(check_assets(z,package))
        data.update(check_v2(raw))
    return data

if __name__=="__main__":
    if len(sys.argv)<2:sys.exit("Usage: verify_apk.py file.apk [file2.apk ...]")
    failed=False
    for arg in sys.argv[1:]:
        try: print(json.dumps(verify(Path(arg)),indent=2,ensure_ascii=False))
        except Exception as e:
            failed=True;print(f"FAIL {arg}: {type(e).__name__}: {e}",file=sys.stderr)
    sys.exit(1 if failed else 0)
