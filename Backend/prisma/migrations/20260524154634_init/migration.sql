-- CreateEnum
CREATE TYPE "StatusBerita" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "StatusLulus" AS ENUM ('lulus', 'tidak_lulus', 'pending');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('laki_laki', 'perempuan');

-- CreateEnum
CREATE TYPE "StatusPegawai" AS ENUM ('pns', 'pppk', 'honorer', 'kontrak');

-- CreateEnum
CREATE TYPE "StatusAktif" AS ENUM ('aktif', 'nonaktif', 'pensiun');

-- CreateEnum
CREATE TYPE "StatusSiswa" AS ENUM ('aktif', 'lulus', 'pindah', 'keluar');

-- CreateEnum
CREATE TYPE "Day" AS ENUM ('senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu', 'minggu');

-- CreateEnum
CREATE TYPE "PermitType" AS ENUM ('dinas_luar', 'izin', 'cuti_hamil', 'sakit');

-- CreateEnum
CREATE TYPE "TypeSite" AS ENUM ('sekolah', 'selanga');

-- CreateEnum
CREATE TYPE "StatusPengumuman" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "StatusPresensiSiswa" AS ENUM ('HADIR', 'IZIN', 'SAKIT', 'ALPHA');

-- CreateTable
CREATE TABLE "Admin" (
    "id" SERIAL NOT NULL,
    "fullname" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Admin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MenuAdmin" (
    "id" SERIAL NOT NULL,
    "name" TEXT,
    "path" TEXT,
    "icon" TEXT,
    "tab" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MenuAdmin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubMenuAdmin" (
    "id" SERIAL NOT NULL,
    "menu_id" INTEGER NOT NULL,
    "name" TEXT,
    "path" TEXT,
    "icon" TEXT,
    "tab" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubMenuAdmin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TabAdmin" (
    "id" SERIAL NOT NULL,
    "name" TEXT,
    "icon" TEXT,
    "path" TEXT,
    "desc" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TabAdmin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Menu" (
    "id" SERIAL NOT NULL,
    "name" TEXT,
    "path" TEXT,
    "icon" TEXT,
    "tab" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Menu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Submenu" (
    "id" SERIAL NOT NULL,
    "menu_id" INTEGER NOT NULL,
    "name" TEXT,
    "path" TEXT,
    "icon" TEXT,
    "tab" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Submenu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tab" (
    "id" SERIAL NOT NULL,
    "name" TEXT,
    "icon" TEXT,
    "path" TEXT,
    "desc" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Tab_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JabatanDefault" (
    "id" SERIAL NOT NULL,
    "name" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JabatanDefault_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkDay" (
    "id" SERIAL NOT NULL,
    "name" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkDay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Site" (
    "id" SERIAL NOT NULL,
    "name" TEXT,
    "url" TEXT,
    "ssl" TEXT,
    "type" "TypeSite" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Site_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sekolah" (
    "id" SERIAL NOT NULL,
    "site_id" INTEGER NOT NULL,
    "uuid" UUID NOT NULL,
    "name" TEXT,
    "tagline" TEXT,
    "logo" TEXT,
    "icon" TEXT,
    "theme_path" TEXT DEFAULT 'default',
    "alamat" TEXT,
    "kabupaten_kota" TEXT,
    "description" TEXT,
    "telegram_bot_token" TEXT,
    "telegram_chat_id" TEXT,
    "subscription_start_at" TIMESTAMP(3),
    "subscription_end_at" TIMESTAMP(3),
    "meta" JSONB,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "attendance_radius" DOUBLE PRECISION,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "jwt_secret_sekolah" TEXT,
    "jwt_secret_expires_sekolah" TEXT,
    "jwt_refresh_secret_sekolah" TEXT,
    "jwt_refresh_secret_expires_sekolah" TEXT,
    "facebook_url" TEXT,
    "instagram_url" TEXT,
    "youtube_url" TEXT,
    "twitter_url" TEXT,
    "tiktok_url" TEXT,
    "whatsapp_number" TEXT,
    "operational_hours" TEXT,
    "access_token" TEXT,
    "refresh_token" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "primary_color" TEXT DEFAULT '#ffffff',
    "secondary_color" TEXT DEFAULT '#0f2155',

    CONSTRAINT "Sekolah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JabatanSekolah" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "name" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JabatanSekolah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pegawai" (
    "id" SERIAL NOT NULL,
    "uuid" UUID NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "name" TEXT,
    "nip" TEXT,
    "photo" TEXT,
    "jabatan_id" INTEGER NOT NULL,
    "gender" "Gender" NOT NULL,
    "status_pegawai" "StatusPegawai" NOT NULL,
    "status_aktif" "StatusAktif" NOT NULL,
    "refresh_token" TEXT,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Pegawai_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GroupSekolah" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "name" TEXT,
    "access" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GroupSekolah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserSekolah" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "pegawai_id" INTEGER NOT NULL,
    "group_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "access" JSONB,

    CONSTRAINT "UserSekolah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Presensi" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "pegawai_id" INTEGER NOT NULL,
    "check_in_time" TIMESTAMP(3),
    "check_in_latitude" DOUBLE PRECISION,
    "check_in_longitude" DOUBLE PRECISION,
    "check_out_time" TIMESTAMP(3),
    "check_out_latitude" DOUBLE PRECISION,
    "check_out_longitude" DOUBLE PRECISION,
    "presensi_date" DATE NOT NULL,
    "ip" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Presensi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkTime" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "work_day_id" INTEGER NOT NULL,
    "start_check_in" TEXT,
    "end_check_in" TEXT,
    "start_check_out" TEXT,
    "end_check_out" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkTime_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnnualHolliday" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "day" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "desc" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnnualHolliday_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OneTimeHolliday" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "holiday" DATE NOT NULL,
    "desc" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OneTimeHolliday_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Permit" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "pegawai_id" INTEGER NOT NULL,
    "start_permit_date" DATE NOT NULL,
    "end_permit_date" DATE NOT NULL,
    "type" "PermitType" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Permit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subject" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "name" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Subject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Room" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "name" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Room_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Stream" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "name" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Stream_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kelas" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "stream_id" INTEGER NOT NULL,
    "level" INTEGER,
    "name" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Kelas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubjectSchedule" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "subject_id" INTEGER NOT NULL,
    "pegawai_id" INTEGER NOT NULL,
    "kelas_id" INTEGER NOT NULL,
    "room_id" INTEGER NOT NULL,
    "day" "Day" NOT NULL,
    "start_time" TEXT NOT NULL,
    "end_time" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubjectSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Parent" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "name" TEXT,
    "telegram" TEXT,
    "gender" "Gender" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Parent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Siswa" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "parent_id" INTEGER NOT NULL,
    "kelas_id" INTEGER,
    "photo" TEXT,
    "name" TEXT NOT NULL,
    "nis" TEXT,
    "gender" "Gender" NOT NULL,
    "birth_place" TEXT,
    "birth_date" TIMESTAMP(3),
    "address" TEXT,
    "level" INTEGER NOT NULL,
    "status" "StatusSiswa" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tahun_ajaran_id" INTEGER NOT NULL,
    "spp_id" INTEGER,

    CONSTRAINT "Siswa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Spp" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "level" INTEGER NOT NULL,
    "amount" INTEGER,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Spp_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SppSiswa" (
    "id" SERIAL NOT NULL,
    "siswa_id" INTEGER NOT NULL,
    "spp_id" INTEGER NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "installment_info_id" INTEGER,
    "amount_billed" INTEGER,
    "billing_month" TEXT,
    "billing_year" TEXT,
    "amount_paid" INTEGER NOT NULL DEFAULT 0,
    "paid_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SppSiswa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SppIntallmentInfo" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "installment_number" TEXT NOT NULL,
    "description" TEXT,
    "due_date" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SppIntallmentInfo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SppPayment" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "spp_siswa_id" INTEGER NOT NULL,
    "installment_info_id" INTEGER,
    "payer_name" TEXT NOT NULL,
    "amount_paid" INTEGER NOT NULL,
    "change_amount" INTEGER NOT NULL,
    "received_by_id" INTEGER NOT NULL,
    "paid_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" TEXT,
    "payment_method" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SppPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TahunAjaran" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "name" TEXT,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TahunAjaran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ppdb" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "tahun_ajaran_id" INTEGER NOT NULL,
    "name" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "syarat_pdf" TEXT,
    "jadwal_note" TEXT,
    "whatsapp" TEXT,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Ppdb_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PendaftarPpdb" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "ppdb_id" INTEGER NOT NULL,
    "ppdb_jalur_id" INTEGER,
    "name" TEXT,
    "status_lulus" "StatusLulus" NOT NULL,
    "siswa_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "nem" TEXT,

    CONSTRAINT "PendaftarPpdb_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Gallery" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Gallery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImagePhoto" (
    "id" SERIAL NOT NULL,
    "gallery_id" INTEGER NOT NULL,
    "file_name" TEXT NOT NULL,
    "file_path" TEXT NOT NULL,
    "mime_type" TEXT,
    "size" INTEGER,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ImagePhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Berita" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "excerpt" TEXT,
    "thumbnail" TEXT,
    "is_unggulan" BOOLEAN NOT NULL DEFAULT false,
    "author" TEXT,
    "status" "StatusBerita" NOT NULL DEFAULT 'DRAFT',
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Berita_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BeritaTag" (
    "berita_id" INTEGER NOT NULL,
    "tag_id" INTEGER NOT NULL,

    CONSTRAINT "BeritaTag_pkey" PRIMARY KEY ("berita_id","tag_id")
);

