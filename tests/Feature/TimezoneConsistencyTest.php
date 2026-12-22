<?php

use App\Models\Journal;
use App\Models\MoodCheckin;
use App\Models\User;
use App\Support\UserTimezone;
use Carbon\CarbonImmutable;
use Illuminate\Support\Carbon;

afterEach(function () {
    Carbon::setTestNow();
    CarbonImmutable::setTestNow();
});

test('UserTimezone resolves valid Indonesian and global IANA timezones and falls back safely to Asia/Jakarta', function () {
    expect(UserTimezone::isValid('Asia/Jakarta'))->toBeTrue();
    expect(UserTimezone::isValid('Asia/Makassar'))->toBeTrue();
    expect(UserTimezone::isValid('Asia/Jayapura'))->toBeTrue();
    expect(UserTimezone::isValid('Asia/Tokyo'))->toBeTrue();
    expect(UserTimezone::isValid('Europe/London'))->toBeTrue();
    expect(UserTimezone::isValid('America/New_York'))->toBeTrue();

    expect(UserTimezone::isValid(null))->toBeFalse();
    expect(UserTimezone::isValid(''))->toBeFalse();
    expect(UserTimezone::isValid('Mars/Phobos'))->toBeFalse();
    expect(UserTimezone::isValid('UTC+7'))->toBeFalse();
    expect(UserTimezone::isValid('+07:00'))->toBeFalse();

    $user = User::create([
        'name' => 'Timezone Tester',
        'email' => 'tz@example.com',
        'password' => 'mindora123',
    ]);

    // Freeze at 2026-12-22 17:30:00 UTC -> 2026-12-23 00:30:00 WIB / 01:30 WITA / 02:30 WIT
    Carbon::setTestNow(CarbonImmutable::parse('2026-12-22 17:30:00', 'UTC'));

    // Missing header -> falls back to Asia/Jakarta (2026-12-23)
    $this->actingAs($user)
        ->getJson('/api/user')
        ->assertOk()
        ->assertJsonPath('today_date', '2026-12-23');

    // Invalid header -> falls back to Asia/Jakarta (2026-12-23)
    $this->actingAs($user)
        ->withHeader('X-Timezone', 'Invalid/Zone')
        ->getJson('/api/user')
        ->assertOk()
        ->assertJsonPath('today_date', '2026-12-23');

    // Valid Europe/London -> still 2026-12-22 17:30 GMT
    $this->actingAs($user)
        ->withHeader('X-Timezone', 'Europe/London')
        ->getJson('/api/user')
        ->assertOk()
        ->assertJsonPath('today_date', '2026-12-22');

    // Global PHP timezone must remain UTC
    expect(date_default_timezone_get())->toBe('UTC');
    expect(config('app.timezone'))->toBe('UTC');
});

test('mood check-in uses local calendar date shortly after midnight in WIB, WITA, and WIT and rejects same-day duplicates', function () {
    // 2026-12-22 16:30:00 UTC =
    //   23:30 Dec 22 WIB  (Asia/Jakarta)
    //   00:30 Dec 23 WITA (Asia/Makassar)
    //   01:30 Dec 23 WIT  (Asia/Jayapura)
    Carbon::setTestNow(CarbonImmutable::parse('2026-12-22 16:30:00', 'UTC'));

    $wibUser = User::create(['name' => 'WIB User', 'email' => 'wib@example.com', 'password' => 'mindora123']);
    $witaUser = User::create(['name' => 'WITA User', 'email' => 'wita@example.com', 'password' => 'mindora123']);
    $witUser = User::create(['name' => 'WIT User', 'email' => 'wit@example.com', 'password' => 'mindora123']);

    $this->actingAs($wibUser)
        ->withHeader('X-Timezone', 'Asia/Jakarta')
        ->postJson('/api/mood-checkins', ['mood' => 'good'])
        ->assertCreated()
        ->assertJsonPath('checkin.checkin_date', '2026-12-22');

    $this->actingAs($witaUser)
        ->withHeader('X-Timezone', 'Asia/Makassar')
        ->postJson('/api/mood-checkins', ['mood' => 'happy'])
        ->assertCreated()
        ->assertJsonPath('checkin.checkin_date', '2026-12-23');

    $this->actingAs($witUser)
        ->withHeader('X-Timezone', 'Asia/Jayapura')
        ->postJson('/api/mood-checkins', ['mood' => 'neutral'])
        ->assertCreated()
        ->assertJsonPath('checkin.checkin_date', '2026-12-23');

    // Advance 1 hour to 2026-12-22 17:30:00 UTC (00:30 Dec 23 WIB, 01:30 Dec 23 WITA, 02:30 Dec 23 WIT)
    Carbon::setTestNow(CarbonImmutable::parse('2026-12-22 17:30:00', 'UTC'));

    // WIB user entered a new local day (Dec 23) -> new check-in allowed!
    $this->actingAs($wibUser)
        ->withHeader('X-Timezone', 'Asia/Jakarta')
        ->postJson('/api/mood-checkins', ['mood' => 'happy'])
        ->assertCreated()
        ->assertJsonPath('checkin.checkin_date', '2026-12-23');

    // WITA user is still on Dec 23 -> second check-in rejected (409)!
    $this->actingAs($witaUser)
        ->withHeader('X-Timezone', 'Asia/Makassar')
        ->postJson('/api/mood-checkins', ['mood' => 'tired'])
        ->assertStatus(409);

    // Advance to 08:00 WIB on Dec 23 (01:00 UTC Dec 23) -> WIB user is STILL blocked on Dec 23!
    Carbon::setTestNow(CarbonImmutable::parse('2026-12-23 01:00:00', 'UTC'));

    $this->actingAs($wibUser)
        ->withHeader('X-Timezone', 'Asia/Jakarta')
        ->postJson('/api/mood-checkins', ['mood' => 'sad'])
        ->assertStatus(409);

    expect(MoodCheckin::where('user_id', $wibUser->user_id)->count())->toBe(2);
    expect(MoodCheckin::where('user_id', $witaUser->user_id)->count())->toBe(1);
});

