-- Issue 078: platform access groups, broker fee ledger, and school inbox.
-- Legacy administrators remain full administrators until an approved,
-- identity-specific group mapping is supplied.

CREATE TYPE "AdminSystemRole" AS ENUM ('ADMINISTRATOR', 'GROUP_USER');
CREATE TYPE "SchoolSubscriptionPurpose" AS ENUM ('INITIAL', 'RENEWAL', 'UNCLASSIFIED');
CREATE TYPE "BrokerFeePaymentStatus" AS ENUM ('POSTED', 'VOIDED');
CREATE TYPE "SchoolBroadcastSource" AS ENUM ('MANUAL', 'SYSTEM');
CREATE TYPE "SchoolBroadcastAudienceMode" AS ENUM ('SELECTED', 'ALL_AT_SEND');

CREATE TABLE "AdminGroup" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "normalized_name" TEXT NOT NULL,
    "description" TEXT,
    "allowed_tab_paths" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminGroup_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AdminGroup_normalized_name_key"
ON "AdminGroup"("normalized_name");

ALTER TABLE "Admin"
ADD COLUMN "system_role" "AdminSystemRole" NOT NULL DEFAULT 'ADMINISTRATOR',
ADD COLUMN "group_id" INTEGER,
ADD COLUMN "is_active" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "Sekolah"
ADD COLUMN "subscription_initialized_at" TIMESTAMP(3);

ALTER TABLE "SchoolSubscriptionPayment"
ADD COLUMN "purpose" "SchoolSubscriptionPurpose" NOT NULL DEFAULT 'UNCLASSIFIED';

CREATE INDEX "Admin_group_id_idx" ON "Admin"("group_id");

ALTER TABLE "Admin"
ADD CONSTRAINT "Admin_role_group_check"
CHECK (
    ("system_role" = 'ADMINISTRATOR' AND "group_id" IS NULL)
    OR
    ("system_role" = 'GROUP_USER' AND "group_id" IS NOT NULL)
);

ALTER TABLE "Admin"
ADD CONSTRAINT "Admin_group_id_fkey"
FOREIGN KEY ("group_id") REFERENCES "AdminGroup"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "Broker" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "bank_name" TEXT,
    "account_number" TEXT,
    "account_holder" TEXT,
    "note" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "archived_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Broker_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Broker_is_active_name_idx" ON "Broker"("is_active", "name");

CREATE TABLE "SchoolBroker" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "broker_id" INTEGER NOT NULL,
    "fee_amount" DECIMAL(18,0) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchoolBroker_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SchoolBroker_sekolah_id_broker_id_key"
ON "SchoolBroker"("sekolah_id", "broker_id");
CREATE INDEX "SchoolBroker_broker_id_is_active_idx"
ON "SchoolBroker"("broker_id", "is_active");

