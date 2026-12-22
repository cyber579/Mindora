<?php

namespace App\Support;

use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use DateTimeZone;
use Illuminate\Http\Request;

class UserTimezone
{
    public const string FALLBACK = 'Asia/Jakarta';

    public const string HEADER_NAME = 'X-Timezone';

    public const string REQUEST_ATTRIBUTE = 'mindora_user_timezone';

    /** @var array<string, true>|null */
    private static ?array $validLookup = null;

    /**
     * Resolve and validate the caller's IANA timezone from the current request,
     * falling back safely to Asia/Jakarta when missing or invalid.
     */
    public static function resolve(?Request $request = null): string
    {
        $request ??= request();

        if ($request instanceof Request) {
            $cached = $request->attributes->get(self::REQUEST_ATTRIBUTE);
            if (is_string($cached) && self::isValid($cached)) {
                return $cached;
            }

            $rawHeader = $request->header(self::HEADER_NAME);
            if (is_string($rawHeader)) {
                $candidate = trim($rawHeader);
                if (self::isValid($candidate)) {
                    $request->attributes->set(self::REQUEST_ATTRIBUTE, $candidate);

                    return $candidate;
                }
            }
        }

        return self::FALLBACK;
    }

    /**
     * Check whether a string is an exact valid IANA timezone identifier in PHP.
     */
    public static function isValid(?string $timezone): bool
    {
        if (! is_string($timezone)) {
            return false;
        }

        $trimmed = trim($timezone);
        if ($trimmed === '') {
            return false;
        }

        if (self::$validLookup === null) {
            self::$validLookup = array_fill_keys(
                DateTimeZone::listIdentifiers(DateTimeZone::ALL_WITH_BC),
                true
            );
        }

        return isset(self::$validLookup[$trimmed]);
    }

    /**
     * Return today's YYYY-MM-DD calendar date in the resolved user timezone.
     */
    public static function todayDate(?Request $request = null): string
    {
        $timezone = self::resolve($request);

        return CarbonImmutable::now($timezone)->toDateString();
    }

    /**
     * Convert a Carbon timestamp to YYYY-MM-DD in the given user timezone.
     */
    public static function formatDateInTimezone(?CarbonInterface $timestamp, string $timezone): ?string
    {
        if ($timestamp === null) {
            return null;
        }

        $resolved = self::isValid($timezone) ? $timezone : self::FALLBACK;

        return CarbonImmutable::instance($timestamp)->setTimezone($resolved)->toDateString();
    }

    /**
     * Convert a local YYYY-MM-DD calendar date into an [inclusiveStartUtc, exclusiveEndUtc]
     * pair suitable for index-friendly UTC timestamp range queries (DST-safe).
     *
     * @return array{0: CarbonImmutable, 1: CarbonImmutable}
     */
    public static function localDateRangeToUtc(string $dateString, string $timezone): array
    {
        $resolved = self::isValid($timezone) ? $timezone : self::FALLBACK;
        $startLocal = CarbonImmutable::createFromFormat('!Y-m-d', $dateString, $resolved)->startOfDay();
        $nextDayLocal = $startLocal->addDay()->startOfDay();

        return [$startLocal->utc(), $nextDayLocal->utc()];
    }
}
