/* ==========================================================================
   MINDORA — APPLICATION ENTRY POINT
   Initializes LocalStorage prototype data, wires shared modal/navigation/auth
   event listeners, and opens either Login or Dashboard based on session state.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  // 1. Seed initial demo account, past mood check-ins, and sample journals on first load.
  initializePrototypeStorage();

  // 2. Wire shared modal close behaviors (close button, backdrop click, Escape key).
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

  // 3. Wire authentication forms and global page navigation.
  setupAuthenticationListeners();
  setupNavigationListeners();

  // 4. Open Dashboard if already signed in, otherwise start on the Login screen.
  const currentUser = getCurrentUser();
  navigateTo(currentUser ? "dashboard" : "login");
});

/**
 * Clears temporary search, filter, and edit-mode flags when a user signs out.
 */
function resetTransientViewState() {
  pendingSelectedMoodKey = null;
  journalSearchQuery = "";
  journalDateFilter = "";
  historySelectedDate = "";
  selectedStatsPeriodDays = 30;
  isProfileEditing = false;
  draftProfileAvatar = null;
  destroyExistingCharts();
}
