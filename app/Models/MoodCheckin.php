<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MoodCheckin extends Model
{
    use HasUuids;

    protected $table = 'mood_checkins';

    protected $primaryKey = 'checkin_id';

    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = [
        'user_id',
        'mood_id',
        'message_id',
        'checkin_date',
    ];

    protected function casts(): array
    {
        return [
            'checkin_date' => 'date:Y-m-d',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    public function mood(): BelongsTo
    {
        return $this->belongsTo(Mood::class, 'mood_id', 'mood_id');
    }

    public function motivationalMessage(): BelongsTo
    {
        return $this->belongsTo(MotivationalMessage::class, 'message_id', 'message_id');
    }

    public function journals(): HasMany
    {
        return $this->hasMany(Journal::class, 'checkin_id', 'checkin_id');
    }
}
