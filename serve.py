"""
@file serve.py
@governance ond.ai · Spatial Division · Local Mac Sovereign World & Memory Universe Server
@purpose Serves static world assets (--dir or web/dist), POST /snap screenshot capture, and the
         owner-private /api/memory-universe/* endpoints backed by tools/memory_universe_bridge.py.
@line_budget < 500 LOC (enforced by scripts/validate_governance.py)
"""

import base64
import http.server
import json
import os
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.abspath(__file__))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from tools.memory_universe_bridge import (
    add_project_memory_link,
    get_full_universe_vault,
    get_memory_context,
    resolve_media_file,
)

SERVE_DIR = os.environ.get("SERVE_DIR") or os.path.join(ROOT, "web", "dist")
SNAP = os.path.join(ROOT, "renders", "web")
os.makedirs(SNAP, exist_ok=True)


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=SERVE_DIR, **k)

    def _send_json(self, payload: dict, status: int = 200):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "private, no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/memory-universe/context":
            self._send_json(get_memory_context(parsed.query))
            return
        if parsed.path in ("/api/memory-universe/vault", "/src/vault/memory-vault-data.json"):
            self._send_json(get_full_universe_vault(parsed.query))
            return
        if parsed.path.startswith("/api/memory-universe/media/") or parsed.path.startswith("/assets/vault-media/"):
            fname = os.path.basename(parsed.path)
            data, mime = resolve_media_file(fname)
            if data is None:
                self.send_response(404)
                self.end_headers()
                return
            self.send_response(200)
            self.send_header("Content-Type", mime)
            self.send_header("Cache-Control", "private, max-age=300")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(data)
            return
        super().do_GET()

    def do_POST(self):
        if self.path.startswith("/snap"):
            d = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            name = "".join(c for c in d.get("name", "snap") if c.isalnum() or c in "-_")[:60]
            with open(os.path.join(SNAP, name + ".jpg"), "wb") as fh:
                fh.write(base64.b64decode(d["data"].split(",", 1)[1]))
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"ok")
        elif self.path.startswith("/api/memory-universe/link"):
            d = json.loads(self.rfile.read(int(self.headers.get("Content-Length", "0")) or 0) or b"{}")
            self._send_json(add_project_memory_link(d))
        else:
            self.send_response(404)
            self.end_headers()

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8793
    if len(sys.argv) > 2:
        SERVE_DIR = os.path.abspath(sys.argv[2])
    http.server.ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
