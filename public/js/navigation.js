/* ==========================================================================
   MINDORA — PENGONTROL NAVIGASI
   Mengatur perpindahan antar 9 halaman, menandai menu aktif sidebar/mobile,
   mengubah latar pastel halaman, dan memicu render konten tiap halaman.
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
 * Berpindah ke salah satu dari 9 layar Mindora dengan penjagaan akses autentikasi.
 */
function navigateTo(pageName, options = {}) {
  const currentUser = getCurrentUser();
  const isAuthPage = AUTH_PAGES.includes(pageName);
  const isAppPage = APP_PAGES.includes(pageName);

  // Alihkan ke halaman bawaan jika nama halaman tidak dikenal.
  if (!isAuthPage && !isAppPage) {
    pageName = currentUser ? "dashboard" : "login";
  }

  // Cegah pengunjung yang belum login membuka halaman internal.
  if (isAppPage && !currentUser) {
    pageName = "login";
  }

  // Arahkan pengguna yang sudah login langsung ke Dashboard bila membuka login/register.
  if (AUTH_PAGES.includes(pageName) && currentUser) {
    pageName = "dashboard";
  }

  const authContainer = document.getElementById("authContainer");
  const appShell = document.getElementById("appShell");

  // Sinkronkan atribut body agar CSS menerapkan palet warna halaman yang sesuai.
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

  // Tampilkan shell aplikasi utama untuk pengguna terautentikasi.
  authContainer.classList.add("is-hidden");
  appShell.classList.remove("is-hidden");
  syncUserSummaryUI();

  document.querySelectorAll(".app-page").forEach((section) => {
    section.classList.toggle("is-active", section.id === `page-${pageName}`);
  });

  // Pertahankan sorotan menu "Journal" saat pengguna berada di Editor Jurnal.
  const navHighlightKey = pageName === "journal-editor" ? "journal" : pageName;
  updateActiveNavigationItems(navHighlightKey);

  // Render ulang konten halaman tujuan memakai data terbaru dari API Laravel.
  renderPageContent(pageName, options);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/**
 * Menandai tautan navigasi yang aktif di sidebar desktop maupun bilah bawah mobile.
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
 * Memanggil fungsi render khusus untuk setiap halaman terautentikasi.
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
 * Menggunakan event delegation agar setiap tombol [data-navigate] atau [data-action="logout"]
 * tetap berfungsi walaupun elemennya dirender secara dinamis.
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
