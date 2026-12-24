"""Authoritative version identity for the Android builder, independent parser and packaging.
Advance PREVIEW_SEQUENCE once for each new preview. Structural and signature verification stay separate.
"""
MAJOR = 16
MINOR = 0
PREVIEW_SEQUENCE = 17
VERSION_NAME = f"{MAJOR}.{MINOR}"
PREVIEW_NAME = f"{VERSION_NAME}-preview.{PREVIEW_SEQUENCE}"
PREVIEW_CODE = MAJOR * 1000 + PREVIEW_SEQUENCE
PREVIEW_TAG = f"v{VERSION_NAME}.0-preview.{PREVIEW_SEQUENCE}"
OFFICIAL_PACKAGE = "com.nxarcade.littleworlds"
PREVIEW_PACKAGE = OFFICIAL_PACKAGE + ".preview"

def version_for(package):
    return (PREVIEW_CODE, PREVIEW_NAME) if package.endswith(".preview") else (MAJOR, VERSION_NAME)
