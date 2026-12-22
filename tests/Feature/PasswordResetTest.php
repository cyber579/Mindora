<?php

use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;

test('forgot password creates reset token and sends notification with password.reset URL', function () {
    Notification::fake();

    $user = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'old-password-123',
    ]);

    $response = $this->postJson('/api/forgot-password', [
        'email' => 'AMARA@example.com',
    ]);

    $response->assertOk()
        ->assertJsonStructure(['message']);

    $tokenRow = DB::table('password_reset_tokens')
        ->where('email', 'amara@example.com')
        ->first();

    expect($tokenRow)->not->toBeNull();
    expect($tokenRow->token)->not->toBeEmpty();

    Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $notification) use ($user) {
        $mail = $notification->toMail($user);
        $expectedUrl = url(route('password.reset', [
            'token' => $notification->token,
            'email' => 'amara@example.com',
        ], false));

        return $mail->actionUrl === $expectedUrl;
    });
});

test('forgot password for unregistered email returns safe identical response without sending email', function () {
    Notification::fake();

    $registeredUser = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'old-password-123',
    ]);

    $registeredResponse = $this->postJson('/api/forgot-password', [
        'email' => 'amara@example.com',
    ])->assertOk();

    Notification::fake();

    $unregisteredResponse = $this->postJson('/api/forgot-password', [
        'email' => 'missing@example.com',
    ])->assertOk();

    expect($unregisteredResponse->json('message'))
        ->toBe($registeredResponse->json('message'));

    Notification::assertNothingSent();
    expect(DB::table('password_reset_tokens')->where('email', 'missing@example.com')->exists())->toBeFalse();
    expect($registeredUser->fresh())->not->toBeNull();
});

test('password.reset route generates URL and renders Mindora reset password view', function () {
    $url = route('password.reset', [
        'token' => 'sample-token-123',
        'email' => 'amara@example.com',
    ]);

    expect($url)->toContain('/reset-password/sample-token-123');
    expect($url)->toContain('email=amara%40example.com');

    $this->get($url)
        ->assertOk()
        ->assertSee('Create New Password')
        ->assertSee('name="token"', false)
        ->assertSee('value="sample-token-123"', false)
        ->assertSee('value="amara@example.com"', false)
        ->assertSee('name="_token"', false);
});

test('password reset succeeds with valid token, hashes password, deletes token, fires event, and allows login', function () {
    Event::fake([PasswordReset::class]);
    Notification::fake();

    $user = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'old-password-123',
    ]);

    $this->postJson('/api/forgot-password', [
        'email' => 'amara@example.com',
    ])->assertOk();

    $capturedToken = null;
    Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $notification) use (&$capturedToken) {
        $capturedToken = $notification->token;

        return true;
    });

    expect($capturedToken)->not->toBeNull();

    $resetResponse = $this->post('/reset-password', [
        'token' => $capturedToken,
        'email' => 'amara@example.com',
        'password' => 'new-secure-password',
        'password_confirmation' => 'new-secure-password',
    ]);

    $resetResponse->assertRedirect('/')
        ->assertSessionHas('auth_notice');

    Event::assertDispatched(PasswordReset::class, function (PasswordReset $event) use ($user) {
        return $event->user->user_id === $user->user_id;
    });

    $user->refresh();
    expect($user->password)->not->toBe('new-secure-password');
    expect(Hash::isHashed($user->password))->toBeTrue();
    expect(Hash::check('new-secure-password', $user->password))->toBeTrue();
    expect(Hash::check('old-password-123', $user->password))->toBeFalse();

    // Token must be deleted and cannot be reused.
    expect(DB::table('password_reset_tokens')->where('email', 'amara@example.com')->exists())->toBeFalse();

    $this->from("/reset-password/{$capturedToken}?email=amara@example.com")
        ->post('/reset-password', [
            'token' => $capturedToken,
            'email' => 'amara@example.com',
            'password' => 'another-password-123',
            'password_confirmation' => 'another-password-123',
        ])
        ->assertRedirect("/reset-password/{$capturedToken}?email=amara@example.com")
        ->assertSessionHasErrors(['email']);

    // Old password is rejected; new password succeeds via normal login.
    $this->postJson('/api/login', [
        'email' => 'amara@example.com',
        'password' => 'old-password-123',
    ])->assertUnprocessable();

    $this->postJson('/api/login', [
        'email' => 'amara@example.com',
        'password' => 'new-secure-password',
    ])->assertOk()
        ->assertJsonPath('user.email', 'amara@example.com');
});

test('invalid reset token is rejected without changing password', function () {
    $user = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'original-pass-123',
    ]);
    $originalHash = $user->password;

    Password::createToken($user);

    $this->from('/reset-password/wrong-token?email=amara@example.com')
        ->post('/reset-password', [
            'token' => 'wrong-token',
            'email' => 'amara@example.com',
            'password' => 'hijack-pass-123',
            'password_confirmation' => 'hijack-pass-123',
        ])
        ->assertRedirect('/reset-password/wrong-token?email=amara@example.com')
        ->assertSessionHasErrors(['email']);

    expect($user->fresh()->password)->toBe($originalHash);
});

test('expired reset token is rejected without changing password', function () {
    $user = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'original-pass-123',
    ]);
    $originalHash = $user->password;

    $token = Password::createToken($user);
    $expireMinutes = (int) config('auth.passwords.users.expire', 60);

    DB::table('password_reset_tokens')
        ->where('email', 'amara@example.com')
        ->update([
            'created_at' => now()->subMinutes($expireMinutes + 5),
        ]);

    $this->from("/reset-password/{$token}?email=amara@example.com")
        ->post('/reset-password', [
            'token' => $token,
            'email' => 'amara@example.com',
            'password' => 'new-pass-after-expiry',
            'password_confirmation' => 'new-pass-after-expiry',
        ])
        ->assertRedirect("/reset-password/{$token}?email=amara@example.com")
        ->assertSessionHasErrors(['email']);

    expect($user->fresh()->password)->toBe($originalHash);
});

test('reset password validates minimum length and confirmation match', function () {
    $user = User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'original-pass-123',
    ]);
    $token = Password::createToken($user);

    $this->from("/reset-password/{$token}?email=amara@example.com")
        ->post('/reset-password', [
            'token' => $token,
            'email' => 'amara@example.com',
            'password' => '123',
            'password_confirmation' => '456',
        ])
        ->assertRedirect("/reset-password/{$token}?email=amara@example.com")
        ->assertSessionHasErrors(['password']);
});
