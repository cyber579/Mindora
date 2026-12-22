<?php

use App\Models\Mood;
use App\Models\MoodCheckin;
use App\Models\MotivationalMessage;
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Seeders\MoodSeeder;
use Database\Seeders\MotivationalMessageSeeder;
use Illuminate\Support\Facades\DB;

test('seeders populate 6 canonical moods and 36 motivational messages cleanly', function () {
    $moods = Mood::query()->orderBy('mood_id')->get();
    expect($moods)->toHaveCount(6);
    expect($moods->pluck('mood_name')->all())->toBe(['Happy', 'Good', 'Neutral', 'Tired', 'Sad', 'Angry']);
    expect($moods->pluck('mood_emoji')->all())->toBe(['😄', '🙂', '😐', '😔', '😢', '😠']);

    $angry = $moods->firstWhere('mood_name', 'Angry');
    expect($angry->mood_id)->toBe(6);

    $messages = MotivationalMessage::query()->get();
    expect($messages)->toHaveCount(36);

    foreach ($moods as $mood) {
        expect($messages->where('mood_id', $mood->mood_id))->toHaveCount(6);
    }

    // Running seeders again must remain strictly idempotent without duplicating records.
    (new MoodSeeder())->run();
    (new MotivationalMessageSeeder())->run();

    expect(Mood::query()->count())->toBe(6);
    expect(MotivationalMessage::query()->count())->toBe(36);
});

test('migration expands moods and messages idempotently without disturbing historical checkins', function () {
    $user = User::factory()->create();
    $happyMessage = MotivationalMessage::query()->where('mood_id', 1)->orderBy('message_id')->firstOrFail();

    $checkin = MoodCheckin::query()->create([
        'user_id' => $user->user_id,
        'mood_id' => 1,
        'message_id' => $happyMessage->message_id,
        'checkin_date' => '2026-12-20',
    ]);

    $migration = require database_path('migrations/2026_12_23_000001_expand_moods_and_motivational_messages.php');
    $migration->up();

    expect(Mood::query()->count())->toBe(6);
    expect(MotivationalMessage::query()->count())->toBe(36);
    expect(MoodCheckin::query()->find($checkin->checkin_id)?->message_id)->toBe($happyMessage->message_id);
});

test('user can submit an angry mood checkin and statistics count angry properly', function () {
    $user = User::factory()->create();
    $now = CarbonImmutable::parse('2026-12-23 02:30:00', 'UTC');
    CarbonImmutable::setTestNow($now);

    try {
        $this->actingAs($user)
            ->withHeader('X-Timezone', 'Asia/Jakarta')
            ->postJson('/api/mood-checkins', ['mood' => 'angry'])
            ->assertCreated()
            ->assertJsonPath('checkin.mood', 'angry')
            ->assertJsonPath('checkin.db_emoji', '😠');

        $this->actingAs($user)
            ->withHeader('X-Timezone', 'Asia/Jakarta')
            ->getJson('/api/statistics?period=30')
            ->assertOk()
            ->assertJsonPath('counts.angry', 1)
            ->assertJsonPath('counts.sad', 0)
            ->assertJsonPath('total_checkins', 1)
            ->assertJsonPath('top_mood.key', 'angry')
            ->assertJsonPath('category_positions.angry', 0)
            ->assertJsonPath('category_positions.sad', 1)
            ->assertJsonPath('scores.angry', 0)
            ->assertJsonPath('trend.0.mood_id', 6)
            ->assertJsonPath('trend.0.mood', 'angry')
            ->assertJsonPath('trend.0.mood_emoji', '😠')
            ->assertJsonPath('trend.0.category_index', 0);
    } finally {
        CarbonImmutable::setTestNow();
    }
});

test('statistics separates sad and angry check-ins cleanly across counts, trend points, and six unique categories', function () {
    $user = User::factory()->create();

    $sadMessageId = MotivationalMessage::query()->where('mood_id', 5)->value('message_id');
    $angryMessageId = MotivationalMessage::query()->where('mood_id', 6)->value('message_id');

    MoodCheckin::query()->create([
        'user_id' => $user->user_id,
        'mood_id' => 5,
        'message_id' => $sadMessageId,
        'checkin_date' => '2026-12-20',
    ]);
    MoodCheckin::query()->create([
        'user_id' => $user->user_id,
        'mood_id' => 6,
        'message_id' => $angryMessageId,
        'checkin_date' => '2026-12-21',
    ]);
    MoodCheckin::query()->create([
        'user_id' => $user->user_id,
        'mood_id' => 5,
        'message_id' => $sadMessageId,
        'checkin_date' => '2026-12-22',
    ]);

    $now = CarbonImmutable::parse('2026-12-23 02:30:00', 'UTC');
    CarbonImmutable::setTestNow($now);

    try {
        $response = $this->actingAs($user)
            ->withHeader('X-Timezone', 'Asia/Jakarta')
            ->getJson('/api/statistics?period=30')
            ->assertOk()
            ->assertJsonPath('total_checkins', 3)
            ->assertJsonPath('counts.sad', 2)
            ->assertJsonPath('counts.angry', 1)
            ->assertJsonPath('counts.happy', 0);

        $positions = $response->json('category_positions');
        expect(count($positions))->toBe(6);
        expect(count(array_unique(array_values($positions))))->toBe(6);
        expect($positions['angry'])->not->toBe($positions['sad']);

        $trend = $response->json('trend');
        expect($trend)->toHaveCount(3);
        expect(collect($trend)->pluck('mood')->all())->toBe(['sad', 'angry', 'sad']);
        expect(collect($trend)->pluck('mood_id')->all())->toBe([5, 6, 5]);
        expect(collect($trend)->pluck('mood_emoji')->all())->toBe(['😢', '😠', '😢']);
        expect(collect($trend)->pluck('category_index')->all())->toBe([1, 0, 1]);
    } finally {
        CarbonImmutable::setTestNow();
    }
});

