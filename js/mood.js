/* ==========================================================================
   MINDORA — MOOD CHECK-IN PAGE (Page 4)
   Handles interactive mood selection, strict one-check-in-per-day validation,
   and empathetic motivational messages matched to the selected emotion.
   ========================================================================== */

let pendingSelectedMoodKey = null;

/**
 * Returns all mood check-in records for a given user, sorted newest first.
 */
function getUserMoodCheckins(userId) {
  const allCheckins = readStorage(STORAGE_KEYS.MOOD_CHECKINS, []);
  return allCheckins
    .filter((entry) => entry.userId === userId)
    .sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Checks whether the user has already completed today's mood check-in
 * by comparing saved check-in dates against today's local YYYY-MM-DD date key.
 */
function getTodayMoodCheckin(userId) {
  const todayKey = getTodayDateKey();
  const userCheckins = getUserMoodCheckins(userId);
  return userCheckins.find((entry) => entry.date === todayKey) || null;
}

/**
 * Returns true if the user already has a saved check-in for today.
 */
function hasCheckedInToday(userId) {
  return getTodayMoodCheckin(userId) !== null;
}

/**
 * Renders the Mood Check-in page or the completed motivational state.
 */
function renderMoodPage() {
  const container = document.getElementById("page-mood");
  const currentUser = getCurrentUser();
  if (!container || !currentUser) return;

  const todayCheckin = getTodayMoodCheckin(currentUser.id);

  // If the user has already checked in today, show the completed state and prevent duplicates.
  if (todayCheckin) {
    pendingSelectedMoodKey = null;
    const moodInfo = MOOD_CATEGORIES[todayCheckin.mood];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <p class="page-eyebrow">DAILY REFLECTION</p>
          <h1 id="moodPageTitle" class="page-title">Mood Check-in</h1>
          <p class="page-subtitle">${escapeHtml(formatLongDate(todayCheckin.date))}</p>
        </div>
      </div>

      <article class="card mood-result-card">
        <span class="mood-result-badge">✓ Today's Check-in Complete</span>
        <div class="mood-result-emoji" aria-hidden="true">${moodInfo.emoji}</div>
        <h2 class="mood-result-title">Today you checked in as ${escapeHtml(moodInfo.label)}</h2>

        <div class="mood-motivation-box">
          “${escapeHtml(todayCheckin.motivationalMessage)}”
        </div>

        <p class="mood-result-note">
          Mindora allows one mood check-in per day to keep reflection calm and intentional.
          You can still write in your journal anytime.
        </p>

        <div class="mood-result-actions">
          <button type="button" class="btn btn-primary" data-navigate="journal-editor">
            Write a Journal
          </button>
          <button type="button" class="btn btn-secondary" data-navigate="dashboard">
            Back to Dashboard
          </button>
        </div>
      </article>
    `;
    return;
  }

  // Otherwise, render the 4 interactive pastel mood cards.
  const moodList = Object.values(MOOD_CATEGORIES);
  const selectedMoodObj = pendingSelectedMoodKey ? MOOD_CATEGORIES[pendingSelectedMoodKey] : null;

  container.innerHTML = `
    <div class="page-header">
      <div>
        <p class="page-eyebrow">DAILY CHECK-IN • ${escapeHtml(formatShortDate(getTodayDateKey()))}</p>
        <h1 id="moodPageTitle" class="page-title">How are you feeling today?</h1>
        <p class="page-subtitle">
          Choose the card that gently reflects your emotional state right now. There is no right or wrong answer.
        </p>
      </div>
    </div>

    <div class="mood-checkin-container">
      <div class="mood-options-grid" role="radiogroup" aria-label="Select your mood">
        ${moodList
      .map((mood) => {
        const isSelected = pendingSelectedMoodKey === mood.key;
        return `
              <button
                type="button"
                class="mood-card mood-card--${mood.key} ${isSelected ? "is-selected" : ""}"
                data-mood-choice="${mood.key}"
                role="radio"
                aria-checked="${isSelected}"
              >
                <span class="mood-card-check" aria-hidden="true">✓</span>
                <span class="mood-card-emoji" aria-hidden="true">${mood.emoji}</span>
                <span class="mood-card-name">${escapeHtml(mood.label)}</span>
                <span class="mood-card-desc">${escapeHtml(mood.description)}</span>
              </button>
            `;
      })
      .join("")}
      </div>

      <div class="card mood-confirm-bar">
        <p class="mood-selection-hint">
          ${selectedMoodObj
      ? `Selected mood: <strong>${selectedMoodObj.emoji} ${escapeHtml(selectedMoodObj.label)}</strong>. Ready to save your check-in?`
      : "Tap one of the mood cards above to begin."
    }
        </p>
        <button
          type="button"
          id="confirmMoodBtn"
          class="btn btn-primary"
          ${selectedMoodObj ? "" : "disabled"}
        >
          Confirm Check-in
        </button>
      </div>
    </div>
  `;

  // Bind selection clicks on the 4 mood cards.
  container.querySelectorAll("[data-mood-choice]").forEach((cardBtn) => {
    cardBtn.addEventListener("click", () => {
      selectMoodChoice(cardBtn.getAttribute("data-mood-choice"));
    });
  });

  // Bind confirmation button.
  const confirmBtn = document.getElementById("confirmMoodBtn");
  if (confirmBtn) {
    confirmBtn.addEventListener("click", confirmMoodCheckin);
  }
}

/**
 * Highlights one of the four mood options before the user confirms check-in.
 */
function selectMoodChoice(moodKey) {
  if (!MOOD_CATEGORIES[moodKey]) return;
  pendingSelectedMoodKey = moodKey;
  renderMoodPage();
}

/**
 * Validates that no check-in exists for today, saves the selected mood and
 * matched motivational message to LocalStorage, and updates the view.
 */
function confirmMoodCheckin() {
  const currentUser = getCurrentUser();
  if (!currentUser || !pendingSelectedMoodKey) return;

  // Enforce one check-in per calendar day per user.
  if (hasCheckedInToday(currentUser.id)) {
    showToast("You have already completed today's check-in.", "info");
    renderMoodPage();
    return;
  }

  const moodInfo = MOOD_CATEGORIES[pendingSelectedMoodKey];
  if (!moodInfo) return;

  const messages = moodInfo.motivationalMessages;
  const chosenMessage = messages[Math.floor(Math.random() * messages.length)];

  const newCheckin = {
    id: createRecordId("checkin"),
    userId: currentUser.id,
    date: getTodayDateKey(),
    mood: moodInfo.key,
    motivationalMessage: chosenMessage,
    createdAt: new Date().toISOString()
  };

  const allCheckins = readStorage(STORAGE_KEYS.MOOD_CHECKINS, []);
  writeStorage(STORAGE_KEYS.MOOD_CHECKINS, [newCheckin, ...allCheckins]);

  pendingSelectedMoodKey = null;
  showToast("Today's mood check-in saved.", "success");
  renderMoodPage();
}
