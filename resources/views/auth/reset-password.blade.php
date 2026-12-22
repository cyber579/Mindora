<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="csrf-token" content="{{ csrf_token() }}" />
  <title>Reset Password — Mindora</title>
  <link rel="icon" type="image/jpeg" href="{{ asset('assets/images/mindora-logo.jpg') }}?v={{ @filemtime(public_path('assets/images/mindora-logo.jpg')) ?: '1' }}" />

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Gaegu:wght@400;700&family=Nunito:wght@400;500;600;700;800&display=swap"
    rel="stylesheet" />

  <link rel="stylesheet" href="{{ asset('css/style.css') }}?v={{ @filemtime(public_path('css/style.css')) ?: '1' }}" />
</head>

<body data-page="login">
  <div class="dreamy-backdrop" aria-hidden="true">
    <span class="dreamy-blob dreamy-blob--lavender"></span>
    <span class="dreamy-blob dreamy-blob--blue"></span>
    <span class="dreamy-blob dreamy-blob--pink"></span>
    <svg class="dreamy-sparkle dreamy-sparkle--1" viewBox="0 0 32 32" fill="none">
      <path d="M16 2 L19.2 12.8 L30 16 L19.2 19.2 L16 30 L12.8 19.2 L2 16 L12.8 12.8 Z" fill="currentColor" />
    </svg>
    <svg class="dreamy-sparkle dreamy-sparkle--2" viewBox="0 0 32 32" fill="none">
      <path d="M16 2 L19.2 12.8 L30 16 L19.2 19.2 L16 30 L12.8 19.2 L2 16 L12.8 12.8 Z" fill="currentColor" />
    </svg>
    <svg class="dreamy-cloud dreamy-cloud--1" viewBox="0 0 120 64" fill="none">
      <path d="M26 52h68c11 0 18-7 18-16s-7-15-16-15c-2-11-12-18-24-18-10 0-19 5-23 14-3-2-7-3-11-3-10 0-18 8-18 18 0 1 0 2 .2 3C11 36 8 40 8 44c0 5 6 8 18 8Z" fill="currentColor" />
    </svg>
  </div>

  <main class="auth-shell">
    <section class="auth-page is-active" aria-labelledby="resetHeading">
      <div class="auth-card scrapbook-card">
        <div class="auth-sticker-row" aria-hidden="true">
          <span class="scrapbook-tape scrapbook-tape--lavender"></span>
          <span class="handwritten-tag">fresh key ✦ mindora</span>
        </div>

        <div class="brand-header brand-header--auth">
          <img src="{{ asset('assets/images/mindora-logo.jpg') }}" alt="Mindora logo" class="brand-logo brand-logo--auth" />
          <div>
            <div class="brand-name">Mindora</div>
            <div class="brand-tagline">MENTAL WELLNESS JOURNAL</div>
          </div>
          <span class="auth-bunny-charm" aria-hidden="true">
            <svg viewBox="0 0 80 80" fill="none">
              <ellipse cx="30" cy="22" rx="7" ry="16" transform="rotate(-10 30 22)" fill="#FFFFFF" stroke="#29204F" stroke-width="2.5" />
              <ellipse cx="30" cy="22" rx="3.4" ry="10" transform="rotate(-10 30 22)" fill="#F9E3F0" />
              <ellipse cx="50" cy="22" rx="7" ry="16" transform="rotate(10 50 22)" fill="#FFFFFF" stroke="#29204F" stroke-width="2.5" />
              <ellipse cx="50" cy="22" rx="3.4" ry="10" transform="rotate(10 50 22)" fill="#F9E3F0" />
              <ellipse cx="40" cy="48" rx="22" ry="19" fill="#FFFFFF" stroke="#29204F" stroke-width="2.5" />
              <circle cx="32" cy="46" r="2.6" fill="#29204F" />
              <circle cx="48" cy="46" r="2.6" fill="#29204F" />
              <ellipse cx="27" cy="51" rx="3.5" ry="2.2" fill="#F9B8D8" />
              <ellipse cx="53" cy="51" rx="3.5" ry="2.2" fill="#F9B8D8" />
              <path d="M36.5 51.5 Q40 55 43.5 51.5" stroke="#29204F" stroke-width="2.3" stroke-linecap="round" />
              <path d="M62 20 l1.5 4.2 4.2 1.5-4.2 1.5-1.5 4.2-1.5-4.2-4.2-1.5 4.2-1.5z" fill="#B99AEF" />
            </svg>
          </span>
        </div>

        <p class="auth-eyebrow">ACCOUNT RECOVERY</p>
        <h1 id="resetHeading" class="auth-title">Create New Password</h1>
        <p class="auth-subtitle">Choose a new password with at least 6 characters for your Mindora account.</p>

        <form method="POST" action="{{ route('password.update') }}" class="auth-form">
          @csrf
          <input type="hidden" name="token" value="{{ $token }}" />

          <div class="form-group">
            <label for="resetEmail" class="form-label">Email</label>
            <div class="input-with-icon">
              <span class="input-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                  stroke-linejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
              </span>
              <input
                type="email"
                id="resetEmail"
                name="email"
                class="form-input"
                value="{{ old('email', $email) }}"
                placeholder="you@example.com"
                autocomplete="email"
                @if ($errors->has('email')) aria-invalid="true" aria-describedby="resetFormError" @endif
                required
              />
            </div>
          </div>

          <div class="form-group">
            <label for="resetNewPassword" class="form-label">New Password</label>
            <div class="input-with-icon">
              <span class="input-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                  stroke-linejoin="round">
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </span>
              <input
                type="password"
                id="resetNewPassword"
                name="password"
                class="form-input form-input--with-toggle"
                placeholder="At least 6 characters"
                autocomplete="new-password"
                minlength="6"
                @if ($errors->has('password')) aria-invalid="true" aria-describedby="resetFormError" @endif
                required
              />
              <button type="button" class="password-toggle-btn" data-toggle-password="resetNewPassword"
                aria-label="Show password" aria-pressed="false">
                <svg class="icon-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
                  stroke-linecap="round" stroke-linejoin="round">
                  <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <svg class="icon-eye-off is-hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M10.7 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a16.8 16.8 0 0 1-4 4.8" />
                  <path d="M6.6 6.6A16.8 16.8 0 0 0 2 12s3.6 7 10 7a10.4 10.4 0 0 0 5.4-1.5" />
                  <path d="m2 2 20 20" />
                </svg>
              </button>
            </div>
          </div>

          <div class="form-group">
            <label for="resetConfirmPassword" class="form-label">Confirm New Password</label>
            <div class="input-with-icon">
              <span class="input-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                  stroke-linejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              </span>
              <input
                type="password"
                id="resetConfirmPassword"
                name="password_confirmation"
                class="form-input form-input--with-toggle"
                placeholder="Re-enter your new password"
                autocomplete="new-password"
                minlength="6"
                required
              />
              <button type="button" class="password-toggle-btn" data-toggle-password="resetConfirmPassword"
                aria-label="Show password" aria-pressed="false">
                <svg class="icon-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
                  stroke-linecap="round" stroke-linejoin="round">
                  <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <svg class="icon-eye-off is-hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M10.7 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a16.8 16.8 0 0 1-4 4.8" />
                  <path d="M6.6 6.6A16.8 16.8 0 0 0 2 12s3.6 7 10 7a10.4 10.4 0 0 0 5.4-1.5" />
                  <path d="m2 2 20 20" />
                </svg>
              </button>
            </div>
          </div>

          <p id="resetFormError" class="form-error" role="alert" aria-live="polite">
            @if ($errors->any())
              {{ $errors->first() }}
            @endif
          </p>

          <button type="submit" class="btn btn-primary btn-full">Reset Password</button>
        </form>

        <p class="auth-switch-text">
          Remembered your password?
          <a href="{{ url('/') }}" class="text-link-btn text-link-btn--strong">Back to Sign In</a>
        </p>
      </div>

      <p class="auth-prototype-note">
        Your password is encrypted safely before it is stored.
      </p>
    </section>
  </main>

  <script>
    document.querySelectorAll("[data-toggle-password]").forEach((button) => {
      button.addEventListener("click", () => {
        const input = document.getElementById(button.getAttribute("data-toggle-password"));
        if (!input) return;

        const isHidden = input.type === "password";
        input.type = isHidden ? "text" : "password";
        button.setAttribute("aria-pressed", String(isHidden));
        button.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");

        const eyeIcon = button.querySelector(".icon-eye");
        const eyeOffIcon = button.querySelector(".icon-eye-off");
        if (eyeIcon && eyeOffIcon) {
          eyeIcon.classList.toggle("is-hidden", isHidden);
          eyeOffIcon.classList.toggle("is-hidden", !isHidden);
        }
      });
    });
  </script>
</body>

</html>
