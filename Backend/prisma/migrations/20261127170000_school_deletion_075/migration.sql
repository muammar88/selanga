-- Issue 075: persistent, restartable school deletion lifecycle.
CREATE TYPE "SchoolDeletionStatus" AS ENUM (
    'REQUESTED',
    'CANCELLING_BUILDS',
    'DELETING_DATABASE',
    'CLEANING_FILES',
    'RETRY',
    'COMPLETED'
);

ALTER TABLE "Sekolah"
ADD COLUMN "deletion_requested_at" TIMESTAMP(3);

CREATE TABLE "SchoolDeletionJob" (
    "id" UUID NOT NULL,
    "school_id" INTEGER NOT NULL,
    "school_uuid" UUID NOT NULL,
    "school_name_snapshot" TEXT,
    "actor_admin_id" INTEGER NOT NULL,
    "actor_name_snapshot" TEXT NOT NULL,
    "status" "SchoolDeletionStatus" NOT NULL DEFAULT 'REQUESTED',
    "phase" TEXT NOT NULL DEFAULT 'REQUESTED',
    "attempt" INTEGER NOT NULL DEFAULT 0,
    "file_manifest" JSONB,
    "data_counts" JSONB,
    "error_safe" TEXT,
    "next_attempt_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchoolDeletionJob_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SchoolDeletionJob_school_uuid_key"
ON "SchoolDeletionJob"("school_uuid");

CREATE INDEX "SchoolDeletionJob_status_next_attempt_at_idx"
ON "SchoolDeletionJob"("status", "next_attempt_at");

CREATE INDEX "SchoolDeletionJob_school_id_created_at_idx"
ON "SchoolDeletionJob"("school_id", "created_at");