test('journal timestamps stay UTC while local date and UTC-range date filter follow user timezone and DST', function () {
    $user = User::create([
        'name' => 'Journal TZ',
        'email' => 'jtz@example.com',
        'password' => 'mindora123',
    ]);

    // 2026-12-22 17:30:00 UTC = 2026-12-23 00:30:00 WIB
    Carbon::setTestNow(CarbonImmutable::parse('2026-12-22 17:30:00', 'UTC'));

    $created = $this->actingAs($user)
        ->withHeader('X-Timezone', 'Asia/Jakarta')
        ->postJson('/api/journals', [
            'title' => 'Midnight WIB Note',
            'content' => 'Written shortly after midnight WIB.',
        ])
        ->assertCreated()
        ->assertJsonPath('journal.date', '2026-12-23');

    expect($created->json('journal.created_at'))->toStartWith('2026-12-22T17:30:00');

    // Stored raw DB value remains UTC
    $journal = Journal::find($created->json('journal.id'));
    expect($journal->created_at->timezoneName)->toBe('UTC');

    // Filtering for Dec 23 in Asia/Jakarta includes this entry
    $this->actingAs($user)
        ->withHeader('X-Timezone', 'Asia/Jakarta')
        ->getJson('/api/journals?date=2026-12-23')
        ->assertOk()
        ->assertJsonCount(1, 'journals');

    // Filtering for Dec 22 in Asia/Jakarta excludes it
    $this->actingAs($user)
        ->withHeader('X-Timezone', 'Asia/Jakarta')
        ->getJson('/api/journals?date=2026-12-22')
        ->assertOk()
        ->assertJsonCount(0, 'journals');

    // DST transition test: America/New_York spring forward on 2026-03-08 (23-hour day: 05:00 UTC to 04:00 UTC next day)
    $dstJournal = new Journal([
        'user_id' => $user->user_id,
        'title' => 'DST Late Night',
        'content' => '23:30 EDT on 2026-03-08 is 2026-03-09 03:30 UTC',
    ]);
    $dstJournal->created_at = CarbonImmutable::parse('2026-03-09 03:30:00', 'UTC');
    $dstJournal->updated_at = CarbonImmutable::parse('2026-03-09 03:30:00', 'UTC');
    $dstJournal->save();

    $this->actingAs($user)
        ->withHeader('X-Timezone', 'America/New_York')
        ->getJson('/api/journals?date=2026-03-08')
        ->assertOk()
        ->assertJsonCount(1, 'journals')
        ->assertJsonPath('journals.0.date', '2026-03-08');
});

test('statistics and history include midnight local check-ins and return consistent local today_date', function () {
    $user = User::create([
        'name' => 'Stats TZ',
        'email' => 'statstz@example.com',
        'password' => 'mindora123',
    ]);

    // Check in at 00:30 WIB on Dec 23 (17:30 UTC Dec 22)
    Carbon::setTestNow(CarbonImmutable::parse('2026-12-22 17:30:00', 'UTC'));

    $this->actingAs($user)
        ->withHeader('X-Timezone', 'Asia/Jakarta')
        ->postJson('/api/mood-checkins', ['mood' => 'happy'])
        ->assertCreated();

    $this->actingAs($user)
        ->withHeader('X-Timezone', 'Asia/Jakarta')
        ->getJson('/api/statistics?period=7')
        ->assertOk()
        ->assertJsonPath('total_checkins', 1)
        ->assertJsonPath('counts.happy', 1);

    $this->actingAs($user)
        ->withHeader('X-Timezone', 'Asia/Jakarta')
        ->getJson('/api/history')
        ->assertOk()
        ->assertJsonPath('today_date', '2026-12-23')
        ->assertJsonPath('history.0.date', '2026-12-23');
});

test('profile and registration return UTC created_at alongside local created_date', function () {
    // 2026-12-22 17:30:00 UTC = 2026-12-23 00:30:00 WIB
    Carbon::setTestNow(CarbonImmutable::parse('2026-12-22 17:30:00', 'UTC'));

    $register = $this->withHeader('X-Timezone', 'Asia/Jakarta')
        ->postJson('/api/register', [
            'name' => 'Midnight Registrant',
            'email' => 'midnight@example.com',
            'password' => 'mindora123',
            'password_confirmation' => 'mindora123',
        ])
        ->assertCreated()
        ->assertJsonPath('today_date', '2026-12-23')
        ->assertJsonPath('user.created_date', '2026-12-23');

    expect($register->json('user.created_at'))->toStartWith('2026-12-22T17:30:00');

    $this->withHeader('X-Timezone', 'Asia/Jakarta')
        ->getJson('/api/profile')
        ->assertOk()
        ->assertJsonPath('profile.created_date', '2026-12-23');
});
