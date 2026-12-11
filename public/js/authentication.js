/* ==========================================================================
   MINDORA — AUTHENTICATION MODULE (Laravel Session Auth)
   Connects Login, Register, Forgot Password, Logout, and Current User state
   to Laravel's session-backed /api/* endpoints.
   ========================================================================== */

let currentAuthenticatedUser = null;
let serverTodayDateKey = null;

/**
 * Returns the currently signed-in user held in memory from Laravel session auth,
 * or null when unauthenticated.
 */
function getCurrentUser() {
  return currentAuthenticatedUser;
}

/**
 * Replaces the in-memory user object and updates sidebar/header UI.
 */
function setCurrentUser(user, todayDate = null) {
  currentAuthenticatedUser = user || null;
  if (todayDate) {
    serverTodayDateKey = todayDate;
  }
  syncUserSummaryUI();
}

/**
 * Queries Laravel for the active authenticated session on initial page load.
 */
async function fetchCurrentUser() {
  try {
    const data = await apiRequest("/api/user", { skipAuthRedirect: true });
    setCurrentUser(data.user, data.today_date);
    return data.user;
  } catch (error) {
    currentAuthenticatedUser = null;
    return null;
  }
}

/**
 * Handles an expired/unauthorized session (HTTP 401) cleanly.
 */
function handleUnauthorizedSession() {
  const wasSignedIn = currentAuthenticatedUser !== null;
  currentAuthenticatedUser = null;

  if (typeof resetTransientViewState === "function") {
    resetTransientViewState();
  }

  if (wasSignedIn) {
    showToast("Your session ended. Please sign in again.", "info");
  }
  navigateTo("login");
}

/**
 * Renders an avatar circle element with either an uploaded photo URL,
 * a preset pastel emoji avatar, or the user's name initials.
 */
function renderAvatarElement(element, user) {
  if (!element || !user) return;

  const avatar = user.avatar || { type: "initials", value: "", bg: "" };
  element.style.background = "";
  element.innerHTML = "";

  if (avatar.type === "photo" && avatar.value) {
    const img = document.createElement("img");
    img.src = avatar.value;
    img.alt = `${user.name} profile photo`;
    img.className = "avatar-img";
    element.appendChild(img);
    return;
  }

  if (avatar.type === "preset" && avatar.value) {
    if (avatar.bg) {
      element.style.background = avatar.bg;
    }
    const span = document.createElement("span");
    span.className = "avatar-emoji";
    span.textContent = avatar.value;
    element.appendChild(span);
    return;
  }

  element.textContent = getUserInitials(user.name);
}

/**
 * Updates the sidebar and mobile header avatar/name whenever the user signs in
 * or edits their profile.
 */
function syncUserSummaryUI() {
  const currentUser = getCurrentUser();
  if (!currentUser) return;

  const sidebarAvatar = document.getElementById("sidebarAvatar");
  const mobileAvatar = document.getElementById("mobileAvatar");
  const sidebarName = document.getElementById("sidebarUserName");
  const sidebarEmail = document.getElementById("sidebarUserEmail");

  renderAvatarElement(sidebarAvatar, currentUser);
  renderAvatarElement(mobileAvatar, currentUser);
  if (sidebarName) sidebarName.textContent = currentUser.name;
  if (sidebarEmail) sidebarEmail.textContent = currentUser.email;
}

/**
 * Handles Login form submission against POST /api/login.
 */
async function handleLoginSubmit(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const submitBtn = form.querySelector('button[type="submit"]');
  const emailInput = document.getElementById("loginEmail");
  const passwordInput = document.getElementById("loginPassword");
  const rememberInput = document.getElementById("rememberMe");
  const errorEl = document.getElementById("loginError");

  const email = emailInput.value.trim().toLowerCase();
  const password = passwordInput.value;
  const remember = Boolean(rememberInput && rememberInput.checked);

  errorEl.textContent = "";

  if (!email || !password) {
    errorEl.textContent = "Please enter both your email and password.";
    return;
  }

  if (!isValidEmail(email)) {
    errorEl.textContent = "Please enter a valid email address.";
    return;
  }

  await withSubmitLock(submitBtn, "Signing in...", async () => {
    try {
      const data = await apiRequest("/api/login", {
        method: "POST",
        skipAuthRedirect: true,
        body: { email, password, remember }
      });

      passwordInput.value = "";
      setCurrentUser(data.user, data.today_date);
      showToast(`Welcome back, ${data.user.name.split(" ")[0]}.`, "success");
      navigateTo("dashboard");
    } catch (error) {
      errorEl.textContent = error.message || "Unable to sign in.";
    }
  });
}

/**
 * Handles Register form submission against POST /api/register.
 */
