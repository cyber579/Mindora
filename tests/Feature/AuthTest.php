<?php

use App\Models\User;
use Illuminate\Support\Facades\Hash;

test('users can register and access protected user endpoint', function () {
    $response = $this->postJson('/api/register', [
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'mindora123',
        'password_confirmation' => 'mindora123',
    ]);

    $response->assertCreated()
        ->assertJsonPath('user.name', 'Amara Lane')
        ->assertJsonPath('user.email', 'amara@example.com')
        ->assertJsonPath('user.is_returning', false)
        ->assertJsonMissingPath('user.password');

    $user = User::where('email', 'amara@example.com')->first();
    expect($user)->not->toBeNull();
    expect(Hash::check('mindora123', $user->password))->toBeTrue();

    $this->getJson('/api/user')
        ->assertOk()
        ->assertJsonPath('user.id', $user->user_id);
});

test('registration rejects duplicate email', function () {
    User::create([
        'name' => 'Existing User',
        'email' => 'taken@example.com',
        'password' => 'secret123',
    ]);

    $this->postJson('/api/register', [
        'name' => 'Another User',
        'email' => 'TAKEN@example.com',
        'password' => 'secret123',
        'password_confirmation' => 'secret123',
    ])->assertUnprocessable()
        ->assertJsonValidationErrors(['email']);
});

test('users can login with valid credentials and invalid credentials are rejected', function () {
    User::create([
        'name' => 'Amara Lane',
        'email' => 'amara@example.com',
        'password' => 'mindora123',
    ]);

    $this->postJson('/api/login', [
        'email' => 'amara@example.com',
        'password' => 'wrong-password',
    ])->assertUnprocessable();

    $this->postJson('/api/login', [
        'email' => 'amara@example.com',
        'password' => 'mindora123',
        'remember' => true,
    ])->assertOk()
        ->assertJsonPath('user.is_returning', true)
        ->assertJsonMissingPath('user.password');
});

test('login throttles repeated failed attempts', function () {
    User::create([
        'name' => 'Throttle User',
        'email' => 'throttle@example.com',
        'password' => 'correct-pass',
    ]);

    for ($i = 0; $i < 5; $i++) {
        $this->postJson('/api/login', [
            'email' => 'throttle@example.com',
            'password' => 'bad-pass',
        ])->assertUnprocessable();
    }

    $this->postJson('/api/login', [
        'email' => 'throttle@example.com',
        'password' => 'bad-pass',
    ])->assertStatus(429);
});

test('users can logout and protected endpoints return 401 when unauthenticated', function () {
    $this->getJson('/api/user')->assertUnauthorized();

    $user = User::create([
        'name' => 'Logout Tester',
        'email' => 'logout@example.com',
        'password' => 'secret123',
    ]);

    $this->actingAs($user)
        ->postJson('/api/logout')
        ->assertOk();

    $this->getJson('/api/user')->assertUnauthorized();
});
