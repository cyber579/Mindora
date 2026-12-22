/* ==========================================================================
   MINDORA — SHARED UTILITIES & LARAVEL API CLIENT
   Centralizes fetch() API calls with CSRF protection, HTTP error handling,
   date formatting, HTML safety, modals, and toasts.
   ========================================================================== */

const FALLBACK_TIMEZONE = "Asia/Jakarta";

/**
 * Validates whether a string is a recognized IANA timezone identifier.
 */
function isValidIanaTimeZone(timeZone) {
  if (typeof timeZone !== "string" || !timeZone.trim()) return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timeZone.trim() });
    return true;
  } catch {
    return false;
  }
}

/**
 * Detects the browser's IANA timezone, falling back safely to Asia/Jakarta.
 */
function getUserTimeZone() {
  try {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (isValidIanaTimeZone(detected)) {
      return detected.trim();
    }
  } catch {
    // Fall through to the configured fallback timezone.
  }
  return FALLBACK_TIMEZONE;
}

/**
 * Extracts calendar and clock parts for an instant in the specified IANA timezone.
 */
function getTimeZoneDateParts(dateInput = new Date(), timeZone = getUserTimeZone()) {
  const safeZone = isValidIanaTimeZone(timeZone) ? timeZone : FALLBACK_TIMEZONE;
  const dateObj = dateInput instanceof Date ? dateInput : new Date(dateInput);

  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: safeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
    }).formatToParts(dateObj);

    const values = {};
    parts.forEach((part) => {
      if (part.type !== "literal") {
        values[part.type] = part.value;
      }
    });

    return {
      year: Number(values.year),
      month: Number(values.month),
      day: Number(values.day),
      hour: Number(values.hour) % 24,
      minute: Number(values.minute),
      second: Number(values.second),
      dateKey: `${values.year}-${values.month}-${values.day}`
    };
  } catch {
    return {
      year: dateObj.getFullYear(),
      month: dateObj.getMonth() + 1,
      day: dateObj.getDate(),
      hour: dateObj.getHours(),
      minute: dateObj.getMinutes(),
      second: dateObj.getSeconds(),
      dateKey: toDateKey(dateObj)
    };
  }
}

/**
 * Reads the Laravel CSRF token from the Blade <meta name="csrf-token"> tag.
 */
function getCsrfToken() {
  const meta = document.querySelector('meta[name="csrf-token"]');
  return meta ? meta.getAttribute("content") || "" : "";
}

/**
 * Updates the CSRF meta token after login, registration, or logout.
 */
function updateCsrfToken(nextToken) {
  if (!nextToken) return;
  const meta = document.querySelector('meta[name="csrf-token"]');
  if (meta) {
    meta.setAttribute("content", nextToken);
  }
}

/**
 * Extracts a readable message from a Laravel JSON error payload.
 */
function extractApiErrorMessage(payload, fallbackMessage) {
  if (payload && payload.errors && typeof payload.errors === "object") {
    const firstField = Object.keys(payload.errors)[0];
    if (firstField && Array.isArray(payload.errors[firstField]) && payload.errors[firstField][0]) {
      return payload.errors[firstField][0];
    }
  }
  if (payload && typeof payload.message === "string" && payload.message.trim()) {
    return payload.message;
  }
  return fallbackMessage;
}

/**
 * Performs a same-origin fetch() request to Laravel JSON endpoints with CSRF
 * headers, session cookies, and centralized HTTP status handling.
 */
async function apiRequest(url, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

  const headers = {
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
    "X-Timezone": getUserTimeZone(),
    ...(options.headers || {})
  };

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    headers["X-CSRF-TOKEN"] = getCsrfToken();
  }

  let body = options.body;
  if (body && !isFormData && typeof body === "object") {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body,
      credentials: "same-origin"
    });
  } catch (networkError) {
    const err = new Error("Unable to reach the server. Please check your connection.");
    err.status = 0;
    throw err;
  }

  let payload = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (response.ok) {
    if (payload && payload.csrf_token) {
      updateCsrfToken(payload.csrf_token);
    }
    return payload;
  }

  let message = extractApiErrorMessage(payload, "Something went wrong. Please try again.");

  if (response.status === 401) {
    if (typeof handleUnauthorizedSession === "function" && !options.skipAuthRedirect) {
      handleUnauthorizedSession();
    }
    message = extractApiErrorMessage(payload, "Please sign in to continue.");
  } else if (response.status === 419) {
    message = "Your session expired. Please refresh the page or sign in again.";
  } else if (response.status === 403) {
    message = extractApiErrorMessage(payload, "You do not have permission to perform this action.");
  } else if (response.status === 404) {
    message = extractApiErrorMessage(payload, "The requested item could not be found.");
  } else if (response.status >= 500) {
    message = "A server error occurred. Please try again in a moment.";
  }

  const error = new Error(message);
  error.status = response.status;
  error.payload = payload;
  throw error;
}

