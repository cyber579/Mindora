/* ==========================================================================
   MINDORA — DASHBOARD PAGE (Page 3)
   Fetches the user's mood check-ins and journals from Laravel and renders the
   welcome greeting and 5 main dashboard cards.
   ========================================================================== */

const JOURNAL_PRIVACY_STORAGE_KEY = "mindora_journal_privacy_hidden";
let dashboardGreetingIntervalId = null;
let dashboardVisibilityListenerBound = false;
let journalPrivacyFallbackHidden = false;
let cachedDashboardRecentJournals = [];

/**
 * Returns whether Dashboard journal previews are currently hidden in this tab session.
 */
function getDashboardJournalPrivacyHidden() {
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      return window.sessionStorage.getItem(JOURNAL_PRIVACY_STORAGE_KEY) === "true";
    }
  } catch (error) {
    return journalPrivacyFallbackHidden;
  }

  return journalPrivacyFallbackHidden;
}

/**
 * Stores the Dashboard journal privacy preference for the current tab session.
 */
function setDashboardJournalPrivacyHidden(hidden) {
  journalPrivacyFallbackHidden = Boolean(hidden);

  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      window.sessionStorage.setItem(
        JOURNAL_PRIVACY_STORAGE_KEY,
        journalPrivacyFallbackHidden ? "true" : "false"
      );
    }
  } catch (error) {
    // Fallback flag already updated when sessionStorage is unavailable.
  }
}

/**
 * Returns an inline accessible SVG icon for the Dashboard journal Eye Toggle.
 */
function getJournalPrivacyEyeIconSvg(isHidden) {
  if (isHidden) {
    return `
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20C7 20 2.73 16.11 1 12c.74-1.76 1.85-3.36 3.22-4.69"/>
        <path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c5 0 9.27 3.89 11 8a11.05 11.05 0 0 1-2.16 3.19"/>
        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/>
        <line x1="2" y1="2" x2="22" y2="22"/>
      </svg>
    `;
  }

  return `
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  `;
}

/**
 * Renders either the playful privacy shield or recent journal previews inside #dashJournalBody.
 */
function renderDashboardJournalBody(recentJournals) {
  const bodyEl = document.getElementById("dashJournalBody");
  if (!bodyEl) return;

  if (getDashboardJournalPrivacyHidden()) {
    bodyEl.innerHTML = `
      <div class="dash-journal-privacy-state" role="status">
        <div class="dash-journal-privacy-icon" aria-hidden="true">${getNoPeekingBunnyStickerSvg("dash-journal-privacy-bunny")}</div>
        <h3 class="dash-journal-privacy-title">Oops... No Peeking!</h3>
        <p class="dash-journal-privacy-text">Your little thoughts are taking a private moment.</p>
        <p class="dash-journal-privacy-subtext">Your journal entries are hidden from view.</p>
      </div>
    `;
    return;
  }

  bodyEl.innerHTML =
    recentJournals.length > 0
      ? `
        <div class="dash-journal-list">
          ${recentJournals
            .map(
              (entry) => `
                <button
                  type="button"
                  class="dash-journal-item"
                  data-navigate="journal-editor"
                  data-journal-id="${escapeHtml(entry.id)}"
                >
                  <div class="dash-journal-item-top">
                    <span class="dash-journal-item-title">${escapeHtml(entry.title)}</span>
                    <span class="dash-journal-item-date">${escapeHtml(entry.created_at ? formatTimestampShort(entry.created_at) : formatShortDate(entry.date))}</span>
                  </div>
                  <p class="dash-journal-item-excerpt">${escapeHtml(entry.content)}</p>
                </button>
              `
            )
            .join("")}
        </div>
      `
      : `
        <div class="empty-state" style="padding: 22px 16px;">
          <p class="empty-state-text" style="margin-bottom: 0;">
            Your journal pages are blank and ready whenever thoughts come up.
          </p>
        </div>
      `;
}

/**
 * Synchronizes the Eye Toggle button attributes and icon to match privacy state.
 */
function syncJournalPrivacyToggleButton(isHidden) {
  const toggleBtn = document.getElementById("journalPrivacyToggleBtn");
  if (!toggleBtn) return;

  const label = isHidden ? "Show journal previews" : "Hide journal previews";
  toggleBtn.setAttribute("aria-pressed", isHidden ? "true" : "false");
  toggleBtn.setAttribute("aria-label", label);
  toggleBtn.setAttribute("title", label);
  toggleBtn.classList.toggle("journal-privacy-toggle-btn--hidden", isHidden);
  toggleBtn.innerHTML = getJournalPrivacyEyeIconSvg(isHidden);
}

