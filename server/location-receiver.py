#!/usr/bin/env python3
"""Receive OsmAnd points from Traccar Client. One file per day."""
import datetime
import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".state", "tracks")
PORT = 5055


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        query = parse_qs(urlparse(self.path).query)
        try:
            lat = float(query["lat"][0])
            lon = float(query["lon"][0])
        except (KeyError, ValueError):
            self.send_error(400)
            return
        now = datetime.datetime.now()
        os.makedirs(BASE, exist_ok=True)
        day = now.strftime("%Y-%m-%d")
        stamp = now.isoformat(timespec="seconds")
        with open(os.path.join(BASE, day + ".jsonl"), "a") as handle:
            handle.write(json.dumps({"time": stamp, "lat": lat, "lon": lon}) + "\n")
        gpx = os.path.join(BASE, day + ".gpx")
        new = not os.path.exists(gpx)
        with open(gpx, "a") as handle:
            if new:
                handle.write('<?xml version="1.0" encoding="UTF-8"?>\n')
                handle.write('<gpx version="1.1" creator="dashboard"><trk><trkseg>\n')
            handle.write('<trkpt lat="%f" lon="%f"><time>%s</time></trkpt>\n'
                         % (lat, lon, stamp))
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"OK")


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
