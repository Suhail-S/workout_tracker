# Home Gym Log

Self-hosted workout tracker for the family. Everyone picks their profile on the start screen,
logs sets and weights against their own routine, gets a nudge when it is time to add weight,
and sees their stats. Runs on the home server in Docker; phones open it at **http://gym.local**.

## Screenshots

Taken from a demo instance filled with the built-in sample data (`server/src/sample.js`).

<table><tr>
<td align="center" valign="top"><img src="docs/screenshots/profiles.png" width="200" alt="1. Pick who is training"><br><sub>1. Pick who is training</sub></td>
<td align="center" valign="top"><img src="docs/screenshots/workout.png" width="200" alt="2. Log sets; the card says when to add weight"><br><sub>2. Log sets; the card says when to add weight</sub></td>
<td align="center" valign="top"><img src="docs/screenshots/stats.png" width="200" alt="3. Streaks, weekly sessions, steps"><br><sub>3. Streaks, weekly sessions, steps</sub></td>
<td align="center" valign="top"><img src="docs/screenshots/routine.png" width="200" alt="4. Edit days, schedule and settings"><br><sub>4. Edit days, schedule and settings</sub></td>
</tr></table>

## Install and run

Needs Docker with the Compose plugin on a machine in your home network. Nothing else is installed on the host.

```sh
git clone https://github.com/Suhail-S/workout_tracker.git && cd workout_tracker
cp .env.example .env        # optional: change the port or the names
docker compose up -d --build
```

Then open **http://gym.local** on any phone/laptop on the Wi-Fi. That is the only address the
tracker answers to: the bare server IP and any other host name get a 404 from nginx.
Data lives in `./data/workout.db` on the host.

Three containers start:

| container         | what it does                                                                 |
|-------------------|------------------------------------------------------------------------------|
| `workout-proxy`   | nginx on port 80; serves the app only for `GYM_HOST`, 404 for everything else |
| `workout-tracker` | Node/Express API + the built React app, SQLite in `/data` (→ `./data`); only reachable through the proxy |
| `workout-mdns`    | Avahi on the host network announcing `GYM_HOST` → this server                |

### Name and port

Edit `.env`:

- `GYM_HOST=gym.local` → the tracker's address(es), space separated.
- `HTTP_PORT=80` → change if port 80 is used by something else (the address then needs `:port`).
- `HTTPS_PORT=8443` → the real site is **https://gym.home:8443** (443 belongs to the medicine stack).
  Plain `http://gym.home` forwards there, so typing the name without a port still works.
- `CA_DIR` → the home CA that signs the certificate (shared with `../medicine_inventory/tls/ca`, so a
  phone trusts one CA for every site in the house).

`.local` names are announced with mDNS, so they work with no router changes on iPhone, Mac, Windows 10+,
Linux and Android 12+. **Older Android phones (and many Huawei/EMUI ones) cannot resolve `.local` at all**
and show `DNS_PROBE_FINISHED_NXDOMAIN`. For those, add a normal DNS name:

1. In the router's admin page find *DNS / local hostnames / DHCP static names* and add
   `gym.home` → the server's LAN IP (or use a Pi-hole / AdGuard Home "local DNS record").
2. Set `GYM_HOST=gym.local gym.home` in `.env` and run `docker compose up -d`.
3. Open `http://gym.home` on the phone. `gym.local` keeps working everywhere else.

On Android also check *Settings → Network → Private DNS* is **Off/Automatic** and in Chrome
*Settings → Privacy → Use secure DNS* is **off**; both send local names to a public resolver.

### HTTPS certificate

```sh
sh tls/make-certs.sh          # issues tls/server.crt for GYM_HOST + the LAN IP, signed by the home CA
docker compose restart proxy  # after a renewal (needed every ~2 years; the script says when)
```

The CA itself is created by the medicine stack (`../medicine_inventory/tls/make-certs.sh`). Phones
that already trust it (installed from `https://meds.home/ca.crt`) need nothing new; the same file is
also served at `https://gym.home:8443/ca.crt`.

### Firewall

The server runs ufw. Phones need these two rules (example subnet 192.168.0.0/24: use your own):

```sh
sudo ufw allow from 192.168.0.0/24 to any port 5353 proto udp comment 'mDNS gym.local'
sudo ufw allow from 192.168.0.0/24 to any port 80 proto tcp comment 'nginx proxy'
```

(Docker-published ports, including 8443, bypass ufw; the rules above matter only for host services.)

### Hosting another site later

Add a second nginx template in `proxy/templates/` with its own `server_name`, and append the name
to `MDNS_HOSTS` in `docker-compose.yml` (space separated); the mDNS container publishes every name
listed there. Then `docker compose up -d`.

### Add to home screen

Open **https://gym.home:8443** (the HTTPS address, with the home CA trusted on the phone), then:

