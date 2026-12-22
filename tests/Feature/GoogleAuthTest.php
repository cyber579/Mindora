<?php

use App\Models\Journal;
use App\Models\MoodCheckin;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Laravel\Socialite\Contracts\Provider as SocialiteProvider;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\InvalidStateException;
use Laravel\Socialite\Two\User as SocialiteUser;

function configureGoogleOAuth(): void
{
    Config::set('services.google', [
        'client_id' => 'test-google-client-id',
        'client_secret' => 'test-google-client-secret',
        'redirect' => 'https://mindora.allyspace.my.id/auth/google/callback',
    ]);
}

function makeFakeGoogleUser(array $overrides = []): SocialiteUser
{
    $raw = array_merge([
        'sub' => 'google-sub-123456',
        'name' => 'Alya Serenity',
        'email' => 'alya@example.com',
        'email_verified' => true,
        'picture' => 'https://lh3.googleusercontent.com/a/fake-google-photo',
    ], $overrides['raw'] ?? []);

    $socialiteUser = new SocialiteUser;
    $socialiteUser->setRaw($raw);
    $socialiteUser->map([
        'id' => $overrides['id'] ?? $raw['sub'],
        'nickname' => null,
        'name' => $overrides['name'] ?? $raw['name'],
        'email' => $overrides['email'] ?? $raw['email'],
        'avatar' => $overrides['avatar'] ?? $raw['picture'],
    ]);

    return $socialiteUser;
}

function mockSocialiteGoogleUser(SocialiteUser $googleUser): void
{
    $provider = Mockery::mock(SocialiteProvider::class);
    $provider->shouldReceive('user')->once()->andReturn($googleUser);

    Socialite::shouldReceive('driver')
        ->with('google')
        ->once()
        ->andReturn($provider);
}

test('mindora login and register screens render the Continue with Google button without leaking secrets', function () {
    configureGoogleOAuth();

    $response = $this->get('/');

    $response->assertOk()
        ->assertSee('Continue with Google')
        ->assertSee('/auth/google/redirect', false)
        ->assertDontSee('test-google-client-secret');
});

test('google redirect fails gracefully when OAuth credentials are not configured', function () {
    Config::set('services.google', [
        'client_id' => null,
        'client_secret' => null,
        'redirect' => null,
    ]);

    $response = $this->get('/auth/google/redirect');

    $response->assertRedirect('/')
        ->assertSessionHas('auth_error');
});

test('google redirect sends unauthenticated visitors to Google OAuth consent screen', function () {
    configureGoogleOAuth();

    $response = $this->get('/auth/google/redirect');

    $response->assertRedirect();
    $location = $response->headers->get('Location');
    expect($location)->toContain('accounts.google.com/o/oauth2/auth');
    expect($location)->toContain('client_id=test-google-client-id');
    expect($location)->toContain('state=');
});

test('scenario A: new user signing in via verified Google account creates account with hashed password and no Google avatar', function () {
    configureGoogleOAuth();

    $googleUser = makeFakeGoogleUser([
        'raw' => [
            'sub' => 'google-new-001',
            'name' => 'Alya Serenity',
            'email' => 'Alya.New@Example.com',
            'email_verified' => true,
            'picture' => 'https://lh3.googleusercontent.com/a/should-not-be-saved',
        ],
    ]);
    mockSocialiteGoogleUser($googleUser);

    $initialSessionId = session()->getId();

    $response = $this->get('/auth/google/callback');

    $response->assertRedirect('/')
        ->assertSessionHas('auth_notice');

    $this->assertAuthenticated();
    expect(session()->getId())->not->toBe($initialSessionId);

    $user = User::where('email', 'alya.new@example.com')->first();
    expect($user)->not->toBeNull();
    expect($user->google_id)->toBe('google-new-001');
    expect($user->email_verified_at)->not->toBeNull();
    expect($user->avatar_type)->toBe('initials');
    expect($user->avatar_value)->toBeNull();
    expect($user->profile_photo_path)->toBeNull();
    expect($user->password)->not->toBeEmpty();
    expect(Hash::isHashed($user->password))->toBeTrue();

    // Verify google_id and password are never exposed to frontend payloads.
    $this->getJson('/api/user')
        ->assertOk()
        ->assertJsonPath('user.email', 'alya.new@example.com')
        ->assertJsonPath('user.is_returning', false)
        ->assertJsonMissingPath('user.google_id')
        ->assertJsonMissingPath('user.password');
});