-- CreateTable
CREATE TABLE "Tag" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Tag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Agenda" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "start_date" TIMESTAMP(6) NOT NULL,
    "end_date" TIMESTAMP(6),
    "is_all_day" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Agenda_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgendaTag" (
    "agenda_id" INTEGER NOT NULL,
    "tag_id" INTEGER NOT NULL,

    CONSTRAINT "AgendaTag_pkey" PRIMARY KEY ("agenda_id","tag_id")
);

-- CreateTable
CREATE TABLE "Pengumuman" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "icon" TEXT,
    "title" TEXT NOT NULL,
    "slug" TEXT,
    "content" TEXT,
    "date_label" TEXT,
    "status" "StatusPengumuman" NOT NULL DEFAULT 'DRAFT',
    "expiry_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pengumuman_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PresensiSiswa" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "siswa_id" INTEGER NOT NULL,
    "subject_schedule_id" INTEGER NOT NULL,
    "presensi_date" DATE NOT NULL,
    "status" "StatusPresensiSiswa" NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PresensiSiswa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Logs" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER,
    "user_id" INTEGER,
    "action" TEXT NOT NULL,
    "module" TEXT,
    "description" TEXT,
    "ip_address" TEXT,
    "meta" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PpdbJalur" (
    "id" SERIAL NOT NULL,
    "ppdb_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "tag" TEXT,
    "tag_type" TEXT,
    "icon" TEXT,
    "description" TEXT,
    "kuota" INTEGER,
    "persen" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PpdbJalur_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PpdbSyarat" (
    "id" SERIAL NOT NULL,
    "jalur_id" INTEGER,
    "ppdb_id" INTEGER,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PpdbSyarat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PpdbSyaratUmum" (
    "id" SERIAL NOT NULL,
    "ppdb_id" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PpdbSyaratUmum_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PpdbAlur" (
    "id" SERIAL NOT NULL,
    "ppdb_id" INTEGER NOT NULL,
    "num" INTEGER NOT NULL,
    "icon" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PpdbAlur_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PpdbJadwal" (
    "id" SERIAL NOT NULL,
    "jalur_id" INTEGER,
    "ppdb_id" INTEGER NOT NULL,
    "kegiatan" TEXT NOT NULL,
    "tgl" TEXT NOT NULL,
    "type" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PpdbJadwal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PpdbFaq" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "is_open" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PpdbFaq_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StrukturOrganisasi" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "pegawai_id" INTEGER,
    "parent_id" INTEGER,
    "title" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StrukturOrganisasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ekstrakurikuler" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT,
    "description" TEXT,
    "image" TEXT,
    "coach" TEXT,
    "schedule" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ekstrakurikuler_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Admin_username_key" ON "Admin"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Sekolah_uuid_key" ON "Sekolah"("uuid");

