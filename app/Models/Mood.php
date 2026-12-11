<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Mood extends Model
{
    protected $table = 'moods';

    protected $primaryKey = 'mood_id';

    protected $fillable = [
        'mood_name',
        'mood_emoji',
        'description',
    ];

    public function moodCheckins(): HasMany
    {
        return $this->hasMany(MoodCheckin::class, 'mood_id', 'mood_id');
    }

    public function motivationalMessages(): HasMany
    {
        return $this->hasMany(MotivationalMessage::class, 'mood_id', 'mood_id');
    }
}
