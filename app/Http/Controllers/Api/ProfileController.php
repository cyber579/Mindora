<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\UserTimezone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ProfileController extends Controller
{
    private const ALLOWED_PRESET_EMOJIS = ['🌧️', '🌸', '🌿', '🌙', '🦋', '🍵'];

    /**
     * Return the authenticated user's profile and wellness counts.
     */
    public function show(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $timezone = UserTimezone::resolve($request);

        return response()->json([
            'profile' => $user->toFrontendArray((bool) $request->session()->get('mindora_is_returning', true), $timezone),
            'counts' => [
                'mood_checkins' => $user->moodCheckins()->count(),
                'journals' => $user->journals()->count(),
            ],
        ]);
    }

    /**
     * Update the authenticated user's profile details, avatar preset, or uploaded photo.
     */
    public function update(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $request->merge([
            'email' => Str::lower(trim((string) $request->input('email', ''))),
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->user_id, 'user_id'),
            ],
            'bio' => ['nullable', 'string', 'max:180'],
            'avatar_type' => ['required', 'string', Rule::in(['initials', 'preset', 'photo'])],
            'avatar_value' => ['nullable', 'string', 'max:255'],
            'avatar_bg' => ['nullable', 'string', 'max:20'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);

        $avatarType = $validated['avatar_type'];
        $avatarValue = null;
        $avatarBg = null;
        $newPhotoPath = $user->profile_photo_path;
        $oldPhotoPath = $user->profile_photo_path;

        if ($avatarType === 'preset') {
            $chosenEmoji = trim((string) ($validated['avatar_value'] ?? ''));
            if (! in_array($chosenEmoji, self::ALLOWED_PRESET_EMOJIS, true)) {
                return response()->json([
                    'message' => 'Please choose a valid preset avatar.',
                    'errors' => [
                        'avatar_value' => ['Invalid preset avatar selected.'],
                    ],
                ], 422);
            }
            $avatarValue = $chosenEmoji;
            $avatarBg = $validated['avatar_bg'] ?? null;
            $newPhotoPath = null;
        } elseif ($avatarType === 'photo') {
            if ($request->hasFile('photo')) {
                $newPhotoPath = $request->file('photo')->store('profile-photos', 'public');
            } elseif (! $user->profile_photo_path) {
                return response()->json([
                    'message' => 'Please upload a valid image file for your profile photo.',
                    'errors' => [
                        'photo' => ['Please select an image file to upload.'],
                    ],
                ], 422);
            }
        } else {
            // 'initials'
            $newPhotoPath = null;
        }

        // Explicitly assign only permitted profile attributes (never user_id or password).
        $user->name = trim($validated['name']);
        $user->email = $validated['email'];
        $user->bio = isset($validated['bio']) && trim($validated['bio']) !== ''
            ? trim($validated['bio'])
            : null;
        $user->avatar_type = $avatarType;
        $user->avatar_value = $avatarValue;
        $user->avatar_bg = $avatarBg;
        $user->profile_photo_path = $newPhotoPath;
        $user->save();

        // Remove the replaced photo file only when no other user references it.
        if ($oldPhotoPath && $oldPhotoPath !== $newPhotoPath) {
            $stillReferenced = User::where('user_id', '!=', $user->user_id)
                ->where('profile_photo_path', $oldPhotoPath)
                ->exists();

            if (! $stillReferenced && Storage::disk('public')->exists($oldPhotoPath)) {
                Storage::disk('public')->delete($oldPhotoPath);
            }
        }

        $timezone = UserTimezone::resolve($request);

        return response()->json([
            'message' => 'Profile details updated.',
            'profile' => $user->fresh()->toFrontendArray((bool) $request->session()->get('mindora_is_returning', true), $timezone),
        ]);
    }
}
