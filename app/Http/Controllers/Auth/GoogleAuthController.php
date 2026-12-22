<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\InvalidStateException;

class GoogleAuthController extends Controller
{
    /**
     * Mengarahkan pengunjung ke halaman persetujuan Google OAuth 2.0.
     */
    public function redirect(): RedirectResponse
    {
        if (Auth::check()) {
            return redirect('/');
        }

        if (! $this->isConfigured()) {
            return redirect('/')->with(
                'auth_error',
                'Google sign-in is not configured yet. Please sign in with your email and password.'
            );
        }

        return Socialite::driver('google')->redirect();
    }

    /**
     * Menangani callback OAuth 2.0 dari Google, memeriksa status verifikasi email,
     * lalu login atau menautkan akun Mindora secara aman.
     */
    public function callback(Request $request): RedirectResponse
    {
        if (Auth::check()) {
            return redirect('/');
        }

        if (! $this->isConfigured()) {
            return redirect('/')->with(
                'auth_error',
                'Google sign-in is not configured yet. Please sign in with your email and password.'
            );
        }

        if ($request->filled('error')) {
            $message = $request->query('error') === 'access_denied'
                ? 'Google sign-in was cancelled. You can try again or sign in with your email and password.'
                : 'Google sign-in could not be completed. Please try again.';

            return redirect('/')->with('auth_error', $message);
        }

        try {
            $googleUser = Socialite::driver('google')->user();
        } catch (InvalidStateException) {
            return redirect('/')->with(
                'auth_error',
                'Your Google sign-in session expired or could not be verified. Please try again.'
            );
        } catch (\Throwable $e) {
            Log::warning('Google OAuth callback failed.', [
                'exception' => $e::class,
                'message' => $e->getMessage(),
            ]);

            return redirect('/')->with(
                'auth_error',
                'Unable to sign in with Google right now. Please try again or use your email and password.'
            );
        }

        $googleId = trim((string) $googleUser->getId());
        $email = Str::lower(trim((string) $googleUser->getEmail()));
        $rawUser = method_exists($googleUser, 'getRaw')
            ? (array) $googleUser->getRaw()
            : (array) ($googleUser->user ?? []);

        $emailVerifiedRaw = $rawUser['email_verified'] ?? $rawUser['verified_email'] ?? false;
        $isEmailVerified = filter_var($emailVerifiedRaw, FILTER_VALIDATE_BOOLEAN);

        if ($googleId === '' || $email === '' || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return redirect('/')->with(
                'auth_error',
                'Google did not return a valid account email. Please try another account or sign in with email and password.'
            );
        }

        if (! $isEmailVerified) {
            return redirect('/')->with(
                'auth_error',
                'Your Google email address is not verified. Please verify your email in Google before signing in.'
            );
        }

        $rawName = trim((string) ($googleUser->getName() ?: ($rawUser['name'] ?? '')));

        $result = DB::transaction(function () use ($googleId, $email, $rawName): array {
            $userByGoogleId = User::where('google_id', $googleId)->first();
            $userByEmail = User::whereRaw('LOWER(email) = ?', [$email])->first();

            // Cegah penautan otomatis jika Google ID dan email merujuk ke dua akun berbeda.
            if ($userByGoogleId && $userByEmail && $userByGoogleId->user_id !== $userByEmail->user_id) {
                return [
                    'error' => 'This Google account conflicts with another Mindora account using that email. Please sign in with your email and password.',
                ];
            }

            // Skenario C: Google ID sudah tertaut ke akun Mindora yang ada.
            if ($userByGoogleId) {
                if ($userByGoogleId->email_verified_at === null && Str::lower($userByGoogleId->email) === $email) {
                    $userByGoogleId->email_verified_at = now();
                    $userByGoogleId->save();
                }

                return [
                    'user' => $userByGoogleId,
                    'is_returning' => true,
                ];
            }

            // Skenario B: Akun Mindora lama cocok dengan email Google yang terverifikasi.
            if ($userByEmail) {
                if ($userByEmail->google_id !== null && $userByEmail->google_id !== $googleId) {
                    return [
                        'error' => 'This email is already linked to a different Google account. Please sign in with your email and password.',
                    ];
                }

                $userByEmail->google_id = $googleId;
                if ($userByEmail->email_verified_at === null) {
                    $userByEmail->email_verified_at = now();
                }
                $userByEmail->save();

                return [
                    'user' => $userByEmail,
                    'is_returning' => true,
                ];
            }

            // Skenario A: Pengguna baru via Google (tanpa password plaintext dan foto Google).
            $fallbackName = Str::before($email, '@') ?: 'Mindora User';
            $displayName = mb_substr($rawName !== '' ? $rawName : $fallbackName, 0, 100);

            $newUser = new User();
            $newUser->name = $displayName;
            $newUser->email = $email;
            $newUser->password = Hash::make(Str::random(40));
            $newUser->google_id = $googleId;
            $newUser->email_verified_at = now();
            $newUser->bio = null;
            $newUser->avatar_type = 'initials';
            $newUser->avatar_value = null;
            $newUser->avatar_bg = null;
            $newUser->profile_photo_path = null;
            $newUser->save();

            return [
                'user' => $newUser,
                'is_returning' => false,
            ];
        });

        if (isset($result['error'])) {
            return redirect('/')->with('auth_error', $result['error']);
        }

        /** @var User $user */
        $user = $result['user'];
        $isReturning = (bool) $result['is_returning'];

        Auth::login($user, true);
        $request->session()->regenerate();
        $request->session()->put('mindora_is_returning', $isReturning);

        $firstName = Str::of($user->name)->trim()->explode(' ')->first() ?: 'there';
        $notice = $isReturning
            ? "Welcome back, {$firstName}."
            : "Welcome, {$firstName}! Your Mindora space is ready.";

        return redirect('/')->with('auth_notice', $notice);
    }

    /**
     * Memastikan kredensial Google OAuth sudah terisi di konfigurasi.
     */
    private function isConfigured(): bool
    {
        return filled(config('services.google.client_id'))
            && filled(config('services.google.client_secret'))
            && filled(config('services.google.redirect'));
    }
}
