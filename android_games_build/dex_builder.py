#!/usr/bin/env python3
"""Build an original minimal Dalvik wrapper (DEX 035), no Android SDK required.
All API calls are standard Android framework methods; website assets are local.
"""
from __future__ import annotations
import hashlib
import struct
import zlib
from pathlib import Path

ACT = "Lcom/nxarcade/shell/MainActivity;"
BASE = "Landroid/app/Activity;"
BUNDLE = "Landroid/os/Bundle;"
CONTEXT = "Landroid/content/Context;"
WINDOW = "Landroid/view/Window;"
VIEW = "Landroid/view/View;"
WEB = "Landroid/webkit/WebView;"
SETTINGS = "Landroid/webkit/WebSettings;"
STRING = "Ljava/lang/String;"
ASSET = "file:///android_asset/index.html"

def m(cls, name, ret="V", *params):
    return cls, name, ret, tuple(params)

CTOR = m(ACT, "<init>")
CREATE = m(ACT, "onCreate", "V", BUNDLE)
PAUSE = m(ACT, "onPause")
RESUME = m(ACT, "onResume")
BASE_CTOR = m(BASE, "<init>")
BASE_CREATE = m(BASE, "onCreate", "V", BUNDLE)
BASE_PAUSE = m(BASE, "onPause")
BASE_RESUME = m(BASE, "onResume")
REQUEST_FEATURE = m(BASE, "requestWindowFeature", "Z", "I")
GET_WINDOW = m(BASE, "getWindow", WINDOW)
ADD_FLAGS = m(WINDOW, "addFlags", "V", "I")
GET_DECOR = m(WINDOW, "getDecorView", VIEW)
SYSTEM_UI = m(VIEW, "setSystemUiVisibility", "V", "I")
WEB_CTOR = m(WEB, "<init>", "V", CONTEXT)
GET_SETTINGS = m(WEB, "getSettings", SETTINGS)
SET_JS = m(SETTINGS, "setJavaScriptEnabled", "V", "Z")
SET_DOM = m(SETTINGS, "setDomStorageEnabled", "V", "Z")
SET_FILE = m(SETTINGS, "setAllowFileAccess", "V", "Z")
SET_CONTENT = m(SETTINGS, "setAllowContentAccess", "V", "Z")
SET_MEDIA = m(SETTINGS, "setMediaPlaybackRequiresUserGesture", "V", "Z")
VIEW_KEEP = m(VIEW, "setKeepScreenOn", "V", "Z")
SET_VIEW = m(BASE, "setContentView", "V", VIEW)
LOAD_URL = m(WEB, "loadUrl", "V", STRING)
WEB_PAUSE = m(WEB, "onPause")
WEB_RESUME = m(WEB, "onResume")
TIMERS_PAUSE = m(WEB, "pauseTimers")
TIMERS_RESUME = m(WEB, "resumeTimers")
FIELD = (ACT, "webView", WEB)
METHODS = [CTOR, CREATE, PAUSE, RESUME, BASE_CTOR, BASE_CREATE,
           BASE_PAUSE, BASE_RESUME, REQUEST_FEATURE, GET_WINDOW, ADD_FLAGS,
           GET_DECOR, SYSTEM_UI, WEB_CTOR, GET_SETTINGS, SET_JS, SET_DOM,
           SET_FILE, SET_CONTENT, SET_MEDIA, VIEW_KEEP, SET_VIEW, LOAD_URL,
           WEB_PAUSE, WEB_RESUME, TIMERS_PAUSE, TIMERS_RESUME]

def shorty(ret, params):
    return "".join("L" if t.startswith(("L", "[")) else t for t in [ret, *params])

def p32(x):
    return struct.pack("<I", x)

def uleb(x):
    assert x >= 0
    b = bytearray()
    while x > 127:
        b.append((x & 127) | 128)
        x >>= 7
    b.append(x)
    return bytes(b)

def pad(buf, alignment=4):
    buf.extend(bytes(-len(buf) % alignment))

