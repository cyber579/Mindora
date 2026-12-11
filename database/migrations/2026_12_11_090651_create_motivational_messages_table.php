<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('motivational_messages', function (Blueprint $table) {
            $table->id('message_id');

            $table->unsignedBigInteger('mood_id');
            $table->text('message_content');

            $table->timestamps();

            $table->foreign('mood_id')
                ->references('mood_id')
                ->on('moods')
                ->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('motivational_messages');
    }
};