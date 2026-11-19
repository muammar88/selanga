-- Additive migration: existing attendance remains valid and is explicitly
-- marked as not evaluated instead of being guessed to be on time.

CREATE TYPE "AttendanceEvaluation" AS ENUM (
  'ON_TIME',
  'LATE',
  'NOT_EVALUATED'
);

ALTER TABLE "Sekolah"
ADD COLUMN "timezone" TEXT NOT NULL DEFAULT 'Asia/Jakarta';

ALTER TABLE "WorkTime"
ADD COLUMN "scheduled_start_time" TEXT,
ADD COLUMN "late_tolerance_minutes" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "WorkTime"
ADD CONSTRAINT "WorkTime_late_tolerance_minutes_check"
CHECK ("late_tolerance_minutes" >= 0);

ALTER TABLE "Presensi"
ADD COLUMN "attendance_evaluation" "AttendanceEvaluation" NOT NULL DEFAULT 'NOT_EVALUATED',
ADD COLUMN "evaluation_reason" TEXT DEFAULT 'Data historis belum dievaluasi',
ADD COLUMN "scheduled_start_time_snapshot" TEXT,
ADD COLUMN "late_tolerance_minutes_snapshot" INTEGER,
ADD COLUMN "evaluation_timezone_snapshot" TEXT;
