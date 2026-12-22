<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class MotivationalMessageSeeder extends Seeder
{
    public function run(): void
    {
        $messagesByMood = [
            'Happy' => [
                'Let yourself enjoy this moment. You deserve to appreciate the good things.',
                'Warmth like this is worth savoring. Notice what brought a smile to your day.',
                'Hold onto what feels light today, even if it came in a small moment.',
                'Joy does not have to be huge to matter. Let yourself feel grateful for right now.',
                "May today's bright energy stay gently with you into tomorrow.",
                'You are allowed to smile freely and enjoy a good day without overthinking it.',
            ],
            'Good' => [
                'Small moments of peace are worth celebrating, too.',
                'Steady, gentle days build a strong foundation for your wellbeing.',
                'A calm, comfortable day is something quiet worth appreciating.',
                'Feeling okay is a meaningful place to be. Keep moving at your own comfortable pace.',
                'Notice what helped today feel steady, and carry that kindness forward.',
                'Not every good day needs fireworks; quiet comfort counts just as much.',
            ],
            'Neutral' => [
                "You don't have to feel anything extraordinary today. Just being here is enough.",
                'An ordinary, unhurried day can still be a meaningful pause for your mind.',
                'Some days are simply quiet in-between spaces, and that is completely okay.',
                'You do not need to force a strong feeling today. Simply noticing where you are is enough.',
                'Neutral days give your mind room to breathe without extra pressure.',
                'Taking life one steady step at a time is more than enough today.',
            ],
            'Tired' => [
                'Rest is part of healing, not a reward you have to earn. Be gentle with your pace today.',
                'It is okay to slow down when your energy feels low. Give yourself permission to pause.',
                'When your energy is thin, doing less is a wise and caring choice.',
                'Let yourself set down anything that can wait until you feel rested.',
                'Fatigue is your body asking for quiet care, not a sign that you are falling behind.',
                'Even a few slow, quiet minutes of rest can soften a draining day.',
            ],
            'Sad' => [
                "It's okay to have difficult days. Give yourself the space and kindness you need.",
                'Heavy feelings do not need to be rushed away. Take one gentle breath at a time.',
                'You do not have to hide a heavy heart or pretend to feel okay today.',
                'Even when today feels tender and slow, you deserve patience and warmth.',
                'Sadness needs room, not a deadline. Be gentle with yourself right now.',
                'If all you can do today is get through the day gently, that is already enough.',
            ],
            'Angry' => [
                "It's okay to feel angry. Give yourself permission to understand what crossed your boundary.",
                "You don't have to respond to everything immediately. Take your time before answering.",
                'Your feelings are valid, and you deserve calm and peace too.',
                "It's okay to step away from whatever is draining or hurting you right now.",
                'You can acknowledge your anger honestly without letting it decide your next step.',
                'Give yourself room to breathe and cool down before deciding what comes next.',
            ],
        ];

        $moodIdsByName = DB::table('moods')
            ->pluck('mood_id', 'mood_name')
            ->all();

        foreach ($messagesByMood as $moodName => $contents) {
            $moodId = $moodIdsByName[$moodName] ?? null;
            if (! $moodId) {
                continue;
            }

            foreach ($contents as $content) {
                $exists = DB::table('motivational_messages')
                    ->where('mood_id', $moodId)
                    ->where('message_content', $content)
                    ->exists();

                if (! $exists) {
                    DB::table('motivational_messages')->insert([
                        'mood_id' => $moodId,
                        'message_content' => $content,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
        }
    }
}
