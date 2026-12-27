#!/usr/bin/env python3
"""Fail early on version drift, with independent binary manifest parsing and negative tests."""
import os
import re
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "android_games_build"))
import manifest_builder as builder
import verify_apk as verifier
from release_version import version_for, PREVIEW_PACKAGE, OFFICIAL_PACKAGE, PREVIEW_TAG

for package, label in ((OFFICIAL_PACKAGE, "微光游乐场"), (PREVIEW_PACKAGE, "微光游乐场·预览")):
    expected = version_for(package)
    data = builder.build_manifest(package, label)
    root = verifier.parse_manifest(data)
    assert (root.a("versionCode"), root.a("versionName")) == expected
    assert verifier.validate_manifest(data) == package
    real = builder.version_for
    try:
        # Deliberately generate old / otherwise incorrect versions. The independent
        # parser must reject each, rather than simply trusting the builder.
        for wrong in ((expected[0] - 1, expected[1]), (expected[0], expected[1] + ".wrong")):
            builder.version_for = lambda _: wrong
            bad = builder.build_manifest(package, label)
            try:
                verifier.validate_manifest(bad)
            except ValueError as exc:
                assert "Manifest version information is incorrect" in str(exc)
            else:
                raise AssertionError("Invalid manifest version accepted")
    finally:
        builder.version_for = real
workflow = sys.argv[1] if len(sys.argv) > 1 else ""
if not workflow and ".github/workflows/" in os.environ.get("GITHUB_WORKFLOW_REF", ""):
    workflow = ".github/workflows/" + os.environ["GITHUB_WORKFLOW_REF"].split(".github/workflows/", 1)[1].split("@", 1)[0]
if workflow:
    content = (ROOT / workflow).read_text(encoding="utf-8")
    tags = re.findall(r"gh release (?:view|create)\s+(v[\w.-]+)", content)
    if workflow.endswith("/release-v16-tide-save-recovery.yml"):
        # The existing verified draft is published by release ID after checking
        # its version and digest, then queried by its public tag.
        tags += re.findall(r"assert draft\['tag_name'\] == '(v[\w.-]+)'", content)
    assert tags == [PREVIEW_TAG, PREVIEW_TAG], f"Workflow tag mismatch: {tags} != {PREVIEW_TAG}"
print("PASS: official +", PREVIEW_TAG, "binary manifests; four wrong-version rejections; workflow tag checked" if workflow else "binary manifests; four wrong-version rejections")
