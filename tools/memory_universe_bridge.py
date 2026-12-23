"""
@file memory_universe_bridge.py
@governance ond.ai · Owner-Private Local Mac Memory Universe Bridge
@purpose Dynamically serves date-scoped personal context (Strava/Garmin telemetry, Gmail MCP,
         local Photos vault, and bidirectional Mac Project <-> Memory links) across all 12
         Sovereign 3D Worlds from local Mac storage outside Git
         (~/Library/Application Support/PerformanceOS/memory-universe).
         Zero personal data is stored in this source file or committed to Git.
@line_budget < 500 LOC (enforced by scripts/validate_governance.py)
"""

from __future__ import annotations
import json
import mimetypes
import os
import subprocess
import urllib.parse
from pathlib import Path
from typing import Any

MU_ROOT = Path.home() / "Library" / "Application Support" / "PerformanceOS" / "memory-universe"
MU_CACHE = MU_ROOT / "cache"
MU_MEDIA = MU_ROOT / "media"
CONNECTORS_FILE = MU_ROOT / "connectors.json"

WORLD_CACHE_MAP = {
    "vegas": "vegas_personal_vault.json",
    "bellagio": "vegas_personal_vault.json",
    "luxor": "vegas_personal_vault.json",
    "dubai": "dubai_personal_2020_2023.json",
    "st-george": "st_george_personal_2022.json",
    "heritage": "st_george_personal_2022.json",
    "nice": "nice_personal_vault.json",
    "salvador": "salvador_personal_vault.json",
    "kona": "kona_personal_vault.json",
    "camp-miasma": "camp_miasma_personal_vault.json",
    "miasma": "camp_miasma_personal_vault.json",
    "upside-down": "camp_miasma_personal_vault.json",
}

WORLD_ALIAS = {
    "bellagio": "vegas",
    "luxor": "vegas",
    "st-george": "heritage",
    "miasma": "camp-miasma",
}


def _in_date_window(item_date: str | None, end_date: str | None, d_from: str, d_to: str) -> bool:
    if not item_date:
        return True
    day = str(item_date)[:10]
    end = str(end_date or item_date)[:10]
    if len(day) == 4:
        day = f"{day}-01-01"
        end = f"{end}-12-31"
    if d_from and end < d_from:
        return False
    if d_to and day > d_to:
        return False
    return True


def _load_json(path: Path, default: Any) -> Any:
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def _query_live_gmail(d_from: str, d_to: str, query_hint: str = "") -> list[dict[str, Any]]:
    """Optional live query against the local Mac Gmail CLI / MCP for arbitrary date windows."""
    gmail_bin = Path.home() / ".gemini" / "antigravity" / "bin" / "gmail"
    if not gmail_bin.exists():
        return []
    after_q = d_from.replace("-", "/") if d_from else "2020/01/01"
    before_q = d_to.replace("-", "/") if d_to else "2026/12/31"
    q = f"after:{after_q} before:{before_q}"
    if query_hint:
        q = f"({query_hint}) {q}"
    try:
        proc = subprocess.run(
            [str(gmail_bin), "readonly", "search", q, "--max", "8", "--json"],
            capture_output=True,
            text=True,
            timeout=6,
            check=False,
        )
        if proc.returncode != 0 or not proc.stdout.strip():
            return []
        data = json.loads(proc.stdout)
        messages = data if isinstance(data, list) else data.get("messages", [])
        out = []
        for idx, msg in enumerate(messages[:8]):
            out.append({
                "id": f"live-gmail-{msg.get('id', idx)}",
                "category": "LIVE GMAIL MCP QUERY",
                "date": (msg.get("date") or d_from or "")[:16],
                "year": int((d_from or "2022")[:4]),
                "subject": msg.get("subject") or "Gmail Message",
                "from": msg.get("from") or "Gmail MCP",
                "gmailId": msg.get("id", ""),
                "room": "Library",
                "projectLinks": ["bellagio", "ond.ai"],
                "badge": "LIVE MCP",
                "summary": msg.get("snippet") or f"Live Gmail message retrieved for window {d_from} -> {d_to}.",
            })
        return out
    except Exception:
        return []


