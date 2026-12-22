<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="csrf-token" content="{{ csrf_token() }}" />
  <title>Mindora — Mental Wellness Journal</title>
  <link rel="icon" type="image/jpeg" href="{{ asset('assets/images/mindora-logo.jpg') }}?v={{ @filemtime(public_path('assets/images/mindora-logo.jpg')) ?: '1' }}" />

  <!-- Typography: Fredoka & Nunito for dreamy rounded UI, Gaegu for small scrapbook captions -->
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Gaegu:wght@400;700&family=Nunito:wght@400;500;600;700;800&display=swap"
    rel="stylesheet" />

  <!-- Feature-separated CSS stylesheets -->
  <link rel="stylesheet" href="{{ asset('css/style.css') }}?v={{ @filemtime(public_path('css/style.css')) ?: '1' }}" />
  <link rel="stylesheet" href="{{ asset('css/dashboard.css') }}?v={{ @filemtime(public_path('css/dashboard.css')) ?: '1' }}" />
  <link rel="stylesheet" href="{{ asset('css/mood.css') }}?v={{ @filemtime(public_path('css/mood.css')) ?: '1' }}" />
  <link rel="stylesheet" href="{{ asset('css/journal.css') }}?v={{ @filemtime(public_path('css/journal.css')) ?: '1' }}" />
  <link rel="stylesheet" href="{{ asset('css/history.css') }}?v={{ @filemtime(public_path('css/history.css')) ?: '1' }}" />
  <link rel="stylesheet" href="{{ asset('css/statistics.css') }}?v={{ @filemtime(public_path('css/statistics.css')) ?: '1' }}" />

  <!-- Chart.js for Mood Statistics visualizations -->
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js" defer></script>

  <!-- Data & Application JavaScript Modules (loaded in dependency order) -->
  <script src="{{ asset('data/mockData.js') }}?v={{ @filemtime(public_path('data/mockData.js')) ?: '1' }}" defer></script>
  <script src="{{ asset('js/utils.js') }}?v={{ @filemtime(public_path('js/utils.js')) ?: '1' }}" defer></script>
  <script src="{{ asset('js/authentication.js') }}?v={{ @filemtime(public_path('js/authentication.js')) ?: '1' }}" defer></script>
  <script src="{{ asset('js/navigation.js') }}?v={{ @filemtime(public_path('js/navigation.js')) ?: '1' }}" defer></script>
  <script src="{{ asset('js/dashboard.js') }}?v={{ @filemtime(public_path('js/dashboard.js')) ?: '1' }}" defer></script>
  <script src="{{ asset('js/mood.js') }}?v={{ @filemtime(public_path('js/mood.js')) ?: '1' }}" defer></script>
  <script src="{{ asset('js/journal.js') }}?v={{ @filemtime(public_path('js/journal.js')) ?: '1' }}" defer></script>
  <script src="{{ asset('js/history.js') }}?v={{ @filemtime(public_path('js/history.js')) ?: '1' }}" defer></script>
  <script src="{{ asset('js/statistics.js') }}?v={{ @filemtime(public_path('js/statistics.js')) ?: '1' }}" defer></script>
  <script src="{{ asset('js/profile.js') }}?v={{ @filemtime(public_path('js/profile.js')) ?: '1' }}" defer></script>
  <script src="{{ asset('js/app.js') }}?v={{ @filemtime(public_path('js/app.js')) ?: '1' }}" defer></script>
</head>

