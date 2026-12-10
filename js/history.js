/* ==========================================================================
   MINDORA — MOOD HISTORY PAGE (Page 7)
   Displays past mood check-ins with an interactive monthly calendar,
   clickable day filtering, date picker filter, and chronological timeline.
   ========================================================================== */

let historyViewYear = new Date().getFullYear();
let historyViewMonth = new Date().getMonth();
let historySelectedDate = "";

/**
 * Renders the Mood History page (#page-history).
 */
function renderHistoryPage() {
  const container = document.getElementById("page-history");
  const currentUser = getCurrentUser();
  if (!container || !currentUser) return;

  const userCheckins = getUserMoodCheckins(currentUser.id);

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
            <div class="empty-state-emoji" aria-hidden="true">🌱</div>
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
}

/**
 * Renders the interactive monthly calendar grid inside #historyCalendarCard.
 */
function renderHistoryCalendar(userCheckins) {
  const calendarCard = document.getElementById("historyCalendarCard");
  if (!calendarCard) return;

  // Map date -> check-in for O(1) lookup per calendar day.
  const checkinByDate = new Map();
  userCheckins.forEach((entry) => checkinByDate.set(entry.date, entry));

  const firstDayOfMonth = new Date(historyViewYear, historyViewMonth, 1);
  const startWeekday = firstDayOfMonth.getDay(); // 0 (Sun) - 6 (Sat)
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

  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = `${historyViewYear}-${String(historyViewMonth + 1).padStart(2, "0")}-${String(
      day
    ).padStart(2, "0")}`;
    const entry = checkinByDate.get(dateKey);
    const moodInfo = entry ? MOOD_CATEGORIES[entry.mood] : null;
    const isSelected = historySelectedDate === dateKey;

    cellsHtml.push(`
      <button
        type="button"
        class="calendar-day ${moodInfo ? `calendar-day--${moodInfo.key}` : ""} ${
          isSelected ? "is-selected" : ""
        }"
        data-calendar-date="${dateKey}"
        title="${moodInfo ? `${formatShortDate(dateKey)}: ${moodInfo.label}` : formatShortDate(dateKey)}"
      >
        <span class="calendar-day-num">${day}</span>
        <span class="calendar-day-emoji">${moodInfo ? moodInfo.emoji : ""}</span>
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
      <span>😄 Happy</span>
      <span>🙂 Good</span>
      <span>😐 Neutral</span>
      <span>😔 Tired</span>
      <span>😢 Sad</span>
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

  // Clicking a calendar day toggles filtering the timeline to that exact date.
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
        <div class="empty-state-emoji" aria-hidden="true">📅</div>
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
      const moodInfo = MOOD_CATEGORIES[entry.mood];
      return `
        <article class="timeline-item">
          <div class="timeline-mood-badge timeline-mood-badge--${moodInfo.key}" aria-hidden="true">
            ${moodInfo.emoji}
          </div>
          <div class="timeline-content">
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
