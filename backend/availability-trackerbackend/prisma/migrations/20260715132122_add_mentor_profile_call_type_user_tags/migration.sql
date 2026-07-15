/*
  Warnings:

  - You are about to drop the column `calendar_event_id` on the `Meeting` table. All the data in the column will be lost.
  - You are about to drop the column `google_event_id` on the `Meeting` table. All the data in the column will be lost.
  - You are about to drop the column `meet_link` on the `Meeting` table. All the data in the column will be lost.
  - You are about to drop the `User` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "CallType" AS ENUM ('RESUME_REVAMP', 'JOB_MARKET_GUIDANCE', 'MOCK_INTERVIEW');

-- DropForeignKey
ALTER TABLE "Meeting" DROP CONSTRAINT "Meeting_admin_id_fkey";

-- DropForeignKey
ALTER TABLE "availabilities" DROP CONSTRAINT "availabilities_mentor_id_fkey";

-- DropForeignKey
ALTER TABLE "availabilities" DROP CONSTRAINT "availabilities_user_id_fkey";

-- DropForeignKey
ALTER TABLE "availability_templates" DROP CONSTRAINT "availability_templates_mentor_id_fkey";

-- DropForeignKey
ALTER TABLE "availability_templates" DROP CONSTRAINT "availability_templates_user_id_fkey";

-- DropForeignKey
ALTER TABLE "availability_week_meta" DROP CONSTRAINT "availability_week_meta_mentor_id_fkey";

-- DropForeignKey
ALTER TABLE "availability_week_meta" DROP CONSTRAINT "availability_week_meta_user_id_fkey";

-- AlterTable
ALTER TABLE "Meeting" DROP COLUMN "calendar_event_id",
DROP COLUMN "google_event_id",
DROP COLUMN "meet_link",
ADD COLUMN     "call_type" "CallType",
ADD COLUMN     "notes" TEXT,
ADD COLUMN     "user_id" TEXT;

-- AlterTable
ALTER TABLE "availability_templates" ALTER COLUMN "updated_at" DROP DEFAULT;

-- DropTable
DROP TABLE "User";

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mentor_profiles" (
    "id" TEXT NOT NULL,
    "mentor_id" TEXT NOT NULL,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "description" TEXT,
    "buffer_before" INTEGER NOT NULL DEFAULT 0,
    "buffer_after" INTEGER NOT NULL DEFAULT 15,
    "min_notice_hours" INTEGER NOT NULL DEFAULT 24,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mentor_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "availability_exceptions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "mentor_id" TEXT,
    "role" "Role" NOT NULL,
    "week_start" DATE NOT NULL,
    "day_of_week" INTEGER NOT NULL,
    "hour" INTEGER NOT NULL,
    "enabled" BOOLEAN NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "availability_exceptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "mentor_profiles_mentor_id_key" ON "mentor_profiles"("mentor_id");

-- CreateIndex
CREATE UNIQUE INDEX "availability_exceptions_user_week_slot_key" ON "availability_exceptions"("user_id", "week_start", "day_of_week", "hour");

-- CreateIndex
CREATE UNIQUE INDEX "availability_exceptions_mentor_week_slot_key" ON "availability_exceptions"("mentor_id", "week_start", "day_of_week", "hour");

-- CreateIndex
CREATE INDEX "meetings_call_type_idx" ON "Meeting"("call_type");

-- CreateIndex
CREATE INDEX "meetings_user_id_idx" ON "Meeting"("user_id");

-- CreateIndex
CREATE INDEX "meetings_start_time_idx" ON "Meeting"("start_time");

-- CreateIndex
CREATE INDEX "availabilities_user_id_idx" ON "availabilities"("user_id");

-- CreateIndex
CREATE INDEX "availabilities_mentor_id_idx" ON "availabilities"("mentor_id");

-- CreateIndex
CREATE INDEX "availabilities_role_idx" ON "availabilities"("role");

-- CreateIndex
CREATE INDEX "availabilities_date_idx" ON "availabilities"("date");

-- CreateIndex
CREATE INDEX "availabilities_user_id_date_idx" ON "availabilities"("user_id", "date");

-- CreateIndex
CREATE INDEX "availabilities_mentor_id_date_idx" ON "availabilities"("mentor_id", "date");

-- CreateIndex
CREATE INDEX "availabilities_role_date_idx" ON "availabilities"("role", "date");

-- AddForeignKey
ALTER TABLE "mentor_profiles" ADD CONSTRAINT "mentor_profiles_mentor_id_fkey" FOREIGN KEY ("mentor_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availabilities" ADD CONSTRAINT "availabilities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availabilities" ADD CONSTRAINT "availabilities_mentor_id_fkey" FOREIGN KEY ("mentor_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability_templates" ADD CONSTRAINT "availability_templates_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability_templates" ADD CONSTRAINT "availability_templates_mentor_id_fkey" FOREIGN KEY ("mentor_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability_exceptions" ADD CONSTRAINT "availability_exceptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability_exceptions" ADD CONSTRAINT "availability_exceptions_mentor_id_fkey" FOREIGN KEY ("mentor_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability_week_meta" ADD CONSTRAINT "availability_week_meta_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability_week_meta" ADD CONSTRAINT "availability_week_meta_mentor_id_fkey" FOREIGN KEY ("mentor_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Meeting" ADD CONSTRAINT "Meeting_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Meeting" ADD CONSTRAINT "Meeting_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
