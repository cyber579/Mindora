/* ==========================================================================
   MINDORA — HALAMAN PROFIL (Halaman 9)
   Memuat profil dan statistik check-in/jurnal dari GET /api/profile,
   mendukung edit nama/email/bio, pilihan preset avatar, dan unggah foto profil.
   ========================================================================== */

let isProfileEditing = false;
let draftProfileAvatar = null;
let selectedProfilePhotoFile = null;
let cachedProfileCounts = { mood_checkins: 0, journals: 0 };

const PRESET_AVATARS = [
  { id: "initials", type: "initials", label: "Use Initials", value: "", bg: "" },
  { id: "rain", type: "preset", label: "Rain Cloud", value: "🌧️", bg: "#DCEBFF" },
  { id: "blossom", type: "preset", label: "Cherry Blossom", value: "🌸", bg: "#F9E3F0" },
  { id: "leaf", type: "preset", label: "Sage Leaf", value: "🌿", bg: "#E3F6EE" },
  { id: "moon", type: "preset", label: "Crescent Moon", value: "🌙", bg: "#EDE5FF" },
  { id: "butterfly", type: "preset", label: "Butterfly", value: "🦋", bg: "#DCEBFF" },
  { id: "tea", type: "preset", label: "Warm Tea", value: "🍵", bg: "#FFF1CE" }
];

/**
 * Memeriksa apakah opsi preset avatar cocok dengan draft avatar yang sedang aktif.
 */
function isPresetSelected(preset, activeAvatar) {
  const avatar = activeAvatar || { type: "initials", value: "" };
  if (preset.type === "initials") {
    return avatar.type === "initials";
  }
  return avatar.type === "preset" && avatar.value === preset.value;
}

/**
 * Mengambil data profil dan ringkasan aktivitas dari GET /api/profile lalu merender halaman.
 */