-- CreateIndex
CREATE UNIQUE INDEX "Sekolah_username_key" ON "Sekolah"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Sekolah_site_id_username_key" ON "Sekolah"("site_id", "username");

-- CreateIndex
CREATE UNIQUE INDEX "Pegawai_uuid_key" ON "Pegawai"("uuid");

-- CreateIndex
CREATE INDEX "Presensi_sekolah_id_idx" ON "Presensi"("sekolah_id");

-- CreateIndex
CREATE UNIQUE INDEX "Presensi_pegawai_id_presensi_date_key" ON "Presensi"("pegawai_id", "presensi_date");

-- CreateIndex
CREATE UNIQUE INDEX "WorkTime_sekolah_id_work_day_id_key" ON "WorkTime"("sekolah_id", "work_day_id");

-- CreateIndex
CREATE INDEX "SppSiswa_siswa_id_idx" ON "SppSiswa"("siswa_id");

-- CreateIndex
CREATE INDEX "SppSiswa_spp_id_idx" ON "SppSiswa"("spp_id");

-- CreateIndex
CREATE INDEX "SppSiswa_sekolah_id_idx" ON "SppSiswa"("sekolah_id");

-- CreateIndex
CREATE INDEX "SppSiswa_installment_info_id_idx" ON "SppSiswa"("installment_info_id");

