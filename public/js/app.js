/* ==========================================================================
   MINDORA — TITIK MASUK APLIKASI
   Menghubungkan listener modal/navigasi/auth, memeriksa sesi aktif via /api/user,
   lalu menampilkan halaman Login atau Dashboard.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", async () => {
  // Pasang perilaku tutup modal (tombol tutup, klik backdrop, tombol Escape).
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

  // Hubungkan form autentikasi dan delegasi navigasi halaman.
  setupAuthenticationListeners();
  setupNavigationListeners();

  // Periksa sesi aktif di backend Laravel agar refresh halaman mempertahankan login.
  const currentUser = await fetchCurrentUser();
  navigateTo(currentUser ? "dashboard" : "login");

  // Tampilkan pesan status atau error redirect dari alur OAuth / reset password.
  const authNotice = document.body.dataset.authNotice;
  const authError = document.body.dataset.authError;
  if (authNotice) {
    showToast(authNotice, "success");
  } else if (!currentUser && authError) {
    showToast(authError, "error");
  }
});

/**
 * Mereset state sementara (pencarian, filter, edit, dan privasi tab) saat logout.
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