test('anti-repetition selects unseen motivational messages across the recent 5 checkins per user', function () {
    $userA = User::factory()->create();
    $userB = User::factory()->create();

    $happyMessageIds = MotivationalMessage::query()
        ->where('mood_id', 1)
        ->orderBy('message_id')
        ->pluck('message_id')
        ->all();

    expect($happyMessageIds)->toHaveCount(6);

    // Give User A 5 previous check-ins using the first 5 Happy messages.
    foreach (array_slice($happyMessageIds, 0, 5) as $index => $messageId) {
        MoodCheckin::query()->create([
            'user_id' => $userA->user_id,
            'mood_id' => 1,
            'message_id' => $messageId,
            'checkin_date' => sprintf('2026-12-%02d', 10 + $index),
        ]);
    }

    // Give User B a different history so histories remain isolated per user.
    MoodCheckin::query()->create([
        'user_id' => $userB->user_id,
        'mood_id' => 1,
        'message_id' => $happyMessageIds[5],
        'checkin_date' => '2026-12-10',
    ]);

    $now = CarbonImmutable::parse('2026-12-23 10:00:00', 'UTC');
    CarbonImmutable::setTestNow($now);

    try {
        // User A's next Happy check-in must choose the 6th unseen Happy message.
        $this->actingAs($userA)
            ->withHeader('X-Timezone', 'Asia/Jakarta')
            ->postJson('/api/mood-checkins', ['mood' => 'happy'])
            ->assertCreated();

        $userATodayCheckin = MoodCheckin::query()
            ->where('user_id', $userA->user_id)
            ->whereDate('checkin_date', '2026-12-23')
            ->firstOrFail();

        expect($userATodayCheckin->message_id)->toBe($happyMessageIds[5]);

        // Daily one-check-in-per-day constraint still blocks a second check-in on the same local day.
        $this->actingAs($userA)
            ->withHeader('X-Timezone', 'Asia/Jakarta')
            ->postJson('/api/mood-checkins', ['mood' => 'angry'])
            ->assertStatus(409);

        // User B saw $happyMessageIds[5] in their only recent check-in, so User B must NOT repeat it today.
        $this->actingAs($userB)
            ->withHeader('X-Timezone', 'Asia/Jakarta')
            ->postJson('/api/mood-checkins', ['mood' => 'happy'])
            ->assertCreated();

        $userBTodayCheckin = MoodCheckin::query()
            ->where('user_id', $userB->user_id)
            ->whereDate('checkin_date', '2026-12-23')
            ->firstOrFail();

        expect($userBTodayCheckin->message_id)->not->toBe($happyMessageIds[5]);
        expect($happyMessageIds)->toContain($userBTodayCheckin->message_id);
    } finally {
        CarbonImmutable::setTestNow();
    }
});

test('anti-repetition falls back cleanly to least-recently-used message when all mood messages appeared recently', function () {
    $user = User::factory()->create();

    $angryMessageIds = MotivationalMessage::query()
        ->where('mood_id', 6)
        ->orderBy('message_id')
        ->pluck('message_id')
        ->all();

    expect($angryMessageIds)->toHaveCount(6);

    // Suppose the user has used all 6 Angry messages, with $angryMessageIds[0] being the oldest (least recent)
    // and $angryMessageIds[1..5] in the most recent 5 check-ins.
    foreach ($angryMessageIds as $index => $messageId) {
        MoodCheckin::query()->create([
            'user_id' => $user->user_id,
            'mood_id' => 6,
            'message_id' => $messageId,
            'checkin_date' => sprintf('2026-12-%02d', 1 + $index),
        ]);
    }

    $now = CarbonImmutable::parse('2026-12-24 08:00:00', 'UTC');
    CarbonImmutable::setTestNow($now);

    try {
        $this->actingAs($user)
            ->withHeader('X-Timezone', 'Asia/Jakarta')
            ->postJson('/api/mood-checkins', ['mood' => 'angry'])
            ->assertCreated();

        $latest = MoodCheckin::query()
            ->where('user_id', $user->user_id)
            ->whereDate('checkin_date', '2026-12-24')
            ->firstOrFail();

        expect($latest->message_id)->toBe($angryMessageIds[0]);
    } finally {
        CarbonImmutable::setTestNow();
    }
});