-- CreateIndex
CREATE INDEX "SppIntallmentInfo_sekolah_id_idx" ON "SppIntallmentInfo"("sekolah_id");

-- CreateIndex
CREATE UNIQUE INDEX "SppIntallmentInfo_sekolah_id_installment_number_key" ON "SppIntallmentInfo"("sekolah_id", "installment_number");

-- CreateIndex
CREATE INDEX "SppPayment_spp_siswa_id_idx" ON "SppPayment"("spp_siswa_id");

-- CreateIndex
CREATE INDEX "SppPayment_installment_info_id_idx" ON "SppPayment"("installment_info_id");

-- CreateIndex
CREATE INDEX "SppPayment_received_by_id_idx" ON "SppPayment"("received_by_id");

-- CreateIndex
CREATE INDEX "SppPayment_sekolah_id_idx" ON "SppPayment"("sekolah_id");

-- CreateIndex
CREATE UNIQUE INDEX "PendaftarPpdb_siswa_id_key" ON "PendaftarPpdb"("siswa_id");

-- CreateIndex
CREATE UNIQUE INDEX "Berita_slug_key" ON "Berita"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Tag_sekolah_id_name_key" ON "Tag"("sekolah_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Tag_sekolah_id_slug_key" ON "Tag"("sekolah_id", "slug");

-- CreateIndex
CREATE INDEX "Agenda_sekolah_id_idx" ON "Agenda"("sekolah_id");

-- CreateIndex
CREATE INDEX "Agenda_start_date_idx" ON "Agenda"("start_date");

-- CreateIndex
CREATE UNIQUE INDEX "Pengumuman_slug_key" ON "Pengumuman"("slug");

-- CreateIndex
CREATE INDEX "Pengumuman_sekolah_id_idx" ON "Pengumuman"("sekolah_id");

-- CreateIndex
CREATE INDEX "Pengumuman_status_idx" ON "Pengumuman"("status");

-- CreateIndex
CREATE INDEX "PresensiSiswa_sekolah_id_idx" ON "PresensiSiswa"("sekolah_id");

-- CreateIndex
CREATE INDEX "PresensiSiswa_subject_schedule_id_idx" ON "PresensiSiswa"("subject_schedule_id");

-- CreateIndex
CREATE UNIQUE INDEX "PresensiSiswa_siswa_id_subject_schedule_id_presensi_date_key" ON "PresensiSiswa"("siswa_id", "subject_schedule_id", "presensi_date");

-- CreateIndex
CREATE INDEX "Logs_sekolah_id_idx" ON "Logs"("sekolah_id");

-- CreateIndex
CREATE INDEX "Logs_user_id_idx" ON "Logs"("user_id");

-- CreateIndex
CREATE INDEX "Logs_action_idx" ON "Logs"("action");

-- CreateIndex
CREATE INDEX "StrukturOrganisasi_sekolah_id_idx" ON "StrukturOrganisasi"("sekolah_id");

-- CreateIndex
CREATE INDEX "Ekstrakurikuler_sekolah_id_idx" ON "Ekstrakurikuler"("sekolah_id");

