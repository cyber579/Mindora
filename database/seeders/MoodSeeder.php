<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class MoodSeeder extends Seeder
{
    public function run(): void
    {
        $moods = [
            [
                'mood_id' => 1,
                'mood_name' => 'Happy',
                'mood_emoji' => '😄',
                'description' => 'Lighthearted, joyful, and grateful for the moment.',
            ],
            [
                'mood_id' => 2,
                'mood_name' => 'Good',
                'mood_emoji' => '🙂',
                'description' => 'Calm, steady, and quietly at ease with today.',
            ],
            [
                'mood_id' => 3,
                'mood_name' => 'Neutral',
                'mood_emoji' => '😐',
                'description' => 'Quiet, reflective, or simply taking things as they come.',
            ],
            [
                'mood_id' => 4,
                'mood_name' => 'Tired',
                'mood_emoji' => '😔',
                'description' => 'Low on energy, sleepy, or needing quiet rest.',
            ],
            [
                'mood_id' => 5,
                'mood_name' => 'Sad',
                'mood_emoji' => '😢',
                'description' => 'Heavy, tender, or needing extra kindness right now.',
            ],
        ];

        foreach ($moods as $mood) {
            DB::table('moods')->updateOrInsert(
                ['mood_id' => $mood['mood_id']],
                $mood
            );
        }
    }
}