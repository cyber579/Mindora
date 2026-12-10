/* ==========================================================================
   MINDORA — AUTHENTICATION MODULE (Login, Register, Forgot Password, Logout)
   Simulates authentication using LocalStorage / SessionStorage for the
   frontend prototype without external auth services.
   ========================================================================== */

/**
 * Returns the currently signed-in user object (without exposing password),
 * or null if no user is logged in.
 */
function getCurrentUser() {
  const session =
    readStorage(STORAGE_KEYS.SESSION, null) ||
    readSessionStorage(STORAGE_KEYS.SESSION, null);

  if (!session || !session.userId) {
    return null;
  }

  const users = readStorage(STORAGE_KEYS.USERS, []);
  const matchedUser = users.find((user) => user.id === session.userId);
  if (!matchedUser) {
    return null;
  }

  // Return a safe copy without the password property.
  const defaultBio =
    matchedUser.id === "user_amara" && matchedUser.bio === undefined
      ? "Quiet girl who loves the rain."
      : matchedUser.bio || "";

  return {
    id: matchedUser.id,
    name: matchedUser.name,
    email: matchedUser.email,
    bio: defaultBio,
    avatar: matchedUser.avatar || { type: "initials", value: "" },
    createdAt: matchedUser.createdAt,
    loginCount: matchedUser.loginCount || 1
  };
}

/**
 * Reads JSON safely from SessionStorage (used when "Remember me" is unchecked).
 */
function readSessionStorage(key, fallbackValue) {
  try {
    const rawValue = sessionStorage.getItem(key);
    return rawValue ? JSON.parse(rawValue) : fallbackValue;
  } catch (error) {
    return fallbackValue;
  }
}

/**
 * Stores the active user session in either LocalStorage or SessionStorage.
 */
function saveUserSession(userId, rememberMe) {
  const payload = { userId };
  if (rememberMe) {
    writeStorage(STORAGE_KEYS.SESSION, payload);
    sessionStorage.removeItem(STORAGE_KEYS.SESSION);
  } else {
    sessionStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(payload));
    localStorage.removeItem(STORAGE_KEYS.SESSION);
  }
}

/**
 * Updates the signed-in user's name, email, bio, and avatar inside LocalStorage.
 */
