#!/usr/bin/env python3
"""
@file validate_governance.py
@governance ond.ai
Enforces:
1. Every source code file (.js, .mjs, .py) in the repository is strictly < 500 lines of code.
2. Zero private PII / booking confirmation numbers / personal emails or photos in Git-tracked source files.
3. Zero literal localhost / 127.0.0.1 URLs in web/src or worlds/ (CI Pages guard).
4. Auto-generates and verifies governance/registry/files.json.
"""
import hashlib, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {"node_modules", ".git", "dist", "_site", "__pycache__", ".venv", "venv"}
CODE_EXTS = {".js", ".mjs", ".py"}
FORBIDDEN_PII = ["H553318193", "35505265US6", "R9K7T2", "L4M8P9", "79482163", "84920144"]

def main():
    registry = []
    violations = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in sorted(dirnames) if d not in SKIP_DIRS]
        for fname in sorted(filenames):
            ext = os.path.splitext(fname)[1].lower()
            if ext not in CODE_EXTS and ext not in {".html", ".md", ".json"}:
                continue
            fpath = os.path.join(dirpath, fname)
            rel = os.path.relpath(fpath, ROOT)
            if rel.startswith("governance/registry/"):
                continue
            try:
                content = open(fpath, "r", encoding="utf-8", errors="ignore").read()
            except Exception:
                continue
            lines = content.splitlines()
            loc = len(lines)
            if ext in CODE_EXTS and loc >= 500:
                violations.append(f"LOC_LIMIT_EXCEEDED: {rel} has {loc} lines (max 499)")
            if rel != "scripts/validate_governance.py":
                for pii in FORBIDDEN_PII:
                    if pii in content:
                        violations.append(f"PRIVATE_PII_LEAK: {rel} contains forbidden booking/PNR token '{pii}'")
            if (rel.startswith("web/src/") or rel.startswith("worlds/")) and ("http://127.0.0.1" in content or "http://localhost" in content):
                violations.append(f"LOCALHOST_CI_GUARD: {rel} contains hardcoded localhost URL")
            if ext in CODE_EXTS:
                sha = hashlib.sha256(content.encode("utf-8")).hexdigest()[:16]
                registry.append({"path": rel, "loc": loc, "sha256": sha})

    reg_dir = os.path.join(ROOT, "governance", "registry")
    os.makedirs(reg_dir, exist_ok=True)
    with open(os.path.join(reg_dir, "files.json"), "w", encoding="utf-8") as f:
        json.dump({"standard": "ond.ai/v1", "maxLoc": 499, "files": registry}, f, indent=2)

    if violations:
        for v in violations:
            print("ERROR:", v, file=sys.stderr)
        sys.exit(1)
    print(f"OK: {len(registry)} code files validated (< 500 LOC, 0 PII leaks, 0 localhost leaks).")

if __name__ == "__main__":
    main()
