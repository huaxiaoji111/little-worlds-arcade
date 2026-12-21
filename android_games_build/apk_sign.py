#!/usr/bin/env python3
"""A minimal APK Signature Scheme v2 signer/validator (AOSP APK v2 format).
Uses one local RSA identity and an RSA-PKCS1-v1.5/SHA-256 content/signature digest.
Only conventional, single-disk, non-ZIP64 APK ZIPs are supported; no network needed.
"""
from __future__ import annotations

import argparse
import datetime
import fcntl
import hashlib
import io
import json
import os
from pathlib import Path
import struct
import sys
import tempfile
import zipfile

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.x509.oid import NameOID

MAGIC = b"APK Sig Block 42"
V2_ID = 0x7109871A
RSA_PKCS1_SHA256 = 0x0103
CHUNK = 1024 * 1024
EOCD_MAGIC = b"PK\x05\x06"
CD_MAGIC = b"PK\x01\x02"

class ApkFormatError(ValueError):
    pass

def u32(n: int) -> bytes:
    return struct.pack("<I", n)

def u64(n: int) -> bytes:
    return struct.pack("<Q", n)

def lp(value: bytes) -> bytes:
    return u32(len(value)) + value

def eocd_position(data: bytes) -> int:
    if len(data) < 22:
        raise ApkFormatError("Truncated APK/ZIP")
    # EOCD signature in an arbitrary comment is possible; match exact comment length.
    low = max(0, len(data) - 22 - 65535)
    pos = data.rfind(EOCD_MAGIC, low, len(data) - 18)
    while pos != -1:
        if pos + 22 <= len(data):
            comment_len = struct.unpack_from("<H", data, pos + 20)[0]
            if pos + 22 + comment_len == len(data):
                return pos
        pos = data.rfind(EOCD_MAGIC, low, pos)
    raise ApkFormatError("ZIP End of Central Directory not found")

def zip_sections(data: bytes) -> tuple[int, int]:
    eocd = eocd_position(data)
    disk, cd_disk, disk_count, total_count, cd_size, cd_start, comment_len = struct.unpack_from("<HHHHIIH", data, eocd + 4)
    if disk or cd_disk or disk_count != total_count:
        raise ApkFormatError("Multi-disk APK is unsupported")
    if cd_size == 0xffffffff or cd_start == 0xffffffff or total_count == 0xffff:
        raise ApkFormatError("ZIP64 APK is unsupported")
    if cd_start + cd_size != eocd:
        raise ApkFormatError("Central directory must end immediately before EOCD")
    if not total_count or data[cd_start:cd_start+4] != CD_MAGIC:
        raise ApkFormatError("Missing ZIP central directory")
    if eocd >= 20 and data[eocd-20:eocd-16] == b"PK\x06\x07":
        raise ApkFormatError("ZIP64 locator unsupported")
    return cd_start, eocd

def digest_parts(sections: tuple[bytes, ...]) -> bytes:
    # AOSP content digest: each section split independently into consecutive <=1MiB chunks.
    chunks = []
    for section in sections:
        for offset in range(0, len(section), CHUNK):
            chunk = section[offset:offset+CHUNK]
            chunks.append(hashlib.sha256(b"\xa5" + u32(len(chunk)) + chunk).digest())
    return hashlib.sha256(b"\x5a" + u32(len(chunks)) + b"".join(chunks)).digest()

def atomic_private_write(path: Path, contents: bytes, mode: int = 0o600) -> None:
    tmp_fd, tmp_name = tempfile.mkstemp(prefix=".private-", dir=str(path.parent))
    try:
        os.fchmod(tmp_fd, mode)
        with os.fdopen(tmp_fd, "wb") as fd:
            fd.write(contents)
            fd.flush()
            os.fsync(fd.fileno())
        os.replace(tmp_name, path)
    finally:
        if os.path.exists(tmp_name):
            os.remove(tmp_name)

