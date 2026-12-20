# Mindora — Mental Wellness Journal

> **Soft Pastel Wellness — A Gentle Space for Your Mind.**

Mindora is a responsive frontend web application designed as a calm, personal digital sanctuary where users can check in on their daily mood, receive empathetic motivational notes, write personal journal entries freely, review past check-ins on a calendar and timeline, and explore visual mood statistics.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| **HTML5** | Semantic page structure across all 9 views |
| **CSS3** | Soft Pastel Wellness theme, page-specific pastel identities, and responsive desktop/tablet/mobile layouts |
| **JavaScript (ES6+)** | Application state, form validation, routing, DOM rendering, and business rules |
| **Chart.js (v4)** | Doughnut, Bar, and Line visualizations on the Mood Statistics page |
| **LocalStorage / SessionStorage** | Client-side persistence for prototype accounts, check-ins, and journal entries |

No frameworks, bundlers, or backend services are required. The storage helpers in `js/utils.js` are separated from UI code so a real backend (such as Supabase) can be plugged in during a later phase without rewriting the interface.

---

## Folder Structure

```text
Mindora/
├── index.html                  # App shell, auth screens (Login & Register), sidebar, mobile nav, modal & toast roots
├── README.md                   # Project documentation
├── assets/
│   └── images/
│       └── mindora-logo.jpg    # Official Mindora brand logo
├── css/
│   ├── style.css               # Design tokens, typography, page backgrounds, auth pages, shell, profile, modal/toast
│   ├── dashboard.css           # Dashboard welcome banner & 5-card grid
│   ├── mood.css                # 4 pastel mood cards & motivational message screen
│   ├── journal.css             # Journal list toolbar/cards & diary editor layout
│   ├── history.css             # Interactive monthly calendar & timeline list
│   └── statistics.css          # Period pills, summary KPI cards & Chart.js containers
├── data/
│   └── mockData.js             # Mood definitions, empathetic messages, demo user, 90-day mock check-ins & journals
└── js/
    ├── utils.js                # LocalStorage helpers, date formatting, HTML escaping, modals & toasts
    ├── authentication.js       # Sign in, Register, Forgot Password modal, Remember Me, Logout
    ├── navigation.js           # Switches between all 9 pages & highlights active desktop/mobile nav items
    ├── dashboard.js            # Renders greeting, Today's Mood, Check-in CTA, Journal preview, 7-day strip, Quick Access
    ├── mood.js                 # Mood selection, 1-check-in-per-day enforcement, motivational message display
    ├── journal.js              # Journal list, live search/date filtering, Journal Editor CRUD & delete confirmation
    ├── history.js              # Interactive calendar (clickable day filter), date filter & timeline view
    ├── statistics.js           # Dynamic mood calculations (excluding journals) & Chart.js Doughnut/Bar/Line charts
    ├── profile.js              # User profile view, Edit Profile form & wellness counts
    └── app.js                  # App bootstrap: seeds prototype storage & binds global listeners
```

---

## How to Run Locally

