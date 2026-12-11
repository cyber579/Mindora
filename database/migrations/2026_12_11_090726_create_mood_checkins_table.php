<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('mood_checkins', function (Blueprint $table) {
            $table->uuid('checkin_id')->primary();

            $table->uuid('user_id');
            $table->unsignedBigInteger('mood_id');
            $table->unsignedBigInteger('message_id');

            $table->date('checkin_date');
            $table->timestamps();

            // One mood check-in per user per day
            $table->unique(['user_id', 'checkin_date']);
            $table->unique(['checkin_id', 'user_id']);

            // Foreign keys
            $table->foreign('user_id')
                ->references('user_id')
                ->on('users')
                ->cascadeOnDelete();

            $table->foreign('mood_id')
                ->references('mood_id')
                ->on('moods')
                ->restrictOnDelete();

            $table->foreign('message_id')
                ->references('message_id')
                ->on('motivational_messages')
                ->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mood_checkins');
    }
};