def get_memory_context(query_string: str) -> dict[str, Any]:
    """Return date-filtered and room-filtered context for any of the 12 3D worlds from local Mac storage."""
    params = urllib.parse.parse_qs(query_string)
    world = (params.get("world", ["vegas"])[0] or "vegas").lower()
    room = (params.get("room", [""])[0] or "").strip().lower()
    d_from = (params.get("from", [""])[0] or "").strip()
    d_to = (params.get("to", [""])[0] or "").strip()
    live = (params.get("live", ["0"])[0] or "0") == "1"
    query_hint = (params.get("q", [""])[0] or "").strip()

    connectors = _load_json(CONNECTORS_FILE, {"sources": [], "projectLinks": []})
    cache_name = WORLD_CACHE_MAP.get(world)
    vault = _load_json(MU_CACHE / cache_name, {}) if cache_name else {}

    if not vault:
        mvd = _load_json(MU_CACHE / "memory-vault-data.json", {})
        canon_w = WORLD_ALIAS.get(world, world)
        vault = (mvd.get("worlds") or {}).get(canon_w, {})

    default_win = vault.get("defaultWindow") or {"from": "1990-01-01", "to": "2026-12-31"}
    if not d_from:
        d_from = default_win.get("from", "1990-01-01")
    if not d_to:
        d_to = default_win.get("to", "2026-12-31")

    photos = [
        p for p in (vault.get("photos") or [])
        if _in_date_window(p.get("date"), p.get("endDate"), d_from, d_to)
        and (not room or room in (p.get("room") or "").lower())
    ]
    dossiers = [
        d for d in (vault.get("dossiers") or vault.get("emails") or [])
        if _in_date_window(d.get("date"), d.get("endDate"), d_from, d_to)
        and (not room or room in (d.get("room") or "").lower())
    ]
    activities = [
        a for a in (vault.get("activities") or [])
        if _in_date_window(a.get("date"), None, d_from, d_to)
        and (not room or room in (a.get("room") or "").lower())
    ]

    if live:
        live_msgs = _query_live_gmail(d_from, d_to, query_hint)
        seen_ids = {d.get("gmailId") for d in dossiers if d.get("gmailId")}
        for lm in live_msgs:
            if lm.get("gmailId") not in seen_ids:
                dossiers.append(lm)

    luxor_suite = vault.get("luxorSuite")
    if luxor_suite and not _in_date_window(luxor_suite.get("date"), luxor_suite.get("endDate"), d_from, d_to):
        luxor_suite = None

    return {
        "ok": True,
        "worldId": world,
        "activeWindow": {"from": d_from, "to": d_to},
        "availableWindows": vault.get("availableWindows", []),
        "yearsAvailable": vault.get("yearsAvailable", [2020, 2021, 2022, 2023, 2026]),
        "title": vault.get("title", f"{world.title()} Memory Universe"),
        "subtitle": vault.get("subtitle", "Local Mac Sovereign Memory Universe"),
        "heroStats": vault.get("heroStats", []),
        "photos": photos,
        "dossiers": dossiers,
        "emails": dossiers,
        "trips": vault.get("trips", []),
        "notes": vault.get("notes", []),
        "activities": activities,
        "peopleAndMemories": vault.get("peopleAndMemories", []),
        "places": vault.get("places", []),
        "diaries": vault.get("diaries", []),
        "luxorSuite": luxor_suite,
        "secretRelic": vault.get("secretRelic"),
        "allSecretRelics": vault.get("allSecretRelics") or _load_json(MU_CACHE / "memory-vault-data.json", {}).get("secretRelics", []),
        "sources": connectors.get("sources", []),
        "projectLinks": connectors.get("projectLinks", []),
    }


def get_full_universe_vault(query_string: str = "") -> dict[str, Any]:
    """Return the complete 12-World Sovereign Memory Vault + connectors for the 3D World Atlas."""
    mvd = _load_json(MU_CACHE / "memory-vault-data.json", {})
    connectors = _load_json(CONNECTORS_FILE, {"sources": [], "projectLinks": []})
    mvd["sources"] = connectors.get("sources", [])
    mvd["projectLinks"] = connectors.get("projectLinks", [])
    return mvd


def resolve_media_file(rel_name: str) -> tuple[bytes | None, str]:
    """Read a private media file from ~/Library/Application Support/PerformanceOS/memory-universe/media."""
    safe_name = os.path.basename(rel_name)
    target = MU_MEDIA / safe_name
    if not target.exists() or not target.is_file():
        return None, "application/octet-stream"
    mime, _ = mimetypes.guess_type(str(target))
    return target.read_bytes(), (mime or "image/jpeg")


def add_project_memory_link(payload: dict[str, Any]) -> dict[str, Any]:
    """Link a Mac project to a 3D world/room/memory date window in local private storage."""
    connectors = _load_json(CONNECTORS_FILE, {"sources": [], "projectLinks": []})
    links = connectors.setdefault("projectLinks", [])
    entry = {
        "projectId": str(payload.get("projectId") or "custom-project")[:64],
        "projectName": str(payload.get("projectName") or "Linked Mac Project")[:120],
        "repoPath": str(payload.get("repoPath") or "/Users/joao/Developer")[:200],
        "worldId": str(payload.get("worldId") or "vegas")[:40],
        "linkedRooms": list(payload.get("linkedRooms") or ["Library"]),
        "defaultWindow": payload.get("defaultWindow") or {"from": "2022-10-24", "to": "2022-11-01"},
    }
    links.append(entry)
    MU_ROOT.mkdir(parents=True, exist_ok=True)
    CONNECTORS_FILE.write_text(json.dumps(connectors, indent=2), encoding="utf-8")
    return {"ok": True, "linked": entry, "totalLinks": len(links)}
