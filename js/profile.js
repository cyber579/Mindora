/* ==========================================================================
   MINDORA — PROFILE PAGE (Page 9)
   Displays profile photo/avatar, user name, email, bio, and join date
   (never password), plus photo/avatar customization, profile editing, & logout.
   ========================================================================== */

let isProfileEditing = false;
let draftProfileAvatar = null;

const PRESET_AVATARS = [
  { id: "initials", type: "initials", label: "Use Initials", value: "", bg: "" },
  { id: "rain", type: "preset", label: "Rain Cloud", value: "🌧️", bg: "#DCEAF7" },
  { id: "blossom", type: "preset", label: "Cherry Blossom", value: "🌸", bg: "#F5DFE3" },
  { id: "leaf", type: "preset", label: "Sage Leaf", value: "🌿", bg: "#DDE9DC" },
  { id: "moon", type: "preset", label: "Crescent Moon", value: "🌙", bg: "#E8DFF5" },
  { id: "butterfly", type: "preset", label: "Butterfly", value: "🦋", bg: "#DDF1EA" },
  { id: "tea", type: "preset", label: "Warm Tea", value: "🍵", bg: "#FAF4E8" }
];

/**
 * Compresses/resizes an uploaded image file to a lightweight square-friendly
 * data URL (max 240px) so LocalStorage remains well within browser limits.
 */
function resizeImageFileToDataUrl(file, maxDimension = 240) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read selected image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Selected file is not a valid image."));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Checks whether a preset option matches the active draft avatar.
 */
function isPresetSelected(preset, activeAvatar) {
  const avatar = activeAvatar || { type: "initials", value: "" };
  if (preset.type === "initials") {
    return avatar.type === "initials";
  }
  return avatar.type === "preset" && avatar.value === preset.value;
}

/**
 * Renders the Profile page (#page-profile).
 */
function renderProfilePage() {
  const container = document.getElementById("page-profile");
  const currentUser = getCurrentUser();
  if (!container || !currentUser) return;

  const userCheckins = getUserMoodCheckins(currentUser.id);
  const userJournals = getUserJournalEntries(currentUser.id);
  const activeAvatar = isProfileEditing
    ? draftProfileAvatar || currentUser.avatar || { type: "initials", value: "" }
    : currentUser.avatar || { type: "initials", value: "" };

  const bioHtml = currentUser.bio
    ? `<div class="profile-detail-value profile-bio-text">${escapeHtml(currentUser.bio)}</div>`
    : `<div class="profile-detail-value profile-bio-empty">No bio yet. Click Edit Profile to write a short sentence about yourself.</div>`;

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

    <div class="profile-layout">
      <article class="card profile-hero-card">
        <div class="profile-identity">
          <div id="profileMainAvatar" class="avatar-circle avatar-circle--lg"></div>
          <div>
            <h2 class="profile-name">${escapeHtml(currentUser.name)}</h2>
            <p class="profile-email">${escapeHtml(currentUser.email)}</p>
          </div>
        </div>

        <div class="profile-details-grid">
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
            <div class="profile-detail-value">${escapeHtml(formatLongDate(currentUser.createdAt))}</div>
          </div>
        </div>

        ${
          isProfileEditing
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
                        accept="image/*"
                      />
                      <button type="button" id="uploadPhotoBtn" class="btn btn-soft">
                        Upload Photo
                      </button>
                      ${
                        activeAvatar.type === "photo"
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
                  <button type="submit" class="btn btn-primary">Save Changes</button>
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
        <h2 class="dash-card-title">Your Wellness Footprint</h2>
        <p class="page-subtitle" style="margin-top: 6px;">
          A quiet count of the moments you have taken to check in and reflect.
        </p>

        <div class="profile-stats-pills">
          <div class="profile-stat-pill">
            <div class="profile-stat-number">${userCheckins.length}</div>
            <div class="profile-stat-label">Mood Check-ins</div>
          </div>
          <div class="profile-stat-pill">
            <div class="profile-stat-number">${userJournals.length}</div>
            <div class="profile-stat-label">Journal Entries</div>
          </div>
        </div>
      </article>
    </div>
  `;

  // Render main avatar and draft preview avatar using the shared helper.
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
    draftProfileAvatar = currentUser.avatar || { type: "initials", value: "" };
    renderProfilePage();
  });

  document.getElementById("cancelProfileEditBtn")?.addEventListener("click", () => {
    isProfileEditing = false;
    draftProfileAvatar = null;
    renderProfilePage();
  });

  document.getElementById("uploadPhotoBtn")?.addEventListener("click", () => {
    document.getElementById("profilePhotoInput")?.click();
  });

  document.getElementById("removePhotoBtn")?.addEventListener("click", () => {
    draftProfileAvatar = { type: "initials", value: "" };
    renderProfilePage();
  });

  document.getElementById("profilePhotoInput")?.addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const dataUrl = await resizeImageFileToDataUrl(file);
      draftProfileAvatar = { type: "photo", value: dataUrl };
      renderProfilePage();
      showToast("Photo ready. Click Save Changes to keep it.", "info");
    } catch (error) {
      showToast(error.message || "Could not load selected photo.", "error");
    }
  });

  container.querySelectorAll("[data-avatar-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const presetId = btn.getAttribute("data-avatar-preset");
      const chosen = PRESET_AVATARS.find((item) => item.id === presetId);
      if (!chosen) return;

      draftProfileAvatar =
        chosen.type === "initials"
          ? { type: "initials", value: "" }
          : { type: "preset", value: chosen.value, bg: chosen.bg };
      renderProfilePage();
    });
  });

  document.getElementById("profileEditForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const nameValue = document.getElementById("profileNameInput").value;
    const emailValue = document.getElementById("profileEmailInput").value;
    const bioValue = document.getElementById("profileBioInput").value;
    const errorEl = document.getElementById("profileEditError");

    const result = updateCurrentUserProfile({
      name: nameValue,
      email: emailValue,
      bio: bioValue,
      avatar: draftProfileAvatar || currentUser.avatar
    });

    if (!result.ok) {
      errorEl.textContent = result.error;
      return;
    }

    isProfileEditing = false;
    draftProfileAvatar = null;
    showToast("Profile details updated.", "success");
    renderProfilePage();
  });
}