def signing_identity(keydir: Path) -> tuple[rsa.RSAPrivateKey, x509.Certificate]:
    keydir.mkdir(mode=0o700, parents=True, exist_ok=True)
    keydir.chmod(0o700)
    keyfile, certfile = keydir / "arcade-signing-key.pem", keydir / "arcade-certificate.der"
    lock = keydir / ".signing-lock"
    fd = os.open(lock, os.O_CREAT | os.O_RDWR, 0o600)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX)
        if keyfile.exists():
            keyfile.chmod(0o600)
            key = serialization.load_pem_private_key(keyfile.read_bytes(), password=None)
            if not isinstance(key, rsa.RSAPrivateKey) or key.key_size < 2048:
                raise ApkFormatError("Unexpected existing signing key")
        else:
            if certfile.exists():
                raise ApkFormatError("Certificate exists but private key is missing; refusing to rotate identity")
            key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
            atomic_private_write(
                keyfile, key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption())
            )
        if certfile.exists():
            cert = x509.load_der_x509_certificate(certfile.read_bytes())
        else:
            name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "NX Arcade Offline Games")])
            cert = (
                x509.CertificateBuilder()
                .subject_name(name)
                .issuer_name(name)
                .public_key(key.public_key())
                .serial_number(x509.random_serial_number())
                .not_valid_before(datetime.datetime(2020, 1, 1, tzinfo=datetime.timezone.utc))
                .not_valid_after(datetime.datetime(2060, 1, 1, tzinfo=datetime.timezone.utc))
                .add_extension(x509.BasicConstraints(ca=False, path_length=None), critical=True)
                .sign(key, hashes.SHA256())
            )
            atomic_private_write(certfile, cert.public_bytes(serialization.Encoding.DER))
        if s_pki(key.public_key()) != s_pki(cert.public_key()):
            raise ApkFormatError("Signing certificate does not match stored key")
        return key, cert
    finally:
        os.close(fd)

def s_pki(key) -> bytes:
    return key.public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)

def zip_integrity(data: bytes) -> list[str]:
    with zipfile.ZipFile(io.BytesIO(data), "r") as z:
        names = z.namelist()
        if len(set(names)) != len(names):
            raise ApkFormatError("ZIP contains duplicate entry names")
        damaged = z.testzip()
        if damaged is not None:
            raise ApkFormatError(f"ZIP CRC failure: {damaged}")
        if not {"AndroidManifest.xml", "classes.dex"}.issubset(names):
            raise ApkFormatError("APK missing AndroidManifest.xml or classes.dex")
        # Check common paths to ensure each entry can be accessed without error.
        z.read("AndroidManifest.xml")
        z.read("classes.dex")
        return names

def sign_bytes(unsigned: bytes, key: rsa.RSAPrivateKey, cert: x509.Certificate) -> bytes:
    cd_start, eocd = zip_sections(unsigned)
    if cd_start >= 16 and unsigned[cd_start - 16 : cd_start] == MAGIC:
        raise ApkFormatError("APK already contains a signing block; use a clean unsigned ZIP")
    zip_integrity(unsigned)
    local = unsigned[:cd_start]
    directory = unsigned[cd_start:eocd]
    end = unsigned[eocd:]
    digest = digest_parts((local, directory, end))
    cert_der = cert.public_bytes(serialization.Encoding.DER)
    # Each sequence and record uses the uint32-length prefixes from APK Signature Scheme v2.
    digest_record = u32(RSA_PKCS1_SHA256) + lp(digest)
    signed_data = lp(lp(digest_record)) + lp(lp(cert_der)) + lp(b"")
    signature = key.sign(signed_data, padding.PKCS1v15(), hashes.SHA256())
    signature_record = u32(RSA_PKCS1_SHA256) + lp(signature)
    signer = lp(signed_data) + lp(lp(signature_record)) + lp(s_pki(key.public_key()))
    scheme_value = lp(lp(signer))
    pair_payload = u32(V2_ID) + scheme_value
    pair = u64(len(pair_payload)) + pair_payload
    signing_block_size = len(pair) + 24
    signing_block = u64(signing_block_size) + pair + u64(signing_block_size) + MAGIC
    final_eocd = bytearray(end)
    struct.pack_into("<I", final_eocd, 16, cd_start + len(signing_block))
    return local + signing_block + directory + final_eocd