ALTER TABLE "SchoolBroker"
ADD CONSTRAINT "SchoolBroker_fee_positive_check" CHECK ("fee_amount" > 0),
ADD CONSTRAINT "SchoolBroker_revision_positive_check" CHECK ("revision" > 0),
ADD CONSTRAINT "SchoolBroker_sekolah_id_fkey"
FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id")
ON DELETE RESTRICT ON UPDATE CASCADE,
ADD CONSTRAINT "SchoolBroker_broker_id_fkey"
FOREIGN KEY ("broker_id") REFERENCES "Broker"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "BrokerFeeAccrual" (
    "id" UUID NOT NULL,
    "subscription_payment_id" UUID NOT NULL,
    "school_broker_id" INTEGER NOT NULL,
    "broker_id" INTEGER NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "broker_name_snapshot" TEXT NOT NULL,
    "school_name_snapshot" TEXT,
    "transaction_number_snapshot" TEXT NOT NULL,
    "fee_amount" DECIMAL(18,0) NOT NULL,
    "source_revision" INTEGER NOT NULL,
    "accrued_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrokerFeeAccrual_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BrokerFeeAccrual_subscription_payment_id_broker_id_key"
ON "BrokerFeeAccrual"("subscription_payment_id", "broker_id");
CREATE INDEX "BrokerFeeAccrual_broker_id_accrued_at_idx"
ON "BrokerFeeAccrual"("broker_id", "accrued_at");
CREATE INDEX "BrokerFeeAccrual_sekolah_id_accrued_at_idx"
ON "BrokerFeeAccrual"("sekolah_id", "accrued_at");

ALTER TABLE "BrokerFeeAccrual"
ADD CONSTRAINT "BrokerFeeAccrual_fee_positive_check" CHECK ("fee_amount" > 0),
ADD CONSTRAINT "BrokerFeeAccrual_source_revision_positive_check" CHECK ("source_revision" > 0),
ADD CONSTRAINT "BrokerFeeAccrual_subscription_payment_id_fkey"
FOREIGN KEY ("subscription_payment_id") REFERENCES "SchoolSubscriptionPayment"("id")
ON DELETE RESTRICT ON UPDATE CASCADE,
ADD CONSTRAINT "BrokerFeeAccrual_school_broker_id_fkey"
FOREIGN KEY ("school_broker_id") REFERENCES "SchoolBroker"("id")
ON DELETE RESTRICT ON UPDATE CASCADE,
ADD CONSTRAINT "BrokerFeeAccrual_broker_id_fkey"
FOREIGN KEY ("broker_id") REFERENCES "Broker"("id")
ON DELETE RESTRICT ON UPDATE CASCADE,
ADD CONSTRAINT "BrokerFeeAccrual_sekolah_id_fkey"
FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "BrokerFeePayment" (
    "id" UUID NOT NULL,
    "payment_number" TEXT NOT NULL,
    "broker_id" INTEGER NOT NULL,
    "broker_name_snapshot" TEXT NOT NULL,
    "bank_name_snapshot" TEXT,
    "account_number_snapshot" TEXT,
    "account_holder_snapshot" TEXT,
    "amount" DECIMAL(18,0) NOT NULL,
    "paid_at" TIMESTAMP(3) NOT NULL,
    "method" "SubscriptionPaymentMethod" NOT NULL,
    "reference" TEXT,
    "note" TEXT,
    "recorded_by_admin_id" INTEGER NOT NULL,
    "recorded_by_name_snapshot" TEXT NOT NULL,
    "status" "BrokerFeePaymentStatus" NOT NULL DEFAULT 'POSTED',
    "request_key" TEXT NOT NULL,
    "request_payload_hash" VARCHAR(64) NOT NULL,
    "void_reason" TEXT,
    "voided_by_admin_id" INTEGER,
    "voided_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrokerFeePayment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BrokerFeePayment_payment_number_key"
ON "BrokerFeePayment"("payment_number");
CREATE UNIQUE INDEX "BrokerFeePayment_recorded_by_admin_id_request_key_key"
ON "BrokerFeePayment"("recorded_by_admin_id", "request_key");
CREATE INDEX "BrokerFeePayment_broker_id_paid_at_idx"
ON "BrokerFeePayment"("broker_id", "paid_at");
CREATE INDEX "BrokerFeePayment_status_paid_at_idx"
ON "BrokerFeePayment"("status", "paid_at");

ALTER TABLE "BrokerFeePayment"
ADD CONSTRAINT "BrokerFeePayment_amount_positive_check" CHECK ("amount" > 0),
ADD CONSTRAINT "BrokerFeePayment_broker_id_fkey"
FOREIGN KEY ("broker_id") REFERENCES "Broker"("id")
ON DELETE RESTRICT ON UPDATE CASCADE,
ADD CONSTRAINT "BrokerFeePayment_recorded_by_admin_id_fkey"
FOREIGN KEY ("recorded_by_admin_id") REFERENCES "Admin"("id")
ON DELETE RESTRICT ON UPDATE CASCADE,
ADD CONSTRAINT "BrokerFeePayment_voided_by_admin_id_fkey"
FOREIGN KEY ("voided_by_admin_id") REFERENCES "Admin"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "BrokerFeePaymentAllocation" (
    "id" UUID NOT NULL,
    "payment_id" UUID NOT NULL,
    "accrual_id" UUID NOT NULL,
    "amount" DECIMAL(18,0) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrokerFeePaymentAllocation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BrokerFeePaymentAllocation_payment_id_accrual_id_key"
ON "BrokerFeePaymentAllocation"("payment_id", "accrual_id");
CREATE INDEX "BrokerFeePaymentAllocation_accrual_id_idx"
ON "BrokerFeePaymentAllocation"("accrual_id");

ALTER TABLE "BrokerFeePaymentAllocation"
ADD CONSTRAINT "BrokerFeePaymentAllocation_amount_positive_check" CHECK ("amount" > 0),
ADD CONSTRAINT "BrokerFeePaymentAllocation_payment_id_fkey"
FOREIGN KEY ("payment_id") REFERENCES "BrokerFeePayment"("id")
ON DELETE RESTRICT ON UPDATE CASCADE,
ADD CONSTRAINT "BrokerFeePaymentAllocation_accrual_id_fkey"
FOREIGN KEY ("accrual_id") REFERENCES "BrokerFeeAccrual"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "SchoolBroadcast" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "source" "SchoolBroadcastSource" NOT NULL,
    "sender_admin_id" INTEGER,
    "sender_name_snapshot" TEXT,
    "audience_mode" "SchoolBroadcastAudienceMode" NOT NULL,
    "recipient_count_at_send" INTEGER NOT NULL,
    "request_key" TEXT,
    "request_payload_hash" VARCHAR(64),
    "event_key" TEXT,
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SchoolBroadcast_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SchoolBroadcast_event_key_key"
ON "SchoolBroadcast"("event_key");
CREATE UNIQUE INDEX "SchoolBroadcast_sender_admin_id_request_key_key"
ON "SchoolBroadcast"("sender_admin_id", "request_key");
CREATE INDEX "SchoolBroadcast_sent_at_id_idx"
ON "SchoolBroadcast"("sent_at", "id");
CREATE INDEX "SchoolBroadcast_source_sent_at_idx"
ON "SchoolBroadcast"("source", "sent_at");

ALTER TABLE "SchoolBroadcast"
ADD CONSTRAINT "SchoolBroadcast_recipient_count_check" CHECK ("recipient_count_at_send" > 0),
ADD CONSTRAINT "SchoolBroadcast_sender_admin_id_fkey"
FOREIGN KEY ("sender_admin_id") REFERENCES "Admin"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "SchoolBroadcastRecipient" (
    "id" UUID NOT NULL,
    "broadcast_id" UUID NOT NULL,
    "sekolah_id" INTEGER,
    "school_uuid_snapshot" UUID NOT NULL,
    "school_name_snapshot" TEXT,
    "read_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SchoolBroadcastRecipient_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SchoolBroadcastRecipient_broadcast_id_school_uuid_snapshot_key"
ON "SchoolBroadcastRecipient"("broadcast_id", "school_uuid_snapshot");
CREATE INDEX "SchoolBroadcastRecipient_sekolah_id_broadcast_id_idx"
ON "SchoolBroadcastRecipient"("sekolah_id", "broadcast_id");
CREATE INDEX "SchoolBroadcastRecipient_sekolah_id_read_at_idx"
ON "SchoolBroadcastRecipient"("sekolah_id", "read_at");

ALTER TABLE "SchoolBroadcastRecipient"
ADD CONSTRAINT "SchoolBroadcastRecipient_broadcast_id_fkey"
FOREIGN KEY ("broadcast_id") REFERENCES "SchoolBroadcast"("id")
ON DELETE CASCADE ON UPDATE CASCADE,
ADD CONSTRAINT "SchoolBroadcastRecipient_sekolah_id_fkey"
FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