async function renderProfilePage(useCachedState = false) {
  const container = document.getElementById("page-profile");
  const currentUser = getCurrentUser();
  if (!container || !currentUser) return;

  if (!useCachedState) {
    container.innerHTML = `
      <div class="card">
        <p class="page-subtitle">Loading your profile...</p>
      </div>
    `;

    try {
      const data = await apiRequest("/api/profile");
      if (!getCurrentUser()) return;

      setCurrentUser(data.profile);
      cachedProfileCounts = data.counts || { mood_checkins: 0, journals: 0 };
    } catch (error) {
      if (error.status === 401) return;
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-emoji" aria-hidden="true">${getCalmBunnyStickerSvg("bunny-mascot--lg")}</div>
          <h2 class="empty-state-title">Could not load profile</h2>
          <p class="empty-state-text">${escapeHtml(error.message)}</p>
          <button type="button" class="btn btn-primary" id="retryProfileBtn">Try Again</button>
        </div>
      `;
      document.getElementById("retryProfileBtn")?.addEventListener("click", () => renderProfilePage(false));
      return;
    }
  }

  renderProfilePageView(container, getCurrentUser(), cachedProfileCounts);
}

/**
 * Merender kartu profil, pemilih avatar, form edit, dan jumlah riwayat check-in/jurnal.
 */
function renderProfilePageView(container, currentUser, counts) {
  const activeAvatar = isProfileEditing
    ? draftProfileAvatar || currentUser.avatar || { type: "initials", value: "", bg: "" }
    : currentUser.avatar || { type: "initials", value: "", bg: "" };

  const bioHtml = currentUser.bio
    ? `<div class="profile-detail-value profile-bio-text">${escapeHtml(currentUser.bio)}</div>`
    : `<div class="profile-detail-value profile-bio-empty">No bio yet. Click Edit Profile to write a short sentence about yourself.</div>`;

  const memberSinceText = currentUser.created_at
    ? formatTimestampLong(currentUser.created_at)
    : (currentUser.created_date ? formatLongDate(currentUser.created_date) : "Member");

  container.innerHTML = `
    <div class="page-header">
      <div>
        <p class="page-eyebrow">YOUR ACCOUNT</p>
        <h1 id="profilePageTitle" class="page-title">Profile</h1>
        <p class="page-subtitle">
          Manage your personal Mindora details, bio, and profile picture.
        </p>
      </div>
    </div>

    <div class="profile-banner">
      <div class="profile-identity">
        <div id="profileMainAvatar" class="avatar-circle avatar-circle--lg"></div>
        <div>
          <span class="handwritten-tag" aria-hidden="true">personal sanctuary ♡</span>
          <h2 class="profile-name" style="margin-top: 6px;">${escapeHtml(currentUser.name)}</h2>
          <p class="profile-email">${escapeHtml(currentUser.email)}</p>
        </div>
      </div>

      <div class="profile-banner-aside">
        <div class="profile-bunny-badge" aria-hidden="true">
          ${getCalmBunnyStickerSvg("bunny-mascot--sm")}
        </div>
      </div>
    </div>

    <div class="profile-layout">
      <article class="card profile-hero-card">
        ${
          isProfileEditing
            ? `<div class="dash-card-header">
                 <h3 class="dash-card-title">Edit Profile Details</h3>
                 <span class="dash-badge">Editing</span>
               </div>`
            : `<div class="profile-details-grid">
                 <div class="profile-detail-box">
                   <div class="profile-detail-label">Full Name</div>
                   <div class="profile-detail-value">${escapeHtml(currentUser.name)}</div>
                 </div>

                 <div class="profile-detail-box">
                   <div class="profile-detail-label">Email Address</div>
                   <div class="profile-detail-value">${escapeHtml(currentUser.email)}</div>
                 </div>

                 <div class="profile-detail-box profile-detail-box--wide">
                   <div class="profile-detail-label">Profile Bio</div>
                   ${bioHtml}
                 </div>

                 <div class="profile-detail-box profile-detail-box--wide">
                   <div class="profile-detail-label">Member Since</div>
                   <div class="profile-detail-value">${escapeHtml(memberSinceText)}</div>
                 </div>
               </div>`
        }

        ${isProfileEditing
      ? `
              <form id="profileEditForm" class="profile-edit-form" novalidate>
                <div class="profile-avatar-editor">
                  <span class="form-label">Profile Photo or Avatar</span>
                  <div class="profile-avatar-preview-row">
                    <div id="profileDraftAvatar" class="avatar-circle avatar-circle--sm"></div>
                    <div class="profile-avatar-upload-actions">
                      <input
                        type="file"
                        id="profilePhotoInput"
                        class="is-hidden"
                        accept="image/png,image/jpeg,image/webp"
                      />
                      <button type="button" id="uploadPhotoBtn" class="btn btn-soft">
                        Upload Photo
                      </button>
                      ${activeAvatar.type === "photo"
        ? `<button type="button" id="removePhotoBtn" class="btn btn-secondary">Use Initials</button>`
        : ""
      }
                    </div>
                  </div>

                  <div class="avatar-preset-grid" role="group" aria-label="Choose a pastel avatar">
                    ${PRESET_AVATARS.map((preset) => {
        const selected = isPresetSelected(preset, activeAvatar);
        const bgStyle = preset.bg ? `style="background: ${preset.bg};"` : "";
        const display =
          preset.type === "initials"
            ? escapeHtml(getUserInitials(currentUser.name))
            : preset.value;
        return `
                        <button
                          type="button"
                          class="avatar-preset-btn ${selected ? "is-selected" : ""}"
                          data-avatar-preset="${preset.id}"
                          title="${escapeHtml(preset.label)}"
                          aria-label="${escapeHtml(preset.label)}"
                          ${bgStyle}
                        >
                          ${display}
                        </button>
                      `;
      }).join("")}
                  </div>
                </div>

                <div class="form-group">
                  <label for="profileNameInput" class="form-label">Display Name</label>
                  <input
                    type="text"
                    id="profileNameInput"
                    class="form-input"
                    value="${escapeHtml(currentUser.name)}"
                    maxlength="100"
                    required
                  />
                </div>

                <div class="form-group">
                  <label for="profileEmailInput" class="form-label">Email Address</label>
                  <input
                    type="email"
                    id="profileEmailInput"
                    class="form-input"
                    value="${escapeHtml(currentUser.email)}"
                    maxlength="255"
                    required
                  />
                </div>

                <div class="form-group">
                  <label for="profileBioInput" class="form-label">Profile Bio</label>
                  <textarea
                    id="profileBioInput"
                    class="form-textarea"
                    rows="2"
                    maxlength="180"
                    placeholder="Write a short sentence about yourself (e.g. Quiet girl who loves the rain.)"
                  >${escapeHtml(currentUser.bio || "")}</textarea>
                </div>

                <p id="profileEditError" class="form-error" role="alert" aria-live="polite"></p>

                <div class="profile-actions">
                  <button type="submit" id="saveProfileBtn" class="btn btn-primary">Save Changes</button>
                  <button type="button" id="cancelProfileEditBtn" class="btn btn-secondary">
                    Cancel
                  </button>
                </div>
              </form>
            `
      : `
              <div class="profile-actions">
                <button type="button" id="startProfileEditBtn" class="btn btn-primary">
                  Edit Profile
                </button>
                <button type="button" class="btn btn-danger" data-action="logout">
                  Sign Out
                </button>
              </div>
            `
    }
      </article>

      <article class="card profile-sanctuary-card">
        <div class="profile-footprint-header">
          <h2 class="dash-card-title">Your Wellness Footprint</h2>
          ${getCalmBunnyStickerSvg("bunny-mascot--sm")}
        </div>
        <p class="page-subtitle" style="margin-top: 0;">
          A quiet count of the moments you have taken to check in and reflect.
        </p>

        <div class="profile-stats-pills">
          <div class="profile-stat-pill">
            <div class="profile-stat-number">${counts.mood_checkins || 0}</div>
            <div class="profile-stat-label">Mood Check-ins</div>
          </div>
          <div class="profile-stat-pill">
            <div class="profile-stat-number">${counts.journals || 0}</div>
            <div class="profile-stat-label">Journal Entries</div>
          </div>
        </div>

        <div class="profile-sanctuary-note">
          Your personal details, bio, and profile photo stay safely tied to your private Mindora account.
        </div>
      </article>
    </div>
  `;

  renderAvatarElement(document.getElementById("profileMainAvatar"), {
    ...currentUser,
    avatar: activeAvatar
  });

  if (isProfileEditing) {
    renderAvatarElement(document.getElementById("profileDraftAvatar"), {
      ...currentUser,
      avatar: activeAvatar
    });
  }

  document.getElementById("startProfileEditBtn")?.addEventListener("click", () => {
    isProfileEditing = true;
    selectedProfilePhotoFile = null;
    draftProfileAvatar = currentUser.avatar || { type: "initials", value: "", bg: "" };
    renderProfilePage(true);
  });

  document.getElementById("cancelProfileEditBtn")?.addEventListener("click", () => {
    isProfileEditing = false;
    selectedProfilePhotoFile = null;
    draftProfileAvatar = null;
    renderProfilePage(true);
  });

  document.getElementById("uploadPhotoBtn")?.addEventListener("click", () => {
    document.getElementById("profilePhotoInput")?.click();
  });

  document.getElementById("removePhotoBtn")?.addEventListener("click", () => {
    selectedProfilePhotoFile = null;
    draftProfileAvatar = { type: "initials", value: "", bg: "" };
    renderProfilePage(true);
  });

  document.getElementById("profilePhotoInput")?.addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Please select a valid image file (JPG, PNG, or WebP).", "error");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showToast("Please choose an image smaller than 2 MB.", "error");
      return;
    }

    selectedProfilePhotoFile = file;
    draftProfileAvatar = { type: "photo", value: URL.createObjectURL(file), bg: "" };
    renderProfilePage(true);
    showToast("Photo ready. Click Save Changes to upload it.", "info");
  });

  container.querySelectorAll("[data-avatar-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const presetId = btn.getAttribute("data-avatar-preset");
      const chosen = PRESET_AVATARS.find((item) => item.id === presetId);
      if (!chosen) return;

      selectedProfilePhotoFile = null;
      draftProfileAvatar =
        chosen.type === "initials"
          ? { type: "initials", value: "", bg: "" }
          : { type: "preset", value: chosen.value, bg: chosen.bg };
      renderProfilePage(true);
    });
  });

  document.getElementById("profileEditForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const nameValue = document.getElementById("profileNameInput").value.trim();
    const emailValue = document.getElementById("profileEmailInput").value.trim().toLowerCase();
    const bioValue = document.getElementById("profileBioInput").value.trim();
    const errorEl = document.getElementById("profileEditError");
    const saveBtn = document.getElementById("saveProfileBtn");

    errorEl.textContent = "";

    if (!nameValue) {
      errorEl.textContent = "Please enter your name.";
      return;
    }
    if (!isValidEmail(emailValue)) {
      errorEl.textContent = "Please enter a valid email address.";
      return;
    }

    const activeDraft = draftProfileAvatar || currentUser.avatar || { type: "initials", value: "", bg: "" };
    const formData = new FormData();
    formData.append("_method", "PUT");
    formData.append("name", nameValue);
    formData.append("email", emailValue);
    formData.append("bio", bioValue);
    formData.append("avatar_type", activeDraft.type || "initials");
    formData.append("avatar_value", activeDraft.type === "preset" ? activeDraft.value || "" : "");
    formData.append("avatar_bg", activeDraft.type === "preset" ? activeDraft.bg || "" : "");

    if (activeDraft.type === "photo" && selectedProfilePhotoFile) {
      formData.append("photo", selectedProfilePhotoFile);
    }

    await withSubmitLock(saveBtn, "Saving...", async () => {
      try {
        const data = await apiRequest("/api/profile", {
          method: "POST",
          body: formData
        });

        setCurrentUser(data.profile);
        isProfileEditing = false;
        selectedProfilePhotoFile = null;
        draftProfileAvatar = null;
        showToast("Profile details updated.", "success");
        renderProfilePage(false);
      } catch (error) {
        if (error.status !== 401) {
          errorEl.textContent = error.message || "Could not update profile.";
        }
      }
    });
  });
}
