# Dashboard_server

A home server dashboard for one Linux laptop. One page shows the machine, the
network, the phone location, the phone camera and a few services.

This is a personal hobby project. It is not a product and it has no support.
The page in this repository is a **mockup**: every value in it is invented.
The guide below describes the real setup that the mockup is copied from.

## What you need

- A Linux computer that stays on. The steps assume Debian or Ubuntu.
- A browser on that computer.
- An Android phone.
- About one hour.

The commands below are for Debian or Ubuntu. Other distributions use other
package commands. Replace every `YOUR_...` placeholder with your own value.
Never commit a real token, key or address to this repository.

---

## 1. The dashboard itself

The dashboard is one Python 3 file. It uses only the standard library, so there
is nothing to install.

Make the folder and the state folder:

```bash
mkdir -p /home/YOUR_USER/dashboard/.state
cd /home/YOUR_USER/dashboard
```

Create `server.py` with this content:

```python
#!/usr/bin/env python3
"""Small dashboard server. Standard library only."""
import json
import mimetypes
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
STATE = os.path.join(ROOT, ".state")
PORT = 8787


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
```

Run it by hand first:

```bash
cd /home/YOUR_USER/dashboard
python3 server.py
```

Open `http://localhost:8787` in the browser. You should see the page. Press
Ctrl+C in the terminal to stop it.

The port is `8787`. Change `PORT` in `server.py` if that port is taken.

### Start it at login

Create the user unit:

```bash
mkdir -p /home/YOUR_USER/.config/systemd/user
```

File `/home/YOUR_USER/.config/systemd/user/dashboard.service`:

```ini
[Unit]
Description=Home dashboard
After=network.target

[Service]
Type=simple
WorkingDirectory=/home/YOUR_USER/dashboard
ExecStart=/usr/bin/python3 /home/YOUR_USER/dashboard/server.py
Restart=on-failure
RestartSec=5

[Install]
WantedBy=default.target
```

Load and start it:

```bash
systemctl --user daemon-reload
systemctl --user enable --now dashboard.service
systemctl --user status dashboard.service
```

You should see `Active: active (running)`.

**The catch:** a user unit starts at login, not at boot. To start it at boot
without a login, turn on linger once:

```bash
sudo loginctl enable-linger YOUR_USER
```

---

## 2. The card layout

The page has 23 cards. Each card has four preset sizes:

| Size  | Width      | Height        |
|-------|------------|---------------|
| Small | half       | one row       |
| Wide  | full       | one row       |
| Tall  | half       | two rows      |
| Large | full       | two rows      |

How to use it:

- **Tap a card header** to fold the card. Tap again to open it.
- **Press and hold a header for 300 ms**, then move. The other cards move
  aside and the card snaps into place.
- **Tap the size button** in the header. The name of the new size shows for a
  moment.
- **Tap "Reset layout" twice** to go back to the default order, sizes and
  fold state. The first tap only arms the button.

Where the state lives:

- In the mockup, the browser keeps it in `localStorage` under the key
  `home-dashboard-mockup:layout:v1`.
- In a real setup, the page sends the same object to `POST /api/layout`. The
  server writes `.state/layout.json` with mode 600. The page reads it at load.

The state object looks like this:

```json
{
  "order": ["location", "distance", "intruder"],
  "sizes": { "location": "small", "journey": "wide" },
  "folded": { "tracks": true }
}
```

**The catch:** the file must belong to the user that runs the service. If it
does not, the service cannot write it and the layout is lost on reload.

```bash
chown YOUR_USER:YOUR_USER /home/YOUR_USER/dashboard/.state/layout.json
chmod 600 /home/YOUR_USER/dashboard/.state/layout.json
```

---

## 3. Reading the machine

Every number on the page comes from a file or a small command. No agent and no
extra package is needed for these.

| Card | Source |
|------|--------|
| CPU | `/proc/stat`, first `cpu` line |
| Memory | `/proc/meminfo`, `MemTotal` and `MemAvailable` |
| Disk space | `df -B1 /` |
| Disk read and write | `/proc/diskstats` |
| Temperatures | `sensors -j` |
| Battery | `/sys/class/power_supply/BAT0/` |
| Uptime | `/proc/uptime` |

Read them by hand first:

```bash
head -n 1 /proc/stat
grep -E 'MemTotal|MemAvailable' /proc/meminfo
df -B1 / | tail -n 1
grep -E ' (nvme0n1|sda) ' /proc/diskstats
cat /sys/class/power_supply/BAT0/capacity
cat /proc/uptime
```

You should see one line of numbers for each command.