/**
 * Toggles Dashboard journal preview privacy immediately using in-memory journals.
 */
function toggleDashboardJournalPrivacy() {
  const nextHidden = !getDashboardJournalPrivacyHidden();
  setDashboardJournalPrivacyHidden(nextHidden);
  syncJournalPrivacyToggleButton(nextHidden);
  renderDashboardJournalBody(cachedDashboardRecentJournals);
}

/**
 * Clears cached Dashboard journals and session privacy state when signing out.
 */
function resetDashboardTransientState() {
  cachedDashboardRecentJournals = [];
  journalPrivacyFallbackHidden = false;
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      window.sessionStorage.removeItem(JOURNAL_PRIVACY_STORAGE_KEY);
    }
  } catch (error) {
    // Fallback flag already reset when sessionStorage is unavailable.
  }
}

/**
 * Refreshes the dashboard greeting text and today's date pill in place when
 * time crosses a greeting or midnight boundary without re-rendering the page.
 */
function syncDashboardGreetingAndDate() {
  const dashboardSection = document.getElementById("page-dashboard");
  const currentUser = getCurrentUser();
  if (!dashboardSection || !dashboardSection.classList.contains("is-active") || !currentUser) {
    return;
  }

  const greetingTextEl = document.getElementById("dashboardGreetingText");
  if (greetingTextEl) {
    const nextGreeting = getTimeGreeting();
    if (greetingTextEl.textContent !== nextGreeting) {
      greetingTextEl.textContent = nextGreeting;
    }
  }

  const dateTextEl = document.getElementById("dashboardDateText");
  if (dateTextEl) {
    const nextDateLabel = formatLongDate(getTodayDateKey());
    if (dateTextEl.textContent !== nextDateLabel) {
      dateTextEl.textContent = nextDateLabel;
    }
  }
}

/**
 * Starts the 60-second greeting refresh timer and binds a single visibility listener.
 */
function startDashboardGreetingRefresh() {
  if (dashboardGreetingIntervalId === null) {
    dashboardGreetingIntervalId = setInterval(syncDashboardGreetingAndDate, 60000);
  }

  if (!dashboardVisibilityListenerBound) {
    dashboardVisibilityListenerBound = true;
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        syncDashboardGreetingAndDate();
      }
    });
  }
}

/**
 * Clears the dashboard greeting refresh interval when leaving Dashboard or signing out.
 */
function stopDashboardGreetingRefresh() {
  if (dashboardGreetingIntervalId !== null) {
    clearInterval(dashboardGreetingIntervalId);
    dashboardGreetingIntervalId = null;
  }
}

/**
 * Builds the last 7 calendar days relative to the user's todayDateKey.
 */
function getSevenDayMoodStrip(userCheckins, todayKey) {
  const days = [];
  const baseDate = parseDateKey(todayKey);

  for (let offset = 6; offset >= 0; offset--) {
    const dayDate = new Date(baseDate);
    dayDate.setDate(baseDate.getDate() - offset);
    const dateKey = toDateKey(dayDate);
    const shortWeekday = dayDate.toLocaleDateString("en-US", { weekday: "short" });
    const match = userCheckins.find((entry) => entry.date === dateKey);

    days.push({
      dateKey,
      label: offset === 0 ? "Today" : shortWeekday,
      moodInfo: match ? MOOD_CATEGORIES[match.mood] : null
    });
  }

  return days;
}

/**
 * Fetches dashboard data from Laravel and renders #page-dashboard.
 */
