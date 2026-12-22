<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Journal;
use App\Models\MoodCheckin;
use App\Support\UserTimezone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class JournalController extends Controller
{
    /**
     * Format a Journal model into the structure expected by Mindora's frontend.
     */
    private function formatJournal(Journal $journal, string $timezone = UserTimezone::FALLBACK): array
    {
        return [
            'id' => $journal->journal_id,
            'journal_id' => $journal->journal_id,
            'user_id' => $journal->user_id,
            'checkin_id' => $journal->checkin_id,
            'title' => $journal->title,
            'content' => $journal->content,
            'date' => UserTimezone::formatDateInTimezone($journal->created_at, $timezone)
                ?? UserTimezone::todayDate(),
            'created_at' => $journal->created_at?->toISOString(),
            'updatedAt' => $journal->updated_at?->toISOString(),
        ];
    }

    /**
     * Verify that an optional mood check-in ID belongs to the authenticated user.
     */
    private function ensureCheckinOwnership(?string $checkinId, string $userId): ?JsonResponse
    {
        if ($checkinId === null) {
            return null;
        }

        $ownsCheckin = MoodCheckin::where('checkin_id', $checkinId)
            ->where('user_id', $userId)
            ->exists();

        if (! $ownsCheckin) {
            return response()->json([
                'message' => 'The referenced mood check-in does not belong to your account.',
                'errors' => [
                    'checkin_id' => ['Invalid mood check-in reference.'],
                ],
            ], 422);
        }

        return null;
    }

    /**
     * List the authenticated user's journals with optional search and date filters.
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string'],
            'date' => ['nullable', 'date_format:Y-m-d'],
        ]);

        $timezone = UserTimezone::resolve($request);

        $query = Journal::where('user_id', $request->user()->user_id)
            ->orderByDesc('created_at')
            ->orderByDesc('updated_at');

        $search = trim((string) ($validated['search'] ?? ''));
        if ($search !== '') {
            $query->where(function ($subQuery) use ($search) {
                $subQuery->where('title', 'like', "%{$search}%")
                    ->orWhere('content', 'like', "%{$search}%");
            });
        }

        $date = $validated['date'] ?? null;
        if (is_string($date) && $date !== '') {
            [$startUtc, $endExclusiveUtc] = UserTimezone::localDateRangeToUtc($date, $timezone);
            $query->where('created_at', '>=', $startUtc->toDateTimeString())
                ->where('created_at', '<', $endExclusiveUtc->toDateTimeString());
        }

        $journals = $query->get()->map(fn (Journal $entry) => $this->formatJournal($entry, $timezone));

        return response()->json([
            'journals' => $journals,
        ]);
    }

    /**
     * Show a single journal entry owned by the authenticated user.
     */
    public function show(Request $request, Journal $journal): JsonResponse
    {
        if ($journal->user_id !== $request->user()->user_id) {
            return response()->json([
                'message' => 'You are not authorized to view this journal entry.',
            ], 403);
        }

        return response()->json([
            'journal' => $this->formatJournal($journal, UserTimezone::resolve($request)),
        ]);
    }

    /**
     * Create a new independent journal entry (multiple entries per day allowed).
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'content' => ['required', 'string'],
            'checkin_id' => ['nullable', 'uuid'],
        ]);

        $userId = $request->user()->user_id;
        $checkinId = $validated['checkin_id'] ?? null;

        if ($errorResponse = $this->ensureCheckinOwnership($checkinId, $userId)) {
            return $errorResponse;
        }

        $journal = Journal::create([
            'user_id' => $userId,
            'checkin_id' => $checkinId,
            'title' => trim($validated['title']),
            'content' => trim($validated['content']),
        ]);

        return response()->json([
            'message' => 'New journal entry saved.',
            'journal' => $this->formatJournal($journal, UserTimezone::resolve($request)),
        ], 201);
    }

    /**
     * Update an existing journal entry owned by the authenticated user.
     */
    public function update(Request $request, Journal $journal): JsonResponse
    {
        $userId = $request->user()->user_id;
        if ($journal->user_id !== $userId) {
            return response()->json([
                'message' => 'You are not authorized to update this journal entry.',
            ], 403);
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'content' => ['required', 'string'],
            'checkin_id' => ['nullable', 'uuid'],
        ]);

        $hasCheckinKey = array_key_exists('checkin_id', $validated);
        $nextCheckinId = $hasCheckinKey ? $validated['checkin_id'] : $journal->checkin_id;

        if ($hasCheckinKey) {
            if ($errorResponse = $this->ensureCheckinOwnership($nextCheckinId, $userId)) {
                return $errorResponse;
            }
        }

        $journal->update([
            'title' => trim($validated['title']),
            'content' => trim($validated['content']),
            'checkin_id' => $nextCheckinId,
        ]);

        return response()->json([
            'message' => 'Journal entry updated.',
            'journal' => $this->formatJournal($journal->fresh(), UserTimezone::resolve($request)),
        ]);
    }

    /**
     * Delete a journal entry owned by the authenticated user.
     */
    public function destroy(Request $request, Journal $journal): JsonResponse
    {
        if ($journal->user_id !== $request->user()->user_id) {
            return response()->json([
                'message' => 'You are not authorized to delete this journal entry.',
            ], 403);
        }

        $journal->delete();

        return response()->json([
            'message' => 'Journal entry deleted.',
        ]);
    }
}
