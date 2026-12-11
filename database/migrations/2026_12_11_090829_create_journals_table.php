<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('journals', function (Blueprint $table) {
            $table->uuid('journal_id')->primary();

            $table->uuid('user_id');
            $table->uuid('checkin_id')->nullable();

            $table->string('title', 255);
            $table->text('content');

            $table->timestamps();

            // Foreign keys
            $table->foreign('user_id')
                ->references('user_id')
                ->on('users')
                ->cascadeOnDelete();

            $table->foreign('checkin_id')
                ->references('checkin_id')
                ->on('mood_checkins')
                ->nullOnDelete();   
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('journals');
    }
};