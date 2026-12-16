/* ==========================================================================
   MINDORA — MOOD CHECK-IN PAGE (Page 4)
   Loads mood categories and today's check-in from Laravel /api/moods and
   /api/mood-checkins, enforcing one check-in per user per day.
   ========================================================================== */

let pendingSelectedMoodKey = null;
let cachedMoodList = null;
let cachedTodayCheckin = undefined;

/**
 * Merges MySQL mood rows with Mindora's preserved frontend visual emojis & colors.
 */
function mapServerMoodsToVisual(serverMoods) {
  return serverMoods.map((item) => {
    const key = item.key || String(item.mood_name || "").toLowerCase();
    const visual = MOOD_CATEGORIES[key] || MOOD_CATEGORIES.neutral;
    return {
      mood_id: item.mood_id,
      key,
      label: item.mood_name || visual.label,
      emoji: visual.emoji,
      description: item.description || visual.description
    };
  });
}

/**
 * Loads mood categories + today's check-in from Laravel, then renders #page-mood.
 */
async function renderMoodPage(useCachedState = false) {
  const container = document.getElementById("page-mood");
  const currentUser = getCurrentUser();
  if (!container || !currentUser) return;

  if (!useCachedState || !cachedMoodList || cachedTodayCheckin === undefined) {
    container.innerHTML = `
      <div class="card">
        <p class="page-subtitle">Loading today's reflection...</p>
      </div>
    `;

    try {
      const [moodsData, todayData] = await Promise.all([
        apiRequest("/api/moods"),
        apiRequest("/api/mood-checkins/today")
      ]);

      if (!getCurrentUser()) return;

      cachedMoodList = mapServerMoodsToVisual(moodsData.moods || []);
      cachedTodayCheckin = todayData.checkin || null;
      if (todayData.today_date) {
        serverTodayDateKey = todayData.today_date;
      }
    } catch (error) {
      if (error.status === 401) return;
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-emoji" aria-hidden="true">☁️</div>
          <h2 class="empty-state-title">Unable to load Mood Check-in</h2>
          <p class="empty-state-text">${escapeHtml(error.message)}</p>
          <button type="button" class="btn btn-primary" id="retryMoodBtn">Try Again</button>
        </div>
      `;
      document.getElementById("retryMoodBtn")?.addEventListener("click", () => renderMoodPage(false));
      return;
    }
  }

  renderMoodPageView(container, cachedMoodList, cachedTodayCheckin);
}

/**
 * Renders either the completed motivational view or the 5 interactive mood cards.
 */
function renderMoodPageView(container, moodList, todayCheckin) {
  if (todayCheckin) {
    pendingSelectedMoodKey = null;
    const moodInfo = MOOD_CATEGORIES[todayCheckin.mood] || MOOD_CATEGORIES.neutral;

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
        <div class="mood-result-emoji" aria-hidden="true">${getMoodBunnySvg(moodInfo.key, "bunny-mascot--xl")}</div>
        <p class="mood-result-caption" aria-hidden="true">daily bun check ♡</p>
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

  const selectedMoodObj = pendingSelectedMoodKey
    ? moodList.find((item) => item.key === pendingSelectedMoodKey) || null
    : null;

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
      <div class="mood-options-grid ${selectedMoodObj ? "mood-options-grid--has-selection" : ""}" role="radiogroup" aria-label="Select your mood">
        ${moodList
          .map((mood) => {
            const isSelected = pendingSelectedMoodKey === mood.key;
            return `
              <button
                type="button"
                class="mood-card mood-card--${mood.key} ${isSelected ? "is-selected" : ""}"
                data-mood-choice="${escapeHtml(mood.key)}"
                role="radio"
                aria-checked="${isSelected}"
              >
                <span class="mood-card-check" aria-hidden="true">✓ Selected</span>
                <span class="mood-card-emoji" aria-hidden="true">${getMoodBunnySvg(mood.key, "bunny-mascot--lg")}</span>
                <span class="mood-card-name">${escapeHtml(mood.label)}</span>
                <span class="mood-card-desc">${escapeHtml(mood.description)}</span>
              </button>
            `;
          })
          .join("")}
      </div>

      <div class="card mood-confirm-bar">
        <div class="mood-selection-preview">
          <span class="mood-selection-sticker" aria-hidden="true">
            ${
              selectedMoodObj
                ? getMoodBunnySvg(selectedMoodObj.key, "bunny-mascot--sm")
                : getCalmBunnyStickerSvg("bunny-mascot--sm")
            }
          </span>
          <p class="mood-selection-hint">
            ${
              selectedMoodObj
                ? `<span class="mood-selection-caption">ready to save ♡</span>Selected mood: <strong>${escapeHtml(selectedMoodObj.label)}</strong>`
                : `<span class="mood-selection-caption">choose one bun above</span>Tap a mood card that matches how you feel right now.`
            }
          </p>
        </div>
        <button
          type="button"
          id="confirmMoodBtn"
          class="btn btn-primary btn-mood-save"
          ${selectedMoodObj ? "" : "disabled"}
        >
          Confirm Check-in
        </button>
      </div>
    </div>
  `;

  container.querySelectorAll("[data-mood-choice]").forEach((cardBtn) => {
    cardBtn.addEventListener("click", () => {
      selectMoodChoice(cardBtn.getAttribute("data-mood-choice"));
    });
  });

  const confirmBtn = document.getElementById("confirmMoodBtn");
  if (confirmBtn) {
    confirmBtn.addEventListener("click", confirmMoodCheckin);
  }
}

/**
 * Highlights one of the mood options before the user confirms check-in.
 */
function selectMoodChoice(moodKey) {
  if (!MOOD_CATEGORIES[moodKey]) return;
  pendingSelectedMoodKey = moodKey;
  renderMoodPage(true);
}

/**
 * Submits today's selected mood to POST /api/mood-checkins.
 */
async function confirmMoodCheckin() {
  if (!getCurrentUser() || !pendingSelectedMoodKey || !cachedMoodList) return;

  const chosenMood = cachedMoodList.find((item) => item.key === pendingSelectedMoodKey);
  if (!chosenMood) return;

  const confirmBtn = document.getElementById("confirmMoodBtn");

  await withSubmitLock(confirmBtn, "Saving...", async () => {
    try {
      const data = await apiRequest("/api/mood-checkins", {
        method: "POST",
        body: {
          mood_id: chosenMood.mood_id,
          mood: chosenMood.key
        }
      });

      cachedTodayCheckin = data.checkin;
      pendingSelectedMoodKey = null;
      showToast("Today's mood check-in saved.", "success");
      renderMoodPage(true);
    } catch (error) {
      if (error.status === 409 && error.payload && error.payload.checkin) {
        cachedTodayCheckin = error.payload.checkin;
        pendingSelectedMoodKey = null;
        showToast(error.message, "info");
        renderMoodPage(true);
        return;
      }
      if (error.status !== 401) {
        showToast(error.message || "Could not save mood check-in.", "error");
      }
    }
  });
}
