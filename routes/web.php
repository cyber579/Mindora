<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\HistoryController;
use App\Http\Controllers\Api\JournalController;
use App\Http\Controllers\Api\MoodController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\StatisticsController;
use App\Http\Controllers\Auth\GoogleAuthController;
use App\Http\Middleware\ResolveUserTimezone;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('mindora');
});

Route::prefix('auth/google')->group(function () {
    Route::get('/redirect', [GoogleAuthController::class, 'redirect'])->name('auth.google.redirect');
    Route::get('/callback', [GoogleAuthController::class, 'callback'])->name('auth.google.callback');
});

Route::get('/reset-password/{token}', [AuthController::class, 'showResetPasswordForm'])
    ->name('password.reset');
Route::post('/reset-password', [AuthController::class, 'resetPassword'])
    ->name('password.update');

Route::prefix('api')->middleware(ResolveUserTimezone::class)->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);

    Route::middleware('auth')->group(function () {
        Route::get('/user', [AuthController::class, 'user']);

        // Mood & check-in harian
        Route::get('/moods', [MoodController::class, 'moods']);
        Route::get('/mood-checkins', [MoodController::class, 'index']);
        Route::get('/mood-checkins/today', [MoodController::class, 'today']);
        Route::post('/mood-checkins', [MoodController::class, 'store']);
        Route::delete('/mood-checkins/{checkin}', [MoodController::class, 'destroy']);

        // Jurnal
        Route::get('/journals', [JournalController::class, 'index']);
        Route::get('/journals/{journal}', [JournalController::class, 'show']);
        Route::post('/journals', [JournalController::class, 'store']);
        Route::put('/journals/{journal}', [JournalController::class, 'update']);
        Route::delete('/journals/{journal}', [JournalController::class, 'destroy']);

        // Riwayat & Statistik
        Route::get('/history', [HistoryController::class, 'index']);
        Route::get('/statistics', [StatisticsController::class, 'index']);

        // Profil pengguna
        Route::get('/profile', [ProfileController::class, 'show']);
        Route::put('/profile', [ProfileController::class, 'update']);
    });
});
