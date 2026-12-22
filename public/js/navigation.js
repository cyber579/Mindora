/* ==========================================================================
   MINDORA — NAVIGATION CONTROLLER
   Handles switching across all 9 pages, updating active sidebar/mobile links,
   applying page pastel backgrounds, and triggering async page renders.
   ========================================================================== */

const AUTH_PAGES = ["login", "register"];
const APP_PAGES = [
  "dashboard",
  "mood",
  "journal",
  "journal-editor",
  "history",
  "statistics",
  "profile"
];

/**
 * Navigates to any of Mindora's 9 screens.
 * Protects authenticated pages by redirecting signed-out visitors to Login.
 */
function navigateTo(pageName, options = {}) {
  const currentUser = getCurrentUser();
  const isAuthPage = AUTH_PAGES.includes(pageName);
  const isAppPage = APP_PAGES.includes(pageName);

  // Guard: If the requested page is unknown, choose a safe fallback.
  if (!isAuthPage && !isAppPage) {
    pageName = currentUser ? "dashboard" : "login";
  }

  // Guard: Signed-out users cannot view internal app pages.
  if (isAppPage && !currentUser) {
    pageName = "login";
  }

  // Guard: Signed-in users visiting login/register go straight to Dashboard.
  if (AUTH_PAGES.includes(pageName) && currentUser) {
    pageName = "dashboard";
  }

  const authContainer = document.getElementById("authContainer");
  const appShell = document.getElementById("appShell");

  // Update body attribute so CSS applies the matching pastel background identity.
  document.body.setAttribute("data-page", pageName);

  if (AUTH_PAGES.includes(pageName)) {
    authContainer.classList.remove("is-hidden");
    appShell.classList.add("is-hidden");

    document.querySelectorAll(".auth-page").forEach((section) => {
      section.classList.toggle("is-active", section.id === `page-${pageName}`);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  // Show main authenticated application shell.
  authContainer.classList.add("is-hidden");
  appShell.classList.remove("is-hidden");
  syncUserSummaryUI();

  document.querySelectorAll(".app-page").forEach((section) => {
    section.classList.toggle("is-active", section.id === `page-${pageName}`);
  });

  // Keep "Journal" highlighted in nav even when inside the Journal Editor page.
  const navHighlightKey = pageName === "journal-editor" ? "journal" : pageName;
  updateActiveNavigationItems(navHighlightKey);

  // Render the target page with fresh data from Laravel APIs.
  renderPageContent(pageName, options);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/**
 * Highlights the active link across both desktop sidebar and mobile bottom bar.
 */
function updateActiveNavigationItems(activeKey) {
  document.querySelectorAll("[data-navigate]").forEach((button) => {
    const target = button.getAttribute("data-navigate");
    if (button.classList.contains("nav-item") || button.classList.contains("mobile-nav-item")) {
      button.classList.toggle("is-active", target === activeKey);
    }
  });
}

/**
 * Calls the dedicated render function for each authenticated page.
 */
function renderPageContent(pageName, options = {}) {
  if (pageName !== "dashboard" && typeof stopDashboardGreetingRefresh === "function") {
    stopDashboardGreetingRefresh();
  }

  switch (pageName) {
    case "dashboard":
      renderDashboardPage();
      break;
    case "mood":
      renderMoodPage();
      break;
    case "journal":
      renderJournalPage();
      break;
    case "journal-editor":
      renderJournalEditorPage(options.journalId || null);
      break;
    case "history":
      renderHistoryPage();
      break;
    case "statistics":
      renderStatisticsPage();
      break;
    case "profile":
      renderProfilePage();
      break;
    default:
      renderDashboardPage();
  }
}

/**
 * Uses event delegation so any button with [data-navigate] or [data-action="logout"]
 * works reliably, even inside dynamically rendered page HTML.
 */
function setupNavigationListeners() {
  document.addEventListener("click", (event) => {
    const navTrigger = event.target.closest("[data-navigate]");
    if (navTrigger) {
      const destination = navTrigger.getAttribute("data-navigate");
      const journalId = navTrigger.getAttribute("data-journal-id");
      navigateTo(destination, journalId ? { journalId } : {});
      return;
    }

    const logoutTrigger = event.target.closest('[data-action="logout"]');
    if (logoutTrigger) {
      handleLogout();
    }
  });
}
