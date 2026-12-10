/* ==========================================================================
   MINDORA — SHARED UTILITIES & LOCALSTORAGE DATA LAYER
   Centralizes storage access, date formatting, HTML safety, modals, and toasts
   so all feature files stay clean and readable.
   ========================================================================== */

const STORAGE_KEYS = {
  INITIALIZED: "mindora_initialized_v1",
  USERS: "mindora_users_v1",
  SESSION: "mindora_session_v1",
  MOOD_CHECKINS: "mindora_mood_checkins_v1",
  JOURNAL_ENTRIES: "mindora_journal_entries_v1"
};

/**
 * Safely reads and parses JSON from LocalStorage.
 */
function readStorage(key, fallbackValue) {
  try {
    const rawValue = localStorage.getItem(key);
    return rawValue ? JSON.parse(rawValue) : fallbackValue;
  } catch (error) {
    console.error("Failed to read from LocalStorage:", key, error);
    return fallbackValue;
  }
}

/**
 * Safely serializes and saves data into LocalStorage.
 */
function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error("Failed to write to LocalStorage:", key, error);
  }
}

/**
 * Seeds LocalStorage with initial demo data on the very first visit.
 */
function initializePrototypeStorage() {
  const alreadyInitialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);
  if (alreadyInitialized) {
    return;
  }

  const seed = createInitialMockData();
  writeStorage(STORAGE_KEYS.USERS, seed.users);
  writeStorage(STORAGE_KEYS.MOOD_CHECKINS, seed.moodCheckins);
  writeStorage(STORAGE_KEYS.JOURNAL_ENTRIES, seed.journalEntries);
  localStorage.setItem(STORAGE_KEYS.INITIALIZED, "true");
}

/**
 * Converts a Date object into a local YYYY-MM-DD key.
 * Using local calendar dates ensures "one check-in per day" matches the user's clock.
 */
function toDateKey(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const day = String(dateObj.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Returns today's date in YYYY-MM-DD format.
 */
function getTodayDateKey() {
  return toDateKey(new Date());
}

/**
 * Parses a YYYY-MM-DD string safely into a local Date object (avoids UTC offset shifts).
 */
function parseDateKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Formats YYYY-MM-DD into a warm readable date, e.g. "Wednesday, Dec 2, 2026".
 */
function formatLongDate(dateKey) {
  const date = parseDateKey(dateKey);
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

/**
 * Formats YYYY-MM-DD into a compact date, e.g. "Dec 2, 2026".
 */
function formatShortDate(dateKey) {
  const date = parseDateKey(dateKey);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

/**
 * Returns a gentle time-appropriate greeting.
 */
function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/**
 * Escapes HTML special characters before inserting user text into innerHTML.
 */
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Builds up to 2 uppercase initials from a user's full name.
 */
function getUserInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Basic email format validation for login, register, and profile forms.
 */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
}

/**
 * Generates a simple unique ID for locally created records.
 */
function createRecordId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Displays a temporary gentle toast notification in the top-right corner.
 */
function showToast(message, variant = "info") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast toast--${variant}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3200);
}

/**
 * Opens the shared modal dialog with custom title, HTML body, and action buttons.
 */
function openModal({ title, bodyHtml, actions = [] }) {
  const backdrop = document.getElementById("modalBackdrop");
  const titleEl = document.getElementById("modalTitle");
  const bodyEl = document.getElementById("modalBody");
  const footerEl = document.getElementById("modalFooter");

  if (!backdrop || !titleEl || !bodyEl || !footerEl) return;

  titleEl.textContent = title;
  bodyEl.innerHTML = bodyHtml;
  footerEl.innerHTML = "";

  actions.forEach((action) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = action.className || "btn btn-secondary";
    button.textContent = action.label;
    button.addEventListener("click", () => {
      if (typeof action.onClick === "function") {
        action.onClick();
      }
    });
    footerEl.appendChild(button);
  });

  backdrop.classList.remove("is-hidden");
}

/**
 * Closes the shared modal dialog.
 */
function closeModal() {
  const backdrop = document.getElementById("modalBackdrop");
  if (backdrop) {
    backdrop.classList.add("is-hidden");
  }
}
