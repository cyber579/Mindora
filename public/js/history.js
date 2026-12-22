/* ==========================================================================
   MINDORA — MOOD HISTORY PAGE (Page 7)
   Fetches the authenticated user's mood check-ins from GET /api/history and
   renders the interactive monthly calendar, date filter, and timeline.
   ========================================================================== */

let historyViewYear = null;
let historyViewMonth = null;
let historySelectedDate = "";

/**
 * Resets the history calendar view to the current month/year in the user's timezone.
 */
function resetHistoryViewToToday(todayKey = getTodayDateKey()) {
  const parsed = parseDateKey(todayKey);
  historyViewYear = parsed.getFullYear();
  historyViewMonth = parsed.getMonth();
}

/**
 * Fetches mood check-in history from Laravel and renders #page-history.
 */
async function renderHistoryPage() {
  const container = document.getElementById("page-history");
  if (!container || !getCurrentUser()) return;

  container.innerHTML = `
    <div class="card">
      <p class="page-subtitle">Loading your mood history...</p>
    </div>
  `;

  try {
    const data = await apiRequest("/api/history");
    if (!getCurrentUser()) return;

    const userCheckins = data.history || [];
    const activeTodayKey = getTodayDateKey() || data.today_date;
    if (data.today_date) {
      serverTodayDateKey = data.today_date;
    }
    if (historyViewYear === null || historyViewMonth === null) {
      resetHistoryViewToToday(activeTodayKey);
    }

    container.innerHTML = `
      <div class="page-header">
        <div>
          <p class="page-eyebrow">EMOTIONAL TIMELINE</p>
          <h1 id="historyPageTitle" class="page-title">Mood History</h1>
          <p class="page-subtitle">
            Look back gently on how your days have felt. Click any calendar day or pick a date to focus on a specific day.
          </p>
        </div>
      </div>

      ${
        userCheckins.length === 0
          ? `
            <div class="empty-state">
              <div class="empty-state-emoji" aria-hidden="true">${getCalmBunnyStickerSvg("bunny-mascot--lg")}</div>
              <h2 class="empty-state-title">No mood history yet</h2>
              <p class="empty-state-text">
                Once you complete your first daily Mood Check-in, your emotional calendar and timeline will bloom here.
              </p>
              <button type="button" class="btn btn-primary" data-navigate="mood">
                Complete First Check-in
              </button>
            </div>
          `
          : `
            <div class="history-layout">
              <article class="card history-calendar-card" id="historyCalendarCard"></article>

              <div class="history-timeline-panel">
                <div class="history-filter-bar">
                  <div>
                    <strong id="historyFilterLabel">All Check-ins</strong>
                  </div>
                  <div class="history-filter-controls">
                    <input
                      type="date"
                      id="historyDateFilter"
                      class="form-input journal-date-input"
                      aria-label="Filter mood history by date"
                      value="${escapeHtml(historySelectedDate)}"
                    />
                    <button type="button" id="clearHistoryFilterBtn" class="btn btn-secondary">
                      Show All
                    </button>
                  </div>
                </div>

                <div class="history-timeline" id="historyTimelineList"></div>
              </div>
            </div>
          `
      }
    `;

    if (userCheckins.length === 0) return;

    renderHistoryCalendar(userCheckins);
    renderHistoryTimeline(userCheckins);

    const dateFilterInput = document.getElementById("historyDateFilter");
    const clearFilterBtn = document.getElementById("clearHistoryFilterBtn");

    if (dateFilterInput) {
      dateFilterInput.addEventListener("change", (event) => {
        historySelectedDate = event.target.value;
        if (historySelectedDate) {
          const parsed = parseDateKey(historySelectedDate);
          historyViewYear = parsed.getFullYear();
          historyViewMonth = parsed.getMonth();
        }
        renderHistoryCalendar(userCheckins);
        renderHistoryTimeline(userCheckins);
      });
    }

    if (clearFilterBtn) {
      clearFilterBtn.addEventListener("click", () => {
        historySelectedDate = "";
        if (dateFilterInput) dateFilterInput.value = "";
        renderHistoryCalendar(userCheckins);
        renderHistoryTimeline(userCheckins);
      });
    }
  } catch (error) {
    if (error.status === 401) return;
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-emoji" aria-hidden="true">${getCalmBunnyStickerSvg("bunny-mascot--lg")}</div>
        <h2 class="empty-state-title">Could not load mood history</h2>
        <p class="empty-state-text">${escapeHtml(error.message)}</p>
        <button type="button" class="btn btn-primary" id="retryHistoryBtn">Try Again</button>
      </div>
    `;
    document.getElementById("retryHistoryBtn")?.addEventListener("click", renderHistoryPage);
  }
}

/**
 * Renders the interactive monthly calendar grid inside #historyCalendarCard.
 */
function renderHistoryCalendar(userCheckins) {
  const calendarCard = document.getElementById("historyCalendarCard");
  if (!calendarCard) return;

  const checkinByDate = new Map();
  userCheckins.forEach((entry) => checkinByDate.set(entry.date, entry));

  const firstDayOfMonth = new Date(historyViewYear, historyViewMonth, 1);
  const startWeekday = firstDayOfMonth.getDay();
  const daysInMonth = new Date(historyViewYear, historyViewMonth + 1, 0).getDate();
  const monthLabel = firstDayOfMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric"
  });

  const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const cellsHtml = [];

  for (let blank = 0; blank < startWeekday; blank++) {
    cellsHtml.push(`<div class="calendar-day calendar-day--empty" aria-hidden="true"></div>`);
  }

  const todayKey = getTodayDateKey();

  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = `${historyViewYear}-${String(historyViewMonth + 1).padStart(2, "0")}-${String(
      day
    ).padStart(2, "0")}`;
    const entry = checkinByDate.get(dateKey);
    const moodInfo = entry ? MOOD_CATEGORIES[entry.mood] : null;
    const isSelected = historySelectedDate === dateKey;
    const isToday = dateKey === todayKey;

    cellsHtml.push(`
      <button
        type="button"
        class="calendar-day ${moodInfo ? `calendar-day--${moodInfo.key}` : ""} ${
          isToday ? "calendar-day--today" : ""
        } ${
          isSelected ? "is-selected" : ""
        }"
        data-calendar-date="${dateKey}"
        title="${moodInfo ? `${formatShortDate(dateKey)}: ${moodInfo.label}` : formatShortDate(dateKey)}"
      >
        <span class="calendar-day-num">${day}</span>
        <span class="calendar-day-emoji">${moodInfo ? getMoodBunnySvg(moodInfo.key, "bunny-mascot--xs") : ""}</span>
      </button>
    `);
  }

  calendarCard.innerHTML = `
    <div class="calendar-header">
      <button type="button" id="prevMonthBtn" class="calendar-nav-btn" aria-label="Previous month">&lsaquo;</button>
      <h2 class="calendar-month-label">${escapeHtml(monthLabel)}</h2>
      <button type="button" id="nextMonthBtn" class="calendar-nav-btn" aria-label="Next month">&rsaquo;</button>
    </div>

    <div class="calendar-weekdays">
      ${weekdayNames.map((name) => `<div class="calendar-weekday">${name}</div>`).join("")}
    </div>

    <div class="calendar-grid">
      ${cellsHtml.join("")}
    </div>

    <div class="calendar-legend">
      <span class="calendar-legend-item">${getMoodBunnySvg("happy", "bunny-mascot--xs")} Happy</span>
      <span class="calendar-legend-item">${getMoodBunnySvg("good", "bunny-mascot--xs")} Good</span>
      <span class="calendar-legend-item">${getMoodBunnySvg("neutral", "bunny-mascot--xs")} Neutral</span>
      <span class="calendar-legend-item">${getMoodBunnySvg("tired", "bunny-mascot--xs")} Tired</span>
      <span class="calendar-legend-item">${getMoodBunnySvg("sad", "bunny-mascot--xs")} Sad</span>
      <span class="calendar-legend-item">${getMoodBunnySvg("angry", "bunny-mascot--xs")} Angry</span>
    </div>
  `;

  document.getElementById("prevMonthBtn")?.addEventListener("click", () => {
    historyViewMonth -= 1;
    if (historyViewMonth < 0) {
      historyViewMonth = 11;
      historyViewYear -= 1;
    }
    renderHistoryCalendar(userCheckins);
  });

  document.getElementById("nextMonthBtn")?.addEventListener("click", () => {
    historyViewMonth += 1;
    if (historyViewMonth > 11) {
      historyViewMonth = 0;
      historyViewYear += 1;
    }
    renderHistoryCalendar(userCheckins);
  });

  calendarCard.querySelectorAll("[data-calendar-date]").forEach((dayBtn) => {
    dayBtn.addEventListener("click", () => {
      const clickedDate = dayBtn.getAttribute("data-calendar-date");
      historySelectedDate = historySelectedDate === clickedDate ? "" : clickedDate;

      const dateFilterInput = document.getElementById("historyDateFilter");
      if (dateFilterInput) {
        dateFilterInput.value = historySelectedDate;
      }

      renderHistoryCalendar(userCheckins);
      renderHistoryTimeline(userCheckins);
    });
  });
}

/**
 * Renders the chronological timeline list of mood check-ins.
 */
function renderHistoryTimeline(userCheckins) {
  const timelineList = document.getElementById("historyTimelineList");
  const filterLabel = document.getElementById("historyFilterLabel");
  if (!timelineList) return;

  const filtered = historySelectedDate
    ? userCheckins.filter((entry) => entry.date === historySelectedDate)
    : userCheckins;

  if (filterLabel) {
    filterLabel.textContent = historySelectedDate
      ? `Showing ${formatShortDate(historySelectedDate)}`
      : `All Check-ins (${filtered.length})`;
  }

  if (filtered.length === 0) {
    timelineList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-emoji" aria-hidden="true">${getCalmBunnyStickerSvg("bunny-mascot--lg")}</div>
        <h3 class="empty-state-title">No mood check-in recorded on this date</h3>
        <p class="empty-state-text">
          Select another day on the calendar or click “Show All” to browse your complete timeline.
        </p>
      </div>
    `;
    return;
  }

  timelineList.innerHTML = filtered
    .map((entry) => {
      const moodInfo = MOOD_CATEGORIES[entry.mood] || MOOD_CATEGORIES.neutral;
      return `
        <article class="timeline-item ${historySelectedDate ? "timeline-item--focused" : ""}">
          <div class="timeline-mood-badge timeline-mood-badge--${moodInfo.key}" aria-hidden="true">
            ${getMoodBunnySvg(moodInfo.key, historySelectedDate ? "bunny-mascot--md" : "bunny-mascot--sm")}
          </div>
          <div class="timeline-content">
            ${
              historySelectedDate
                ? `<span class="timeline-selected-caption" aria-hidden="true">selected day reflection ♡</span>`
                : ""
            }
            <div class="timeline-top">
              <span class="timeline-mood-name">${escapeHtml(moodInfo.label)}</span>
              <span class="timeline-date">${escapeHtml(formatLongDate(entry.date))}</span>
            </div>
            <p class="timeline-message">“${escapeHtml(entry.motivationalMessage)}”</p>
          </div>
        </article>
      `;
    })
    .join("");
}
