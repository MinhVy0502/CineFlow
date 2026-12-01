-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

BEGIN;
-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('CUSTOMER', 'ADMIN');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'LOCKED');

-- CreateEnum
CREATE TYPE "Provider" AS ENUM ('GOOGLE');

-- CreateEnum
CREATE TYPE "MovieStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'INACTIVE');

-- CreateEnum
CREATE TYPE "CatalogStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "SeatType" AS ENUM ('STANDARD', 'VIP', 'COUPLE');

-- CreateEnum
CREATE TYPE "ShowtimeStatus" AS ENUM ('SCHEDULED', 'CANCELLED', 'INACTIVE');

-- CreateEnum
CREATE TYPE "InventoryStatus" AS ENUM ('AVAILABLE', 'HELD', 'BOOKED');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('SUCCESS', 'FAILED');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT,
    "phone" TEXT,
    "avatar_url" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'CUSTOMER',
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "oauth_accounts" (
    "provider" "Provider" NOT NULL,
    "subject" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "oauth_accounts_pkey" PRIMARY KEY ("provider","subject")
);

-- CreateTable
CREATE TABLE "refresh_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "family_id" UUID NOT NULL,
    "parent_id" UUID,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movies" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "duration_minutes" INTEGER NOT NULL,
    "poster_url" TEXT,
    "trailer_url" TEXT,
    "release_date" DATE NOT NULL,
    "age_rating" TEXT,
    "status" "MovieStatus" NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "genres" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "genres_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "movie_genres" (
    "movie_id" UUID NOT NULL,
    "genre_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movie_genres_pkey" PRIMARY KEY ("movie_id","genre_id")
);

-- CreateTable
CREATE TABLE "halls" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "row_count" INTEGER NOT NULL,
    "column_count" INTEGER NOT NULL,
    "status" "CatalogStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "halls_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seats" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "hall_id" UUID NOT NULL,
    "row_label" TEXT NOT NULL,
    "seat_number" INTEGER NOT NULL,
    "seat_type" "SeatType" NOT NULL,
    "capacity" INTEGER NOT NULL,
    "status" "CatalogStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "seats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seat_type_surcharges" (
    "seat_type" "SeatType" NOT NULL,
    "surcharge" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "seat_type_surcharges_pkey" PRIMARY KEY ("seat_type")
);

-- CreateTable
CREATE TABLE "showtimes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "hall_id" UUID NOT NULL,
    "movie_id" UUID NOT NULL,
    "start_at" TIMESTAMPTZ(3) NOT NULL,
    "end_at" TIMESTAMPTZ(3) NOT NULL,
    "duration_minutes_snapshot" INTEGER NOT NULL,
    "base_price" INTEGER NOT NULL,
    "status" "ShowtimeStatus" NOT NULL DEFAULT 'SCHEDULED',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "showtimes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bookings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "showtime_id" UUID NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'PENDING',
    "hold_expires_at" TIMESTAMPTZ(3) NOT NULL,
    "movie_title_snapshot" TEXT NOT NULL,
    "hall_name_snapshot" TEXT NOT NULL,
    "start_at_snapshot" TIMESTAMPTZ(3) NOT NULL,
    "end_at_snapshot" TIMESTAMPTZ(3) NOT NULL,
    "total_amount" INTEGER NOT NULL,
    "booking_code" TEXT,
    "confirmed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bookings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "showtime_seats" (
    "showtime_id" UUID NOT NULL,
    "seat_id" UUID NOT NULL,
    "hall_id" UUID NOT NULL,
    "status" "InventoryStatus" NOT NULL DEFAULT 'AVAILABLE',
    "booking_id" UUID,
    "hold_expires_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "showtime_seats_pkey" PRIMARY KEY ("showtime_id","seat_id")
);

