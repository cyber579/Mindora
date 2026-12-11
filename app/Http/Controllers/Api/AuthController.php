<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    /**
     * Register a new Mindora user and start an authenticated session.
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

        return response()->json([
            'message' => 'Your Mindora space is ready.',
            'user' => $user->toFrontendArray(false),
            'today_date' => now()->toDateString(),
            'csrf_token' => csrf_token(),
        ], 201);
    }

    /**
     * Authenticate an existing user using Laravel sessions and throttling.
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

        return response()->json([
            'message' => 'Signed in successfully.',
            'user' => $user->toFrontendArray(true),
            'today_date' => now()->toDateString(),
            'csrf_token' => csrf_token(),
        ]);
    }

    /**
     * Invalidate the active session and regenerate the CSRF token.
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
     * Return the currently authenticated user's safe profile payload.
     */
    public function user(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $isReturning = (bool) $request->session()->get('mindora_is_returning', true);

        return response()->json([
            'user' => $user->toFrontendArray($isReturning),
            'today_date' => now()->toDateString(),
        ]);
    }

    /**
     * Accept a password-reset email request without leaking account existence.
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
            Password::sendResetLink(['email' => $validated['email']]);
        } catch (\Throwable) {
            // Do not expose mailer or account existence details to unauthenticated callers.
        }

        return response()->json([
            'message' => 'If an account matches that email, password reset instructions have been prepared.',
        ]);
    }
}