1. **No installation is required** — Mindora uses pure HTML, CSS, and JavaScript.
2. **Option A — Built-in Local Server (recommended, zero dependencies):**
   - Double-click `start-mindora.bat`, **or**
   - Open a terminal in the `Mindora` folder and run:
     ```bash
     node server.js
     ```
   Then open `http://localhost:8080` in your browser.
   *(Note: If you use the editor's **F5 / Run** button to open `http://localhost:8080`, make sure `node server.js` or `start-mindora.bat` is running first.)*
3. **Option B — VS Code Live Server or Direct Browser Open:**
   Open `index.html` with VS Code **Live Server**, or open `index.html` directly in your browser. *(Note: Chart.js and Google Fonts load from CDNs, so an internet connection is needed for charts and webfonts.)*

### Demo Account
On first visit, Mindora seeds a demo account pre-filled on the Login screen:
- **Email:** `amara.lane@mindora.app`
- **Password:** `mindora123`

*(Today's mood check-in is intentionally left open for Amara so you can try the Mood Check-in flow immediately after signing in. You can also register a brand-new account to see all empty states.)*

---

## Main Features & Rules

1. **9 Connected Pages:**
   - **Login** & **Register** (with show/hide password toggle, Remember Me, Forgot Password reset modal, and input validation)
   - **Dashboard** (personalized greeting, Today's Mood, Mood Check-in card, Recent Journal preview, 7-Day Mood Overview, Quick Access)
   - **Mood Check-in** (5 pastel mood cards: Happy 😄, Good 🙂, Neutral 😐, Tired 😔, Sad 😢)
   - **Journal** & **Journal Editor / Detail** (create, read, edit, delete with confirmation, live search, date filter)
   - **Mood History** (interactive monthly calendar with clickable days, date filter, and timeline)
   - **Mood Statistics** (Last 7 / 30 / 90 Days filter, KPI cards, Doughnut, Bar, and Line charts)
   - **Profile** (avatar initials, display name, email, creation date, Edit Profile, Sign Out)
2. **One Check-in Per Day Rule:**
   `hasCheckedInToday(userId)` in `js/mood.js` compares saved check-in dates against today's local `YYYY-MM-DD` date key. Once checked in, returning to Mood Check-in displays today's saved mood and motivational message instead of allowing duplicate entries.
3. **Journal Independence:**
   Writing, editing, or deleting journals in `js/journal.js` never requires choosing a mood, allows multiple entries on the same day, never creates mood check-ins, and never affects Mood Statistics.

---

## How LocalStorage Persistence Works

`js/utils.js` defines five keys under `STORAGE_KEYS`:
- `mindora_initialized_v1` — Prevents re-seeding demo data after the first visit.
- `mindora_users_v1` — Stores local prototype user accounts.
- `mindora_session_v1` — Stores the signed-in user ID (saved in `localStorage` when **Remember me** is checked, or `sessionStorage` when unchecked).
- `mindora_mood_checkins_v1` — Stores daily mood check-in records (`{ id, userId, date, mood, motivationalMessage, createdAt }`).
- `mindora_journal_entries_v1` — Stores independent journal entries (`{ id, userId, title, content, date, updatedAt }`).

To reset the prototype back to its original seeded state, clear your browser's LocalStorage for the site and reload.

---

## Key JavaScript Functions to Study

- `initializePrototypeStorage()` (`js/utils.js`) — Seeds initial demo data only once on first load.
- `navigateTo(pageName, options)` (`js/navigation.js`) — Protects authenticated routes, updates `body[data-page]` for pastel backgrounds, syncs active navigation, and renders the target screen.
- `handleLoginSubmit(event)` & `handleRegisterSubmit(event)` (`js/authentication.js`) — Validates credentials and manages local session state.
- `hasCheckedInToday(userId)` & `confirmMoodCheckin()` (`js/mood.js`) — Enforces one mood check-in per calendar day and pairs the mood with an empathetic message.
- `saveJournal(existingId)` & `confirmDeleteJournal(entryId, onDeleted)` (`js/journal.js`) — Implements independent journal creation, editing, and modal-confirmed deletion.
- `renderHistoryCalendar(userCheckins)` (`js/history.js`) — Generates a monthly calendar grid where clicking any day filters the mood timeline.
- `calculateMoodStatistics(userId, periodDays)` & `renderStatisticsCharts(stats)` (`js/statistics.js`) — Dynamically summarizes `moodCheckins` by 7/30/90 days and renders Doughnut, Bar, and Line charts with Chart.js.

---

## Docker Compose Operations (Laravel + MySQL + Nginx + Cloudflare Tunnel)

Mindora runs as a full-stack Laravel 13 + PHP 8.5 FPM + MySQL 8.4 + Nginx application with separate Docker Compose files for development and production.

### Why Development and Production Use Separate Compose Project Names

Both environments define a `mysql` service (`DB_HOST=mysql` inside their own private Docker bridge networks). Previously, both Compose files defaulted to the folder name `mindora`, which caused service and network collisions (including conflicts on the `mysql` container).

To completely isolate the two stacks:
- **Development (`compose.yaml`)** uses Compose project name **`mindora-dev`** and network `mindora-dev_mindora_net`.
- **Production (`compose.production.yaml`)** uses Compose project name **`mindora-prod`** and network `mindora-prod_mindora_prod_net`.

Because each stack has its own project name and network, starting, stopping, or recreating development services never stops, replaces, or conflicts with production services (and vice versa).

### Protected Persistent Volumes (Do Not Delete)

Both Compose configurations reference their existing external Docker volumes by exact name so upgrading or switching project names never creates a blank database volume or deletes stored data:

| Environment | Volume Role | Exact Docker Volume Name |
|---|---|---|
| **Production** | MySQL 8.4 database (`users`, `moods`, `motivational_messages`, `mood_checkins`, `journals`, `sessions`, etc.) | **`mindora_mindora_prod_mysql_data`** *(NEVER delete)* |
| **Production** | Uploaded profile photos (`storage/app/public`) | **`mindora_mindora_prod_storage_public`** *(NEVER delete)* |
| **Development** | Local Docker MySQL 8.4 database | **`mindora_mindora_mysql_data`** |
| **Development** | Local Docker uploaded profile photos | **`mindora_mindora_storage_public`** |

> **CRITICAL WARNING:** **Never run `docker compose down -v` or `docker volume prune` as routine cleanup.** The `-v` flag removes attached persistent volumes and can cause permanent data loss. Always use `stop` or `down` (without `-v`).

*(Note: Because these volumes are declared `external: true`, if you ever deploy to a brand-new server that does not have the volumes yet, create them once beforehand with `docker volume create <volume_name>`.)*

### 1. Start Development Services (`mindora-dev`)

Copy `.env.docker.example` to `.env.docker` (fill in placeholder values locally; never commit `.env.docker`), then start the development stack (`http://127.0.0.1:8080`):

```bash
docker compose --env-file .env.docker -p mindora-dev -f compose.yaml up -d --build
```

### 2. Start phpMyAdmin (Development Only)

phpMyAdmin runs under the optional `tools` profile at `http://127.0.0.1:8081`:

```bash
docker compose --env-file .env.docker -p mindora-dev -f compose.yaml --profile tools up -d phpmyadmin
```

Stop phpMyAdmin when finished:

```bash
docker compose --env-file .env.docker -p mindora-dev -f compose.yaml --profile tools stop phpmyadmin
```

### 3. Start Production Services (`mindora-prod`)

Copy `.env.production.example` to `.env.production` (fill in `APP_KEY`, database passwords, and `CLOUDFLARE_TUNNEL_TOKEN`; never commit `.env.production`).

Start core production services (`mysql`, `app`, `nginx`):

```bash
docker compose --env-file .env.production -p mindora-prod -f compose.production.yaml up -d --build
```

Start production including Cloudflare Tunnel (`tunnel` profile):

```bash
docker compose --env-file .env.production -p mindora-prod -f compose.production.yaml --profile tunnel up -d
```

### 4. Check Container Health

- **Development:**
  ```bash
  docker compose --env-file .env.docker -p mindora-dev -f compose.yaml ps
  ```
- **Production:**
  ```bash
  docker compose --env-file .env.production -p mindora-prod -f compose.production.yaml --profile tunnel ps
  ```

### 5. Inspect Logs

- **Development:**
  ```bash
  docker compose --env-file .env.docker -p mindora-dev -f compose.yaml logs -f app nginx mysql
  ```
- **Production:**
  ```bash
  docker compose --env-file .env.production -p mindora-prod -f compose.production.yaml --profile tunnel logs -f app nginx mysql cloudflared
  ```

### 6. Stop Development Without Affecting Production

```bash
docker compose --env-file .env.docker -p mindora-dev -f compose.yaml --profile tools stop
```

*(Or `docker compose --env-file .env.docker -p mindora-dev -f compose.yaml --profile tools down` — **without `-v`**.)*

### 7. Stop Production Without Affecting Development

```bash
docker compose --env-file .env.production -p mindora-prod -f compose.production.yaml --profile tunnel stop
```

*(Or `docker compose --env-file .env.production -p mindora-prod -f compose.production.yaml --profile tunnel down` — **without `-v`**.)*

