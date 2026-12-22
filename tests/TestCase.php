<?php

namespace Tests;

use Database\Seeders\MoodSeeder;
use Database\Seeders\MotivationalMessageSeeder;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->setUpIsolatedTestingSchema();
    }

    /**
     * Creates the Mindora schema inside the isolated SQLite :memory: test
     * database without touching mindora_db or running migration commands.
     */
    protected function setUpIsolatedTestingSchema(): void
    {
        if (config('database.default') !== 'sqlite' || config('database.connections.sqlite.database') !== ':memory:') {
            return;
        }

        // Enable foreign keys in SQLite so cascade/nullOnDelete behave like MySQL.
        DB::statement('PRAGMA foreign_keys = ON');

        if (Schema::hasTable('users')) {
            return;
        }

        Schema::create('users', function (Blueprint $table) {
            $table->uuid('user_id')->primary();
            $table->string('name', 100);
            $table->string('email', 255)->unique();
            $table->string('google_id', 255)->nullable()->unique();
            $table->timestamp('email_verified_at')->nullable();
            $table->string('password');
            $table->string('bio', 180)->nullable();
            $table->string('avatar_type', 20)->default('initials');
            $table->string('avatar_value', 255)->nullable();
            $table->string('avatar_bg', 20)->nullable();
            $table->string('profile_photo_path')->nullable();
            $table->rememberToken();
            $table->timestamps();
        });

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->uuid('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });

        Schema::create('moods', function (Blueprint $table) {
            $table->id('mood_id');
            $table->string('mood_name', 50)->unique();
            $table->string('mood_emoji', 20);
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('motivational_messages', function (Blueprint $table) {
            $table->id('message_id');
            $table->unsignedBigInteger('mood_id');
            $table->text('message_content');
            $table->timestamps();

            $table->foreign('mood_id')->references('mood_id')->on('moods')->cascadeOnDelete();
        });

        Schema::create('mood_checkins', function (Blueprint $table) {
            $table->uuid('checkin_id')->primary();
            $table->uuid('user_id');
            $table->unsignedBigInteger('mood_id');
            $table->unsignedBigInteger('message_id');
            $table->date('checkin_date');
            $table->timestamps();

            $table->unique(['user_id', 'checkin_date']);
            $table->foreign('user_id')->references('user_id')->on('users')->cascadeOnDelete();
            $table->foreign('mood_id')->references('mood_id')->on('moods')->restrictOnDelete();
            $table->foreign('message_id')->references('message_id')->on('motivational_messages')->restrictOnDelete();
        });

        Schema::create('journals', function (Blueprint $table) {
            $table->uuid('journal_id')->primary();
            $table->uuid('user_id');
            $table->uuid('checkin_id')->nullable();
            $table->string('title', 255);
            $table->text('content');
            $table->timestamps();

            $table->foreign('user_id')->references('user_id')->on('users')->cascadeOnDelete();
            $table->foreign('checkin_id')->references('checkin_id')->on('mood_checkins')->nullOnDelete();
        });

        // Mirror the MySQL journal ownership triggers inside SQLite test DB.
        DB::unprepared("
            CREATE TRIGGER check_journal_owner_before_insert
            BEFORE INSERT ON journals
            FOR EACH ROW
            WHEN NEW.checkin_id IS NOT NULL
            BEGIN
                SELECT RAISE(ABORT, 'Journal and mood check-in must belong to the same user.')
                WHERE NOT EXISTS (
                    SELECT 1 FROM mood_checkins
                    WHERE checkin_id = NEW.checkin_id AND user_id = NEW.user_id
                );
            END;
        ");

        DB::unprepared("
            CREATE TRIGGER check_journal_owner_before_update
            BEFORE UPDATE ON journals
            FOR EACH ROW
            WHEN NEW.checkin_id IS NOT NULL
            BEGIN
                SELECT RAISE(ABORT, 'Journal and mood check-in must belong to the same user.')
                WHERE NOT EXISTS (
                    SELECT 1 FROM mood_checkins
                    WHERE checkin_id = NEW.checkin_id AND user_id = NEW.user_id
                );
            END;
        ");

        (new MoodSeeder())->run();
        (new MotivationalMessageSeeder())->run();
    }
}
