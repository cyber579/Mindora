<?php

use Database\Seeders\MoodSeeder;
use Database\Seeders\MotivationalMessageSeeder;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Menambahkan mood Angry dan memperluas pesan motivasi menjadi 36 entri secara idempoten
     * tanpa mengubah mood atau data check-in yang sudah ada.
     */
    public function up(): void
    {
        (new MoodSeeder)->run();
        (new MotivationalMessageSeeder)->run();
    }

    public function down(): void
    {
        // Pertahankan data mood dan pesan agar relasi foreign-key mood_checkins tetap utuh.
    }
};
