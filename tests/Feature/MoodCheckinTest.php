<?php

use App\Models\Journal;
use App\Models\MoodCheckin;
use App\Models\User;

test('authenticated users can retrieve all six seeded mood categories', function () {
    $user = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'mindora123',
    ]);

    $response = $this->actingAs($user)->getJson('/api/moods');

    $response->assertOk()->assertJsonCount(6, 'moods');
    $names = collect($response->json('moods'))->pluck('mood_name')->all();
    expect($names)->toBe(['Happy', 'Good', 'Neutral', 'Tired', 'Sad', 'Angry']);
});

test('user can create one mood check-in per day and duplicate daily check-in is prevented', function () {
    $user = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'mindora123',
    ]);

    $first = $this->actingAs($user)->postJson('/api/mood-checkins', [
        'mood' => 'tired',
    ]);

    $first->assertCreated()
        ->assertJsonPath('checkin.mood', 'tired')
        ->assertJsonPath('checkin.mood_name', 'Tired')
        ->assertJsonPath('checkin.date', now('Asia/Jakarta')->toDateString());

    expect($first->json('checkin.motivationalMessage'))->not->toBeEmpty();

    // Today endpoint returns the saved check-in.
    $this->actingAs($user)
        ->getJson('/api/mood-checkins/today')
        ->assertOk()
        ->assertJsonPath('checkin.mood', 'tired');

    // Duplicate check-in on the same date is rejected with HTTP 409.
    $this->actingAs($user)
        ->postJson('/api/mood-checkins', ['mood' => 'happy'])
        ->assertStatus(409);

    expect(MoodCheckin::where('user_id', $user->user_id)->count())->toBe(1);
});

test('user cannot delete another users mood check-in', function () {
    $owner = User::create([
        'name' => 'Owner User',
        'email' => 'owner@example.com',
        'password' => 'secret123',
    ]);
    $other = User::create([
        'name' => 'Other User',
        'email' => 'other@example.com',
        'password' => 'secret123',
    ]);

    $checkin = MoodCheckin::create([
        'user_id' => $owner->user_id,
        'mood_id' => 1,
        'message_id' => 1,
        'checkin_date' => now()->toDateString(),
    ]);

    $this->actingAs($other)
        ->deleteJson("/api/mood-checkins/{$checkin->checkin_id}")
        ->assertForbidden();

    expect(MoodCheckin::find($checkin->checkin_id))->not->toBeNull();
});

test('deleting a mood check-in preserves linked journals and nulls checkin_id', function () {
    $user = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'mindora123',
    ]);

    $checkin = MoodCheckin::create([
        'user_id' => $user->user_id,
        'mood_id' => 2,
        'message_id' => 3,
        'checkin_date' => now()->toDateString(),
    ]);

    $journal = Journal::create([
        'user_id' => $user->user_id,
        'checkin_id' => $checkin->checkin_id,
        'title' => 'Quiet Morning',
        'content' => 'Feeling calm today.',
    ]);

    $this->actingAs($user)
        ->deleteJson("/api/mood-checkins/{$checkin->checkin_id}")
        ->assertOk();

    expect(MoodCheckin::find($checkin->checkin_id))->toBeNull();

    $journal->refresh();
    expect($journal)->not->toBeNull();
    expect($journal->checkin_id)->toBeNull();
});