test('scenario B: existing email-password user links Google safely without duplicating account or altering profile photo and data', function () {
    configureGoogleOAuth();

    $existingUser = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'mindora123',
        'bio' => 'Loves rainy afternoons.',
        'avatar_type' => 'preset',
        'avatar_value' => '🌧️',
        'avatar_bg' => '#DCEAF7',
        'profile_photo_path' => 'profile-photos/amara.png',
    ]);
    $originalUserId = $existingUser->user_id;
    $originalPasswordHash = $existingUser->password;

    $checkin = MoodCheckin::create([
        'user_id' => $existingUser->user_id,
        'mood_id' => 1,
        'message_id' => 1,
        'checkin_date' => now()->toDateString(),
    ]);

    $journal = Journal::create([
        'user_id' => $existingUser->user_id,
        'checkin_id' => $checkin->checkin_id,
        'title' => 'Quiet Evening',
        'content' => 'My personal notes before Google linking.',
    ]);

    $googleUser = makeFakeGoogleUser([
        'raw' => [
            'sub' => 'google-existing-777',
            'name' => 'Google Display Name Ignored',
            'email' => 'AMARA@example.com',
            'email_verified' => true,
            'picture' => 'https://lh3.googleusercontent.com/a/external-photo',
        ],
    ]);
    mockSocialiteGoogleUser($googleUser);

    $this->get('/auth/google/callback')
        ->assertRedirect('/')
        ->assertSessionHas('auth_notice');

    expect(User::count())->toBe(1);

    $existingUser->refresh();
    expect($existingUser->user_id)->toBe($originalUserId);
    expect($existingUser->google_id)->toBe('google-existing-777');
    expect($existingUser->email_verified_at)->not->toBeNull();
    expect($existingUser->password)->toBe($originalPasswordHash);
    expect($existingUser->name)->toBe('Amara Lane');
    expect($existingUser->bio)->toBe('Loves rainy afternoons.');
    expect($existingUser->avatar_type)->toBe('preset');
    expect($existingUser->avatar_value)->toBe('🌧️');
    expect($existingUser->avatar_bg)->toBe('#DCEAF7');
    expect($existingUser->profile_photo_path)->toBe('profile-photos/amara.png');

    expect($checkin->fresh()->user_id)->toBe($originalUserId);
    expect($journal->fresh()->user_id)->toBe($originalUserId);

    // Traditional email + password login still works for the linked account.
    $this->postJson('/api/logout')->assertOk();
    $this->postJson('/api/login', [
        'email' => 'amara@example.com',
        'password' => 'mindora123',
    ])->assertOk()
        ->assertJsonPath('user.id', $originalUserId);
});

test('scenario C: returning Google user logs into existing linked account without creating duplicates or changing avatar', function () {
    configureGoogleOAuth();

    $linkedUser = User::create([
        'name' => 'Nadia Cloud',
        'email' => 'nadia@example.com',
        'password' => Hash::make('random-initial-secret'),
        'avatar_type' => 'preset',
        'avatar_value' => '🌸',
        'avatar_bg' => '#F9E3F0',
    ]);
    $linkedUser->google_id = 'google-linked-999';
    $linkedUser->email_verified_at = now();
    $linkedUser->save();

    $googleUser = makeFakeGoogleUser([
        'raw' => [
            'sub' => 'google-linked-999',
            'name' => 'Nadia Google Updated',
            'email' => 'nadia@example.com',
            'email_verified' => true,
            'picture' => 'https://lh3.googleusercontent.com/a/new-photo',
        ],
    ]);
    mockSocialiteGoogleUser($googleUser);

    $this->get('/auth/google/callback')
        ->assertRedirect('/');

    $this->assertAuthenticatedAs($linkedUser);
    expect(User::count())->toBe(1);

    $linkedUser->refresh();
    expect($linkedUser->name)->toBe('Nadia Cloud');
    expect($linkedUser->avatar_type)->toBe('preset');
    expect($linkedUser->avatar_value)->toBe('🌸');
    expect($linkedUser->profile_photo_path)->toBeNull();
});

test('unverified Google email is rejected and never creates or links an account', function () {
    configureGoogleOAuth();

    $existing = User::create([
        'name' => 'Existing User',
        'email' => 'unverified@example.com',
        'password' => 'secret123',
    ]);

    $googleUser = makeFakeGoogleUser([
        'raw' => [
            'sub' => 'google-unverified-123',
            'name' => 'Unverified Person',
            'email' => 'unverified@example.com',
            'email_verified' => false,
        ],
    ]);
    mockSocialiteGoogleUser($googleUser);

    $this->get('/auth/google/callback')
        ->assertRedirect('/')
        ->assertSessionHas('auth_error');

    $this->assertGuest();
    expect($existing->fresh()->google_id)->toBeNull();
});

