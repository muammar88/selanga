-- Sesi mobile dipisahkan dari kolom refresh_token milik sesi web pegawai.
CREATE TABLE "MobileSession" (
    "id" SERIAL NOT NULL,
    "pegawai_id" INTEGER NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "jti" UUID NOT NULL,
    "refresh_token_hash" VARCHAR(64) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MobileSession_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MobileSession_jti_key" ON "MobileSession"("jti");
CREATE INDEX "MobileSession_pegawai_id_sekolah_id_idx"
    ON "MobileSession"("pegawai_id", "sekolah_id");
CREATE INDEX "MobileSession_expires_at_idx" ON "MobileSession"("expires_at");
CREATE INDEX "MobileSession_revoked_at_idx" ON "MobileSession"("revoked_at");

ALTER TABLE "MobileSession"
    ADD CONSTRAINT "MobileSession_pegawai_id_fkey"
    FOREIGN KEY ("pegawai_id") REFERENCES "Pegawai"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "MobileSession"
    ADD CONSTRAINT "MobileSession_sekolah_id_fkey"
    FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