Notes on the numbers:

- `/proc/stat` gives CPU time in jiffies since boot. Take two samples one
  second apart and use the difference. A single sample is not a percentage.
- `/proc/diskstats` field 6 is sectors read and field 10 is sectors written.
  One sector is 512 bytes. These counters start again at zero after a reboot,
  so keep the last value in `.state/` to get daily totals.
- `df -B1` prints bytes. The last column is the mount point.

For temperatures, install `lm-sensors` once:

```bash
sudo apt install lm-sensors
sudo sensors-detect --auto
sensors -j
```

You should see JSON with a `Package id 0` temperature for the CPU.

**The catch:** `sensors` prints nothing useful until `sensors-detect` has run.
On some laptops the battery is `BAT1`, not `BAT0`. Check with:

```bash
ls /sys/class/power_supply/
```

---

## 4. SSD health

Install the tool:

```bash
sudo apt install smartmontools
```

Read the drive by hand:

```bash
sudo smartctl -A -j /dev/nvme0
```

You should see JSON. The fields that matter:

| Field | Meaning |
|-------|---------|
| `percentage_used` | wear. 0 is new, 100 is used up |
| `data_units_written` | written data. One unit is 512,000 bytes |
| `power_on_hours` | hours the drive was on |
| `temperature` | drive temperature |
| `media_errors` | media faults. It must stay at 0 |

On a SATA drive the names are different. Look for `Reallocated_Sector_Ct`
(ID 5), `Power_On_Hours` (ID 9), `Temperature_Celsius` (ID 194) and
`Total_LBA_Written` (ID 241).

### Write the JSON as root, every 5 minutes

The dashboard must not run `smartctl` itself. A root timer writes one small
file, and the page only reads that file.

Create `/home/YOUR_USER/dashboard/bin/ssd-health.sh`:

```bash
#!/bin/sh
set -eu
OUT=/home/YOUR_USER/dashboard/.state/ssd.json
/usr/sbin/smartctl -A -j /dev/nvme0 > "\$OUT.tmp"
mv "\$OUT.tmp" "\$OUT"
chown YOUR_USER:YOUR_USER "\$OUT"
chmod 600 "\$OUT"
```

Make it runnable:

```bash
chmod 755 /home/YOUR_USER/dashboard/bin/ssd-health.sh
```

Create `/etc/systemd/system/ssd-health.service`:

```ini
[Unit]
Description=Write SSD health JSON

[Service]
Type=oneshot
ExecStart=/home/YOUR_USER/dashboard/bin/ssd-health.sh
```

Create `/etc/systemd/system/ssd-health.timer`:

```ini
[Unit]
Description=Run SSD health every 5 minutes

[Timer]
OnBootSec=2min
OnUnitActiveSec=5min

[Install]
WantedBy=timers.target
```

Start it:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now ssd-health.timer
systemctl list-timers ssd-health.timer
```

You should see the next run time, and a file at
`/home/YOUR_USER/dashboard/.state/ssd.json` within 5 minutes.

### The sudo rule

The timer runs as root, so the script above needs no sudo. The rule below is
only for the manual test, where you run `smartctl` as your own user:

```bash
echo 'YOUR_USER ALL=(root) NOPASSWD: /usr/sbin/smartctl -A -j /dev/nvme0' \
  | sudo tee /etc/sudoers.d/dashboard-smart
sudo chmod 440 /etc/sudoers.d/dashboard-smart
sudo visudo -c
```

You should see `parsed OK`.

**The catch:** the device name is not always `/dev/nvme0`. Check with
`lsblk`. Some USB bridges also need `-d sat` after the device name.

---

## 5. Pi-hole

Install Pi-hole on the laptop or on another small machine:

```bash
curl -sSL https://install.pi-hole.net | bash
```

The installer asks for an upstream DNS server and a password. Write the
password down.

Open the admin page:

```text
http://YOUR_PI_IP/admin
```

You should see the Pi-hole login page.

### Read the statistics

Pi-hole v6 uses a session id. Get one:

```bash
curl -s -X POST http://YOUR_PI_IP/api/auth \
  -H 'Content-Type: application/json' \
  -d '{"password":"YOUR_PIHOLE_PASSWORD"}'
```

You should see JSON with a `session.sid` value. Use it in the next calls:

```bash
curl -s http://YOUR_PI_IP/api/stats/summary -H "X-FTL-SID: YOUR_SID"
```

The answer holds the query count, the blocked count and the block percentage.

### Block, allow and toggle

```bash
curl -s -X POST http://YOUR_PI_IP/api/domains/deny/exact/ads.example.com \
  -H "X-FTL-SID: YOUR_SID"

