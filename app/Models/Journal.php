<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Journal extends Model
{
    use HasUuids;

    protected $table = 'journals';

    protected $primaryKey = 'journal_id';

    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = [
        'user_id',
        'checkin_id',
        'title',
        'content',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    public function moodCheckin(): BelongsTo
    {
        return $this->belongsTo(MoodCheckin::class, 'checkin_id', 'checkin_id');
    }
}