def build():
    protos = {(r, p) for c, n, r, p in METHODS}
    types = {t for c, n, r, p in METHODS for t in (c, r, *p)}
    types.add(FIELD[2])
    strings = sorted(types | {n for c, n, r, p in METHODS} |
                     {shorty(r, p) for r, p in protos} |
                     {FIELD[1], ASSET})
    assert all(s.isascii() for s in strings)
    si = {x: i for i, x in enumerate(strings)}
    types = sorted(types, key=si.get)
    ti = {x: i for i, x in enumerate(types)}
    protos = sorted(protos, key=lambda p: (ti[p[0]], tuple(ti[t] for t in p[1])))
    pi = {x: i for i, x in enumerate(protos)}
    methods = sorted(METHODS, key=lambda x: (ti[x[0]], si[x[1]], pi[x[2:]]))
    mi = {x: i for i, x in enumerate(methods)}
    assert len(mi) == len(METHODS)

    class ASM:
        def __init__(self):
            self.ins = []
        def add(self, *x):
            assert all(0 <= n <= 0xffff for n in x)
            self.ins.extend(x)
        def invoke(self, op, method, *regs):
            assert len(regs) <= 5 and all(0 <= r < 16 for r in regs)
            a = len(regs)
            c, d, e, f, g = regs + (0,) * (5 - a)
            self.add(op | (g << 8) | (a << 12), mi[method],
                     c | (d << 4) | (e << 8) | (f << 12))
        def virtual(self, method, *regs):
            self.invoke(0x6e, method, *regs)
        def super(self, method, *regs):
            self.invoke(0x6f, method, *regs)
        def direct(self, method, *regs):
            self.invoke(0x70, method, *regs)
        def result(self, reg):
            self.add(0x0c | (reg << 8))
        def const4(self, reg, n):
            assert -8 <= n <= 7 and reg < 16
            self.add(0x12 | (reg << 8) | ((n & 15) << 12))
        def const16(self, reg, n):
            assert -32768 <= n <= 32767
            self.add(0x13 | (reg << 8), n & 0xffff)
        def new(self, reg, klass):
            self.add(0x22 | (reg << 8), ti[klass])
        def iput(self, val, obj):
            self.add(0x5b | (val << 8) | (obj << 12), 0)  # sole field_id = 0
        def iget(self, val, obj):
            self.add(0x54 | (val << 8) | (obj << 12), 0)
        def string(self, reg, val):
            self.add(0x1a | (reg << 8), si[val])
        def if_eqz(self, reg):
            pos = len(self.ins)
            self.add(0x38 | (reg << 8), 0)
            return pos
        def patch(self, branch, target):
            self.ins[branch + 1] = (target - branch) & 0xffff
        def ret(self):
            self.add(0x0e)
        def code(self, registers, ins_size, outs_size):
            return struct.pack("<HHHHII", registers, ins_size, outs_size,
                               0, 0, len(self.ins)) + struct.pack("<" + "H"*len(self.ins),
                                                                  *self.ins)

    a = ASM()
    a.direct(BASE_CTOR, 0)
    a.ret()
    ctor_asm = a.code(registers=1, ins_size=1, outs_size=1)

    # onCreate(): registers v0 WebView (temporarily Window),
    # v1 WebSettings/View/String, v2 constant, v3 this, v4 saved Bundle.
    a = ASM()
    a.super(BASE_CREATE, 3, 4)
    a.const4(2, 1)
    a.virtual(REQUEST_FEATURE, 3, 2)  # FEATURE_NO_TITLE, before creating content
    a.virtual(GET_WINDOW, 3)
    a.result(0)
    a.const16(2, 1024)                # FLAG_FULLSCREEN
    a.virtual(ADD_FLAGS, 0, 2)
    a.virtual(GET_DECOR, 0)
    a.result(1)
    a.const16(2, 5894)                # immersive sticky + layout/fullscreen flags
    a.virtual(SYSTEM_UI, 1, 2)
    a.new(0, WEB)
    a.direct(WEB_CTOR, 0, 3)
    a.iput(0, 3)
    a.virtual(GET_SETTINGS, 0)
    a.result(1)
    a.const4(2, 1)
    for method in [SET_JS, SET_DOM, SET_MEDIA]:
        a.virtual(method, 1, 2)
    a.virtual(VIEW_KEEP, 0, 2)
    a.const4(2, 0)
    for method in [SET_FILE, SET_CONTENT]:
        a.virtual(method, 1, 2)
    a.virtual(SET_VIEW, 3, 0)
    a.string(1, ASSET)
    a.virtual(LOAD_URL, 0, 1)
    a.ret()
    create_asm = a.code(registers=5, ins_size=2, outs_size=2)

    def make_lifecycle(super_call, lifecycle, timers):
        a = ASM()
        a.super(super_call, 1)
        a.iget(0, 1)
        branch = a.if_eqz(0)
        a.virtual(lifecycle, 0)
        a.virtual(timers, 0)
        a.patch(branch, len(a.ins))
        a.ret()
        return a.code(registers=2, ins_size=1, outs_size=1)

    code_blobs = {
        CTOR: ctor_asm,
        CREATE: create_asm,
        PAUSE: make_lifecycle(BASE_PAUSE, WEB_PAUSE, TIMERS_PAUSE),
        RESUME: make_lifecycle(BASE_RESUME, WEB_RESUME, TIMERS_RESUME),
    }

    # Fixed-length IDs and class definition have no relocations other than
    # data offsets which we patch once all variable-sized items are written.
    header_size = 0x70
    string_ids_off = header_size
    type_ids_off = string_ids_off + len(strings)*4
    proto_ids_off = type_ids_off + len(types)*4
    field_ids_off = proto_ids_off + len(protos)*12
    method_ids_off = field_ids_off + 8
    class_defs_off = method_ids_off + len(methods)*8
    data_off = class_defs_off + 32
    assert data_off % 4 == 0
    buf = bytearray(data_off)
    map_items = [(0x0000, 1, 0),
                 (0x0001, len(strings), string_ids_off),
                 (0x0002, len(types), type_ids_off),
                 (0x0003, len(protos), proto_ids_off),
                 (0x0004, 1, field_ids_off),
                 (0x0005, len(methods), method_ids_off),
                 (0x0006, 1, class_defs_off)]

    # type_lists for prototype input argument types. All lists are distinct
    # and valid unboxed descriptors, with no return-only void type.
    param_offs = {(): 0}
    param_lists = sorted({p for r, p in protos if p}, key=lambda p: tuple(ti[t] for t in p))
    pad(buf)
    if param_lists:
        map_items.append((0x1001, len(param_lists), len(buf)))
    for params in param_lists:
        pad(buf)
        param_offs[params] = len(buf)
        buf.extend(p32(len(params)))
        buf.extend(struct.pack("<" + "H"*len(params), *[ti[t] for t in params]))

    # Code items must each start on a four-byte boundary.
    pad(buf)
    map_items.append((0x2001, len(code_blobs), len(buf)))
    code_offs = {}
    for method in sorted(code_blobs, key=mi.get):
        pad(buf)
        code_offs[method] = len(buf)
        buf.extend(code_blobs[method])

    class_data_off = len(buf)
    map_items.append((0x2000, 1, class_data_off))
    # 0 static fields, 1 instance field, 1 direct method, 3 virtual methods
    buf.extend(b"".join(map(uleb, [0, 1, 1, 3, 0, 0x0002])))
    # constructor with ACC_PUBLIC|ACC_CONSTRUCTOR
    buf.extend(uleb(mi[CTOR]) + uleb(0x10001) + uleb(code_offs[CTOR]))
    previous = 0
    for method in sorted([CREATE, PAUSE, RESUME], key=mi.get):
        index = mi[method]
        buf.extend(uleb(index-previous) + uleb(0x0004) + uleb(code_offs[method]))
        previous = index

    # Strings have one-byte character length for all but long inputs (ULEB128
    # automatically handles those), ASCII is a strict subset of DEX MUTF-8.
    map_items.append((0x2002, len(strings), len(buf)))
    string_offs = {}
    for s in strings:
        string_offs[s] = len(buf)
        buf.extend(uleb(len(s)) + s.encode("ascii") + b"\0")

    pad(buf)
    map_off = len(buf)
    map_items.append((0x1000, 1, map_off))
    # Entries sorted on file offsets per DEX specification.
    assert map_items == sorted(map_items, key=lambda v: v[2])
    buf.extend(p32(len(map_items)))
    for typ, count, off in map_items:
        buf.extend(struct.pack("<HHII", typ, 0, count, off))
    file_size = len(buf)

    for i, s in enumerate(strings):
        struct.pack_into("<I", buf, string_ids_off+i*4, string_offs[s])
    for i, t in enumerate(types):
        struct.pack_into("<I", buf, type_ids_off+i*4, si[t])
    for i, (ret, params) in enumerate(protos):
        struct.pack_into("<III", buf, proto_ids_off+i*12,
                         si[shorty(ret,params)], ti[ret], param_offs[params])
    struct.pack_into("<HHI", buf, field_ids_off, ti[FIELD[0]], ti[FIELD[2]], si[FIELD[1]])
    for i, (cl, name, ret, params) in enumerate(methods):
        struct.pack_into("<HHI", buf, method_ids_off+i*8,
                         ti[cl], pi[(ret,params)], si[name])
    struct.pack_into("<IIIIIIII", buf, class_defs_off, ti[ACT], 0x0001, ti[BASE],
                     0, 0xffffffff, 0, class_data_off, 0)
    buf[:8] = b"dex\n035\x00"
    struct.pack_into("<20I", buf, 32,
                     file_size, header_size, 0x12345678, 0, 0, map_off,
                     len(strings), string_ids_off, len(types), type_ids_off,
                     len(protos), proto_ids_off, 1, field_ids_off,
                     len(methods), method_ids_off, 1, class_defs_off,
                     file_size-data_off, data_off)
    buf[12:32] = hashlib.sha1(buf[32:]).digest()
    struct.pack_into("<I", buf, 8, zlib.adler32(buf[12:]) & 0xffffffff)
    return bytes(buf)