curl -s -X POST http://YOUR_PI_IP/api/domains/allow/exact/ads.example.com \
  -H "X-FTL-SID: YOUR_SID"

curl -s -X POST http://YOUR_PI_IP/api/dns/blocking \
  -H "X-FTL-SID: YOUR_SID" \
  -H 'Content-Type: application/json' \
  -d '{"blocking":false,"timer":null}'
```

The toggle changes the blocking state through the Pi-hole API only. It does
not stop the Pi-hole service and it does not touch `systemctl`. DNS keeps
answering; only the filtering changes.

**The catch:** Pi-hole v6 changed the API. On v5 the paths start with
`/admin/api.php` and the token goes in the `auth` parameter. Check your
version on the admin page before you copy the calls.

---

## 6. Phone location and the map

The phone sends its position with the Traccar Client app. The laptop keeps the
points in a file per day.

### The receiver

Create `/home/YOUR_USER/dashboard/bin/location-receiver.py`:

```python
#!/usr/bin/env python3
"""Receive OsmAnd points from Traccar Client. One file per day."""
import datetime
import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

BASE = "/home/YOUR_USER/dashboard/.state/tracks"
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
```

Test it:

```bash
python3 /home/YOUR_USER/dashboard/bin/location-receiver.py
```

In a second terminal:

```bash
curl "http://localhost:5055/?lat=60.0123&lon=24.0123&timestamp=1700000000"
```

You should see `OK`, and a new file in `.state/tracks/`.

### Keep one week

Create `/home/YOUR_USER/dashboard/bin/tracks-cleanup.sh`:

```bash
#!/bin/sh
set -eu
DIR=/home/YOUR_USER/dashboard/.state/tracks
YESTERDAY=\$(date -d yesterday +%Y-%m-%d)
GPX="\$DIR/\$YESTERDAY.gpx"
if [ -f "\$GPX" ] && ! tail -n 1 "\$GPX" | grep -q '</gpx>'; then
  printf '</trkseg></trk></gpx>\n' >> "\$GPX"
fi
find "\$DIR" -type f -mtime +7 -delete
```

The script closes yesterday's GPX file, then deletes files older than 7 days.

Add a daily timer. Create `/etc/systemd/system/tracks-cleanup.service`:

```ini
[Unit]
Description=Close and clean old track files

[Service]
Type=oneshot
ExecStart=/home/YOUR_USER/dashboard/bin/tracks-cleanup.sh
```

Create `/etc/systemd/system/tracks-cleanup.timer`:

```ini
[Unit]
Description=Run track cleanup once a day

[Timer]
OnCalendar=daily
Persistent=true

[Install]
WantedBy=timers.target
```

```bash
sudo chmod 755 /home/YOUR_USER/dashboard/bin/tracks-cleanup.sh
sudo systemctl daemon-reload
sudo systemctl enable --now tracks-cleanup.timer
```

### What the page shows

The page reads the newest line of today's file and shows the point, the
accuracy and the age. The **"Use my location"** button in the journey card
fills the From field with the newest point. It does not ask the browser for a
location.

---

## 7. Intruder photos

The phone takes one picture with its front camera after a failed unlock, and
posts it to the laptop.

### The token

Make a long random token on the laptop:

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

Copy the output into the phone macro and into the server. Do not put it in this
repository.

### The receiver

Replace the `do_POST` method in `server.py` with this one. It handles the
layout and the photo upload:

```python
    def do_POST(self):
        if self.path == "/api/intruder":
            if self.headers.get("X-Token") != "YOUR_TOKEN":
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
```

Add `import datetime` at the top of `server.py`.

The receiver saves one file per photo, mode 600, in a folder per day. The page
shows the newest photo, its time and a short list of the last few.

### The MacroDroid macro

Build it on the phone. The exact fields are in section 12.

**The catch:** the phone must reach the laptop. On the home network that is the
laptop address; over 4G it is the tailnet name from section 8. Test the upload
with `curl` from the phone browser first.

---

## 8. Reaching the laptop from anywhere

Tailscale makes a private network between the laptop and the phone. No port is
opened on the router.

On the laptop:

```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
tailscale status
```

You should see your laptop and your phone in the list.

On the phone: install Tailscale from the Play Store and sign in with the same
account.

The phone then uses one of these addresses:

```text
http://YOUR_TAILNET_NAME:8787
http://YOUR_TAILNET_IP:8787
```

`YOUR_TAILNET_NAME` is the MagicDNS name of the laptop. `YOUR_TAILNET_IP` is
the address in the Tailscale admin console. Both are private to your tailnet.

On the home network the same page is at `http://YOUR_LAPTOP_LAN_IP:8787`.
That address only works at home.