async function renderDashboardPage() {
  const container = document.getElementById("page-dashboard");
  const currentUser = getCurrentUser();
  if (!container || !currentUser) return;

  container.innerHTML = `
    <div class="card">
      <p class="page-subtitle">Loading your space...</p>
    </div>
  `;

  try {
    const [checkinsData, journalsData] = await Promise.all([
      apiRequest("/api/mood-checkins"),
      apiRequest("/api/journals")
    ]);

    if (!getCurrentUser()) return;

    const todayKey = getTodayDateKey() || checkinsData.today_date;
    serverTodayDateKey = checkinsData.today_date || todayKey;

    const userCheckins = checkinsData.checkins || [];
    const todayCheckin = userCheckins.find((entry) => entry.date === todayKey) || null;
    const userJournals = journalsData.journals || [];
    const recentJournals = userJournals.slice(0, 3);
    cachedDashboardRecentJournals = recentJournals;
    const isJournalHidden = getDashboardJournalPrivacyHidden();
    const sevenDayStrip = getSevenDayMoodStrip(userCheckins, todayKey);
    const checkedDaysCount = sevenDayStrip.filter((day) => day.moodInfo !== null).length;

    const firstName = escapeHtml(currentUser.name.split(" ")[0]);
    const isReturningUser = Boolean(currentUser.is_returning);
    const welcomePhrase = isReturningUser ? "welcome back" : "welcome";

    const todayMoodHtml = todayCheckin
      ? (() => {
          const moodInfo = MOOD_CATEGORIES[todayCheckin.mood] || MOOD_CATEGORIES.neutral;
          return `
            <div class="today-mood-display">
              <span class="today-mood-emoji" aria-hidden="true">${getMoodBunnySvg(moodInfo.key, "bunny-mascot--md")}</span>
              <div>
                <div class="today-mood-name">${escapeHtml(moodInfo.label)}</div>
                <p class="today-mood-note">${escapeHtml(todayCheckin.motivationalMessage)}</p>
              </div>
            </div>
            <button type="button" class="btn btn-secondary" data-navigate="mood">
              View Today's Check-in
            </button>
          `;
        })()
      : `
          <div class="today-mood-display">
            <span class="today-mood-emoji" aria-hidden="true">${getCalmBunnyStickerSvg("bunny-mascot--md")}</span>
            <div>
              <div class="today-mood-name">No check-in yet today</div>
              <p class="today-mood-note">Take a quiet moment to notice how you feel.</p>
            </div>
          </div>
        <button type="button" class="btn btn-primary" data-navigate="mood">
            Start Mood Check-in
          </button>
        `;

    container.innerHTML = `
      <div class="dashboard-welcome">
        <div class="dashboard-welcome-main">
          <div class="dashboard-welcome-bunny" aria-hidden="true">
            ${todayCheckin ? getMoodBunnySvg(todayCheckin.mood, "bunny-mascot--md") : getCalmBunnyStickerSvg("bunny-mascot--md")}
          </div>
          <div>
            <div class="dashboard-date-row">
              <div class="dashboard-date-pill">
                <span aria-hidden="true">☁️</span>
                <span id="dashboardDateText">${escapeHtml(formatLongDate(todayKey))}</span>
              </div>
              <span class="handwritten-tag" aria-hidden="true">my cozy space ♡</span>
            </div>
            <h1 id="dashboardGreeting" class="dashboard-greeting">
              <span id="dashboardGreetingText">${getTimeGreeting()}</span>, ${welcomePhrase}, ${firstName}!
            </h1>
            <p class="dashboard-intro">
              Every day is a new opportunity to understand yourself. How are you feeling today?
            </p>
          </div>
        </div>
        <button type="button" class="btn btn-primary" data-navigate="${todayCheckin ? "journal-editor" : "mood"}">
          ${todayCheckin ? "Write a Journal" : "Check In Now"}
        </button>
      </div>

      <div class="dashboard-grid">
        <!-- Card 1: Today's Mood -->
        <article class="card dash-card dash-card--today">
          <div class="dash-card-header">
            <h2 class="dash-card-title">Today's Mood</h2>
            <span class="dash-badge ${todayCheckin ? "dash-badge--done" : ""}">
              ${todayCheckin ? "Checked in" : "Waiting"}
            </span>
          </div>
          ${todayMoodHtml}
        </article>

        <!-- Card 2: Mood Check-in Encouragement -->
        <article class="card dash-card dash-card--checkin-cta">
          <div>
            <div class="dash-card-header">
              <h2 class="dash-card-title">Mood Check-in</h2>
              <span class="dash-badge">Daily Reflection</span>
            </div>
            <p class="dash-card-copy">
              ${
                todayCheckin
                  ? "You have already checked in today. Remember, you can still write freely in your journal anytime."
                  : "Checking in takes just a few seconds. Pick the emotion closest to how you feel right now and receive a gentle note."
              }
            </p>
          </div>
          <div class="dash-card-actions">
            <button type="button" class="btn btn-primary" data-navigate="mood">
              ${todayCheckin ? "Review Today's Message" : "Record Today's Mood"}
            </button>
            <button type="button" class="btn btn-secondary" data-navigate="history">
              See Past Check-ins
            </button>
          </div>
        </article>

        <!-- Card 3: My Journal Preview -->
        <article class="card dash-card dash-card--journal">
          <div class="dash-card-header">
            <div>
              <div class="dash-journal-title-row">
                <h2 class="dash-card-title">My Journal</h2>
                <button
                  type="button"
                  id="journalPrivacyToggleBtn"
                  class="journal-privacy-toggle-btn ${isJournalHidden ? "journal-privacy-toggle-btn--hidden" : ""}"
                  aria-pressed="${isJournalHidden ? "true" : "false"}"
                  aria-label="${isJournalHidden ? "Show journal previews" : "Hide journal previews"}"
                  title="${isJournalHidden ? "Show journal previews" : "Hide journal previews"}"
                >
                  ${getJournalPrivacyEyeIconSvg(isJournalHidden)}
                </button>
              </div>
              <p class="overview-summary-line">${userJournals.length} saved ${userJournals.length === 1 ? "entry" : "entries"}</p>
            </div>
            <button type="button" class="btn btn-soft" data-navigate="journal-editor">
              + Write a New Journal
            </button>
          </div>
          <div id="dashJournalBody"></div>
          <div>
            <button type="button" class="text-link-btn text-link-btn--strong" data-navigate="journal">
              Open all journal entries &rarr;
            </button>
          </div>
        </article>

        <!-- Card 4: Mood Overview (Last 7 Days) -->
        <article class="card dash-card dash-card--overview">
          <div class="dash-card-header">
            <h2 class="dash-card-title">Mood Overview</h2>
            <span class="dash-badge">Last 7 Days</span>
          </div>
          <div class="seven-day-strip">
            ${sevenDayStrip
              .map(
                (day) => `
                  <div class="day-pill" title="${escapeHtml(day.dateKey)}">
                    <span class="day-pill-emoji">${day.moodInfo ? getMoodBunnySvg(day.moodInfo.key, "bunny-mascot--xs") : "·"}</span>
                    <span class="day-pill-label">${escapeHtml(day.label)}</span>
                  </div>
                `
              )
              .join("")}
          </div>
          <p class="overview-summary-line">
            You checked in on <strong>${checkedDaysCount}</strong> of the last 7 days (${userCheckins.length} total check-ins).
          </p>
          <button type="button" class="btn btn-secondary" data-navigate="statistics">
            Explore Mood Statistics
          </button>
        </article>

        <!-- Card 5: Quick Access -->
        <article class="card dash-card dash-card--quick">
          <div class="dash-card-header">
            <h2 class="dash-card-title">Quick Access</h2>
          </div>
          <div class="quick-access-grid">
            <button type="button" class="quick-access-btn" data-navigate="history">
              <span class="quick-access-icon quick-access-icon--history" aria-hidden="true">📅</span>
              <div>
                <div class="quick-access-title">Mood History</div>
                <div class="quick-access-desc">Calendar & timeline of past moods</div>
              </div>
            </button>

            <button type="button" class="quick-access-btn" data-navigate="statistics">
              <span class="quick-access-icon quick-access-icon--stats" aria-hidden="true">📊</span>
              <div>
                <div class="quick-access-title">Statistics</div>
                <div class="quick-access-desc">Visual patterns over 7, 30, or 90 days</div>
              </div>
            </button>

            <button type="button" class="quick-access-btn" data-navigate="profile">
              <span class="quick-access-icon quick-access-icon--profile" aria-hidden="true">🌷</span>
              <div>
                <div class="quick-access-title">Profile</div>
                <div class="quick-access-desc">View or edit your personal details</div>
              </div>
            </button>
          </div>
        </article>
      </div>
    `;

    renderDashboardJournalBody(recentJournals);
    document
      .getElementById("journalPrivacyToggleBtn")
      ?.addEventListener("click", toggleDashboardJournalPrivacy);

    startDashboardGreetingRefresh();
  } catch (error) {
    if (error.status === 401) return;
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-emoji" aria-hidden="true">🌿</div>
        <h2 class="empty-state-title">Could not load dashboard</h2>
        <p class="empty-state-text">${escapeHtml(error.message)}</p>
        <button type="button" class="btn btn-primary" id="retryDashboardBtn">Try Again</button>
      </div>
    `;
    document.getElementById("retryDashboardBtn")?.addEventListener("click", renderDashboardPage);
  }
}