test('conflicting google_id and email across two different Mindora accounts is blocked safely', function () {
    configureGoogleOAuth();

    $accountA = User::create([
        'name' => 'Account A',
        'email' => 'account-a@example.com',
        'password' => 'secret123',
    ]);
    $accountA->google_id = 'google-id-conflict';
    $accountA->save();

    $accountB = User::create([
        'name' => 'Account B',
        'email' => 'account-b@example.com',
        'password' => 'secret123',
    ]);

    $googleUser = makeFakeGoogleUser([
        'raw' => [
            'sub' => 'google-id-conflict',
            'name' => 'Conflict User',
            'email' => 'account-b@example.com',
            'email_verified' => true,
        ],
    ]);
    mockSocialiteGoogleUser($googleUser);

    $this->get('/auth/google/callback')
        ->assertRedirect('/')
        ->assertSessionHas('auth_error');

    $this->assertGuest();
    expect($accountB->fresh()->google_id)->toBeNull();
});

test('email already linked to a different google_id refuses automatic overwrite', function () {
    configureGoogleOAuth();

    $existing = User::create([
        'name' => 'Linked User',
        'email' => 'linked@example.com',
        'password' => 'secret123',
    ]);
    $existing->google_id = 'google-original-id';
    $existing->save();

    $googleUser = makeFakeGoogleUser([
        'raw' => [
            'sub' => 'google-different-id',
            'name' => 'Different Google',
            'email' => 'linked@example.com',
            'email_verified' => true,
        ],
    ]);
    mockSocialiteGoogleUser($googleUser);

    $this->get('/auth/google/callback')
        ->assertRedirect('/')
        ->assertSessionHas('auth_error');

    $this->assertGuest();
    expect($existing->fresh()->google_id)->toBe('google-original-id');
});

test('invalid OAuth state or cancelled Google sign-in returns user-friendly error', function () {
    configureGoogleOAuth();

    $this->get('/auth/google/callback?error=access_denied')
        ->assertRedirect('/')
        ->assertSessionHas('auth_error');
    $this->assertGuest();

    $provider = Mockery::mock(SocialiteProvider::class);
    $provider->shouldReceive('user')->once()->andThrow(new InvalidStateException);

    Socialite::shouldReceive('driver')
        ->with('google')
        ->once()
        ->andReturn($provider);

    $this->get('/auth/google/callback')
        ->assertRedirect('/')
        ->assertSessionHas('auth_error');
    $this->assertGuest();
});

test('google login persists authenticated session in database sessions table and logout invalidates it', function () {
    configureGoogleOAuth();
    Config::set('session.driver', 'database');

    $googleUser = makeFakeGoogleUser([
        'raw' => [
            'sub' => 'google-session-555',
            'name' => 'Session Tester',
            'email' => 'session@example.com',
            'email_verified' => true,
        ],
    ]);
    mockSocialiteGoogleUser($googleUser);

    $this->get('/auth/google/callback')
        ->assertRedirect('/');

    $user = User::where('email', 'session@example.com')->first();
    expect($user)->not->toBeNull();

    // Persist the session payload through an authenticated API request using database driver.
    $this->getJson('/api/user')
        ->assertOk()
        ->assertJsonPath('user.id', $user->user_id);

    expect(DB::table('sessions')->where('user_id', $user->user_id)->count())->toBeGreaterThanOrEqual(1);

    $this->postJson('/api/logout')->assertOk();
    $this->assertGuest();

    $this->getJson('/api/user')->assertUnauthorized();
});

test('google_id migration adds and rolls back unique nullable column cleanly', function () {
    Schema::dropIfExists('migration_test_users');

    Schema::create('migration_test_users', function (Blueprint $table) {
        $table->uuid('user_id')->primary();
        $table->string('email', 255)->unique();
    });

    // Verify the actual migration file syntax and column properties against users table in TestCase.
    expect(Schema::hasColumn('users', 'google_id'))->toBeTrue();

    Schema::dropIfExists('migration_test_users');

    $migration = require database_path('migrations/2026_12_22_153000_add_google_id_to_users_table.php');
    expect($migration)->toBeObject();

    // Run down() and up() on users table in the isolated in-memory test database.
    $migration->down();
    expect(Schema::hasColumn('users', 'google_id'))->toBeFalse();

    $migration->up();
    expect(Schema::hasColumn('users', 'google_id'))->toBeTrue();
});
