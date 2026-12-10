/* ==========================================================================
   MINDORA — JOURNAL & JOURNAL EDITOR (Pages 5 & 6)
   Handles listing, searching, date-filtering, creating, editing, and deleting
   personal diary entries. Completely independent from Mood Check-in & stats.
   ========================================================================== */

let journalSearchQuery = "";
let journalDateFilter = "";

/**
 * Returns all journal entries belonging to the given user, sorted newest first.
 */
function getUserJournalEntries(userId) {
  const allEntries = readStorage(STORAGE_KEYS.JOURNAL_ENTRIES, []);
  return allEntries
    .filter((entry) => entry.userId === userId)
    .sort((a, b) => {
      const dateCompare = b.date.localeCompare(a.date);
      if (dateCompare !== 0) return dateCompare;
      return (b.updatedAt || "").localeCompare(a.updatedAt || "");
    });
}

/**
 * Filters journal entries by search query (title or content) and optional date.
 */
function filterJournalEntries(entries, query, dateFilter) {
  const normalizedQuery = query.trim().toLowerCase();

  return entries.filter((entry) => {
    const matchesQuery =
      !normalizedQuery ||
      entry.title.toLowerCase().includes(normalizedQuery) ||
      entry.content.toLowerCase().includes(normalizedQuery);

    const matchesDate = !dateFilter || entry.date === dateFilter;
    return matchesQuery && matchesDate;
  });
}

/**
 * Renders the "My Journal" main page (#page-journal).
 */
function renderJournalPage() {
  const container = document.getElementById("page-journal");
  const currentUser = getCurrentUser();
  if (!container || !currentUser) return;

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

  renderJournalCardsList();

  // Bind live search without re-rendering the input itself so typing stays smooth.
  const searchInput = document.getElementById("journalSearchInput");
  const dateInput = document.getElementById("journalDateInput");
  const clearBtn = document.getElementById("clearJournalFilterBtn");

  if (searchInput) {
    searchInput.addEventListener("input", (event) => {
      journalSearchQuery = event.target.value;
      renderJournalCardsList();
    });
  }

  if (dateInput) {
    dateInput.addEventListener("change", (event) => {
      journalDateFilter = event.target.value;
      renderJournalCardsList();
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      journalSearchQuery = "";
      journalDateFilter = "";
      if (searchInput) searchInput.value = "";
      if (dateInput) dateInput.value = "";
      renderJournalCardsList();
    });
  }
}

/**
 * Renders only the filtered journal cards grid (or an informative empty state).
 */
function renderJournalCardsList() {
  const resultsArea = document.getElementById("journalResultsArea");
  const currentUser = getCurrentUser();
  if (!resultsArea || !currentUser) return;

  const userEntries = getUserJournalEntries(currentUser.id);
  const filteredEntries = filterJournalEntries(userEntries, journalSearchQuery, journalDateFilter);

  if (userEntries.length === 0) {
    resultsArea.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-emoji" aria-hidden="true">📖</div>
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

  if (filteredEntries.length === 0) {
    resultsArea.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-emoji" aria-hidden="true">🔍</div>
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
      ${filteredEntries
        .map(
          (entry) => `
            <article class="journal-card">
              <div>
                <span class="journal-card-date">🗓️ ${escapeHtml(formatShortDate(entry.date))}</span>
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
      confirmDeleteJournal(entryId, () => renderJournalCardsList());
    });
  });
}

/**
 * Renders the Journal Editor / Detail page (#page-journal-editor) for creating
 * a new entry or viewing/editing an existing one.
 */
function renderJournalEditorPage(journalId = null) {
  const container = document.getElementById("page-journal-editor");
  const currentUser = getCurrentUser();
  if (!container || !currentUser) return;

  const userEntries = getUserJournalEntries(currentUser.id);
  const existingEntry = journalId
    ? userEntries.find((entry) => entry.id === journalId) || null
    : null;

  const isEditing = existingEntry !== null;
  const displayDate = isEditing ? existingEntry.date : getTodayDateKey();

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
          <span>📅 ${escapeHtml(formatLongDate(displayDate))}</span>
          <span id="editorWordCount">0 words</span>
        </div>

        <div class="form-group">
          <label for="journalTitleInput" class="form-label">Journal Title</label>
          <input
            type="text"
            id="journalTitleInput"
            class="editor-title-input"
            placeholder="Give this moment a gentle title..."
            value="${isEditing ? escapeHtml(existingEntry.title) : ""}"
            maxlength="120"
            required
          />
        </div>

        <div class="form-group">
          <label for="journalContentInput" class="form-label">Your Thoughts</label>
          <textarea
            id="journalContentInput"
            class="form-textarea editor-content-textarea"
            placeholder="Write freely at your own pace. Only you can see these notes in your browser..."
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
            <button type="submit" class="btn btn-primary">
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
      confirmDeleteJournal(existingEntry.id, () => navigateTo("journal"));
    });
  }
}

/**
 * Validates and saves a new or updated journal entry to LocalStorage.
 * Intentionally never creates or modifies mood check-ins.
 */
function saveJournal(existingId = null) {
  const currentUser = getCurrentUser();
  if (!currentUser) return;

  const titleInput = document.getElementById("journalTitleInput");
  const contentInput = document.getElementById("journalContentInput");
  const errorEl = document.getElementById("journalEditorError");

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

  const allEntries = readStorage(STORAGE_KEYS.JOURNAL_ENTRIES, []);
  const nowIso = new Date().toISOString();

  if (existingId) {
    const updatedEntries = allEntries.map((entry) =>
      entry.id === existingId && entry.userId === currentUser.id
        ? { ...entry, title, content, updatedAt: nowIso }
        : entry
    );
    writeStorage(STORAGE_KEYS.JOURNAL_ENTRIES, updatedEntries);
    showToast("Journal entry updated.", "success");
  } else {
    const newEntry = {
      id: createRecordId("journal"),
      userId: currentUser.id,
      title,
      content,
      date: getTodayDateKey(),
      updatedAt: nowIso
    };
    writeStorage(STORAGE_KEYS.JOURNAL_ENTRIES, [newEntry, ...allEntries]);
    showToast("New journal entry saved.", "success");
  }

  navigateTo("journal");
}

/**
 * Shows a confirmation modal before deleting a journal entry.
 */
function confirmDeleteJournal(entryId, onDeleted) {
  const currentUser = getCurrentUser();
  if (!currentUser) return;

  const entries = readStorage(STORAGE_KEYS.JOURNAL_ENTRIES, []);
  const target = entries.find((entry) => entry.id === entryId && entry.userId === currentUser.id);
  if (!target) return;

  openModal({
    title: "Delete Journal Entry?",
    bodyHtml: `
      <p>
        Are you sure you want to remove <strong>“${escapeHtml(target.title)}”</strong>?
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
        onClick: () => {
          deleteJournal(entryId);
          closeModal();
          if (typeof onDeleted === "function") {
            onDeleted();
          }
        }
      }
    ]
  });
}

/**
 * Removes a journal entry from LocalStorage.
 */
function deleteJournal(entryId) {
  const currentUser = getCurrentUser();
  if (!currentUser) return;

  const allEntries = readStorage(STORAGE_KEYS.JOURNAL_ENTRIES, []);
  const remaining = allEntries.filter(
    (entry) => !(entry.id === entryId && entry.userId === currentUser.id)
  );
  writeStorage(STORAGE_KEYS.JOURNAL_ENTRIES, remaining);
  showToast("Journal entry deleted.", "info");
}
