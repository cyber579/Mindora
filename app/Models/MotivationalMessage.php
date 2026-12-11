<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MotivationalMessage extends Model
{
    protected $table = 'motivational_messages';

    protected $primaryKey = 'message_id';

    protected $fillable = [
        'mood_id',
        'message_content',
    ];

    public function mood(): BelongsTo
    {
        return $this->belongsTo(Mood::class, 'mood_id', 'mood_id');
    }
}
