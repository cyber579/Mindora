/* ==========================================================================
   MINDORA — SHARED UTILITIES & LARAVEL API CLIENT
   Centralizes fetch() API calls with CSRF protection, HTTP error handling,
   date formatting, HTML safety, modals, and toasts.
   ========================================================================== */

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
 * Returns today's date in YYYY-MM-DD format, preferring the server's configured timezone date.
 */
function getTodayDateKey() {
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