/**
 * Prevents duplicate form/button submissions while an async request is pending.
 */
async function withSubmitLock(button, pendingLabel, asyncTask) {
  if (button && button.disabled) return;
  const originalText = button ? button.textContent : "";

  if (button) {
    button.disabled = true;
    if (pendingLabel) {
      button.textContent = pendingLabel;
    }
  }

  try {
    return await asyncTask();
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = originalText;
    }
  }
}

/**
 * Converts a Date object into a local YYYY-MM-DD key.
 */
function toDateKey(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const day = String(dateObj.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Returns today's date in YYYY-MM-DD format in the user's resolved timezone.
 */
function getTodayDateKey(timeZone = getUserTimeZone()) {
  const { dateKey } = getTimeZoneDateParts(new Date(), timeZone);
  if (dateKey) {
    return dateKey;
  }
  if (typeof serverTodayDateKey === "string" && serverTodayDateKey) {
    return serverTodayDateKey;
  }
  return toDateKey(new Date());
}

/**
 * Parses a YYYY-MM-DD string safely into a local Date object (avoids UTC offset shifts).
 */
function parseDateKey(dateKey) {
  const [year, month, day] = String(dateKey).split("-").map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Formats an ISO 8601 UTC timestamp in the user's resolved IANA timezone.
 */
function formatTimestampLong(timestamp, timeZone = getUserTimeZone()) {
  if (!timestamp) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(timestamp).trim())) {
    return formatLongDate(String(timestamp).trim());
  }
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  const safeZone = isValidIanaTimeZone(timeZone) ? timeZone : FALLBACK_TIMEZONE;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: safeZone,
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

/**
 * Formats an ISO 8601 UTC timestamp as a compact date in the user's timezone.
 */
function formatTimestampShort(timestamp, timeZone = getUserTimeZone()) {
  if (!timestamp) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(timestamp).trim())) {
    return formatShortDate(String(timestamp).trim());
  }
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  const safeZone = isValidIanaTimeZone(timeZone) ? timeZone : FALLBACK_TIMEZONE;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: safeZone,
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

/**
 * Formats YYYY-MM-DD (or ISO timestamp) into a warm readable date, e.g. "Wednesday, Dec 2, 2026".
 */
function formatLongDate(dateKey, timeZone = getUserTimeZone()) {
  if (typeof dateKey === "string" && dateKey.includes("T")) {
    return formatTimestampLong(dateKey, timeZone);
  }
  const date = parseDateKey(dateKey);
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

/**
 * Formats YYYY-MM-DD (or ISO timestamp) into a compact date, e.g. "Dec 2, 2026".
 */
function formatShortDate(dateKey, timeZone = getUserTimeZone()) {
  if (typeof dateKey === "string" && dateKey.includes("T")) {
    return formatTimestampShort(dateKey, timeZone);
  }
  const date = parseDateKey(dateKey);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

/**
 * Returns a gentle time-appropriate greeting in the user's resolved timezone:
 * 05:00-11:59 Good morning, 12:00-16:59 Good afternoon,
 * 17:00-20:59 Good evening, 21:00-04:59 Good night.
 */
function getTimeGreeting(dateInput = new Date(), timeZone = getUserTimeZone()) {
  const { hour } = getTimeZoneDateParts(dateInput, timeZone);
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 21) return "Good evening";
  return "Good night";
}

/**
 * Escapes HTML special characters before inserting user text into innerHTML.
 */
function escapeHtml(value) {
  return String(value ?? "")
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

/**
 * Returns a consistent kawaii bunny mascot SVG sharing one base silhouette and
 * proportions across all 6 moods, changing only pastel aura and facial expression.
 */
function getMoodBunnySvg(moodKey, sizeClass = "") {
  const palettes = {
    happy: { halo: "#FFF1CE", earInner: "#FAD1E6", cheek: "#F9AECB", accent: "#F5C451" },
    good: { halo: "#E3F6EE", earInner: "#FAD1E6", cheek: "#F9B8D4", accent: "#78BFA3" },
    neutral: { halo: "#DCEBFF", earInner: "#FAD1E6", cheek: "#F4C2DC", accent: "#88B5EE" },
    tired: { halo: "#F9E3F0", earInner: "#F5C2DE", cheek: "#F2AFCF", accent: "#B99AEF" },
    sad: { halo: "#EDE5FF", earInner: "#F5C6E2", cheek: "#EBBAD7", accent: "#8FB8F8" },
    angry: { halo: "#FFE5DC", earInner: "#FAD1E6", cheek: "#F6A89E", accent: "#E08B78" }
  };

  const c = palettes[moodKey] || palettes.neutral;
  let faceMarkup = "";

  switch (moodKey) {
    case "happy":
      faceMarkup = `
        <path d="M40 60 Q45 53 50 60" stroke="#29204F" stroke-width="3.2" stroke-linecap="round" fill="none"/>
        <path d="M70 60 Q75 53 80 60" stroke="#29204F" stroke-width="3.2" stroke-linecap="round" fill="none"/>
        <ellipse cx="37" cy="67" rx="5.2" ry="3.2" fill="${c.cheek}"/>
        <ellipse cx="83" cy="67" rx="5.2" ry="3.2" fill="${c.cheek}"/>
        <path d="M54 67 Q60 75 66 67" stroke="#29204F" stroke-width="3" stroke-linecap="round" fill="#F9B8D4"/>
        <path d="M94 26 l2.2 5.8 5.8 2.2-5.8 2.2-2.2 5.8-2.2-5.8-5.8-2.2 5.8-2.2z" fill="${c.accent}"/>
      `;
      break;
    case "good":
      faceMarkup = `
        <circle cx="45" cy="59" r="3.8" fill="#29204F"/>
        <circle cx="75" cy="59" r="3.8" fill="#29204F"/>
        <circle cx="43.8" cy="57.6" r="1.3" fill="#FFFFFF"/>
        <circle cx="73.8" cy="57.6" r="1.3" fill="#FFFFFF"/>
        <ellipse cx="37" cy="67" rx="5" ry="3" fill="${c.cheek}"/>
        <ellipse cx="83" cy="67" rx="5" ry="3" fill="${c.cheek}"/>
        <path d="M54.5 67 Q60 72 65.5 67" stroke="#29204F" stroke-width="3" stroke-linecap="round" fill="none"/>
        <path d="M90 31c0-2.6 3.2-4.2 5-1.6 1.8-2.6 5-1 5 1.6 0 3-5 6.4-5 6.4s-5-3.4-5-6.4Z" fill="#F4A3C8"/>
      `;
      break;
    case "tired":
      faceMarkup = `
        <path d="M39 59 Q45 64 51 59" stroke="#29204F" stroke-width="3" stroke-linecap="round" fill="none"/>
        <path d="M69 59 Q75 64 81 59" stroke="#29204F" stroke-width="3" stroke-linecap="round" fill="none"/>
        <ellipse cx="37" cy="67" rx="4.8" ry="2.8" fill="${c.cheek}" opacity="0.85"/>
        <ellipse cx="83" cy="67" rx="4.8" ry="2.8" fill="${c.cheek}" opacity="0.85"/>
        <ellipse cx="60" cy="69" rx="3" ry="3.6" fill="#F9D5E5" stroke="#29204F" stroke-width="2.4"/>
        <text x="89" y="34" font-family="Fredoka, sans-serif" font-size="13" font-weight="700" fill="${c.accent}">z</text>
        <text x="97" y="25" font-family="Fredoka, sans-serif" font-size="10" font-weight="700" fill="${c.accent}">z</text>
      `;
      break;
    case "sad":
      faceMarkup = `
        <path d="M40 53 L50 55.5" stroke="#29204F" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M80 53 L70 55.5" stroke="#29204F" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="45" cy="61" r="3.7" fill="#29204F"/>
        <circle cx="75" cy="61" r="3.7" fill="#29204F"/>
        <circle cx="44" cy="59.5" r="1.4" fill="#FFFFFF"/>
        <circle cx="74" cy="59.5" r="1.4" fill="#FFFFFF"/>
        <path d="M42 66.5 Q40 72 43 73.5 Q46 72 44 66.5 Z" fill="${c.accent}"/>
        <ellipse cx="36" cy="68" rx="4.6" ry="2.7" fill="${c.cheek}" opacity="0.75"/>
        <ellipse cx="84" cy="68" rx="4.6" ry="2.7" fill="${c.cheek}" opacity="0.75"/>
        <path d="M54.5 71 Q60 66.5 65.5 71" stroke="#29204F" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      `;
      break;
    case "angry":
      faceMarkup = `
        <path d="M39 54.5 L50 58" stroke="#29204F" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M81 54.5 L70 58" stroke="#29204F" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="45" cy="61" r="3.5" fill="#29204F"/>
        <circle cx="75" cy="61" r="3.5" fill="#29204F"/>
        <circle cx="44" cy="59.7" r="1.2" fill="#FFFFFF"/>
        <circle cx="74" cy="59.7" r="1.2" fill="#FFFFFF"/>
        <ellipse cx="37" cy="67.5" rx="4.8" ry="2.8" fill="${c.cheek}" opacity="0.88"/>
        <ellipse cx="83" cy="67.5" rx="4.8" ry="2.8" fill="${c.cheek}" opacity="0.88"/>
        <path d="M54.5 70.5 Q60 66.5 65.5 70.5" stroke="#29204F" stroke-width="2.8" stroke-linecap="round" fill="none"/>
        <path d="M88 30 C92 26 98 28 96 33 C100 34 99 39 94 38" stroke="${c.accent}" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      `;
      break;
    default:
      // neutral
      faceMarkup = `
        <circle cx="45" cy="60" r="3.4" fill="#29204F"/>
        <circle cx="75" cy="60" r="3.4" fill="#29204F"/>
        <circle cx="44" cy="58.8" r="1.1" fill="#FFFFFF"/>
        <circle cx="74" cy="58.8" r="1.1" fill="#FFFFFF"/>
        <ellipse cx="37" cy="67" rx="4.5" ry="2.7" fill="${c.cheek}" opacity="0.8"/>
        <ellipse cx="83" cy="67" rx="4.5" ry="2.7" fill="${c.cheek}" opacity="0.8"/>
        <line x1="55" y1="68" x2="65" y2="68" stroke="#29204F" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="94" cy="31" r="4" fill="${c.accent}" opacity="0.75"/>
      `;
  }

  return `
    <svg class="bunny-mascot ${escapeHtml(sizeClass)}" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <circle cx="60" cy="62" r="50" fill="${c.halo}" stroke="#FFFFFF" stroke-width="4"/>
      <ellipse cx="44" cy="30" rx="9.5" ry="22" transform="rotate(-11 44 30)" fill="#FFFFFF" stroke="#29204F" stroke-width="3.2"/>
      <ellipse cx="44" cy="30" rx="4.6" ry="14" transform="rotate(-11 44 30)" fill="${c.earInner}"/>
      <ellipse cx="76" cy="30" rx="9.5" ry="22" transform="rotate(11 76 30)" fill="#FFFFFF" stroke="#29204F" stroke-width="3.2"/>
      <ellipse cx="76" cy="30" rx="4.6" ry="14" transform="rotate(11 76 30)" fill="${c.earInner}"/>
      <ellipse cx="60" cy="64" rx="32" ry="27" fill="#FFFFFF" stroke="#29204F" stroke-width="3.2"/>
      <ellipse cx="60" cy="63.5" rx="2.4" ry="1.7" fill="#F29EC8"/>
      ${faceMarkup}
    </svg>
  `;
}

/**
 * Returns a gentle dreamy waiting bunny sticker for empty/unchecked UI cards.
 */
function getCalmBunnyStickerSvg(className = "") {
  return `
    <svg class="bunny-mascot ${escapeHtml(className)}" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <circle cx="60" cy="62" r="50" fill="#EDE5FF" stroke="#FFFFFF" stroke-width="4"/>
      <ellipse cx="44" cy="30" rx="9.5" ry="22" transform="rotate(-11 44 30)" fill="#FFFFFF" stroke="#29204F" stroke-width="3.2"/>
      <ellipse cx="44" cy="30" rx="4.6" ry="14" transform="rotate(-11 44 30)" fill="#F9E3F0"/>
      <ellipse cx="76" cy="30" rx="9.5" ry="22" transform="rotate(11 76 30)" fill="#FFFFFF" stroke="#29204F" stroke-width="3.2"/>
      <ellipse cx="76" cy="30" rx="4.6" ry="14" transform="rotate(11 76 30)" fill="#F9E3F0"/>
      <ellipse cx="60" cy="64" rx="32" ry="27" fill="#FFFFFF" stroke="#29204F" stroke-width="3.2"/>
      <circle cx="45" cy="59" r="3.4" fill="#29204F"/>
      <circle cx="75" cy="59" r="3.4" fill="#29204F"/>
      <circle cx="44" cy="57.8" r="1.2" fill="#FFFFFF"/>
      <circle cx="74" cy="57.8" r="1.2" fill="#FFFFFF"/>
      <ellipse cx="37" cy="66.5" rx="5" ry="3" fill="#F9B8D4"/>
      <ellipse cx="83" cy="66.5" rx="5" ry="3" fill="#F9B8D4"/>
      <ellipse cx="60" cy="63.5" rx="2.4" ry="1.7" fill="#F29EC8"/>
      <path d="M55 67.5 Q60 72 65 67.5" stroke="#29204F" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <path d="M24 30 l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#B99AEF"/>
      <path d="M93 26 l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8z" fill="#FFF1CE" stroke="#B99AEF" stroke-width="1.2"/>
    </svg>
  `;
}

/**
 * Returns a gentle pastel bunny sticker covering its eyes with paws for hidden privacy states.
 */
function getNoPeekingBunnyStickerSvg(className = "") {
  return `
    <svg class="bunny-mascot ${escapeHtml(className)}" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <circle cx="60" cy="62" r="50" fill="#EDE5FF" stroke="#FFFFFF" stroke-width="4"/>
      <ellipse cx="44" cy="30" rx="9.5" ry="22" transform="rotate(-11 44 30)" fill="#FFFFFF" stroke="#29204F" stroke-width="3.2"/>
      <ellipse cx="44" cy="30" rx="4.6" ry="14" transform="rotate(-11 44 30)" fill="#FAD1E6"/>
      <ellipse cx="76" cy="30" rx="9.5" ry="22" transform="rotate(11 76 30)" fill="#FFFFFF" stroke="#29204F" stroke-width="3.2"/>
      <ellipse cx="76" cy="30" rx="4.6" ry="14" transform="rotate(11 76 30)" fill="#FAD1E6"/>
      <ellipse cx="60" cy="64" rx="32" ry="27" fill="#FFFFFF" stroke="#29204F" stroke-width="3.2"/>
      <ellipse cx="36.5" cy="70" rx="5" ry="3" fill="#F9B8D4"/>
      <ellipse cx="83.5" cy="70" rx="5" ry="3" fill="#F9B8D4"/>
      <ellipse cx="60" cy="66.5" rx="2.4" ry="1.7" fill="#F29EC8"/>
      <path d="M55.5 70.5 Q60 74.5 64.5 70.5" stroke="#29204F" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <ellipse cx="45" cy="57.5" rx="10.5" ry="8.5" transform="rotate(-16 45 57.5)" fill="#FFFDF9" stroke="#29204F" stroke-width="3"/>
      <ellipse cx="45" cy="59" rx="3.4" ry="2.3" transform="rotate(-16 45 59)" fill="#FAD1E6"/>
      <ellipse cx="75" cy="57.5" rx="10.5" ry="8.5" transform="rotate(16 75 57.5)" fill="#FFFDF9" stroke="#29204F" stroke-width="3"/>
      <ellipse cx="75" cy="59" rx="3.4" ry="2.3" transform="rotate(16 75 59)" fill="#FAD1E6"/>
      <path d="M23 30 l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#B99AEF"/>
      <path d="M90 29c0-2.4 3-3.8 4.6-1.4 1.6-2.4 4.6-1 4.6 1.4 0 2.7-4.6 5.8-4.6 5.8S90 31.7 90 29Z" fill="#F4A3C8"/>
    </svg>
  `;
}