<body data-page="login" data-auth-notice="{{ session('auth_notice', '') }}" data-auth-error="{{ session('auth_error', '') }}">
  <!-- Subtle dreamy Y2K background clouds & sparkles (purely decorative) -->
  <div class="dreamy-backdrop" aria-hidden="true">
    <span class="dreamy-blob dreamy-blob--lavender"></span>
    <span class="dreamy-blob dreamy-blob--blue"></span>
    <span class="dreamy-blob dreamy-blob--pink"></span>
    <svg class="dreamy-sparkle dreamy-sparkle--1" viewBox="0 0 32 32" fill="none">
      <path d="M16 2 L19.2 12.8 L30 16 L19.2 19.2 L16 30 L12.8 19.2 L2 16 L12.8 12.8 Z" fill="currentColor"/>
    </svg>
    <svg class="dreamy-sparkle dreamy-sparkle--2" viewBox="0 0 32 32" fill="none">
      <path d="M16 2 L19.2 12.8 L30 16 L19.2 19.2 L16 30 L12.8 19.2 L2 16 L12.8 12.8 Z" fill="currentColor"/>
    </svg>
    <svg class="dreamy-cloud dreamy-cloud--1" viewBox="0 0 120 64" fill="none">
      <path d="M26 52h68c11 0 18-7 18-16s-7-15-16-15c-2-11-12-18-24-18-10 0-19 5-23 14-3-2-7-3-11-3-10 0-18 8-18 18 0 1 0 2 .2 3C11 36 8 40 8 44c0 5 6 8 18 8Z" fill="currentColor"/>
    </svg>
  </div>

  <!-- =========================================================
       AUTHENTICATION SCREENS (Login & Register)
       Visible only when the user is signed out.
       ========================================================= -->
  <div id="authContainer" class="auth-shell">
    <!-- Page 1: Login -->
    <section id="page-login" class="auth-page is-active" aria-labelledby="loginHeading">
      <div class="auth-card scrapbook-card">
        <div class="auth-sticker-row" aria-hidden="true">
          <span class="scrapbook-tape scrapbook-tape--lavender"></span>
          <span class="handwritten-tag">mindora diary ✦ bun edition</span>
        </div>
        <div class="brand-header brand-header--auth">
          <img src="{{ asset('assets/images/mindora-logo.jpg') }}" alt="Mindora logo" class="brand-logo brand-logo--auth" />
          <div>
            <div class="brand-name">Mindora</div>
            <div class="brand-tagline">MENTAL WELLNESS JOURNAL</div>
          </div>
          <span class="auth-bunny-charm" aria-hidden="true">
            <svg viewBox="0 0 80 80" fill="none">
              <ellipse cx="30" cy="22" rx="7" ry="16" transform="rotate(-10 30 22)" fill="#FFFFFF" stroke="#29204F" stroke-width="2.5"/>
              <ellipse cx="30" cy="22" rx="3.4" ry="10" transform="rotate(-10 30 22)" fill="#F9E3F0"/>
              <ellipse cx="50" cy="22" rx="7" ry="16" transform="rotate(10 50 22)" fill="#FFFFFF" stroke="#29204F" stroke-width="2.5"/>
              <ellipse cx="50" cy="22" rx="3.4" ry="10" transform="rotate(10 50 22)" fill="#F9E3F0"/>
              <ellipse cx="40" cy="48" rx="22" ry="19" fill="#FFFFFF" stroke="#29204F" stroke-width="2.5"/>
              <circle cx="32" cy="46" r="2.6" fill="#29204F"/>
              <circle cx="48" cy="46" r="2.6" fill="#29204F"/>
              <ellipse cx="27" cy="51" rx="3.5" ry="2.2" fill="#F9B8D8"/>
              <ellipse cx="53" cy="51" rx="3.5" ry="2.2" fill="#F9B8D8"/>
              <path d="M36.5 51.5 Q40 55 43.5 51.5" stroke="#29204F" stroke-width="2.3" stroke-linecap="round"/>
              <path d="M62 20 l1.5 4.2 4.2 1.5-4.2 1.5-1.5 4.2-1.5-4.2-4.2-1.5 4.2-1.5z" fill="#B99AEF"/>
            </svg>
          </span>
        </div>

        <h1 id="loginHeading" class="auth-title">Welcome</h1>
        <p id="loginSubtitle" class="auth-subtitle">Sign in to your space, or create a new account to begin.</p>

        <form id="loginForm" class="auth-form" novalidate>
          <div class="form-group">
            <label for="loginEmail" class="form-label">Email</label>
            <div class="input-with-icon">
              <span class="input-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                  stroke-linejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
              </span>
              <input type="email" id="loginEmail" name="email" class="form-input" placeholder="amara.lane@mindora.app"
                autocomplete="email" required />
            </div>
          </div>

          <div class="form-group">
            <label for="loginPassword" class="form-label">Password</label>
            <div class="input-with-icon">
              <span class="input-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                  stroke-linejoin="round">
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </span>
              <input type="password" id="loginPassword" name="password" class="form-input form-input--with-toggle"
                placeholder="Enter your password" autocomplete="current-password" required />
              <button type="button" class="password-toggle-btn" data-toggle-password="loginPassword"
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

          <div class="auth-options-row">
            <label class="checkbox-label">
              <input type="checkbox" id="rememberMe" checked />
              <span>Remember me</span>
            </label>
            <button type="button" id="forgotPasswordBtn" class="text-link-btn">Forgot password?</button>
          </div>

          <p id="loginError" class="form-error" role="alert" aria-live="polite">{{ session('auth_error', '') }}</p>

          <button type="submit" class="btn btn-primary btn-full">Sign In</button>
        </form>

        <div class="auth-divider" role="separator" aria-label="or">
          <span>or</span>
        </div>

        <a href="{{ route('auth.google.redirect') }}" class="btn btn-google btn-full">
          <svg class="google-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88Z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24Z" />
            <path fill="#FBBC05" d="M5.28 14.28A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4.01-3.1Z" />
            <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77Z" />
          </svg>
          <span>Continue with Google</span>
        </a>

        <p class="auth-switch-text">
          New to Mindora?
          <button type="button" class="text-link-btn text-link-btn--strong" data-navigate="register">
            Create an account
          </button>
        </p>
      </div>
      <p class="auth-prototype-note">
        Your reflections are stored privately in your Mindora account.
      </p>
    </section>

    <!-- Page 2: Register -->
    <section id="page-register" class="auth-page" aria-labelledby="registerHeading">
      <div class="auth-card scrapbook-card">
        <div class="auth-sticker-row" aria-hidden="true">
          <span class="scrapbook-tape scrapbook-tape--pink"></span>
          <span class="handwritten-tag">new chapter ♡ welcome</span>
        </div>
        <div class="brand-header brand-header--auth">
          <img src="{{ asset('assets/images/mindora-logo.jpg') }}" alt="Mindora logo" class="brand-logo brand-logo--auth" />
          <div>
            <div class="brand-name">Mindora</div>
            <div class="brand-tagline">MENTAL WELLNESS JOURNAL</div>
          </div>
          <span class="auth-bunny-charm" aria-hidden="true">
            <svg viewBox="0 0 80 80" fill="none">
              <ellipse cx="30" cy="22" rx="7" ry="16" transform="rotate(-10 30 22)" fill="#FFFFFF" stroke="#29204F" stroke-width="2.5"/>
              <ellipse cx="30" cy="22" rx="3.4" ry="10" transform="rotate(-10 30 22)" fill="#F9E3F0"/>
              <ellipse cx="50" cy="22" rx="7" ry="16" transform="rotate(10 50 22)" fill="#FFFFFF" stroke="#29204F" stroke-width="2.5"/>
              <ellipse cx="50" cy="22" rx="3.4" ry="10" transform="rotate(10 50 22)" fill="#F9E3F0"/>
              <ellipse cx="40" cy="48" rx="22" ry="19" fill="#FFFFFF" stroke="#29204F" stroke-width="2.5"/>
              <path d="M29 46.5 Q32 43 35 46.5" stroke="#29204F" stroke-width="2.4" stroke-linecap="round"/>
              <path d="M45 46.5 Q48 43 51 46.5" stroke="#29204F" stroke-width="2.4" stroke-linecap="round"/>
              <ellipse cx="27" cy="51" rx="3.5" ry="2.2" fill="#F9B8D8"/>
              <ellipse cx="53" cy="51" rx="3.5" ry="2.2" fill="#F9B8D8"/>
              <path d="M36.5 51.5 Q40 55 43.5 51.5" stroke="#29204F" stroke-width="2.3" stroke-linecap="round"/>
              <path d="M62 24c0-2 2.5-3.2 4-1.2 1.5-2 4-.8 4 1.2 0 2.4-4 5.2-4 5.2s-4-2.8-4-5.2Z" fill="#F9A8D4"/>
            </svg>
          </span>
        </div>

        <p class="auth-eyebrow">BEGIN YOUR JOURNEY</p>
        <h1 id="registerHeading" class="auth-title">Create Your Space</h1>
        <p class="auth-subtitle">A gentle digital sanctuary for your daily reflections.</p>

        <form id="registerForm" class="auth-form" novalidate>
          <div class="form-group">
            <label for="registerName" class="form-label">Full Name</label>
            <div class="input-with-icon">
              <span class="input-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                  stroke-linejoin="round">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 20c1.8-3.6 5-5 8-5s6.2 1.4 8 5" />
                </svg>
              </span>
              <input type="text" id="registerName" name="name" class="form-input" placeholder="Your name"
                autocomplete="name" required />
            </div>
          </div>

          <div class="form-group">
            <label for="registerEmail" class="form-label">Email</label>
            <div class="input-with-icon">
              <span class="input-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                  stroke-linejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
              </span>
              <input type="email" id="registerEmail" name="email" class="form-input" placeholder="you@example.com"
                autocomplete="email" required />
            </div>
          </div>

          <div class="form-group">
            <label for="registerPassword" class="form-label">Password</label>
            <div class="input-with-icon">
              <span class="input-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                  stroke-linejoin="round">
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </span>
              <input type="password" id="registerPassword" name="password" class="form-input form-input--with-toggle"
                placeholder="At least 6 characters" autocomplete="new-password" required />
              <button type="button" class="password-toggle-btn" data-toggle-password="registerPassword"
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
            <label for="registerConfirmPassword" class="form-label">Confirm Password</label>
            <div class="input-with-icon">
              <span class="input-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                  stroke-linejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              </span>
              <input type="password" id="registerConfirmPassword" name="confirmPassword"
                class="form-input form-input--with-toggle" placeholder="Re-enter your password"
                autocomplete="new-password" required />
              <button type="button" class="password-toggle-btn" data-toggle-password="registerConfirmPassword"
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

          <p id="registerError" class="form-error" role="alert" aria-live="polite"></p>

          <button type="submit" class="btn btn-primary btn-full">Create Account</button>
        </form>

        <div class="auth-divider" role="separator" aria-label="or">
          <span>or</span>
        </div>

        <a href="{{ route('auth.google.redirect') }}" class="btn btn-google btn-full">
          <svg class="google-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88Z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24Z" />
            <path fill="#FBBC05" d="M5.28 14.28A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4.01-3.1Z" />
            <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77Z" />
          </svg>
          <span>Continue with Google</span>
        </a>

        <p class="auth-switch-text">
          Already have an account?
          <button type="button" class="text-link-btn text-link-btn--strong" data-navigate="login">
            Sign in
          </button>
        </p>
      </div>
      <p class="auth-prototype-note">
        Your reflections are stored privately in your Mindora account.
      </p>
    </section>
  </div>

  <!-- =========================================================
       MAIN APPLICATION SHELL (Authenticated Pages 3 to 9)
       Includes desktop sidebar, mobile header, and mobile bottom bar.
       ========================================================= -->
  <div id="appShell" class="app-shell is-hidden">
    <!-- Desktop Sidebar -->
    <aside class="sidebar" aria-label="Main navigation">
      <div class="sidebar-top">
        <div class="sidebar-brand-card">
          <div class="brand-header">
            <img src="{{ asset('assets/images/mindora-logo.jpg') }}" alt="Mindora logo" class="brand-logo brand-logo--sidebar" />
            <div>
              <div class="brand-name brand-name--sm">Mindora</div>
              <div class="brand-tagline">WELLNESS JOURNAL</div>
            </div>
          </div>
          <span class="sidebar-scrapbook-note" aria-hidden="true">☁︎ soft digital diary</span>
        </div>

        <nav class="sidebar-nav">
          <button type="button" class="nav-item" data-navigate="dashboard">
            <span class="nav-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                stroke-linejoin="round">
                <path d="M3 10.5 12 3l9 7.5" />
                <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
              </svg>
            </span>
            <span>Dashboard</span>
          </button>

          <button type="button" class="nav-item" data-navigate="mood">
            <span class="nav-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                stroke-linejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M8.5 14.5c1 1.3 2.2 2 3.5 2s2.5-.7 3.5-2" />
                <circle cx="9" cy="9.5" r="0.8" fill="currentColor" />
                <circle cx="15" cy="9.5" r="0.8" fill="currentColor" />
              </svg>
            </span>
            <span>Mood Check-in</span>
          </button>

          <button type="button" class="nav-item" data-navigate="journal">
            <span class="nav-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                stroke-linejoin="round">
                <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z" />
                <path d="M8 4v16" />
                <path d="M11.5 9h4.5" />
                <path d="M11.5 13h4.5" />
              </svg>
            </span>
            <span>Journal</span>
          </button>

          <button type="button" class="nav-item" data-navigate="history">
            <span class="nav-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                stroke-linejoin="round">
                <rect x="3" y="4" width="18" height="17" rx="3" />
                <path d="M8 2v4M16 2v4M3 10h18" />
                <path d="M8.5 14.5h2M13.5 14.5h2" />
              </svg>
            </span>
            <span>Mood History</span>
          </button>

          <button type="button" class="nav-item" data-navigate="statistics">
            <span class="nav-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                stroke-linejoin="round">
                <path d="M4 19V5" />
                <path d="M4 19h16" />
                <path d="M8 15v-4M13 15V8M18 15v-6" />
              </svg>
            </span>
            <span>Statistics</span>
          </button>

          <button type="button" class="nav-item" data-navigate="profile">
            <span class="nav-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
                stroke-linejoin="round">
                <circle cx="12" cy="8" r="4" />
                <path d="M5 20c1.6-3.5 4.4-5 7-5s5.4 1.5 7 5" />
              </svg>
            </span>
            <span>Profile</span>
          </button>
        </nav>
      </div>

      <div class="sidebar-bottom">
        <button type="button" class="sidebar-user-card" data-navigate="profile" aria-label="View profile">
          <div id="sidebarAvatar" class="avatar-circle avatar-circle--sm">AL</div>
          <div class="sidebar-user-meta">
            <div id="sidebarUserName" class="sidebar-user-name">Amara Lane</div>
            <div id="sidebarUserEmail" class="sidebar-user-email">amara.lane@mindora.app</div>
          </div>
        </button>

        <button type="button" class="nav-item nav-item--logout" data-action="logout">
          <span class="nav-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
              stroke-linejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="m16 17 5-5-5-5" />
              <path d="M21 12H9" />
            </svg>
          </span>
          <span>Logout</span>
        </button>
      </div>
    </aside>

    <!-- Mobile Top Bar -->
    <header class="mobile-header">
      <div class="brand-header">
        <img src="{{ asset('assets/images/mindora-logo.jpg') }}" alt="Mindora logo" class="brand-logo brand-logo--mobile" />
        <span class="brand-name brand-name--sm">Mindora</span>
      </div>
      <div class="mobile-header-actions">
        <button type="button" class="icon-pill-btn" data-navigate="profile" aria-label="Profile">
          <span id="mobileAvatar" class="avatar-circle avatar-circle--xs">AL</span>
        </button>
        <button type="button" class="icon-pill-btn icon-pill-btn--logout" data-action="logout" aria-label="Logout"
          title="Logout">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
            stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <path d="m16 17 5-5-5-5" />
            <path d="M21 12H9" />
          </svg>
        </button>
      </div>
    </header>

    <!-- Main Content Area for Pages 3-9 -->
    <main class="main-content">
      <!-- Page 3: Dashboard -->
      <section id="page-dashboard" class="app-page" aria-labelledby="dashboardGreeting"></section>

      <!-- Page 4: Mood Check-in -->
      <section id="page-mood" class="app-page" aria-labelledby="moodPageTitle"></section>

      <!-- Page 5: Journal List -->
      <section id="page-journal" class="app-page" aria-labelledby="journalPageTitle"></section>

      <!-- Page 6: Journal Editor / Detail -->
      <section id="page-journal-editor" class="app-page" aria-labelledby="journalEditorTitle"></section>

      <!-- Page 7: Mood History -->
      <section id="page-history" class="app-page" aria-labelledby="historyPageTitle"></section>

      <!-- Page 8: Mood Statistics -->
      <section id="page-statistics" class="app-page" aria-labelledby="statisticsPageTitle"></section>

      <!-- Page 9: Profile -->
      <section id="page-profile" class="app-page" aria-labelledby="profilePageTitle"></section>
    </main>

    <!-- Mobile Bottom Navigation Bar -->
    <nav class="mobile-bottom-nav" aria-label="Mobile navigation">
      <button type="button" class="mobile-nav-item" data-navigate="dashboard">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
          stroke-linejoin="round">
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
        </svg>
        <span>Home</span>
      </button>

      <button type="button" class="mobile-nav-item" data-navigate="mood">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
          stroke-linejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M8.5 14.5c1 1.3 2.2 2 3.5 2s2.5-.7 3.5-2" />
          <circle cx="9" cy="9.5" r="0.8" fill="currentColor" />
          <circle cx="15" cy="9.5" r="0.8" fill="currentColor" />
        </svg>
        <span>Check-in</span>
      </button>

      <button type="button" class="mobile-nav-item" data-navigate="journal">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
          stroke-linejoin="round">
          <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z" />
          <path d="M8 4v16" />
        </svg>
        <span>Journal</span>
      </button>

      <button type="button" class="mobile-nav-item" data-navigate="history">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
          stroke-linejoin="round">
          <rect x="3" y="4" width="18" height="17" rx="3" />
          <path d="M8 2v4M16 2v4M3 10h18" />
        </svg>
        <span>History</span>
      </button>

      <button type="button" class="mobile-nav-item" data-navigate="statistics">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
          stroke-linejoin="round">
          <path d="M4 19V5M4 19h16" />
          <path d="M8 15v-4M13 15V8M18 15v-6" />
        </svg>
        <span>Stats</span>
      </button>

      <button type="button" class="mobile-nav-item" data-navigate="profile">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
          stroke-linejoin="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M5 20c1.6-3.5 4.4-5 7-5s5.4 1.5 7 5" />
        </svg>
        <span>Profile</span>
      </button>
    </nav>
  </div>

  <!-- =========================================================
       SHARED CONFIRMATION / INFO MODAL & TOAST NOTIFICATIONS
       ========================================================= -->
  <div id="modalBackdrop" class="modal-backdrop is-hidden" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
    <div class="modal-card">
      <div class="modal-header">
        <h2 id="modalTitle" class="modal-title">Confirm Action</h2>
        <button type="button" id="modalCloseBtn" class="modal-close-btn" aria-label="Close dialog">&times;</button>
      </div>
      <div id="modalBody" class="modal-body"></div>
      <div id="modalFooter" class="modal-footer"></div>
    </div>
  </div>

  <div id="toastContainer" class="toast-container" aria-live="polite" aria-atomic="true"></div>
</body>

</html>