-- CreateTable
CREATE TABLE "booking_items" (
    "booking_id" UUID NOT NULL,
    "seat_id" UUID NOT NULL,
    "showtime_id" UUID NOT NULL,
    "seat_type_snapshot" "SeatType" NOT NULL,
    "seat_code_snapshot" TEXT NOT NULL,
    "capacity_snapshot" INTEGER NOT NULL,
    "base_price_snapshot" INTEGER NOT NULL,
    "surcharge_snapshot" INTEGER NOT NULL,
    "unit_price_snapshot" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "booking_items_pkey" PRIMARY KEY ("booking_id","seat_id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "booking_id" UUID NOT NULL,
    "status" "PaymentStatus" NOT NULL,
    "amount" INTEGER NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "request_hash" TEXT NOT NULL,
    "response_snapshot" JSONB NOT NULL,
    "paid_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "oauth_accounts_user_id_provider_key" ON "oauth_accounts"("user_id", "provider");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_sessions_token_hash_key" ON "refresh_sessions"("token_hash");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_sessions_parent_id_key" ON "refresh_sessions"("parent_id");

-- CreateIndex
CREATE INDEX "refresh_sessions_user_id_revoked_at_idx" ON "refresh_sessions"("user_id", "revoked_at");

-- CreateIndex
CREATE INDEX "refresh_sessions_family_id_revoked_at_idx" ON "refresh_sessions"("family_id", "revoked_at");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_sessions_id_user_id_family_id_key" ON "refresh_sessions"("id", "user_id", "family_id");

-- CreateIndex
CREATE INDEX "movies_status_release_date_idx" ON "movies"("status", "release_date");

-- CreateIndex
CREATE UNIQUE INDEX "genres_name_key" ON "genres"("name");

-- CreateIndex
CREATE INDEX "movie_genres_genre_id_movie_id_idx" ON "movie_genres"("genre_id", "movie_id");

-- CreateIndex
CREATE UNIQUE INDEX "halls_name_key" ON "halls"("name");

-- CreateIndex
CREATE UNIQUE INDEX "seats_id_hall_id_key" ON "seats"("id", "hall_id");

-- CreateIndex
CREATE UNIQUE INDEX "seats_hall_id_row_label_seat_number_key" ON "seats"("hall_id", "row_label", "seat_number");

-- CreateIndex
CREATE INDEX "showtimes_hall_id_start_at_idx" ON "showtimes"("hall_id", "start_at");

-- CreateIndex
CREATE INDEX "showtimes_movie_id_status_start_at_idx" ON "showtimes"("movie_id", "status", "start_at");

-- CreateIndex
CREATE UNIQUE INDEX "showtimes_id_hall_id_key" ON "showtimes"("id", "hall_id");

-- CreateIndex
CREATE UNIQUE INDEX "bookings_booking_code_key" ON "bookings"("booking_code");

-- CreateIndex
CREATE INDEX "bookings_user_id_created_at_id_idx" ON "bookings"("user_id", "created_at", "id");

-- CreateIndex
CREATE UNIQUE INDEX "bookings_id_showtime_id_key" ON "bookings"("id", "showtime_id");

-- CreateIndex
CREATE INDEX "showtime_seats_booking_id_idx" ON "showtime_seats"("booking_id");

-- CreateIndex
CREATE INDEX "booking_items_showtime_id_seat_id_idx" ON "booking_items"("showtime_id", "seat_id");

-- CreateIndex
CREATE INDEX "payments_booking_id_created_at_idx" ON "payments"("booking_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "payments_booking_id_idempotency_key_key" ON "payments"("booking_id", "idempotency_key");

-- AddForeignKey
ALTER TABLE "oauth_accounts" ADD CONSTRAINT "oauth_accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_sessions" ADD CONSTRAINT "refresh_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_sessions" ADD CONSTRAINT "refresh_sessions_parent_id_user_id_family_id_fkey" FOREIGN KEY ("parent_id", "user_id", "family_id") REFERENCES "refresh_sessions"("id", "user_id", "family_id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "movie_genres" ADD CONSTRAINT "movie_genres_movie_id_fkey" FOREIGN KEY ("movie_id") REFERENCES "movies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movie_genres" ADD CONSTRAINT "movie_genres_genre_id_fkey" FOREIGN KEY ("genre_id") REFERENCES "genres"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seats" ADD CONSTRAINT "seats_hall_id_fkey" FOREIGN KEY ("hall_id") REFERENCES "halls"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seats" ADD CONSTRAINT "seats_seat_type_fkey" FOREIGN KEY ("seat_type") REFERENCES "seat_type_surcharges"("seat_type") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "showtimes" ADD CONSTRAINT "showtimes_hall_id_fkey" FOREIGN KEY ("hall_id") REFERENCES "halls"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "showtimes" ADD CONSTRAINT "showtimes_movie_id_fkey" FOREIGN KEY ("movie_id") REFERENCES "movies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_showtime_id_fkey" FOREIGN KEY ("showtime_id") REFERENCES "showtimes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "showtime_seats" ADD CONSTRAINT "showtime_seats_showtime_id_hall_id_fkey" FOREIGN KEY ("showtime_id", "hall_id") REFERENCES "showtimes"("id", "hall_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "showtime_seats" ADD CONSTRAINT "showtime_seats_seat_id_hall_id_fkey" FOREIGN KEY ("seat_id", "hall_id") REFERENCES "seats"("id", "hall_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "showtime_seats" ADD CONSTRAINT "showtime_seats_booking_id_showtime_id_fkey" FOREIGN KEY ("booking_id", "showtime_id") REFERENCES "bookings"("id", "showtime_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_items" ADD CONSTRAINT "booking_items_booking_id_showtime_id_fkey" FOREIGN KEY ("booking_id", "showtime_id") REFERENCES "bookings"("id", "showtime_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_items" ADD CONSTRAINT "booking_items_showtime_id_seat_id_fkey" FOREIGN KEY ("showtime_id", "seat_id") REFERENCES "showtime_seats"("showtime_id", "seat_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Business constraints from F05. PostgreSQL checks on a single row are
-- complemented by composite foreign keys and transaction locks in the writers.
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE UNIQUE INDEX bookings_one_pending ON bookings(user_id, showtime_id) WHERE status = 'PENDING';
CREATE UNIQUE INDEX payments_one_success ON payments(booking_id) WHERE status = 'SUCCESS';
CREATE UNIQUE INDEX refresh_one_root ON refresh_sessions(family_id) WHERE parent_id IS NULL;
CREATE INDEX bookings_expiration ON bookings(showtime_id, hold_expires_at) WHERE status = 'PENDING';
CREATE INDEX payments_revenue ON payments(paid_at, booking_id) WHERE status = 'SUCCESS';

ALTER TABLE users ADD CHECK (email = lower(btrim(email)) AND position('@' in email) > 1),
    ADD CHECK (btrim(full_name) <> '');
ALTER TABLE refresh_sessions ADD CHECK (expires_at > created_at AND parent_id IS DISTINCT FROM id);
ALTER TABLE movies ADD CHECK (duration_minutes > 0 AND btrim(title) <> ''),
    ADD CHECK (age_rating IN ('P','K','T13','T16','T18'));
ALTER TABLE halls ADD CHECK (row_count > 0 AND column_count > 0 AND btrim(name) <> '');
ALTER TABLE seat_type_surcharges ADD CHECK (surcharge >= 0);
ALTER TABLE seats ADD CHECK (row_label ~ '^[A-Z]+$' AND seat_number >= 1),
    ADD CHECK (capacity = CASE seat_type WHEN 'COUPLE' THEN 2 ELSE 1 END),
    ADD CONSTRAINT seats_nonoverlap EXCLUDE USING gist
    (hall_id WITH =, row_label WITH =, int8range(seat_number::bigint, seat_number::bigint + capacity, '[)') WITH &&);
ALTER TABLE showtimes ADD CHECK (base_price >= 0 AND duration_minutes_snapshot > 0
    AND end_at = start_at + duration_minutes_snapshot * interval '1 minute');
ALTER TABLE bookings ADD CHECK (created_at < hold_expires_at AND hold_expires_at <= start_at_snapshot
    AND end_at_snapshot > start_at_snapshot AND total_amount >= 0),
    ADD CHECK ((status = 'CONFIRMED' AND confirmed_at IS NOT NULL AND booking_code IS NOT NULL
        AND booking_code ~ '^CF-[A-Z0-9]{10}$') OR
        (status <> 'CONFIRMED' AND confirmed_at IS NULL AND booking_code IS NULL));
ALTER TABLE showtime_seats ADD CHECK (
    (status = 'AVAILABLE' AND booking_id IS NULL AND hold_expires_at IS NULL) OR
    (status = 'HELD' AND booking_id IS NOT NULL AND hold_expires_at IS NOT NULL) OR
    (status = 'BOOKED' AND booking_id IS NOT NULL AND hold_expires_at IS NULL));
ALTER TABLE booking_items ADD CHECK (
    capacity_snapshot = CASE seat_type_snapshot WHEN 'COUPLE' THEN 2 ELSE 1 END
    AND base_price_snapshot >= 0 AND surcharge_snapshot >= 0
    AND unit_price_snapshot = capacity_snapshot::bigint * base_price_snapshot + surcharge_snapshot);
ALTER TABLE payments ADD CHECK (amount >= 0 AND btrim(idempotency_key) <> ''
    AND (status = 'SUCCESS') = (paid_at IS NOT NULL));
COMMIT;
