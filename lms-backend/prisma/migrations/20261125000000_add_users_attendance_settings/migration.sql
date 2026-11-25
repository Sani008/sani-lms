-- Letakkan di lms-backend/prisma/migrations/20261125000000_add_users_attendance_settings/migration.sql
-- (migrasi awal hanya berisi 5 tabel; 3 tabel ini ada di schema.prisma tapi belum termigrasi)
CREATE TABLE "lms_users" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "gender" TEXT,
    "class_name" TEXT,
    "major" TEXT,
    "subjects" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "lms_users_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "lms_users_identifier_key" ON "lms_users"("identifier");
CREATE UNIQUE INDEX "lms_users_username_key" ON "lms_users"("username");

CREATE TABLE "lms_attendances" (
    "id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "student_name" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "day_name" TEXT NOT NULL,
    "date_str" TEXT NOT NULL,
    "time_str" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "late_mins" INTEGER NOT NULL DEFAULT 0,
    "distance_m" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "lms_attendances_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "lms_settings" (
    "id" TEXT NOT NULL DEFAULT 'school_config',
    "latitude" DOUBLE PRECISION NOT NULL DEFAULT -7.4244,
    "longitude" DOUBLE PRECISION NOT NULL DEFAULT 109.2302,
    "radius_m" INTEGER NOT NULL DEFAULT 100,
    "label" TEXT NOT NULL DEFAULT 'Area Utama Sekolah',
    "updated_by" TEXT NOT NULL DEFAULT 'ADM-001',
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "lms_settings_pkey" PRIMARY KEY ("id")
);
