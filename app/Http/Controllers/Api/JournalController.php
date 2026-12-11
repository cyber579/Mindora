<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Journal;
use App\Models\MoodCheckin;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class JournalController extends Controller
{
    /**
     * Format a Journal model into the structure expected by Mindora's frontend.
     */
    private function formatJournal(Journal $journal): array
    {
        return [
            'id' => $journal->journal_id,
            'journal_id' => $journal->journal_id,
            'user_id' => $journal->user_id,
            'checkin_id' => $journal->checkin_id,
            'title' => $journal->title,
            'content' => $journal->content,
            'date' => $journal->created_at?->toDateString() ?? now()->toDateString(),
            'created_at' => $journal->created_at?->toISOString(),
            'updatedAt' => $journal->updated_at?->toISOString(),
        ];
    }

    /**
     * List the authenticated user's journals with optional search and date filters.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Journal::where('user_id', $request->user()->user_id)
            ->orderByDesc('created_at')
            ->orderByDesc('updated_at');

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where(function ($subQuery) use ($search) {
                $subQuery->where('title', 'like', "%{$search}%")
                    ->orWhere('content', 'like', "%{$search}%");
            });
        }

        $date = trim((string) $request->query('date', ''));
        if ($date !== '') {
            $query->whereDate('created_at', $date);
        }

        $journals = $query->get()->map(fn (Journal $entry) => $this->formatJournal($entry));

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
            'journal' => $this->formatJournal($journal),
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

        if ($checkinId !== null) {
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
        }

        $journal = Journal::create([
            'user_id' => $userId,
            'checkin_id' => $checkinId,
            'title' => trim($validated['title']),
            'content' => trim($validated['content']),
        ]);

        return response()->json([
            'message' => 'New journal entry saved.',
            'journal' => $this->formatJournal($journal),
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

        if ($hasCheckinKey && $nextCheckinId !== null) {
            $ownsCheckin = MoodCheckin::where('checkin_id', $nextCheckinId)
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
        }

        $journal->update([
            'title' => trim($validated['title']),
            'content' => trim($validated['content']),
            'checkin_id' => $nextCheckinId,
        ]);

        return response()->json([
            'message' => 'Journal entry updated.',
            'journal' => $this->formatJournal($journal->fresh()),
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