-- AddForeignKey
ALTER TABLE "SubMenuAdmin" ADD CONSTRAINT "SubMenuAdmin_menu_id_fkey" FOREIGN KEY ("menu_id") REFERENCES "MenuAdmin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Submenu" ADD CONSTRAINT "Submenu_menu_id_fkey" FOREIGN KEY ("menu_id") REFERENCES "Menu"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sekolah" ADD CONSTRAINT "Sekolah_site_id_fkey" FOREIGN KEY ("site_id") REFERENCES "Site"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JabatanSekolah" ADD CONSTRAINT "JabatanSekolah_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pegawai" ADD CONSTRAINT "Pegawai_jabatan_id_fkey" FOREIGN KEY ("jabatan_id") REFERENCES "JabatanSekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pegawai" ADD CONSTRAINT "Pegawai_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupSekolah" ADD CONSTRAINT "GroupSekolah_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSekolah" ADD CONSTRAINT "UserSekolah_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "GroupSekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSekolah" ADD CONSTRAINT "UserSekolah_pegawai_id_fkey" FOREIGN KEY ("pegawai_id") REFERENCES "Pegawai"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSekolah" ADD CONSTRAINT "UserSekolah_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Presensi" ADD CONSTRAINT "Presensi_pegawai_id_fkey" FOREIGN KEY ("pegawai_id") REFERENCES "Pegawai"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Presensi" ADD CONSTRAINT "Presensi_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkTime" ADD CONSTRAINT "WorkTime_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkTime" ADD CONSTRAINT "WorkTime_work_day_id_fkey" FOREIGN KEY ("work_day_id") REFERENCES "WorkDay"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnnualHolliday" ADD CONSTRAINT "AnnualHolliday_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OneTimeHolliday" ADD CONSTRAINT "OneTimeHolliday_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Permit" ADD CONSTRAINT "Permit_pegawai_id_fkey" FOREIGN KEY ("pegawai_id") REFERENCES "Pegawai"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Permit" ADD CONSTRAINT "Permit_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subject" ADD CONSTRAINT "Subject_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Room" ADD CONSTRAINT "Room_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Stream" ADD CONSTRAINT "Stream_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Kelas" ADD CONSTRAINT "Kelas_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Kelas" ADD CONSTRAINT "Kelas_stream_id_fkey" FOREIGN KEY ("stream_id") REFERENCES "Stream"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubjectSchedule" ADD CONSTRAINT "SubjectSchedule_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "Kelas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubjectSchedule" ADD CONSTRAINT "SubjectSchedule_pegawai_id_fkey" FOREIGN KEY ("pegawai_id") REFERENCES "Pegawai"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubjectSchedule" ADD CONSTRAINT "SubjectSchedule_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "Room"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubjectSchedule" ADD CONSTRAINT "SubjectSchedule_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubjectSchedule" ADD CONSTRAINT "SubjectSchedule_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "Subject"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Parent" ADD CONSTRAINT "Parent_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Siswa" ADD CONSTRAINT "Siswa_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "Kelas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Siswa" ADD CONSTRAINT "Siswa_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "Parent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Siswa" ADD CONSTRAINT "Siswa_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Siswa" ADD CONSTRAINT "Siswa_spp_id_fkey" FOREIGN KEY ("spp_id") REFERENCES "Spp"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Siswa" ADD CONSTRAINT "Siswa_tahun_ajaran_id_fkey" FOREIGN KEY ("tahun_ajaran_id") REFERENCES "TahunAjaran"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Spp" ADD CONSTRAINT "Spp_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SppSiswa" ADD CONSTRAINT "SppSiswa_installment_info_id_fkey" FOREIGN KEY ("installment_info_id") REFERENCES "SppIntallmentInfo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SppSiswa" ADD CONSTRAINT "SppSiswa_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SppSiswa" ADD CONSTRAINT "SppSiswa_siswa_id_fkey" FOREIGN KEY ("siswa_id") REFERENCES "Siswa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SppSiswa" ADD CONSTRAINT "SppSiswa_spp_id_fkey" FOREIGN KEY ("spp_id") REFERENCES "Spp"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SppPayment" ADD CONSTRAINT "SppPayment_installment_info_id_fkey" FOREIGN KEY ("installment_info_id") REFERENCES "SppIntallmentInfo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SppPayment" ADD CONSTRAINT "SppPayment_received_by_id_fkey" FOREIGN KEY ("received_by_id") REFERENCES "Pegawai"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SppPayment" ADD CONSTRAINT "SppPayment_spp_siswa_id_fkey" FOREIGN KEY ("spp_siswa_id") REFERENCES "SppSiswa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TahunAjaran" ADD CONSTRAINT "TahunAjaran_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ppdb" ADD CONSTRAINT "Ppdb_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ppdb" ADD CONSTRAINT "Ppdb_tahun_ajaran_id_fkey" FOREIGN KEY ("tahun_ajaran_id") REFERENCES "TahunAjaran"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PendaftarPpdb" ADD CONSTRAINT "PendaftarPpdb_ppdb_id_fkey" FOREIGN KEY ("ppdb_id") REFERENCES "Ppdb"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PendaftarPpdb" ADD CONSTRAINT "PendaftarPpdb_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PendaftarPpdb" ADD CONSTRAINT "PendaftarPpdb_siswa_id_fkey" FOREIGN KEY ("siswa_id") REFERENCES "Siswa"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PendaftarPpdb" ADD CONSTRAINT "PendaftarPpdb_ppdb_jalur_id_fkey" FOREIGN KEY ("ppdb_jalur_id") REFERENCES "PpdbJalur"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Gallery" ADD CONSTRAINT "Gallery_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImagePhoto" ADD CONSTRAINT "ImagePhoto_gallery_id_fkey" FOREIGN KEY ("gallery_id") REFERENCES "Gallery"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Berita" ADD CONSTRAINT "Berita_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BeritaTag" ADD CONSTRAINT "BeritaTag_berita_id_fkey" FOREIGN KEY ("berita_id") REFERENCES "Berita"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BeritaTag" ADD CONSTRAINT "BeritaTag_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "Tag"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tag" ADD CONSTRAINT "Tag_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Agenda" ADD CONSTRAINT "Agenda_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgendaTag" ADD CONSTRAINT "AgendaTag_agenda_id_fkey" FOREIGN KEY ("agenda_id") REFERENCES "Agenda"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgendaTag" ADD CONSTRAINT "AgendaTag_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "Tag"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pengumuman" ADD CONSTRAINT "Pengumuman_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PresensiSiswa" ADD CONSTRAINT "PresensiSiswa_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PresensiSiswa" ADD CONSTRAINT "PresensiSiswa_siswa_id_fkey" FOREIGN KEY ("siswa_id") REFERENCES "Siswa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PresensiSiswa" ADD CONSTRAINT "PresensiSiswa_subject_schedule_id_fkey" FOREIGN KEY ("subject_schedule_id") REFERENCES "SubjectSchedule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Logs" ADD CONSTRAINT "Logs_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PpdbJalur" ADD CONSTRAINT "PpdbJalur_ppdb_id_fkey" FOREIGN KEY ("ppdb_id") REFERENCES "Ppdb"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PpdbSyarat" ADD CONSTRAINT "PpdbSyarat_jalur_id_fkey" FOREIGN KEY ("jalur_id") REFERENCES "PpdbJalur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PpdbSyarat" ADD CONSTRAINT "PpdbSyarat_ppdb_id_fkey" FOREIGN KEY ("ppdb_id") REFERENCES "Ppdb"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PpdbSyaratUmum" ADD CONSTRAINT "PpdbSyaratUmum_ppdb_id_fkey" FOREIGN KEY ("ppdb_id") REFERENCES "Ppdb"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PpdbAlur" ADD CONSTRAINT "PpdbAlur_ppdb_id_fkey" FOREIGN KEY ("ppdb_id") REFERENCES "Ppdb"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PpdbJadwal" ADD CONSTRAINT "PpdbJadwal_jalur_id_fkey" FOREIGN KEY ("jalur_id") REFERENCES "PpdbJalur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PpdbJadwal" ADD CONSTRAINT "PpdbJadwal_ppdb_id_fkey" FOREIGN KEY ("ppdb_id") REFERENCES "Ppdb"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PpdbFaq" ADD CONSTRAINT "PpdbFaq_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StrukturOrganisasi" ADD CONSTRAINT "StrukturOrganisasi_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "StrukturOrganisasi"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StrukturOrganisasi" ADD CONSTRAINT "StrukturOrganisasi_pegawai_id_fkey" FOREIGN KEY ("pegawai_id") REFERENCES "Pegawai"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StrukturOrganisasi" ADD CONSTRAINT "StrukturOrganisasi_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ekstrakurikuler" ADD CONSTRAINT "Ekstrakurikuler_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
