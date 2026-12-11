<?php

use App\Models\Journal;
use App\Models\MoodCheckin;
use App\Models\User;

test('statistics calculates mood scores, positive share, and period filtering from check-ins only', function () {
    $user = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'mindora123',
    ]);
    $otherUser = User::create([
        'name' => 'Other User',
        'email' => 'other@example.com',
        'password' => 'mindora123',
    ]);

    // Check-ins inside 7 days: Happy (5), Good (4), Tired (2) -> 2/3 positive = 67%
    MoodCheckin::create([
        'user_id' => $user->user_id,
        'mood_id' => 1, // Happy
        'message_id' => 1,
        'checkin_date' => now()->subDays(1)->toDateString(),
    ]);
    MoodCheckin::create([
        'user_id' => $user->user_id,
        'mood_id' => 2, // Good
        'message_id' => 3,
        'checkin_date' => now()->subDays(3)->toDateString(),
    ]);
    MoodCheckin::create([
        'user_id' => $user->user_id,
        'mood_id' => 4, // Tired
        'message_id' => 7,
        'checkin_date' => now()->subDays(5)->toDateString(),
    ]);

    // Check-in inside 30 days but outside 7 days: Sad (1)
    MoodCheckin::create([
        'user_id' => $user->user_id,
        'mood_id' => 5, // Sad
        'message_id' => 9,
        'checkin_date' => now()->subDays(15)->toDateString(),
    ]);

    // Check-in inside 90 days but outside 30 days: Neutral (3)
    MoodCheckin::create([
        'user_id' => $user->user_id,
        'mood_id' => 3, // Neutral
        'message_id' => 5,
        'checkin_date' => now()->subDays(45)->toDateString(),
    ]);

    // Other user's check-in must never leak into this user's statistics.
    MoodCheckin::create([
        'user_id' => $otherUser->user_id,
        'mood_id' => 1,
        'message_id' => 1,
        'checkin_date' => now()->toDateString(),
    ]);

    // Journals must never be counted as mood check-ins.
    Journal::create([
        'user_id' => $user->user_id,
        'title' => 'Extra Journal',
        'content' => 'Must not affect statistics.',
    ]);

    // 7-day period
    $res7 = $this->actingAs($user)->getJson('/api/statistics?period=7')->assertOk();
    $res7->assertJsonPath('total_checkins', 3)
        ->assertJsonPath('positive_share', 67)
        ->assertJsonPath('counts.happy', 1)
        ->assertJsonPath('counts.good', 1)
        ->assertJsonPath('counts.tired', 1);

    expect(collect($res7->json('trend'))->pluck('score')->all())->toBe([2, 4, 5]);

    // 30-day period
    $this->actingAs($user)
        ->getJson('/api/statistics?period=30')
        ->assertOk()
        ->assertJsonPath('total_checkins', 4)
        ->assertJsonPath('positive_share', 50)
        ->assertJsonPath('counts.sad', 1);

    // 90-day period
    $this->actingAs($user)
        ->getJson('/api/statistics?period=90')
        ->assertOk()
        ->assertJsonPath('total_checkins', 5)
        ->assertJsonPath('positive_share', 40)
        ->assertJsonPath('counts.neutral', 1);
});

test('statistics handles empty state gracefully', function () {
    $user = User::create([
        'name' => 'New User',
        'email' => 'new@example.com',
        'password' => 'mindora123',
    ]);

    $this->actingAs($user)
        ->getJson('/api/statistics?period=30')
        ->assertOk()
        ->assertJsonPath('total_checkins', 0)
        ->assertJsonPath('positive_share', 0)
        ->assertJsonPath('top_mood', null)
        ->assertJsonCount(0, 'trend');
});

test('history returns authenticated users mood check-ins and filters by date', function () {
    $user = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'mindora123',
    ]);

    $targetDate = now()->subDays(2)->toDateString();
    MoodCheckin::create([
        'user_id' => $user->user_id,
        'mood_id' => 1,
        'message_id' => 1,
        'checkin_date' => $targetDate,
    ]);
    MoodCheckin::create([
        'user_id' => $user->user_id,
        'mood_id' => 2,
        'message_id' => 3,
        'checkin_date' => now()->subDays(6)->toDateString(),
    ]);

    $this->actingAs($user)
        ->getJson('/api/history')
        ->assertOk()
        ->assertJsonPath('total', 2);

    $this->actingAs($user)
        ->getJson("/api/history?date={$targetDate}")
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('history.0.date', $targetDate);
});
