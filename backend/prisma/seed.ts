import "dotenv/config";
import argon2 from "argon2";
import { database } from "../src/common/database.js";
import { readAdminSeedConfig } from "../src/config/env.js";
import { SeatType } from "../src/generated/prisma/client.js";

const db = database();
const adminSeedConfig = readAdminSeedConfig(process.env);
const adminPasswordHash = adminSeedConfig
  ? await argon2.hash(adminSeedConfig.password, { type: argon2.argon2id })
  : null;
// Stable fixture IDs keep a rerun independent of titles, prices or today's date.
const id = (n: number) =>
  "cf100000-0000-4000-8000-" + String(n).padStart(12, "0");
const seats = [
  { id: id(10), seatNumber: 1, seatType: SeatType.STANDARD, capacity: 1 },
  { id: id(11), seatNumber: 2, seatType: SeatType.VIP, capacity: 1 },
  { id: id(12), seatNumber: 3, seatType: SeatType.COUPLE, capacity: 2 },
];
try {
  await db.$transaction(async (tx) => {
    if (adminSeedConfig && adminPasswordHash) {
      await tx.user.upsert({
        where: { email: adminSeedConfig.email },
        update: {
          fullName: adminSeedConfig.fullName,
          passwordHash: adminPasswordHash,
          role: "ADMIN",
          status: "ACTIVE",
        },
        create: {
          fullName: adminSeedConfig.fullName,
          email: adminSeedConfig.email,
          passwordHash: adminPasswordHash,
          role: "ADMIN",
          status: "ACTIVE",
        },
      });
    }
    await tx.seatTypeSurcharge.createMany({
      data: [
        { seatType: "STANDARD", surcharge: 0 },
        { seatType: "VIP", surcharge: 30000 },
        { seatType: "COUPLE", surcharge: 40000 },
      ],
      skipDuplicates: true,
    });
    const movie = await tx.movie.upsert({
      where: { id: id(1) },
      update: {},
      create: {
        id: id(1),
        title: "CineFlow · Chuyến tàu đêm",
        description: "Phim mẫu dùng cho môi trường local.",
        durationMinutes: 100,
        releaseDate: new Date("2026-01-01T00:00:00Z"),
        ageRating: "P",
        status: "PUBLISHED",
      },
    });
    const hall = await tx.hall.upsert({
      where: { id: id(2) },
      update: {},
      create: { id: id(2), name: "Phòng mẫu F10", rowCount: 1, columnCount: 4 },
    });
    await tx.$queryRaw`SELECT id FROM halls WHERE id = ${hall.id}::uuid FOR UPDATE`;
    const existing = await tx.showtime.findUnique({ where: { id: id(3) } });
    if (existing) return; // Leave inventory and historical fixtures untouched.
    if (hall.rowCount < 1 || hall.columnCount < 4 || hall.status !== "ACTIVE")
      throw new Error("Phòng mẫu không đủ điều kiện.");
    for (const seat of seats)
      await tx.seat.create({
        data: { ...seat, hallId: hall.id, rowLabel: "A" },
      });
    const startAt = new Date(Date.now() + 7 * 86400000);
    startAt.setUTCMinutes(0, 0, 0);
    const endAt = new Date(startAt.getTime() + movie.durationMinutes * 60000);
    const gap = 15 * 60000;
    const conflict = await tx.showtime.findFirst({
      where: {
        hallId: hall.id,
        status: { not: "CANCELLED" },
        startAt: { lt: new Date(endAt.getTime() + gap) },
        endAt: { gt: new Date(startAt.getTime() - gap) },
      },
    });
    if (conflict)
      throw new Error("Lịch mẫu xung đột với suất đang chiếm phòng.");
    const show = await tx.showtime.create({
      data: {
        id: id(3),
        movieId: movie.id,
        hallId: hall.id,
        startAt,
        endAt,
        durationMinutesSnapshot: movie.durationMinutes,
        basePrice: 80000,
      },
    });
    await tx.showtimeSeat.createMany({
      data: seats.map((seat) => ({
        showtimeId: show.id,
        hallId: hall.id,
        seatId: seat.id,
        status: "AVAILABLE",
      })),
    });
  });
  console.info("Đã kiểm tra bộ dữ liệu mẫu F10.");
} finally {
  await db.$disconnect();
}
