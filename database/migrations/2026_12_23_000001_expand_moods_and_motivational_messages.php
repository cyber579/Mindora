<?php

use Database\Seeders\MoodSeeder;
use Database\Seeders\MotivationalMessageSeeder;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Idempotently add the Angry mood category and expand motivational
     * messages to 36 entries without altering existing moods or check-ins.
     */
    public function up(): void
    {
        (new MoodSeeder)->run();
        (new MotivationalMessageSeeder)->run();
    }

    public function down(): void
    {
        // Intentionally preserve mood and motivational message records to avoid
        // breaking existing mood_checkins foreign-key references.
    }
};
