<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Validate journal ownership before inserting
        DB::unprepared("
            CREATE TRIGGER check_journal_owner_before_insert
            BEFORE INSERT ON journals
            FOR EACH ROW
            BEGIN
                DECLARE checkin_owner CHAR(36);

                IF NEW.checkin_id IS NOT NULL THEN
                    SET checkin_owner = NULL;

                    SELECT user_id
                    INTO checkin_owner
                    FROM mood_checkins
                    WHERE checkin_id = NEW.checkin_id;

                    IF checkin_owner IS NULL
                       OR checkin_owner <> NEW.user_id THEN
                        SIGNAL SQLSTATE '45000'
                        SET MESSAGE_TEXT = 'Journal and mood check-in must belong to the same user.';
                    END IF;
                END IF;
            END
        ");

        // Validate journal ownership before updating
        DB::unprepared("
            CREATE TRIGGER check_journal_owner_before_update
            BEFORE UPDATE ON journals
            FOR EACH ROW
            BEGIN
                DECLARE checkin_owner CHAR(36);

                IF NEW.checkin_id IS NOT NULL THEN
                    SET checkin_owner = NULL;

                    SELECT user_id
                    INTO checkin_owner
                    FROM mood_checkins
                    WHERE checkin_id = NEW.checkin_id;

                    IF checkin_owner IS NULL
                       OR checkin_owner <> NEW.user_id THEN
                        SIGNAL SQLSTATE '45000'
                        SET MESSAGE_TEXT = 'Journal and mood check-in must belong to the same user.';
                    END IF;
                END IF;
            END
        ");
    }

    public function down(): void
    {
        DB::unprepared(
            'DROP TRIGGER IF EXISTS check_journal_owner_before_update'
        );

        DB::unprepared(
            'DROP TRIGGER IF EXISTS check_journal_owner_before_insert'
        );
    }
};