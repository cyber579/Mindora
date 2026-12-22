<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Mood;
use App\Models\MoodCheckin;
use App\Models\MotivationalMessage;
use App\Support\UserTimezone;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class MoodController extends Controller
{
    /**
     * Format a MoodCheckin model (with mood and motivationalMessage loaded)
     * into a consistent frontend payload.
     */
    public static function formatCheckin(MoodCheckin $checkin): array
    {
        $mood = $checkin->mood;
        $message = $checkin->motivationalMessage;

        return [
            'id' => $checkin->checkin_id,
            'checkin_id' => $checkin->checkin_id,
            'user_id' => $checkin->user_id,
            'mood_id' => $checkin->mood_id,
            'mood' => $mood ? Str::lower($mood->mood_name) : null,
            'mood_name' => $mood?->mood_name,
            'db_emoji' => $mood?->mood_emoji,
            'message_id' => $checkin->message_id,
            'motivationalMessage' => $message?->message_content ?? '',
            'date' => $checkin->checkin_date?->toDateString() ?? (string) $checkin->checkin_date,
            'checkin_date' => $checkin->checkin_date?->toDateString() ?? (string) $checkin->checkin_date,
            'created_at' => $checkin->created_at?->toISOString(),
        ];
    }

    /**
     * Return all mood categories stored in MySQL.
     */
    public function moods(): JsonResponse
    {
        $moods = Mood::orderBy('mood_id')->get()->map(function (Mood $mood) {
            return [
                'mood_id' => $mood->mood_id,
                'key' => Str::lower($mood->mood_name),
                'mood_name' => $mood->mood_name,
                'db_emoji' => $mood->mood_emoji,
                'description' => $mood->description,
            ];
        });

        return response()->json([
            'moods' => $moods,
        ]);
    }

    /**
     * Return all mood check-ins belonging to the authenticated user.
     */
    public function index(Request $request): JsonResponse
    {
        $checkins = MoodCheckin::with(['mood', 'motivationalMessage'])
            ->where('user_id', $request->user()->user_id)
            ->orderByDesc('checkin_date')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (MoodCheckin $item) => self::formatCheckin($item));

        return response()->json([
            'checkins' => $checkins,
            'today_date' => UserTimezone::todayDate($request),
        ]);
    }

    /**
     * Return today's check-in for the authenticated user, or null if not yet checked in.
     */
    public function today(Request $request): JsonResponse
    {
        $todayDate = UserTimezone::todayDate($request);

        $checkin = MoodCheckin::with(['mood', 'motivationalMessage'])
            ->where('user_id', $request->user()->user_id)
            ->whereDate('checkin_date', $todayDate)
            ->first();

        return response()->json([
            'checkin' => $checkin ? self::formatCheckin($checkin) : null,
            'today_date' => $todayDate,
        ]);
    }

    /**
     * Create today's mood check-in for the authenticated user (max 1 per day).
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'mood_id' => ['nullable', 'integer', 'exists:moods,mood_id'],
            'mood' => ['nullable', 'string', 'max:50'],
        ]);

        $mood = null;
        if (! empty($validated['mood_id'])) {
            $mood = Mood::find($validated['mood_id']);
        } elseif (! empty($validated['mood'])) {
            $needle = Str::lower(trim($validated['mood']));
            $mood = Mood::get()->first(
                fn (Mood $candidate) => Str::lower($candidate->mood_name) === $needle
            );
        }

        if (! $mood) {
            return response()->json([
                'message' => 'Please select a valid mood category.',
                'errors' => [
                    'mood' => ['Please select a valid mood category.'],
                ],
            ], 422);
        }

        $userId = $request->user()->user_id;
        $todayDate = UserTimezone::todayDate($request);

        $existingToday = MoodCheckin::with(['mood', 'motivationalMessage'])
            ->where('user_id', $userId)
            ->whereDate('checkin_date', $todayDate)
            ->first();

        if ($existingToday) {
            return response()->json([
                'message' => "You have already completed today's mood check-in.",
                'checkin' => self::formatCheckin($existingToday),
            ], 409);
        }

        $motivationalMessage = $this->selectMotivationalMessage($userId, $mood->mood_id);

        if (! $motivationalMessage) {
            return response()->json([
                'message' => 'No motivational message is available for the selected mood.',
            ], 422);
        }

        try {
            $checkin = DB::transaction(function () use ($userId, $mood, $motivationalMessage, $todayDate) {
                return MoodCheckin::create([
                    'user_id' => $userId,
                    'mood_id' => $mood->mood_id,
                    'message_id' => $motivationalMessage->message_id,
                    'checkin_date' => $todayDate,
                ]);
            });
        } catch (UniqueConstraintViolationException) {
            $raceExisting = MoodCheckin::with(['mood', 'motivationalMessage'])
                ->where('user_id', $userId)
                ->whereDate('checkin_date', $todayDate)
                ->first();

            return response()->json([
                'message' => "You have already completed today's mood check-in.",
                'checkin' => $raceExisting ? self::formatCheckin($raceExisting) : null,
            ], 409);
        }

        $checkin->load(['mood', 'motivationalMessage']);

        return response()->json([
            'message' => "Today's mood check-in saved.",
            'checkin' => self::formatCheckin($checkin),
        ], 201);
    }

    /**
     * Delete a check-in owned by the authenticated user while preserving journals.
     */
    public function destroy(Request $request, MoodCheckin $checkin): JsonResponse
    {
        if ($checkin->user_id !== $request->user()->user_id) {
            return response()->json([
                'message' => 'You are not authorized to delete this mood check-in.',
            ], 403);
        }

        $checkin->delete();

        return response()->json([
            'message' => 'Mood check-in deleted.',
        ]);
    }

    /**
     * Select an eligible motivational message for the mood while avoiding
     * repeating messages shown in the user's most recent 5 check-ins.
     */
    private function selectMotivationalMessage(string $userId, int $moodId): ?MotivationalMessage
    {
        $eligibleMessages = MotivationalMessage::where('mood_id', $moodId)
            ->orderBy('message_id')
            ->get();

        if ($eligibleMessages->isEmpty()) {
            return null;
        }

        if ($eligibleMessages->count() === 1) {
            return $eligibleMessages->first();
        }

        try {
            $recentMessageIds = MoodCheckin::where('user_id', $userId)
                ->orderByDesc('checkin_date')
                ->orderByDesc('created_at')
                ->limit(5)
                ->pluck('message_id')
                ->all();

            $freshMessages = $eligibleMessages->reject(
                fn (MotivationalMessage $message) => in_array($message->message_id, $recentMessageIds, true)
            );

            if ($freshMessages->isNotEmpty()) {
                return $freshMessages->random();
            }

            // All eligible messages appeared in the recent window: pick the least
            // recently shown message for this specific user.
            $eligibleIds = $eligibleMessages->pluck('message_id')->all();
            $historyOrder = MoodCheckin::where('user_id', $userId)
                ->whereIn('message_id', $eligibleIds)
                ->orderByDesc('checkin_date')
                ->orderByDesc('created_at')
                ->pluck('message_id')
                ->all();

            $lastSeenRank = [];
            foreach ($historyOrder as $index => $messageId) {
                if (! array_key_exists($messageId, $lastSeenRank)) {
                    $lastSeenRank[$messageId] = $index;
                }
            }

            return $eligibleMessages
                ->sortByDesc(fn (MotivationalMessage $message) => $lastSeenRank[$message->message_id] ?? PHP_INT_MAX)
                ->first();
        } catch (\Throwable) {
            // Never block a valid mood check-in if anti-repetition lookup fails.
            return $eligibleMessages->first();
        }
    }
}
