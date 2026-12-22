/* ==========================================================================
   MINDORA — JOURNAL & JOURNAL EDITOR (Pages 5 & 6)
   Connects listing, searching, date-filtering, creating, editing, and deleting
   personal diary entries to Laravel's /api/journals endpoints.
   ========================================================================== */

let journalSearchQuery = "";
let journalDateFilter = "";
let journalSearchTimer = null;

/**
 * Renders the "My Journal" main page (#page-journal).
 */
function renderJournalPage() {
  const container = document.getElementById("page-journal");
  if (!container || !getCurrentUser()) return;

  container.innerHTML = `
    <div class="page-header">
      <div>
        <p class="page-eyebrow">PERSONAL DIARY</p>
        <h1 id="journalPageTitle" class="page-title">My Journal</h1>
        <p class="page-subtitle">
          A quiet, judgment-free space for your thoughts. Write as often as you like—no mood check-in required.
        </p>
      </div>
      <button type="button" class="btn btn-primary" data-navigate="journal-editor">
        + New Journal
      </button>
    </div>

    <div class="journal-toolbar">
      <div class="journal-search-wrap input-with-icon">
        <span class="input-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </span>
        <input
          type="search"
          id="journalSearchInput"
          class="form-input"
          placeholder="Search journal titles or notes..."
          value="${escapeHtml(journalSearchQuery)}"
        />
      </div>

      <div class="journal-date-wrap">
        <input
          type="date"
          id="journalDateInput"
          class="form-input journal-date-input"
          aria-label="Filter journals by date"
          value="${escapeHtml(journalDateFilter)}"
        />
        <button type="button" id="clearJournalFilterBtn" class="btn btn-secondary">
          Clear
        </button>
      </div>
    </div>

    <div id="journalResultsArea"></div>
  `;

  loadAndRenderJournalCards();

  const searchInput = document.getElementById("journalSearchInput");
  const dateInput = document.getElementById("journalDateInput");
  const clearBtn = document.getElementById("clearJournalFilterBtn");

  if (searchInput) {
    searchInput.addEventListener("input", (event) => {
      journalSearchQuery = event.target.value;
      clearTimeout(journalSearchTimer);
      journalSearchTimer = setTimeout(() => {
        loadAndRenderJournalCards();
      }, 220);
    });
  }

  if (dateInput) {
    dateInput.addEventListener("change", (event) => {
      journalDateFilter = event.target.value;
      loadAndRenderJournalCards();
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      journalSearchQuery = "";
      journalDateFilter = "";
      if (searchInput) searchInput.value = "";
      if (dateInput) dateInput.value = "";
      loadAndRenderJournalCards();
    });
  }
}

/**
 * Fetches filtered journals from GET /api/journals and renders cards or empty states.
 */