def read_uleb(data, off):
    x = 0
    shift = 0
    while True:
        b = data[off]
        off += 1
        x |= (b & 127) << shift
        if b < 128:
            return x, off
        shift += 7
        assert shift <= 28

def verify(data):
    """Reparse binary structures rather than relying on construction metadata.
    Check section references, exact method/field IDs, instruction boundaries,
    branch targets, register ranges, invocation arguments and return types.
    """
    assert data[:8] == b"dex\n035\0"
    assert data[12:32] == hashlib.sha1(data[32:]).digest()
    assert struct.unpack_from("<I", data, 8)[0] == zlib.adler32(data[12:]) & 0xffffffff
    (file_size, header_size, endian, link_size, link_off, map_off,
     nstr, ostr, ntype, otype, nproto, oproto, nfield, ofield, nmethod,
     omethod, nclass, oclass, datasize, dataoff) = struct.unpack_from("<20I", data, 32)
    assert (file_size, header_size, endian, link_size, link_off) == (len(data),0x70,0x12345678,0,0)
    assert dataoff + datasize == len(data)
    assert (ostr, otype, oproto, ofield, omethod, oclass, dataoff) == (
        112, 112+nstr*4, 112+nstr*4+ntype*4, oproto+nproto*12,
        ofield+nfield*8, omethod+nmethod*8, oclass+nclass*32)
    strings=[]
    for i in range(nstr):
        off=struct.unpack_from("<I",data,ostr+i*4)[0]
        assert dataoff <= off < len(data)
        n, pos = read_uleb(data,off)
        end=data.index(0,pos)
        v=data[pos:end].decode("ascii")
        assert n==len(v)
        strings.append(v)
    assert strings == sorted(set(strings))
    type_indexes=[struct.unpack_from("<I",data,otype+i*4)[0] for i in range(ntype)]
    assert type_indexes == sorted(set(type_indexes))
    types=[strings[i] for i in type_indexes]
    protos=[]
    proto_keys=[]
    for i in range(nproto):
        short, ret, params=struct.unpack_from("<III",data,oproto+i*12)
        plist=[]
        if params:
            assert params%4==0 and dataoff<=params<len(data)
            size=struct.unpack_from("<I",data,params)[0]
            plist=list(struct.unpack_from("<"+"H"*size,data,params+4))
        values=tuple(types[p] for p in plist)
        assert strings[short] == shorty(types[ret], values)
        assert "V" not in values
        proto_keys.append((ret,tuple(plist)))
        protos.append((types[ret],values))
    assert proto_keys == sorted(set(proto_keys))
    methods=[]
    method_keys=[]
    for i in range(nmethod):
        cl,proto,name=struct.unpack_from("<HHI",data,omethod+i*8)
        method_keys.append((cl,name,proto))
        methods.append((types[cl], strings[name], *protos[proto]))
    assert method_keys == sorted(set(method_keys))
    assert set(methods)==set(METHODS)
    cl,typ,name=struct.unpack_from("<HHI",data,ofield)
    assert (types[cl], strings[name], types[typ])==FIELD
    assert nfield==1 and nclass==1
    cl,access,superclass,interfaces,source,annotations,classdata,staticvalues=struct.unpack_from("<8I",data,oclass)
    assert (types[cl],access,types[superclass],interfaces,source,annotations,staticvalues)==(
        ACT,1,BASE,0,0xffffffff,0,0)
    counts=[]
    pos=classdata
    for _ in range(4):
        n,pos=read_uleb(data,pos)
        counts.append(n)
    assert counts==[0,1,1,3]
    field_id,pos=read_uleb(data,pos)
    field_access,pos=read_uleb(data,pos)
    assert (field_id,field_access)==(0,2)
    code_items={}
    for number in counts[2:]:
        prev=0
        for _ in range(number):
            delta,pos=read_uleb(data,pos)
            access,pos=read_uleb(data,pos)
            code,pos=read_uleb(data,pos)
            index=prev+delta
            assert methods[index][0]==ACT
            assert access==(0x10001 if methods[index][1]=="<init>" else 0x4)
            assert code%4==0 and dataoff<=code<len(data)
            code_items[methods[index]]=code
            prev=index
    assert set(code_items)=={CTOR,CREATE,PAUSE,RESUME}

    # Disassemble with an independent opcode size table (in 16-bit code units).
    lengths={0x0c:1, 0x0e:1, 0x12:1, 0x13:2, 0x1a:2, 0x22:2, 0x38:2,
             0x54:2,0x5b:2,0x6e:3,0x6f:3,0x70:3}
    for method,code in code_items.items():
        registers,ins_size,outs_size,tries,debug,size=struct.unpack_from("<HHHHII",data,code)
        assert tries==debug==0
        assert ins_size==1+len(method[3]) and registers>=ins_size
        words=struct.unpack_from("<"+"H"*size,data,code+16)
        pc=0
        boundaries=set()
        branches=[]
        invocations=[]
        max_out=0
        print("METHOD", method[1], "regs", registers, "code_units",size)
        while pc < size:
            boundaries.add(pc)
            word=words[pc]
            op=word&255
            width=lengths[op]
            assert pc+width<=size
            if op in (0x6e,0x6f,0x70):
                target=methods[words[pc+1]]
                count=word>>12
                g=(word>>8)&15
                regs=[(words[pc+2]>>(4*i))&15 for i in range(4)]+[g]
                assert 1<=count<=5 and count==len(target[3])+1
                assert all(r<registers for r in regs[:count])
                max_out=max(max_out,count)
                invocations.append(target)
                print(" ", hex(pc), {0x6e:"invoke-virtual",0x6f:"invoke-super",0x70:"invoke-direct"}[op],regs[:count],target[0],target[1])
            elif op in (0x0c,0x13,0x1a,0x22,0x38):
                assert word>>8<registers
                if op==0x1a: assert strings[words[pc+1]]==ASSET
                if op==0x22: assert types[words[pc+1]]==WEB
                if op==0x38:
                    delta=struct.unpack("<h",struct.pack("<H",words[pc+1]))[0]
                    branches.append(pc+delta)
            elif op in (0x12,0x54,0x5b):
                assert ((word>>8)&15)<registers
                if op!=0x12:
                    assert ((word>>12)&15)<registers and words[pc+1]==0
            elif op==0x0e:
                assert method[2]=="V" and pc+1==size
            pc+=width
        assert max_out<=outs_size
        assert all(b in boundaries for b in branches)
        assert pc==size
        if method==CREATE:
            required=[BASE_CREATE,REQUEST_FEATURE,GET_WINDOW,ADD_FLAGS,GET_DECOR,SYSTEM_UI,
                      WEB_CTOR,GET_SETTINGS,SET_JS,SET_DOM,SET_MEDIA,VIEW_KEEP,SET_FILE,SET_CONTENT,SET_VIEW,LOAD_URL]
            assert invocations==required
        elif method==CTOR:
            assert invocations==[BASE_CTOR]
        elif method==PAUSE:
            assert invocations==[BASE_PAUSE,WEB_PAUSE,TIMERS_PAUSE]
        elif method==RESUME:
            assert invocations==[BASE_RESUME,WEB_RESUME,TIMERS_RESUME]
    count=struct.unpack_from("<I",data,map_off)[0]
    pairs=[struct.unpack_from("<HHII",data,map_off+4+i*12) for i in range(count)]
    assert len(set(x[0] for x in pairs))==count
    assert [x[3] for x in pairs]==sorted(x[3] for x in pairs)
    assert map_off+4+count*12==len(data)
    for typ,unused,n,off in pairs:
        assert unused==0 and n>0 and 0<=off<len(data)
    assert {x[0] for x in pairs}=={0,1,2,3,4,5,6,0x1000,0x1001,0x2000,0x2001,0x2002}
    print("Verified DEX 035:",len(data),"bytes,",len(strings),"strings,",len(methods),"method references")
    return True

if __name__ == "__main__":
    dest=Path(__file__).with_name("classes.dex")
    blob=build()
    verify(blob)
    dest.write_bytes(blob)
    assert verify(dest.read_bytes())
    print("Wrote",dest,"sha256",hashlib.sha256(blob).hexdigest())
