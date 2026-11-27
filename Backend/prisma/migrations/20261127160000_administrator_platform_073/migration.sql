-- CreateEnum
CREATE TYPE "AuditScope" AS ENUM ('SCHOOL', 'ADMINISTRATOR');
CREATE TYPE "AuditActorType" AS ENUM ('ADMINISTRATOR', 'SCHOOL_ADMIN', 'PEGAWAI', 'SYSTEM', 'UNKNOWN');
CREATE TYPE "AuditOutcome" AS ENUM ('SUCCESS', 'FAILED', 'UNKNOWN');
CREATE TYPE "SubscriptionPaymentStatus" AS ENUM ('PENDING_CONFIRMATION', 'CONFIRMED', 'CANCELLED');
CREATE TYPE "SubscriptionPaymentMethod" AS ENUM ('BANK_TRANSFER', 'CASH');
CREATE TYPE "SchoolSubscriptionChangeType" AS ENUM ('PAYMENT', 'ADJUSTMENT');
CREATE TYPE "SchoolAppBuildStatus" AS ENUM ('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'INTERRUPTED');

-- AlterTable Admin (MFA state remains nullable/disabled for legacy accounts)
ALTER TABLE "Admin"
ADD COLUMN "two_factor_enabled_at" TIMESTAMP(3),
ADD COLUMN "encrypted_totp_secret" TEXT,
ADD COLUMN "pending_totp_secret" TEXT,
ADD COLUMN "pending_totp_setup_id" UUID,
ADD COLUMN "pending_totp_expires_at" TIMESTAMP(3),
ADD COLUMN "last_accepted_totp_step" BIGINT,
ADD COLUMN "security_version" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "failed_totp_attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "totp_locked_until" TIMESTAMP(3),
ADD COLUMN "failed_login_attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "login_locked_until" TIMESTAMP(3);

CREATE UNIQUE INDEX "Admin_pending_totp_setup_id_key"
ON "Admin"("pending_totp_setup_id");

-- AlterTable Logs (legacy rows retain NULL/UNKNOWN-compatible values)
ALTER TABLE "Logs"
ADD COLUMN "scope" "AuditScope",
ADD COLUMN "actor_type" "AuditActorType",
ADD COLUMN "actor_id" INTEGER,
ADD COLUMN "actor_name" TEXT,
ADD COLUMN "outcome" "AuditOutcome",
ADD COLUMN "target_type" TEXT,
ADD COLUMN "target_id" TEXT,
ADD COLUMN "request_id" TEXT;

CREATE INDEX "Logs_scope_created_at_id_idx"
ON "Logs"("scope", "created_at", "id");

CREATE INDEX "Logs_sekolah_id_created_at_id_idx"
ON "Logs"("sekolah_id", "created_at", "id");

-- CreateTable
CREATE TABLE "AdminLoginChallenge" (
    "id" UUID NOT NULL,
    "admin_id" INTEGER NOT NULL,
    "secret_hash" VARCHAR(64) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "consumed_at" TIMESTAMP(3),
    "security_version" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminLoginChallenge_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AdminRecoveryCode" (
    "id" UUID NOT NULL,
    "admin_id" INTEGER NOT NULL,
    "code_hash" VARCHAR(64) NOT NULL,
    "generation" UUID NOT NULL,
    "consumed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminRecoveryCode_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SchoolSubscriptionPayment" (
    "id" UUID NOT NULL,
    "transaction_number" TEXT NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "school_name_snapshot" TEXT,
    "amount" DECIMAL(18,0) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'IDR',
    "duration_months" INTEGER NOT NULL,
    "paid_at" TIMESTAMP(3) NOT NULL,
    "method" "SubscriptionPaymentMethod" NOT NULL,
    "reference" TEXT,
    "note" TEXT,
    "recorded_by_admin_id" INTEGER NOT NULL,
    "recorded_by_name_snapshot" TEXT NOT NULL,
    "status" "SubscriptionPaymentStatus" NOT NULL DEFAULT 'PENDING_CONFIRMATION',
    "request_key" TEXT NOT NULL,
    "request_payload_hash" VARCHAR(64) NOT NULL,
    "proof_original_name" TEXT,
    "proof_storage_name" TEXT,
    "proof_mime_type" TEXT,
    "proof_size" INTEGER,
    "proof_revision" INTEGER NOT NULL DEFAULT 0,
    "confirmed_by_admin_id" INTEGER,
    "confirmed_by_name_snapshot" TEXT,
    "confirmed_at" TIMESTAMP(3),
    "cancelled_by_admin_id" INTEGER,
    "cancelled_at" TIMESTAMP(3),
    "cancel_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchoolSubscriptionPayment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SchoolSubscriptionChange" (
    "id" UUID NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "type" "SchoolSubscriptionChangeType" NOT NULL,
    "payment_id" UUID,
    "actor_admin_id" INTEGER NOT NULL,
    "actor_name_snapshot" TEXT NOT NULL,
    "reason" TEXT,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "previous_start_at" TIMESTAMP(3),
    "previous_end_at" TIMESTAMP(3),
    "resulting_start_at" TIMESTAMP(3) NOT NULL,
    "resulting_end_at" TIMESTAMP(3) NOT NULL,
    "duration_months" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SchoolSubscriptionChange_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SchoolAppConfig" (
    "id" UUID NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "app_name" TEXT NOT NULL,
    "app_id" TEXT NOT NULL,
    "version_name" TEXT NOT NULL,
    "primary_color" VARCHAR(7) NOT NULL DEFAULT '#075BCB',
    "secondary_color" VARCHAR(7) NOT NULL DEFAULT '#0F2155',
    "logo_storage_name" TEXT,
    "icon_storage_name" TEXT,
    "logo_content_hash" VARCHAR(64),
    "icon_content_hash" VARCHAR(64),
    "signing_identity" TEXT,
    "signing_fingerprint" TEXT,
    "identity_locked_at" TIMESTAMP(3),
    "next_version_code" INTEGER NOT NULL DEFAULT 1,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchoolAppConfig_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SchoolAppBuild" (
    "id" UUID NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "requested_by_admin_id" INTEGER NOT NULL,
    "request_key" TEXT NOT NULL,
    "request_payload_hash" VARCHAR(64) NOT NULL,
    "status" "SchoolAppBuildStatus" NOT NULL DEFAULT 'QUEUED',
    "snapshot" JSONB NOT NULL,
    "base_revision" TEXT,
    "source_manifest" JSONB,
    "version_name" TEXT NOT NULL,
    "version_code" INTEGER NOT NULL,
    "phase" TEXT NOT NULL DEFAULT 'QUEUED',
    "owner" TEXT,
    "heartbeat_at" TIMESTAMP(3),
    "error_safe" TEXT,
    "log_storage_name" TEXT,
    "log_size" INTEGER,
    "artifact_storage_name" TEXT,
    "artifact_size" INTEGER,
    "artifact_sha256" VARCHAR(64),
    "signer_fingerprint" TEXT,
    "package_name" TEXT,
    "queued_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "started_at" TIMESTAMP(3),
    "finished_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchoolAppBuild_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AdminLoginChallenge_admin_id_expires_at_idx" ON "AdminLoginChallenge"("admin_id", "expires_at");
CREATE UNIQUE INDEX "AdminLoginChallenge_secret_hash_key" ON "AdminLoginChallenge"("secret_hash");
CREATE INDEX "AdminRecoveryCode_admin_id_generation_idx" ON "AdminRecoveryCode"("admin_id", "generation");
CREATE UNIQUE INDEX "AdminRecoveryCode_admin_id_code_hash_key" ON "AdminRecoveryCode"("admin_id", "code_hash");
CREATE UNIQUE INDEX "SchoolSubscriptionPayment_transaction_number_key" ON "SchoolSubscriptionPayment"("transaction_number");
CREATE UNIQUE INDEX "SchoolSubscriptionPayment_recorded_by_admin_id_request_key_key" ON "SchoolSubscriptionPayment"("recorded_by_admin_id", "request_key");
CREATE INDEX "SchoolSubscriptionPayment_sekolah_id_paid_at_idx" ON "SchoolSubscriptionPayment"("sekolah_id", "paid_at");
CREATE INDEX "SchoolSubscriptionPayment_status_paid_at_idx" ON "SchoolSubscriptionPayment"("status", "paid_at");
CREATE UNIQUE INDEX "SchoolSubscriptionChange_payment_id_key" ON "SchoolSubscriptionChange"("payment_id");
CREATE INDEX "SchoolSubscriptionChange_sekolah_id_created_at_idx" ON "SchoolSubscriptionChange"("sekolah_id", "created_at");
CREATE UNIQUE INDEX "SchoolAppConfig_sekolah_id_key" ON "SchoolAppConfig"("sekolah_id");
CREATE UNIQUE INDEX "SchoolAppConfig_app_id_key" ON "SchoolAppConfig"("app_id");
CREATE UNIQUE INDEX "SchoolAppBuild_sekolah_id_request_key_key" ON "SchoolAppBuild"("sekolah_id", "request_key");
CREATE INDEX "SchoolAppBuild_status_queued_at_idx" ON "SchoolAppBuild"("status", "queued_at");
CREATE INDEX "SchoolAppBuild_sekolah_id_created_at_idx" ON "SchoolAppBuild"("sekolah_id", "created_at");
CREATE INDEX "Sekolah_subscription_end_at_idx" ON "Sekolah"("subscription_end_at");

-- SQL-only invariant: at most one active build job per school.
CREATE UNIQUE INDEX "SchoolAppBuild_one_active_per_school_idx"
ON "SchoolAppBuild"("sekolah_id")
WHERE "status" IN ('QUEUED', 'RUNNING');

-- Financial and lifecycle invariants.
ALTER TABLE "SchoolSubscriptionPayment"
ADD CONSTRAINT "SchoolSubscriptionPayment_amount_positive_check" CHECK ("amount" > 0),
ADD CONSTRAINT "SchoolSubscriptionPayment_duration_months_check" CHECK ("duration_months" BETWEEN 1 AND 120),
ADD CONSTRAINT "SchoolSubscriptionPayment_currency_check" CHECK ("currency" = 'IDR');

ALTER TABLE "SchoolAppBuild"
ADD CONSTRAINT "SchoolAppBuild_version_code_positive_check" CHECK ("version_code" > 0);

ALTER TABLE "SchoolAppConfig"
ADD CONSTRAINT "SchoolAppConfig_next_version_code_positive_check" CHECK ("next_version_code" > 0);

-- AddForeignKey
ALTER TABLE "AdminLoginChallenge" ADD CONSTRAINT "AdminLoginChallenge_admin_id_fkey"
FOREIGN KEY ("admin_id") REFERENCES "Admin"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AdminRecoveryCode" ADD CONSTRAINT "AdminRecoveryCode_admin_id_fkey"
FOREIGN KEY ("admin_id") REFERENCES "Admin"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "SchoolSubscriptionPayment" ADD CONSTRAINT "SchoolSubscriptionPayment_sekolah_id_fkey"
FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SchoolSubscriptionPayment" ADD CONSTRAINT "SchoolSubscriptionPayment_recorded_by_admin_id_fkey"
FOREIGN KEY ("recorded_by_admin_id") REFERENCES "Admin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SchoolSubscriptionPayment" ADD CONSTRAINT "SchoolSubscriptionPayment_confirmed_by_admin_id_fkey"
FOREIGN KEY ("confirmed_by_admin_id") REFERENCES "Admin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SchoolSubscriptionPayment" ADD CONSTRAINT "SchoolSubscriptionPayment_cancelled_by_admin_id_fkey"
FOREIGN KEY ("cancelled_by_admin_id") REFERENCES "Admin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SchoolSubscriptionChange" ADD CONSTRAINT "SchoolSubscriptionChange_sekolah_id_fkey"
FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SchoolSubscriptionChange" ADD CONSTRAINT "SchoolSubscriptionChange_payment_id_fkey"
FOREIGN KEY ("payment_id") REFERENCES "SchoolSubscriptionPayment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SchoolSubscriptionChange" ADD CONSTRAINT "SchoolSubscriptionChange_actor_admin_id_fkey"
FOREIGN KEY ("actor_admin_id") REFERENCES "Admin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SchoolAppConfig" ADD CONSTRAINT "SchoolAppConfig_sekolah_id_fkey"
FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SchoolAppBuild" ADD CONSTRAINT "SchoolAppBuild_sekolah_id_fkey"
FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SchoolAppBuild" ADD CONSTRAINT "SchoolAppBuild_requested_by_admin_id_fkey"
FOREIGN KEY ("requested_by_admin_id") REFERENCES "Admin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
