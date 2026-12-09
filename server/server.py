#!/usr/bin/env python3
"""Small dashboard server for the guide in README.md. Standard library only.

Serves index.html, the assets/ folder, and one small JSON file per card from
.state/. It also keeps the card layout that the page posts to /api/layout.

Run it from the dashboard folder:
    python3 server.py
"""
import datetime
import json
import mimetypes
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
STATE = os.path.join(ROOT, ".state")
PORT = 8787
TOKEN = "YOUR_TOKEN"  # replace with a long random token, never commit the real one


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        path = self.path.split("?")[0]
        if path in ("/", "/index.html"):
            return self.send_file(os.path.join(ROOT, "index.html"), "text/html")
        if path.startswith("/assets/"):
            full = os.path.normpath(os.path.join(ROOT, path.lstrip("/")))
            if full.startswith(ROOT) and os.path.isfile(full):
                ctype = mimetypes.guess_type(full)[0] or "application/octet-stream"
                return self.send_file(full, ctype)
        if path.startswith("/api/"):
            name = path[5:]
            if name.endswith(".json"):
                name = name[:-5]
            full = os.path.join(STATE, name + ".json")
            if os.path.isfile(full):
                return self.send_file(full, "application/json")
            return self.send_json({"error": "no such card"}, 404)
        return self.send_json({"error": "not found"}, 404)

    def do_POST(self):
        if self.path == "/api/intruder":
            if self.headers.get("X-Token") != TOKEN:
                return self.send_json({"error": "bad token"}, 403)
            length = int(self.headers.get("Content-Length", "0"))
            data = self.rfile.read(length)
            if not data:
                return self.send_json({"error": "empty body"}, 400)
            now = datetime.datetime.now()
            folder = os.path.join(STATE, "photos", now.strftime("%Y-%m-%d"))
            os.makedirs(folder, exist_ok=True)
            full = os.path.join(folder, now.strftime("%H%M%S") + ".jpg")
            with open(full, "wb") as handle:
                handle.write(data)
            os.chmod(full, 0o600)
            return self.send_json({"ok": True, "file": os.path.basename(full)})

        if self.path != "/api/layout":
            return self.send_json({"error": "not found"}, 404)
        length = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(length)
        try:
            json.loads(body)
        except ValueError:
            return self.send_json({"error": "bad json"}, 400)
        os.makedirs(STATE, exist_ok=True)
        full = os.path.join(STATE, "layout.json")
        with open(full, "wb") as handle:
            handle.write(body)
        os.chmod(full, 0o600)
        self.send_json({"ok": True})

    def send_file(self, full, ctype):
        try:
            with open(full, "rb") as handle:
                data = handle.read()
        except OSError:
            return self.send_json({"error": "missing file"}, 404)
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def send_json(self, obj, code=200):
        data = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    os.makedirs(STATE, exist_ok=True)
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