**The catch:** the server must listen on all interfaces. The `server.py` above
uses `0.0.0.0`, so it does. If you change it to `127.0.0.1`, the phone cannot
connect. MagicDNS must also be on in the admin console.

---

## 9. The journey card

The journey card uses the Digitransit routing API. A key is needed now. The
old open endpoint is closed.

1. Open the Digitransit portal: <https://portal-api.digitransit.fi>
2. Make an account.
3. Add a subscription for the Routing API and the Geocoding API.
4. Copy the subscription key.

Keep the key outside the repository:

```bash
mkdir -p /home/YOUR_USER/.secrets
chmod 700 /home/YOUR_USER/.secrets
printf '%s\n' 'YOUR_KEY' > /home/YOUR_USER/.secrets/digitransit.key
chmod 600 /home/YOUR_USER/.secrets/digitransit.key
```

The two endpoints:

```text
https://api.digitransit.fi/routing/v2/finland/gtfs/v1
https://api.digitransit.fi/geocoding/v1/search
```

Test the key:

```bash
curl -s 'https://api.digitransit.fi/geocoding/v1/search?text=Example%20Station&size=1' \
  -H "digitransit-subscription-key: \$(cat /home/YOUR_USER/.secrets/digitransit.key)"
```

You should see JSON with one place.

The server sends the key in the `digitransit-subscription-key` header. It
keeps the answer for 60 seconds, so a reload does not spend a request.

**The catch:** the key is read by the server, never by the page. If the page
shows "needs key", the file is missing or the service cannot read it.

---

## 10. Uptime alerts

Two free services: healthchecks.io for the heartbeat, ntfy.sh for the phone
message.

1. Make a free check at <https://healthchecks.io>. Set the period to 10
   minutes and the grace time to 5 minutes.
2. Copy the ping URL, for example `https://hc-ping.com/YOUR_UUID`.
3. In the check settings, add an integration of type "ntfy" with the topic
   `YOUR_TOPIC`.
4. Install the ntfy app on the phone and subscribe to `YOUR_TOPIC`.

Create `/home/YOUR_USER/dashboard/bin/heartbeat.sh`:

```bash
#!/bin/sh
set -eu
curl -fsS -m 10 --retry 3 https://hc-ping.com/YOUR_UUID > /dev/null
```

Create `/etc/systemd/system/heartbeat.service`:

```ini
[Unit]
Description=Send heartbeat

[Service]
Type=oneshot
ExecStart=/home/YOUR_USER/dashboard/bin/heartbeat.sh
```

Create `/etc/systemd/system/heartbeat.timer`:

```ini
[Unit]
Description=Send heartbeat every 10 minutes

[Timer]
OnBootSec=2min
OnUnitActiveSec=10min
Persistent=true

[Install]
WantedBy=timers.target
```

```bash
sudo chmod 755 /home/YOUR_USER/dashboard/bin/heartbeat.sh
sudo systemctl daemon-reload
sudo systemctl enable --now heartbeat.timer
```

What you get:

- **Down:** no ping arrives inside the period plus the grace time. The phone
  gets one message.
- **Back up:** the next ping arrives and the phone gets one message.
- **Retry on boot:** `OnBootSec=2min` sends a ping two minutes after boot, so a
  short power cut does not look like a long outage.

**The catch:** the timer only runs while the machine is on. A powered-off
laptop is reported as down, and that is correct.

---

## 11. Remote desktop, optional

Install the RDP server:

```bash
sudo apt install xrdp
sudo systemctl enable --now xrdp
```

You should see `Active: active (running)`.

RDP listens on port 3389 on every interface. The rule below is the fence that
keeps it off the local network. Only the tailnet may connect.

Create `/etc/nftables.conf`:

```text
#!/usr/sbin/nft -f
flush ruleset

table inet filter {
  chain input {
    type filter hook input priority 0; policy accept
    ct state established,related accept
    iif lo accept
    tcp dport 3389 ip saddr != YOUR_TAILNET_RANGE drop
  }
}
```

`YOUR_TAILNET_RANGE` is the address range of your tailnet, shown in the
Tailscale admin console. It is not a public address.

Load it and keep it at boot:

```bash
sudo nft -f /etc/nftables.conf
sudo systemctl enable --now nftables
sudo nft list ruleset
```

You should see your `tcp dport 3389` rule in the list.