class ReadFields:
    """Strict nested little-endian length-prefixed parser; does not trust signed lengths."""
    def __init__(self, data: bytes):
        self.data = data
        self.offset = 0
    def take(self, n: int) -> bytes:
        if n < 0 or n > len(self.data) - self.offset:
            raise ApkFormatError("Length-prefixed field is truncated or exceeds container")
        result = self.data[self.offset:self.offset+n]
        self.offset += n
        return result
    def int32(self) -> int:
        return struct.unpack("<I", self.take(4))[0]
    def field(self) -> bytes:
        return self.take(self.int32())
    def rest(self) -> bytes:
        return self.take(len(self.data) - self.offset)
    def done(self) -> bool:
        return self.offset == len(self.data)
    def finish(self) -> None:
        if not self.done():
            raise ApkFormatError("Trailing bytes in length-prefixed field")

def verify_bytes(apk: bytes) -> dict:
    # Independent parse of the finished file's actual signing block and EOCD.
    cd_start, eocd = zip_sections(apk)
    if cd_start < 32 or apk[cd_start-16:cd_start] != MAGIC:
        raise ApkFormatError("APK Signing Block magic not found")
    tail_size = struct.unpack_from("<Q", apk, cd_start-24)[0]
    if tail_size < 24 or tail_size > cd_start - 8:
        raise ApkFormatError("Invalid APK Signing Block size")
    block_start = cd_start - tail_size - 8
    head_size = struct.unpack_from("<Q", apk, block_start)[0]
    if head_size != tail_size:
        raise ApkFormatError("APK Signing Block header and footer sizes differ")
    pos = block_start+8
    limit = cd_start-24
    scheme = None
    while pos < limit:
        if limit - pos < 8:
            raise ApkFormatError("Truncated ID-value pair")
        pair_len = struct.unpack_from("<Q", apk, pos)[0]
        pos += 8
        if pair_len < 4 or pair_len > limit - pos:
            raise ApkFormatError("Invalid ID-value pair size")
        id_ = struct.unpack_from("<I", apk, pos)[0]
        if id_ == V2_ID:
            if scheme is not None:
                raise ApkFormatError("Duplicate v2 scheme blocks")
            scheme = apk[pos+4:pos+pair_len]
        pos += pair_len
    if pos != limit or scheme is None:
        raise ApkFormatError("APK v2 scheme block not found")

    unsigned_eocd = bytearray(apk[eocd:])
    struct.pack_into("<I", unsigned_eocd, 16, block_start)
    # Deliberately derive chunk digests in the verification loop from parsed ZIP ranges,
    # rather than reusing any digest values retained by the signer.
    section_data = (memoryview(apk)[:block_start], memoryview(apk)[cd_start:eocd], memoryview(unsigned_eocd))
    nchunks = sum((len(section) + CHUNK - 1) // CHUNK for section in section_data)
    top = hashlib.sha256()
    top.update(b"\x5a")
    top.update(u32(nchunks))
    processed = 0
    for section in section_data:
        for off in range(0, len(section), CHUNK):
            part = section[off:off + CHUNK]
            hash_chunk = hashlib.sha256()
            hash_chunk.update(b"\xa5")
            hash_chunk.update(u32(len(part)))
            hash_chunk.update(part)
            top.update(hash_chunk.digest())
            processed += 1
    if processed != nchunks:
        raise ApkFormatError("Content digest chunk count mismatch")
    calculated_digest = top.digest()

    def parse_records(raw: bytes) -> list[tuple[int, bytes]]:
        seq = ReadFields(raw)
        out: list[tuple[int, bytes]] = []
        while not seq.done():
            record = ReadFields(seq.field())
            alg = record.int32()
            value = record.field()
            record.finish()
            out.append((alg, value))
        return out

    outer = ReadFields(scheme)
    signers = ReadFields(outer.field())
    outer.finish()
    fingerprints = []
    while not signers.done():
        signer = ReadFields(signers.field())
        data = signer.field()
        signature_records = parse_records(signer.field())
        public_key = signer.field()
        signer.finish()
        if not signature_records or [item[0] for item in signature_records] != [RSA_PKCS1_SHA256]:
            raise ApkFormatError("Verification only supports a single RSA-PKCS1-SHA256 signature")
        pub = serialization.load_der_public_key(public_key)
        if not isinstance(pub, rsa.RSAPublicKey) or pub.key_size != 2048:
            raise ApkFormatError("Unexpected public signing key")
        pub.verify(signature_records[0][1], data, padding.PKCS1v15(), hashes.SHA256())

        signed_reader = ReadFields(data)
        digest_records = parse_records(signed_reader.field())
        certs = ReadFields(signed_reader.field())
        if certs.done():
            raise ApkFormatError("Signer certificate missing")
        cert = x509.load_der_x509_certificate(certs.field())
        while not certs.done():
            x509.load_der_x509_certificate(certs.field())
        if s_pki(cert.public_key()) != public_key:
            raise ApkFormatError("Certificate public key doesn't match signer public key")
        attrs = ReadFields(signed_reader.field())
        while not attrs.done():
            attr = ReadFields(attrs.field())
            attr.int32()
            attr.rest()
        signed_reader.finish()
        if [r[0] for r in digest_records] != [r[0] for r in signature_records]:
            raise ApkFormatError("Digest/signature record algorithm lists differ")
        if not digest_records or digest_records[0][1] != calculated_digest:
            raise ApkFormatError("APK content digest mismatch (file altered or corrupt)")
        fingerprints.append(cert.fingerprint(hashes.SHA256()).hex())
    if not fingerprints:
        raise ApkFormatError("No signer in APK v2 block")
    names = zip_integrity(apk)
    return {
        "ok": True,
        "signature_scheme": "APK Signature Scheme v2",
        "algorithm": "RSA-2048 PKCS#1 v1.5 SHA-256",
        "certificate_sha256": fingerprints,
        "content_digest_sha256": calculated_digest.hex(),
        "apk_sha256": hashlib.sha256(apk).hexdigest(),
        "bytes": len(apk),
        "zip_crc_ok": True,
        "zip_entries": len(names),
        "manifest": "AndroidManifest.xml" in names,
        "dex": "classes.dex" in names,
        "assets": sum(name.startswith("assets/") and not name.endswith("/") for name in names),
    }

def cli() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    sign = sub.add_parser("sign")
    sign.add_argument("unsigned", type=Path)
    sign.add_argument("output", type=Path)
    sign.add_argument("keydir", type=Path)
    verify = sub.add_parser("verify")
    verify.add_argument("apk", type=Path)
    args = parser.parse_args()
    try:
        if args.command == "sign":
            key, cert = signing_identity(args.keydir)
            signed = sign_bytes(args.unsigned.read_bytes(), key, cert)
            verified = verify_bytes(signed)
            args.output.parent.mkdir(parents=True, exist_ok=True)
            args.output.write_bytes(signed)
            print(json.dumps(verified, ensure_ascii=False, indent=2))
        else:
            print(json.dumps(verify_bytes(args.apk.read_bytes()), ensure_ascii=False, indent=2))
        return 0
    except Exception as e:
        print(f"APK signing/verifying failed: {type(e).__name__}: {e}", file=sys.stderr)
        return 1

if __name__ == "__main__":
    raise SystemExit(cli())
