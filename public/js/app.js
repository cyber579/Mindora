/* ==========================================================================
   MINDORA — APPLICATION ENTRY POINT
   Wires modal/navigation/auth event listeners, checks the active Laravel
   session via /api/user, and opens either Login or Dashboard.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", async () => {
  // 1. Wire shared modal close behaviors (close button, backdrop click, Escape key).
  const modalBackdrop = document.getElementById("modalBackdrop");
  const modalCloseBtn = document.getElementById("modalCloseBtn");

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener("click", closeModal);
  }
  if (modalBackdrop) {
    modalBackdrop.addEventListener("click", (event) => {
      if (event.target === modalBackdrop) {
        closeModal();
      }
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeModal();
    }
  });

  // 2. Wire authentication forms and global page navigation.
  setupAuthenticationListeners();
  setupNavigationListeners();

  // 3. Check authenticated session on the Laravel backend so page refresh preserves login.
  const currentUser = await fetchCurrentUser();
  navigateTo(currentUser ? "dashboard" : "login");

  // 4. Surface any redirect status or error from OAuth / password reset flows cleanly.
  const authNotice = document.body.dataset.authNotice;
  const authError = document.body.dataset.authError;
  if (authNotice) {
    showToast(authNotice, "success");
  } else if (!currentUser && authError) {
    showToast(authError, "error");
  }
});

/**
 * Clears temporary search, filter, and edit-mode flags when a user signs out.
 */
function resetTransientViewState() {
  pendingSelectedMoodKey = null;
  cachedTodayCheckin = undefined;
  cachedProfileCounts = { mood_checkins: 0, journals: 0 };
  serverTodayDateKey = null;
  journalSearchQuery = "";
  journalDateFilter = "";
  historySelectedDate = "";
  if (typeof resetHistoryViewToToday === "function") {
    resetHistoryViewToToday();
  }
  if (typeof stopDashboardGreetingRefresh === "function") {
    stopDashboardGreetingRefresh();
  }
  if (typeof resetDashboardTransientState === "function") {
    resetDashboardTransientState();
  }
  selectedStatsPeriodDays = 30;
  isProfileEditing = false;
  draftProfileAvatar = null;
  selectedProfilePhotoFile = null;
  destroyExistingCharts();
}