async function loadAndRenderJournalCards() {
  const resultsArea = document.getElementById("journalResultsArea");
  if (!resultsArea || !getCurrentUser()) return;

  resultsArea.innerHTML = `
    <div class="card">
      <p class="page-subtitle">Loading your journal entries...</p>
    </div>
  `;

  try {
    const params = new URLSearchParams();
    if (journalSearchQuery.trim()) {
      params.set("search", journalSearchQuery.trim());
    }
    if (journalDateFilter) {
      params.set("date", journalDateFilter);
    }

    const queryString = params.toString();
    const url = queryString ? `/api/journals?${queryString}` : "/api/journals";
    const data = await apiRequest(url);

    if (!getCurrentUser()) return;

    const entries = data.journals || [];
    const hasActiveFilter = Boolean(journalSearchQuery.trim() || journalDateFilter);

    if (entries.length === 0 && !hasActiveFilter) {
      resultsArea.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-emoji" aria-hidden="true">${getCalmBunnyStickerSvg("bunny-mascot--lg")}</div>
          <h2 class="empty-state-title">Your journal is waiting for its first page</h2>
          <p class="empty-state-text">
            Jot down a thought, a memory, or anything on your mind. You can write multiple entries a day anytime.
          </p>
          <button type="button" class="btn btn-primary" data-navigate="journal-editor">
            Write Your First Journal
          </button>
        </div>
      `;
      return;
    }

    if (entries.length === 0 && hasActiveFilter) {
      resultsArea.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-emoji" aria-hidden="true">${getCalmBunnyStickerSvg("bunny-mascot--lg")}</div>
          <h2 class="empty-state-title">No matching journal entries</h2>
          <p class="empty-state-text">
            Try clearing your search text or date filter to see all saved entries.
          </p>
        </div>
      `;
      return;
    }

    resultsArea.innerHTML = `
      <div class="journal-grid">
        ${entries
          .map(
            (entry) => `
              <article class="journal-card">
                <div>
                  <span class="journal-card-date">🗓️ ${escapeHtml(entry.created_at ? formatTimestampShort(entry.created_at) : formatShortDate(entry.date))}</span>
                  <h2 class="journal-card-title">${escapeHtml(entry.title)}</h2>
                  <p class="journal-card-preview">${escapeHtml(entry.content)}</p>
                </div>

                <div class="journal-card-actions">
                  <button
                    type="button"
                    class="btn btn-soft"
                    data-navigate="journal-editor"
                    data-journal-id="${escapeHtml(entry.id)}"
                  >
                    Open & Edit
                  </button>
                  <div class="journal-card-btn-group">
                    <button
                      type="button"
                      class="btn btn-danger"
                      data-delete-journal="${escapeHtml(entry.id)}"
                      data-delete-title="${escapeHtml(entry.title)}"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            `
          )
          .join("")}
      </div>
    `;

    resultsArea.querySelectorAll("[data-delete-journal]").forEach((button) => {
      button.addEventListener("click", () => {
        const entryId = button.getAttribute("data-delete-journal");
        const entryTitle = button.getAttribute("data-delete-title") || "this entry";
        confirmDeleteJournal(entryId, entryTitle, () => loadAndRenderJournalCards());
      });
    });
  } catch (error) {
    if (error.status === 401) return;
    resultsArea.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-emoji" aria-hidden="true">📖</div>
        <h2 class="empty-state-title">Could not load journals</h2>
        <p class="empty-state-text">${escapeHtml(error.message)}</p>
      </div>
    `;
  }
}

/**
 * Renders the Journal Editor / Detail page (#page-journal-editor) for creating
 * a new entry or loading/editing an existing entry from Laravel.
 */
async function renderJournalEditorPage(journalId = null) {
  const container = document.getElementById("page-journal-editor");
  if (!container || !getCurrentUser()) return;

  let existingEntry = null;

  if (journalId) {
    container.innerHTML = `
      <div class="editor-shell">
        <div class="card">
          <p class="page-subtitle">Loading journal entry...</p>
        </div>
      </div>
    `;

    try {
      const data = await apiRequest(`/api/journals/${encodeURIComponent(journalId)}`);
      if (!getCurrentUser()) return;
      existingEntry = data.journal || null;
    } catch (error) {
      if (error.status === 401) return;
      showToast(error.message || "Could not open journal entry.", "error");
      navigateTo("journal");
      return;
    }
  }

  const isEditing = existingEntry !== null;
  const displayDateLabel = isEditing
    ? (existingEntry.created_at ? formatTimestampLong(existingEntry.created_at) : formatLongDate(existingEntry.date))
    : formatLongDate(getTodayDateKey());

  container.innerHTML = `
    <div class="editor-shell">
      <div class="editor-topbar">
        <div>
          <p class="page-eyebrow">${isEditing ? "JOURNAL ENTRY" : "NEW JOURNAL ENTRY"}</p>
          <h1 id="journalEditorTitle" class="page-title">
            ${isEditing ? "Read & Edit Journal" : "Write a New Journal"}
          </h1>
        </div>
        <button type="button" class="btn btn-secondary" data-navigate="journal">
          &larr; Back to Journal
        </button>
      </div>

      <form id="journalEditorForm" class="editor-paper-card" novalidate>
        <div class="editor-meta-bar">
          <span>🗓️ ${escapeHtml(displayDateLabel)}</span>
          <span id="editorWordCount" class="editor-word-pill">0 words</span>
        </div>

        <div class="form-group">
          <label for="journalTitleInput" class="form-label">Journal Title</label>
          <input
            type="text"
            id="journalTitleInput"
            class="editor-title-input"
            placeholder="Give this moment a gentle title..."
            value="${isEditing ? escapeHtml(existingEntry.title) : ""}"
            maxlength="255"
            required
          />
        </div>

        <div class="form-group">
          <label for="journalContentInput" class="form-label">Your Thoughts</label>
          <textarea
            id="journalContentInput"
            class="form-textarea editor-content-textarea"
            placeholder="Write freely at your own pace. Your entries are saved privately to your Mindora account..."
            required
          >${isEditing ? escapeHtml(existingEntry.content) : ""}</textarea>
        </div>

        <p id="journalEditorError" class="form-error" role="alert" aria-live="polite"></p>

        <div class="editor-footer-actions">
          <div>
            ${
              isEditing
                ? `<button type="button" id="editorDeleteBtn" class="btn btn-danger">Delete Journal</button>`
                : ""
            }
          </div>
          <div class="editor-primary-actions">
            <button type="button" class="btn btn-secondary" data-navigate="journal">
              Cancel
            </button>
            <button type="submit" id="saveJournalBtn" class="btn btn-primary">
              Save Journal
            </button>
          </div>
        </div>
      </form>
    </div>
  `;

  const contentInput = document.getElementById("journalContentInput");
  const wordCountEl = document.getElementById("editorWordCount");
  const editorForm = document.getElementById("journalEditorForm");
  const deleteBtn = document.getElementById("editorDeleteBtn");

  const updateWordCount = () => {
    if (!contentInput || !wordCountEl) return;
    const words = contentInput.value.trim().split(/\s+/).filter(Boolean);
    const count = words.length;
    wordCountEl.textContent = `${count} ${count === 1 ? "word" : "words"}`;
  };

  updateWordCount();
  if (contentInput) {
    contentInput.addEventListener("input", updateWordCount);
  }

  if (editorForm) {
    editorForm.addEventListener("submit", (event) => {
      event.preventDefault();
      saveJournal(isEditing ? existingEntry.id : null);
    });
  }

  if (deleteBtn && isEditing) {
    deleteBtn.addEventListener("click", () => {
      confirmDeleteJournal(existingEntry.id, existingEntry.title, () => navigateTo("journal"));
    });
  }
}

/**
 * Validates and saves a new or updated journal entry to Laravel MySQL endpoints.
 */
async function saveJournal(existingId = null) {
  if (!getCurrentUser()) return;

  const titleInput = document.getElementById("journalTitleInput");
  const contentInput = document.getElementById("journalContentInput");
  const errorEl = document.getElementById("journalEditorError");
  const saveBtn = document.getElementById("saveJournalBtn");

  const title = titleInput.value.trim();
  const content = contentInput.value.trim();

  errorEl.textContent = "";

  if (!title) {
    errorEl.textContent = "Please add a title for your journal entry.";
    titleInput.focus();
    return;
  }

  if (!content) {
    errorEl.textContent = "Please write a few thoughts before saving.";
    contentInput.focus();
    return;
  }

  await withSubmitLock(saveBtn, "Saving...", async () => {
    try {
      if (existingId) {
        await apiRequest(`/api/journals/${encodeURIComponent(existingId)}`, {
          method: "PUT",
          body: { title, content }
        });
        showToast("Journal entry updated.", "success");
      } else {
        await apiRequest("/api/journals", {
          method: "POST",
          body: { title, content }
        });
        showToast("New journal entry saved.", "success");
      }

      navigateTo("journal");
    } catch (error) {
      if (error.status !== 401) {
        errorEl.textContent = error.message || "Could not save journal entry.";
      }
    }
  });
}

/**
 * Shows a confirmation modal before deleting a journal entry via DELETE /api/journals/{id}.
 */
function confirmDeleteJournal(entryId, entryTitle, onDeleted) {
  if (!getCurrentUser()) return;

  openModal({
    title: "Delete Journal Entry?",
    bodyHtml: `
      <p>
        Are you sure you want to remove <strong>“${escapeHtml(entryTitle)}”</strong>?
        This action cannot be undone.
      </p>
    `,
    actions: [
      {
        label: "Cancel",
        className: "btn btn-secondary",
        onClick: closeModal
      },
      {
        label: "Yes, Delete",
        className: "btn btn-danger",
        onClick: async () => {
          try {
            await apiRequest(`/api/journals/${encodeURIComponent(entryId)}`, {
              method: "DELETE"
            });
            closeModal();
            showToast("Journal entry deleted.", "info");
            if (typeof onDeleted === "function") {
              onDeleted();
            }
          } catch (error) {
            closeModal();
            if (error.status !== 401) {
              showToast(error.message || "Could not delete journal entry.", "error");
            }
          }
        }
      }
    ]
  });
}
