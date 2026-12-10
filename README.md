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