- **iPhone**: Safari → Share → *Add to Home Screen*. Opens full-screen.
- **Android**: Chrome → ⋮ → *Install app* (or *Add to Home screen*). Chrome only offers a real
  install over HTTPS; from the old `http://` address it makes a shortcut that opens in a browser tab.

An icon added from the old `http://gym.local` address keeps working through the redirect, but
re-add it from the HTTPS address so it opens as an app.

### Starts by itself

Nothing to do after a reboot: Docker is enabled at boot and all three containers use
`restart: unless-stopped`, so they come back automatically (and after a crash). No tmux or terminal
session needs to stay open. Only `docker compose down` / `docker stop` keeps them stopped.

### App icon colour

The launcher icons are generated, not hand-drawn:

```sh
python3 client/scripts/make-icons.py client/public '#0ABAB5'   # Tiffany green (current)
docker compose up -d --build workout
```

The in-app accent is `C.accent` in `client/src/theme.js`. After changing icons, phones may need the
app removed and re-added to the home screen to show the new one.

### Backups

The whole state is one file: copy `data/workout.db` (stop the container first, or copy the
`.db`, `.db-wal` and `.db-shm` files together).

### Update

```sh
git pull            # or copy the new files over
docker compose up -d --build
```

Phones pick the new build up by themselves: every build stamps a version into the service worker, the
app checks for a new version whenever it is opened or brought back to the foreground, and reloads (or
shows a "New version ready — tap to refresh" bar if you are mid-typing). The version shows at the
bottom of the start screen and the Workout screen, so you can confirm what a phone is running.

### Sample data

To see history, stats and progression suggestions without waiting weeks, create a **Test** profile
with six weeks of realistic sessions (re-running replaces it; delete it from its Routine tab when done):

```sh
docker exec workout-tracker node server/src/sample.js
```

## How it works

- **Profiles** — tap your name, no password (LAN only). Each profile has its own routine, schedule,
  sessions, progression settings and sound toggle.
- **Starting plan** — a new profile picks a starter (recommended 5-day split, 3-day full body,
  upper/lower, push-pull-legs, CrossFit, mobility, or empty). Nothing else needs setting up; a welcome
  card on the first workout explains what to do.
- **Routine** — any number of days, each a list of exercises from the built-in library (with the
  form diagrams) or custom ones you add. Pick which weekdays you train; days rotate through those
  slots. Each exercise has a type: weight & reps, bodyweight reps, timed in seconds, or timed in
  minutes — timed and bodyweight exercises show a single column, no weight.
- **Progression** — after *N* sessions (default 2) at the same weight where every set reached the
  top of the rep range, the exercise card suggests +2.5 kg (both configurable). If the reps are not
  there yet it says so instead. Bodyweight/timed work gets a "beat last time" nudge, never a kg number.
- **Exercise order rotates** — each session of a day starts one exercise further down the list
  (A B C D → B C D A → …) so the same movement isn't always done last and tired. The order is fixed
  when the day's first set is logged and shown under the tabs. Profile default under Routine → Settings;
  each day card under Routine → Days has its own On/Off switch that overrides it (↺ follows the profile again).
- **Library** — 61 exercises, each with its own start/finish diagram and muscle map, filed under one
  or more categories (Sit-Ups are under both Core and CrossFit). Custom exercises pick a type and
  category when created.
- **Steps & weight** — daily steps / walk / run card with a target, weekly weigh-in prompt, goal weight;
  charts under Stats. Step entries above 100,000 are refused and anything above 40,000 gets a warning.
- **Fixing mistakes** — Stats → Recent days lists gym sessions and steps / runs together, newest first,
  each with an Edit button: change or clear sets (or delete the whole session), or correct a day's steps /
  walk / run. A date picker adds or fixes any day.
- **Sounds** — short synthesized beeps that mix with music/podcasts: no `<audio>` element, iOS
  "ambient" session, audio context released after every sound. On iPhone they obey the silent switch.



## Development

```sh
# API (needs Node ≥ 22.13 for the built-in sqlite module)
cd server && npm install && npm start          # http://localhost:8080, DB in ./data
cd server && npm test                          # progression, rotation, step-target rules

# Client with hot reload (proxies /api to :8080)
cd client && npm install && npm run dev        # http://localhost:5173
```

Layout: `server/src` (Express routes, `db.js` schema, `progression.js` rules, `seed.js` default plan),
`client/src` (React screens under `components/`, diagrams in `exerciseLibrary.jsx`), `proxy/` (nginx
templates), `mdns/` (Avahi + optional aliases).



## Cheat sheet
docker compose ps                  # is it running?
docker compose logs -f             # watch logs (Ctrl+C to stop)
docker compose down                # stop it (data is kept in ./data)
docker compose up -d --build       # rebuild after editing code
docker exec workout-tracker node server/src/sample.js   # regenerate the Test profile
cp data/workout.db ~/gym-backup-$(date +%F).db          # backup (stop first for a clean copy)
