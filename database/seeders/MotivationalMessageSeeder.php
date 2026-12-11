<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class MotivationalMessageSeeder extends Seeder
{
    public function run(): void
    {
        $messages = [
            // Happy
            [
                'message_id' => 1,
                'mood_id' => 1,
                'message_content' => 'Let yourself enjoy this moment. You deserve to appreciate the good things.',
            ],
            [
                'message_id' => 2,
                'mood_id' => 1,
                'message_content' => 'Warmth like this is worth savoring. Notice what brought a smile to your day.',
            ],

            // Good
            [
                'message_id' => 3,
                'mood_id' => 2,
                'message_content' => 'Small moments of peace are worth celebrating, too.',
            ],
            [
                'message_id' => 4,
                'mood_id' => 2,
                'message_content' => 'Steady, gentle days build a strong foundation for your wellbeing.',
            ],

            // Neutral
            [
                'message_id' => 5,
                'mood_id' => 3,
                'message_content' => "You don't have to feel anything extraordinary today. Just being here is enough.",
            ],
            [
                'message_id' => 6,
                'mood_id' => 3,
                'message_content' => 'An ordinary, unhurried day can still be a meaningful pause for your mind.',
            ],

            // Tired
            [
                'message_id' => 7,
                'mood_id' => 4,
                'message_content' => 'Rest is part of healing, not a reward you have to earn. Be gentle with your pace today.',
            ],
            [
                'message_id' => 8,
                'mood_id' => 4,
                'message_content' => 'It is okay to slow down when your energy feels low. Give yourself permission to pause.',
            ],

            // Sad
            [
                'message_id' => 9,
                'mood_id' => 5,
                'message_content' => "It's okay to have difficult days. Give yourself the space and kindness you need.",
            ],
            [
                'message_id' => 10,
                'mood_id' => 5,
                'message_content' => 'Heavy feelings do not need to be rushed away. Take one gentle breath at a time.',
            ],
        ];

        foreach ($messages as $message) {
            DB::table('motivational_messages')->updateOrInsert(
                ['message_id' => $message['message_id']],
                $message
            );
        }
    }
}