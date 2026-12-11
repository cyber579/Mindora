<?php

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('authenticated user can retrieve their profile without exposing password', function () {
    $user = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'mindora123',
        'bio' => 'Quiet girl who loves the rain.',
    ]);

    $this->actingAs($user)
        ->getJson('/api/profile')
        ->assertOk()
        ->assertJsonPath('profile.name', 'Amara Lane')
        ->assertJsonPath('profile.bio', 'Quiet girl who loves the rain.')
        ->assertJsonMissingPath('profile.password');
});

test('user can update valid profile data and protected fields cannot be overwritten', function () {
    $user = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'mindora123',
    ]);
    $originalId = $user->user_id;
    $originalPasswordHash = $user->password;

    $this->actingAs($user)
        ->putJson('/api/profile', [
            'user_id' => '00000000-0000-0000-0000-000000000000',
            'password' => 'hacked-pass',
            'name' => 'Amara Updated',
            'email' => 'amara.updated@example.com',
            'bio' => 'Loves calm mornings.',
            'avatar_type' => 'preset',
            'avatar_value' => '🌧️',
            'avatar_bg' => '#DCEAF7',
        ])
        ->assertOk()
        ->assertJsonPath('profile.name', 'Amara Updated')
        ->assertJsonPath('profile.bio', 'Loves calm mornings.')
        ->assertJsonPath('profile.avatar.type', 'preset')
        ->assertJsonPath('profile.avatar.value', '🌧️');

    $user->refresh();
    expect($user->user_id)->toBe($originalId);
    expect($user->password)->toBe($originalPasswordHash);
});

test('profile update rejects invalid email and enforces 180-character bio limit', function () {
    $user = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'mindora123',
    ]);

    $this->actingAs($user)
        ->putJson('/api/profile', [
            'name' => 'Amara Lane',
            'email' => 'not-an-email',
            'bio' => str_repeat('a', 181),
            'avatar_type' => 'initials',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['email', 'bio']);
});

test('profile photo upload stores image safely, validates file type, and removes replaced file', function () {
    Storage::fake('public');

    $user = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'mindora123',
    ]);

    // Reject non-image file
    $this->actingAs($user)
        ->post('/api/profile', [
            '_method' => 'PUT',
            'name' => 'Amara Lane',
            'email' => 'amara@example.com',
            'avatar_type' => 'photo',
            'photo' => UploadedFile::fake()->create('notes.txt', 10, 'text/plain'),
        ], ['Accept' => 'application/json'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['photo']);

    // Upload valid PNG image
    $firstUpload = $this->actingAs($user)
        ->post('/api/profile', [
            '_method' => 'PUT',
            'name' => 'Amara Lane',
            'email' => 'amara@example.com',
            'avatar_type' => 'photo',
            'photo' => UploadedFile::fake()->image('avatar1.png', 200, 200),
        ], ['Accept' => 'application/json'])
        ->assertOk();

    $firstPath = $firstUpload->json('profile.profile_photo_path');
    expect($firstPath)->not->toBeNull();
    Storage::disk('public')->assertExists($firstPath);

    // Switch back to initials -> removes unreferenced old photo
    $this->actingAs($user)
        ->putJson('/api/profile', [
            'name' => 'Amara Lane',
            'email' => 'amara@example.com',
            'avatar_type' => 'initials',
        ])
        ->assertOk()
        ->assertJsonPath('profile.profile_photo_path', null);

    Storage::disk('public')->assertMissing($firstPath);
});
