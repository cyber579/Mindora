<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MoodCheckin;
use App\Support\UserTimezone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HistoryController extends Controller
{
    /**
     * Mengembalikan riwayat mood check-in milik pengguna, opsional disaring berdasarkan tanggal.
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'date' => ['nullable', 'date_format:Y-m-d'],
        ]);

        $query = MoodCheckin::with(['mood', 'motivationalMessage'])
            ->where('user_id', $request->user()->user_id)
            ->orderByDesc('checkin_date')
            ->orderByDesc('created_at');

        if (! empty($validated['date'])) {
            $query->whereDate('checkin_date', $validated['date']);
        }

        $entries = $query->get()->map(fn (MoodCheckin $checkin) => MoodController::formatCheckin($checkin));

        return response()->json([
            'history' => $entries,
            'total' => $entries->count(),
            'today_date' => UserTimezone::todayDate($request),
        ]);
    }
}
