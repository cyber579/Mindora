<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MoodCheckin;
use App\Support\UserTimezone;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class StatisticsController extends Controller
{
    /**
     * Discrete Y-axis category positions used solely for chart visualization across
     * all six moods (not a psychological value judgement).
     */
    private const MOOD_CHART_POSITIONS = [
        'angry' => 0,
        'sad' => 1,
        'tired' => 2,
        'neutral' => 3,
        'good' => 4,
        'happy' => 5,
    ];

    private const MOOD_ID_TO_KEY = [
        1 => 'happy',
        2 => 'good',
        3 => 'neutral',
        4 => 'tired',
        5 => 'sad',
        6 => 'angry',
    ];

    /**
     * Dynamically calculate mood statistics from the authenticated user's
     * mood_checkins records only (never counting journals).
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'period' => ['nullable', 'integer', 'in:7,30,90'],
        ]);

        $periodDays = (int) ($validated['period'] ?? 30);
        $timezone = UserTimezone::resolve($request);
        $todayDate = UserTimezone::todayDate($request);
        $cutoffDate = CarbonImmutable::now($timezone)->subDays($periodDays - 1)->toDateString();

        $checkins = MoodCheckin::with('mood')
            ->where('user_id', $request->user()->user_id)
            ->whereDate('checkin_date', '>=', $cutoffDate)
            ->whereDate('checkin_date', '<=', $todayDate)
            ->orderBy('checkin_date')
            ->orderBy('created_at')
            ->get();

        $counts = [
            'happy' => 0,
            'good' => 0,
            'neutral' => 0,
            'tired' => 0,
            'sad' => 0,
            'angry' => 0,
        ];

        $trend = [];

        foreach ($checkins as $checkin) {
            $moodName = $checkin->mood?->mood_name ?? 'Neutral';
            $moodKey = self::MOOD_ID_TO_KEY[(int) $checkin->mood_id] ?? Str::lower($moodName);

            if (array_key_exists($moodKey, $counts)) {
                $counts[$moodKey] += 1;
            }

            $categoryIndex = self::MOOD_CHART_POSITIONS[$moodKey] ?? 3;

            $trend[] = [
                'date' => $checkin->checkin_date?->toDateString() ?? (string) $checkin->checkin_date,
                'mood_id' => $checkin->mood_id,
                'mood' => $moodKey,
                'mood_name' => $moodName,
                'mood_emoji' => $checkin->mood?->mood_emoji,
                'category_index' => $categoryIndex,
                'score' => $categoryIndex,
            ];
        }

        $totalCheckins = $checkins->count();
        $topMoodKey = null;
        $topMoodCount = 0;

        foreach ($counts as $moodKey => $count) {
            if ($count > $topMoodCount) {
                $topMoodCount = $count;
                $topMoodKey = $moodKey;
            }
        }

        $positiveCount = $counts['happy'] + $counts['good'];
        $positiveShare = $totalCheckins > 0
            ? (int) round(($positiveCount / $totalCheckins) * 100)
            : 0;

        return response()->json([
            'period' => $periodDays,
            'total_checkins' => $totalCheckins,
            'counts' => $counts,
            'top_mood' => $topMoodKey ? [
                'key' => $topMoodKey,
                'mood_name' => ucfirst($topMoodKey),
                'count' => $topMoodCount,
                'percentage' => (int) round(($topMoodCount / $totalCheckins) * 100),
            ] : null,
            'positive_count' => $positiveCount,
            'positive_share' => $positiveShare,
            'trend' => $trend,
            'category_positions' => self::MOOD_CHART_POSITIONS,
            'scores' => self::MOOD_CHART_POSITIONS,
        ]);
    }
}