function updateCurrentUserProfile({ name, email, bio, avatar }) {
  const currentUser = getCurrentUser();
  if (!currentUser) {
    return { ok: false, error: "No active user session." };
  }

  const trimmedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();
  const trimmedBio = typeof bio === "string" ? bio.trim().slice(0, 180) : currentUser.bio;
  const nextAvatar = avatar || currentUser.avatar;

  if (!trimmedName) {
    return { ok: false, error: "Please enter your name." };
  }
  if (!isValidEmail(normalizedEmail)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  const users = readStorage(STORAGE_KEYS.USERS, []);
  const duplicateEmail = users.some(
    (user) => user.id !== currentUser.id && user.email.toLowerCase() === normalizedEmail
  );
  if (duplicateEmail) {
    return { ok: false, error: "That email is already used by another local account." };
  }

  const updatedUsers = users.map((user) =>
    user.id === currentUser.id
      ? {
          ...user,
          name: trimmedName,
          email: normalizedEmail,
          bio: trimmedBio,
          avatar: nextAvatar
        }
      : user
  );

  writeStorage(STORAGE_KEYS.USERS, updatedUsers);
  syncUserSummaryUI();
  return { ok: true };
}

/**
 * Renders an avatar circle element with either an uploaded photo, a preset
 * pastel emoji avatar, or the user's name initials.
 */
function renderAvatarElement(element, user) {
  if (!element || !user) return;

  const avatar = user.avatar || { type: "initials", value: "" };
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
 * Handles Login form submission and transitions into the Dashboard.
 */
function handleLoginSubmit(event) {
  event.preventDefault();

  const emailInput = document.getElementById("loginEmail");
  const passwordInput = document.getElementById("loginPassword");
  const rememberInput = document.getElementById("rememberMe");
  const errorEl = document.getElementById("loginError");

  const email = emailInput.value.trim().toLowerCase();
  const password = passwordInput.value;
  const rememberMe = Boolean(rememberInput && rememberInput.checked);

  errorEl.textContent = "";

  if (!email || !password) {
    errorEl.textContent = "Please enter both your email and password.";
    return;
  }

  if (!isValidEmail(email)) {
    errorEl.textContent = "Please enter a valid email address.";
    return;
  }

  const users = readStorage(STORAGE_KEYS.USERS, []);
  const userIndex = users.findIndex(
    (item) => item.email.toLowerCase() === email && item.password === password
  );

  if (userIndex === -1) {
    errorEl.textContent = "Email or password did not match any saved prototype account.";
    return;
  }

  // Increment loginCount so returning registered users see "Welcome back" on Dashboard.
  const updatedUser = {
    ...users[userIndex],
    loginCount: (users[userIndex].loginCount || 1) + 1
  };
  users[userIndex] = updatedUser;
  writeStorage(STORAGE_KEYS.USERS, users);

  saveUserSession(updatedUser.id, rememberMe);
  syncUserSummaryUI();
  showToast(`Welcome back, ${updatedUser.name.split(" ")[0]}.`, "success");
  navigateTo("dashboard");
}

/**
 * Handles Register form submission, creates a local account, and signs in.
 */
function handleRegisterSubmit(event) {
  event.preventDefault();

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

  const users = readStorage(STORAGE_KEYS.USERS, []);
  const existingUser = users.find((item) => item.email.toLowerCase() === email);
  if (existingUser) {
    errorEl.textContent = "An account with this email already exists. Try signing in.";
    return;
  }

  const newUser = {
    id: createRecordId("user"),
    name,
    email,
    bio: "",
    avatar: { type: "initials", value: "" },
    password,
    createdAt: getTodayDateKey(),
    // First session after registering: Dashboard displays "Welcome" without "back".
    loginCount: 1
  };

  writeStorage(STORAGE_KEYS.USERS, [...users, newUser]);
  saveUserSession(newUser.id, true);
  document.getElementById("registerForm").reset();

  syncUserSummaryUI();
  showToast(`Welcome, ${newUser.name.split(" ")[0]}! Your Mindora space is ready.`, "success");
  navigateTo("dashboard");
}

/**
 * Opens an interactive prototype dialog for "Forgot password?".
 * Allows resetting a local account password or restoring the demo password.
 */
function openForgotPasswordModal() {
  openModal({
    title: "Reset Prototype Password",
    bodyHtml: `
      <p style="margin-bottom: 14px;">
        Since Mindora is a frontend prototype stored in your browser, you can set a new local password for an existing account below.
      </p>
      <div class="form-group" style="margin-bottom: 12px;">
        <label for="resetEmailInput" class="form-label">Account Email</label>
        <input type="email" id="resetEmailInput" class="form-input" value="amara.lane@mindora.app" />
      </div>
      <div class="form-group">
        <label for="resetNewPasswordInput" class="form-label">New Password (min 6 characters)</label>
        <input type="password" id="resetNewPasswordInput" class="form-input" placeholder="Enter a new password" />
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
        label: "Update Password",
        className: "btn btn-primary",
        onClick: () => {
          const email = document.getElementById("resetEmailInput").value.trim().toLowerCase();
          const newPassword = document.getElementById("resetNewPasswordInput").value;
          const errorEl = document.getElementById("resetPasswordError");

          if (!isValidEmail(email)) {
            errorEl.textContent = "Please enter a valid email address.";
            return;
          }
          if (newPassword.length < 6) {
            errorEl.textContent = "Password must be at least 6 characters.";
            return;
          }

          const users = readStorage(STORAGE_KEYS.USERS, []);
          const index = users.findIndex((item) => item.email.toLowerCase() === email);
          if (index === -1) {
            errorEl.textContent = "No local account was found with that email.";
            return;
          }

          users[index] = { ...users[index], password: newPassword };
          writeStorage(STORAGE_KEYS.USERS, users);
          closeModal();
          showToast("Local password updated. You can sign in now.", "success");
        }
      }
    ]
  });
}

/**
 * Signs out the current user and returns to the Login screen.
 */
function handleLogout() {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
  sessionStorage.removeItem(STORAGE_KEYS.SESSION);

  const loginPasswordInput = document.getElementById("loginPassword");
  if (loginPasswordInput) loginPasswordInput.value = "";

  // Reset transient UI filters/draft state so switching accounts starts cleanly.
  if (typeof resetTransientViewState === "function") {
    resetTransientViewState();
  }

  showToast("You have signed out gently. See you soon.", "info");
  navigateTo("login");
}

/**
 * Updates the Login page heading between "Welcome" (new or unrecognized email)
 * and "Welcome Back" (email already registered in LocalStorage).
 */
function updateLoginGreeting() {
  const emailInput = document.getElementById("loginEmail");
  const headingEl = document.getElementById("loginHeading");
  const subtitleEl = document.getElementById("loginSubtitle");
  if (!headingEl || !subtitleEl) return;

  const typedEmail = (emailInput ? emailInput.value : "").trim().toLowerCase();
  const users = readStorage(STORAGE_KEYS.USERS, []);
  const isRegisteredEmail =
    Boolean(typedEmail) && users.some((user) => user.email.toLowerCase() === typedEmail);

  if (isRegisteredEmail) {
    headingEl.textContent = "Welcome Back";
    subtitleEl.textContent = "Take a moment for yourself. Your space is waiting.";
  } else {
    headingEl.textContent = "Welcome";
    subtitleEl.textContent = "Sign in to your space, or create a new account to begin.";
  }
}

/**
 * Attaches listeners to login, register, forgot-password, demo-fill, and password-visibility toggles.
 */
function setupAuthenticationListeners() {
  const loginForm = document.getElementById("loginForm");
  const loginEmailInput = document.getElementById("loginEmail");
  const registerForm = document.getElementById("registerForm");
  const forgotBtn = document.getElementById("forgotPasswordBtn");
  const fillDemoBtn = document.getElementById("fillDemoBtn");

  if (loginForm) {
    loginForm.addEventListener("submit", handleLoginSubmit);
  }
  if (loginEmailInput) {
    loginEmailInput.addEventListener("input", updateLoginGreeting);
  }
  if (registerForm) {
    registerForm.addEventListener("submit", handleRegisterSubmit);
  }
  if (forgotBtn) {
    forgotBtn.addEventListener("click", openForgotPasswordModal);
  }
  if (fillDemoBtn) {
    fillDemoBtn.addEventListener("click", () => {
      const emailEl = document.getElementById("loginEmail");
      const passwordEl = document.getElementById("loginPassword");
      const errorEl = document.getElementById("loginError");
      if (emailEl) emailEl.value = "amara.lane@mindora.app";
      if (passwordEl) passwordEl.value = "mindora123";
      if (errorEl) errorEl.textContent = "";
      updateLoginGreeting();
    });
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