**The catch:** without this rule, xrdp answers on the home network too. Test
from the phone on 4G, and test that the laptop address on the home network is
refused.

**The second catch:** `flush ruleset` removes every other firewall rule on the
machine. If you already have rules, add the `table inet filter` block to your
current file instead of replacing the file.

---

## 12. The phone

Do these four things once.

### 1. Tailscale

Install Tailscale from the Play Store. Sign in with the same account as the
laptop. Leave it on.

### 2. The dashboard on the home screen

Open `http://YOUR_TAILNET_NAME:8787` in Chrome. Use the menu and choose
"Add to Home screen". The icon opens the dashboard over 4G too.

### 3. Traccar Client

Install Traccar Client. Set these fields:

| Field | Value |
|-------|-------|
| Device identifier | `phone-a` |
| Server URL | `http://YOUR_TAILNET_NAME:5055` |
| Protocol | OsmAnd |
| Interval | 60 seconds |
| Distance | 0 |

Turn the service on. A new point should appear in `.state/tracks/` within a
minute.

### 4. The MacroDroid macro

Install MacroDroid. Make one macro with these exact fields:

| Step | Field | Value |
|------|-------|-------|
| Trigger | Trigger type | Failed Login Attempt |
| Action 1 | Action type | Delete File |
| Action 1 | File path | `/storage/emulated/0/DCIM/.intruder.jpg` |
| Action 2 | Action type | Take Picture |
| Action 2 | Camera | Front |
| Action 2 | Save to | `/storage/emulated/0/DCIM/.intruder.jpg` |
| Action 3 | Action type | Wait |
| Action 3 | Seconds | 2 |
| Action 4 | Action type | HTTP Request |
| Action 4 | Method | POST |
| Action 4 | URL | `http://YOUR_TAILNET_NAME:8787/api/intruder` |
| Action 4 | Header | `X-Token: YOUR_TOKEN` |
| Action 4 | Content type | `application/octet-stream` |
| Action 4 | Body | the file `/storage/emulated/0/DCIM/.intruder.jpg` |

Grant the camera permission to MacroDroid. Test the macro with the "test"
button before you close the editor.

**The catch:** the delete step is there so an old picture is never sent twice.
If the delete step fails, the old picture is uploaded again.

---

## 13. Troubleshooting

**The page loads but one card says the data is stale.**
The reader or its timer stopped. Check the timer and the file:

```bash
systemctl list-timers --all | grep -E 'ssd-health|heartbeat|tracks'
ls -l /home/YOUR_USER/dashboard/.state/
```

Run the service once by hand and read the error:

```bash
sudo systemctl start ssd-health.service
journalctl -u ssd-health.service -n 20
```

**The photos do not arrive.**
Check three things in this order: the token in the macro matches the token in
`server.py`; the file path in the macro is the same path the camera writes; the
phone is on the tailnet. Test from the phone browser:

```text
http://YOUR_TAILNET_NAME:8787/api/ssd.json
```

If that fails, the phone cannot reach the laptop. See section 8.

**The journey card says it needs a key.**
The key file is missing, empty or not readable by the service user:

```bash
ls -l /home/YOUR_USER/.secrets/digitransit.key
sudo -u YOUR_USER cat /home/YOUR_USER/.secrets/digitransit.key
```

**The temperature cards are empty.**
`lm-sensors` is not set up:

```bash
sudo apt install lm-sensors
sudo sensors-detect --auto
sensors -j
```

**The SSD card is empty.**
`smartctl` needs root, or the device name is wrong:

```bash
sudo smartctl -A -j /dev/nvme0 | head -n 5
lsblk
```

**The dashboard does not start at login.**
Check the unit and the linger setting:

```bash
systemctl --user status dashboard.service
journalctl --user -u dashboard.service -n 20
loginctl show-user YOUR_USER | grep Linger
```

If `Linger=no`, run `sudo loginctl enable-linger YOUR_USER` and reboot.

---

## Licence and scope

This is a personal hobby project. It is shared as it is, with no support and no
promise that it fits your machine.

Licence: MIT. See the `LICENSE` file in this repository.

## How the demo page relates to a real setup

The page in this repository is a mockup. It has no server, no timers and no
keys. Every value is invented, every address is a placeholder, and the
intruder card shows a plain white image.

The real setup keeps the same page and the same card layout. The difference is
where the numbers come from: small files in `.state/`, written by the readers
and timers in this guide. The page reads those files and nothing else.

If you copy the mockup, keep the demo data out of the real page. A public
repository must never hold a real address, a real name or a real token.
