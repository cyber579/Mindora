<?php

use App\Models\Journal;
use App\Models\MoodCheckin;
use App\Models\User;
use Illuminate\Database\QueryException;

test('user can create multiple independent journals per day, retrieve, update, and delete own journal', function () {
    $user = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'mindora123',
    ]);

    $first = $this->actingAs($user)->postJson('/api/journals', [
        'title' => 'Morning Tea',
        'content' => 'Peaceful sunlight by the window.',
    ])->assertCreated();

    $second = $this->actingAs($user)->postJson('/api/journals', [
        'title' => 'Evening Reflection',
        'content' => 'Grateful for a quiet evening.',
    ])->assertCreated();

    $journalId = $first->json('journal.id');

    $this->actingAs($user)
        ->getJson('/api/journals')
        ->assertOk()
        ->assertJsonCount(2, 'journals');

    $this->actingAs($user)
        ->getJson("/api/journals/{$journalId}")
        ->assertOk()
        ->assertJsonPath('journal.title', 'Morning Tea');

    $this->actingAs($user)
        ->putJson("/api/journals/{$journalId}", [
            'title' => 'Morning Tea Updated',
            'content' => 'Added a few more thoughts.',
        ])
        ->assertOk()
        ->assertJsonPath('journal.title', 'Morning Tea Updated');

    $this->actingAs($user)
        ->deleteJson("/api/journals/{$journalId}")
        ->assertOk();

    expect(Journal::where('user_id', $user->user_id)->count())->toBe(1);
    expect(MoodCheckin::where('user_id', $user->user_id)->count())->toBe(0);
    expect($second->json('journal.checkin_id'))->toBeNull();
});

test('journal creation requires title and content', function () {
    $user = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'mindora123',
    ]);

    $this->actingAs($user)
        ->postJson('/api/journals', [
            'title' => '',
            'content' => '',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['title', 'content']);
});

test('user cannot view, update, or delete another users journal', function () {
    $owner = User::create([
        'name' => 'Owner User',
        'email' => 'owner@example.com',
        'password' => 'secret123',
    ]);
    $intruder = User::create([
        'name' => 'Intruder User',
        'email' => 'intruder@example.com',
        'password' => 'secret123',
    ]);

    $journal = Journal::create([
        'user_id' => $owner->user_id,
        'title' => 'Private Note',
        'content' => 'Personal details.',
    ]);

    $this->actingAs($intruder)->getJson("/api/journals/{$journal->journal_id}")->assertForbidden();
    $this->actingAs($intruder)->putJson("/api/journals/{$journal->journal_id}", [
        'title' => 'Hacked',
        'content' => 'Hacked',
    ])->assertForbidden();
    $this->actingAs($intruder)->deleteJson("/api/journals/{$journal->journal_id}")->assertForbidden();
});

test('journal rejects checkin_id belonging to another user at API and DB trigger level', function () {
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

    $otherCheckin = MoodCheckin::create([
        'user_id' => $other->user_id,
        'mood_id' => 1,
        'message_id' => 1,
        'checkin_date' => now()->toDateString(),
    ]);

    // API rejects cross-user checkin_id.
    $this->actingAs($owner)
        ->postJson('/api/journals', [
            'title' => 'Cross Reference Attempt',
            'content' => 'Should be rejected.',
            'checkin_id' => $otherCheckin->checkin_id,
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['checkin_id']);

    // Database trigger also blocks direct model inserts with another user's checkin_id.
    expect(fn () => Journal::create([
        'user_id' => $owner->user_id,
        'checkin_id' => $otherCheckin->checkin_id,
        'title' => 'Direct Trigger Test',
        'content' => 'Should fail at DB trigger level.',
    ]))->toThrow(QueryException::class);
});