async function handleRegisterSubmit(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const submitBtn = form.querySelector('button[type="submit"]');
  const nameInput = document.getElementById("registerName");
  const emailInput = document.getElementById("registerEmail");
  const passwordInput = document.getElementById("registerPassword");
  const confirmInput = document.getElementById("registerConfirmPassword");
  const errorEl = document.getElementById("registerError");

  const name = nameInput.value.trim();
  const email = emailInput.value.trim().toLowerCase();
  const password = passwordInput.value;
  const confirmPassword = confirmInput.value;

  errorEl.textContent = "";

  if (!name) {
    errorEl.textContent = "Please enter your full name.";
    return;
  }
  if (!isValidEmail(email)) {
    errorEl.textContent = "Please enter a valid email address.";
    return;
  }
  if (password.length < 6) {
    errorEl.textContent = "Password must be at least 6 characters long.";
    return;
  }
  if (password !== confirmPassword) {
    errorEl.textContent = "Passwords do not match. Please double-check.";
    return;
  }

  await withSubmitLock(submitBtn, "Creating account...", async () => {
    try {
      const data = await apiRequest("/api/register", {
        method: "POST",
        skipAuthRedirect: true,
        body: {
          name,
          email,
          password,
          password_confirmation: confirmPassword
        }
      });

      form.reset();
      setCurrentUser(data.user, data.today_date);
      showToast(`Welcome, ${data.user.name.split(" ")[0]}! Your Mindora space is ready.`, "success");
      navigateTo("dashboard");
    } catch (error) {
      errorEl.textContent = error.message || "Unable to create account.";
    }
  });
}

/**
 * Opens an interactive Forgot Password dialog backed by POST /api/forgot-password.
 */
function openForgotPasswordModal() {
  openModal({
    title: "Forgot Password",
    bodyHtml: `
      <p style="margin-bottom: 14px;">
        Enter your account email below to request password reset instructions.
      </p>
      <div class="form-group">
        <label for="resetEmailInput" class="form-label">Account Email</label>
        <input type="email" id="resetEmailInput" class="form-input" placeholder="you@example.com" />
      </div>
      <p id="resetPasswordError" class="form-error" style="margin-top: 8px;"></p>
    `,
    actions: [
      {
        label: "Cancel",
        className: "btn btn-secondary",
        onClick: closeModal
      },
      {
        label: "Send Request",
        className: "btn btn-primary",
        onClick: async () => {
          const email = document.getElementById("resetEmailInput").value.trim().toLowerCase();
          const errorEl = document.getElementById("resetPasswordError");

          if (!isValidEmail(email)) {
            errorEl.textContent = "Please enter a valid email address.";
            return;
          }

          try {
            const data = await apiRequest("/api/forgot-password", {
              method: "POST",
              skipAuthRedirect: true,
              body: { email }
            });
            closeModal();
            showToast(data.message || "Reset instructions requested.", "info");
          } catch (error) {
            errorEl.textContent = error.message || "Could not process request.";
          }
        }
      }
    ]
  });
}

/**
 * Signs out via POST /api/logout and returns to the Login screen.
 */
async function handleLogout() {
  try {
    await apiRequest("/api/logout", {
      method: "POST",
      skipAuthRedirect: true
    });
  } catch {
    // Clear client state even if the session had already expired.
  }

  currentAuthenticatedUser = null;

  const loginPasswordInput = document.getElementById("loginPassword");
  if (loginPasswordInput) loginPasswordInput.value = "";

  if (typeof resetTransientViewState === "function") {
    resetTransientViewState();
  }

  showToast("You have signed out gently. See you soon.", "info");
  navigateTo("login");
}

/**
 * Attaches listeners to login, register, forgot-password, and password-visibility toggles.
 */
function setupAuthenticationListeners() {
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const forgotBtn = document.getElementById("forgotPasswordBtn");

  if (loginForm) {
    loginForm.addEventListener("submit", handleLoginSubmit);
  }
  if (registerForm) {
    registerForm.addEventListener("submit", handleRegisterSubmit);
  }
  if (forgotBtn) {
    forgotBtn.addEventListener("click", openForgotPasswordModal);
  }

  // Wire all show/hide password eye buttons across Login and Register pages.
  document.querySelectorAll("[data-toggle-password]").forEach((button) => {
    button.addEventListener("click", () => {
      const targetId = button.getAttribute("data-toggle-password");
      const input = document.getElementById(targetId);
      if (!input) return;

      const isCurrentlyHidden = input.type === "password";
      input.type = isCurrentlyHidden ? "text" : "password";
      button.setAttribute("aria-pressed", String(isCurrentlyHidden));
      button.setAttribute("aria-label", isCurrentlyHidden ? "Hide password" : "Show password");

      const eyeIcon = button.querySelector(".icon-eye");
      const eyeOffIcon = button.querySelector(".icon-eye-off");
      if (eyeIcon && eyeOffIcon) {
        eyeIcon.classList.toggle("is-hidden", isCurrentlyHidden);
        eyeOffIcon.classList.toggle("is-hidden", !isCurrentlyHidden);
      }
    });
  });
}
