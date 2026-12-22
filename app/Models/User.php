<?php

namespace App\Models;

use App\Support\UserTimezone;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Storage;

#[Fillable([
    'name',
    'email',
    'password',
    'bio',
    'avatar_type',
    'avatar_value',
    'avatar_bg',
    'profile_photo_path',
])]
#[Hidden(['password', 'remember_token', 'google_id'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasUuids, Notifiable;

    protected $primaryKey = 'user_id';

    protected $keyType = 'string';

    public $incrementing = false;

    /**
     * Konfigurasi casting tipe atribut model User.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function moodCheckins(): HasMany
    {
        return $this->hasMany(MoodCheckin::class, 'user_id', 'user_id');
    }

    public function journals(): HasMany
    {
        return $this->hasMany(Journal::class, 'user_id', 'user_id');
    }

    /**
     * Menyusun data pengguna dan profil yang aman dikirim ke frontend Mindora.
     */
    public function toFrontendArray(
        bool $isReturningSession = true,
        string $timezone = UserTimezone::FALLBACK
    ): array {
        $avatarType = $this->avatar_type ?: 'initials';
        $photoUrl = $this->profile_photo_path
            ? Storage::disk('public')->url($this->profile_photo_path)
            : null;

        return [
            'id' => $this->user_id,
            'name' => $this->name,
            'email' => $this->email,
            'bio' => $this->bio ?? '',
            'avatar' => [
                'type' => $avatarType,
                'value' => $avatarType === 'photo' && $photoUrl
                    ? $photoUrl
                    : ($this->avatar_value ?? ''),
                'bg' => $this->avatar_bg ?? '',
            ],
            'avatar_type' => $avatarType,
            'avatar_value' => $this->avatar_value ?? '',
            'avatar_bg' => $this->avatar_bg ?? '',
            'profile_photo_path' => $this->profile_photo_path,
            'profile_photo_url' => $photoUrl,
            'created_at' => $this->created_at?->toISOString(),
            'created_date' => UserTimezone::formatDateInTimezone($this->created_at, $timezone),
            'is_returning' => $isReturningSession,
        ];
    }
}
