<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\UserTimezone;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\View\View;

class AuthController extends Controller
{
    /**
     * Mendaftarkan pengguna Mindora baru dan memulai sesi autentikasi.
     */
    public function register(Request $request): JsonResponse
    {
        $request->merge([
            'email' => Str::lower(trim((string) $request->input('email', ''))),
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        $user = User::create([
            'name' => trim($validated['name']),
            'email' => $validated['email'],
            'password' => $validated['password'],
            'bio' => null,
            'avatar_type' => 'initials',
            'avatar_value' => null,
            'avatar_bg' => null,
        ]);

        Auth::login($user, true);
        $request->session()->regenerate();
        $request->session()->put('mindora_is_returning', false);
        $timezone = UserTimezone::resolve($request);

        return response()->json([
            'message' => 'Your Mindora space is ready.',
            'user' => $user->toFrontendArray(false, $timezone),
            'today_date' => UserTimezone::todayDate($request),
            'csrf_token' => csrf_token(),
        ], 201);
    }

    /**
     * Mengautentikasi pengguna terdaftar memakai sesi Laravel dan pembatasan percobaan login.
     */
    public function login(Request $request): JsonResponse
    {
        $email = Str::lower(trim((string) $request->input('email', '')));
        $request->merge(['email' => $email]);

        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            'remember' => ['nullable', 'boolean'],
        ]);

        $throttleKey = Str::transliterate($email.'|'.$request->ip());

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return response()->json([
                'message' => "Too many login attempts. Please try again in {$seconds} seconds.",
            ], 429);
        }

        $remember = (bool) ($validated['remember'] ?? false);

        if (! Auth::attempt(['email' => $validated['email'], 'password' => $validated['password']], $remember)) {
            RateLimiter::hit($throttleKey, 60);

            return response()->json([
                'message' => 'Email or password did not match any Mindora account.',
                'errors' => [
                    'email' => ['Email or password did not match any Mindora account.'],
                ],
            ], 422);
        }

        RateLimiter::clear($throttleKey);
        $request->session()->regenerate();
        $request->session()->put('mindora_is_returning', true);

        /** @var User $user */
        $user = Auth::user();
        $timezone = UserTimezone::resolve($request);

        return response()->json([
            'message' => 'Signed in successfully.',
            'user' => $user->toFrontendArray(true, $timezone),
            'today_date' => UserTimezone::todayDate($request),
            'csrf_token' => csrf_token(),
        ]);
    }

    /**
     * Menghapus sesi aktif dan memperbarui token CSRF.
     */
    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([
            'message' => 'Signed out gently.',
            'csrf_token' => csrf_token(),
        ]);
    }

    /**
     * Mengembalikan payload profil pengguna yang sedang login.
     */
    public function user(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $isReturning = (bool) $request->session()->get('mindora_is_returning', true);
        $timezone = UserTimezone::resolve($request);

        return response()->json([
            'user' => $user->toFrontendArray($isReturning, $timezone),
            'today_date' => UserTimezone::todayDate($request),
        ]);
    }

    /**
     * Memproses permintaan email reset password tanpa membocorkan apakah email terdaftar.
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $request->merge([
            'email' => Str::lower(trim((string) $request->input('email', ''))),
        ]);

        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
        ]);

        try {
            $status = Password::sendResetLink(['email' => $validated['email']]);

            if ($status !== Password::RESET_LINK_SENT && $status !== Password::INVALID_USER) {
                Log::warning('Password reset link dispatch did not send.', [
                    'status' => $status,
                ]);
            }
        } catch (\Throwable $e) {
            Log::error('Failed to send password reset link.', [
                'exception' => $e::class,
                'message' => $e->getMessage(),
            ]);
        }

        return response()->json([
            'message' => 'If an account matches that email, password reset instructions have been prepared.',
        ]);
    }

    /**
     * Menampilkan formulir reset password dari tautan token email.
     */
    public function showResetPasswordForm(Request $request, string $token): View
    {
        $email = Str::lower(trim((string) $request->query('email', '')));

        return view('auth.reset-password', [
            'token' => $token,
            'email' => $email,
        ]);
    }

    /**
     * Memvalidasi token reset dan menyimpan hash password baru.
     */
    public function resetPassword(Request $request): RedirectResponse
    {
        $request->merge([
            'email' => Str::lower(trim((string) $request->input('email', ''))),
        ]);

        $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password): void {
                $user->forceFill([
                    'password' => Hash::make($password),
                    'remember_token' => Str::random(60),
                ])->save();

                event(new PasswordReset($user));
            }
        );

        if ($status === Password::PASSWORD_RESET) {
            return redirect('/')->with(
                'auth_notice',
                'Your password has been reset. You can now sign in with your new password.'
            );
        }

        return back()
            ->withInput($request->only('email'))
            ->withErrors([
                'email' => ['This password reset link is invalid or has expired. Please request a new one.'],
            ]);
    }
}
