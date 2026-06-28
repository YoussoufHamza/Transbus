import { PrismaClient, Role, TripStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Nettoyage des données...");
  await prisma.actionHistory.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.trip.deleteMany();
  await prisma.seat.deleteMany();
  await prisma.driverProfile.deleteMany();
  await prisma.clientProfile.deleteMany();
  await prisma.bus.deleteMany();
  await prisma.route.deleteMany();
  await prisma.user.deleteMany();

  const hash = (p: string) => bcrypt.hash(p, 12);
  console.log("👤 Création des utilisateurs...");

  const admin = await prisma.user.create({
    data: {
      name: "Admin Système",
      email: "admin@abouhamatrans.dz",
      passwordHash: await hash("admin123"),
      role: Role.ADMIN,
      phone: "0555 00 00 01",
    },
  });

  const client1 = await prisma.user.create({
    data: {
      name: "Ahmed Benali",
      email: "ahmed@example.com",
      passwordHash: await hash("client123"),
      role: Role.CLIENT,
      phone: "0555 00 00 02",
      clientProfile: { create: { loyaltyPoints: 0, totalTrips: 0 } },
    },
  });

  const client2 = await prisma.user.create({
    data: {
      name: "Nadia Ouali",
      email: "nadia@example.com",
      passwordHash: await hash("client123"),
      role: Role.CLIENT,
      phone: "0555 00 00 05",
      clientProfile: { create: { loyaltyPoints: 30, totalTrips: 3 } },
    },
  });

  const driverUser = await prisma.user.create({
    data: {
      name: "Karim Meziane",
      email: "karim@abouhamatrans.dz",
      passwordHash: await hash("driver123"),
      role: Role.DRIVER,
      phone: "0555 00 00 03",
      driverProfile: { create: { licenseNumber: "27-12345-B", experience: 8, isAvailable: true } },
    },
  });

  const driverUser2 = await prisma.user.create({
    data: {
      name: "Mourad Khelif",
      email: "mourad@abouhamatrans.dz",
      passwordHash: await hash("driver123"),
      role: Role.DRIVER,
      phone: "0555 00 00 06",
      driverProfile: { create: { licenseNumber: "16-98765-A", experience: 5, isAvailable: true } },
    },
  });

  const agentUser = await prisma.user.create({
    data: {
      name: "Fatima Salhi",
      email: "fatima@abouhamatrans.dz",
      passwordHash: await hash("agent123"),
      role: Role.AGENT,
      phone: "0555 00 00 04",
    },
  });

  const driver1 = await prisma.driverProfile.findUniqueOrThrow({ where: { userId: driverUser.id } });
  const driver2 = await prisma.driverProfile.findUniqueOrThrow({ where: { userId: driverUser2.id } });

  console.log("🚌 Création des bus...");
  const bus1 = await prisma.bus.create({
    data: {
      plateNumber: "35427-273-16",
      model: "Tourismo",
      brand: "Mercedes",
      year: 2020,
      capacity: 40,
      amenities: ["Climatisation", "WiFi", "USB"],
    },
  });
  for (let i = 1; i <= 40; i++) {
    await prisma.seat.create({
      data: { busId: bus1.id, seatNumber: String(i).padStart(2, "0"), seatClass: i <= 4 ? "VIP" : "STANDARD" },
    });
  }

  const bus2 = await prisma.bus.create({
    data: {
      plateNumber: "23156-273-16",
      model: "Crossway",
      brand: "Iveco",
      year: 2019,
      capacity: 35,
      amenities: ["Climatisation", "USB"],
    },
  });
  for (let i = 1; i <= 35; i++) {
    await prisma.seat.create({
      data: { busId: bus2.id, seatNumber: String(i).padStart(2, "0") },
    });
  }

  const bus3 = await prisma.bus.create({
    data: {
      plateNumber: "09841-273-16",
      model: "ZK6122H",
      brand: "Yutong",
      year: 2021,
      capacity: 45,
      amenities: ["Climatisation", "WiFi", "USB", "Snacks"],
    },
  });
  for (let i = 1; i <= 45; i++) {
    await prisma.seat.create({
      data: { busId: bus3.id, seatNumber: String(i).padStart(2, "0"), seatClass: i <= 6 ? "PREMIUM" : "STANDARD" },
    });
  }

  console.log("🗺️ Création des trajets...");
  const routes = await Promise.all([
    prisma.route.create({ data: { origin: "Alger", destination: "Oran", distance: 355, duration: 270 } }),
    prisma.route.create({ data: { origin: "Alger", destination: "Constantine", distance: 435, duration: 300 } }),
    prisma.route.create({ data: { origin: "Oran", destination: "Tlemcen", distance: 150, duration: 120 } }),
    prisma.route.create({ data: { origin: "Alger", destination: "Béjaïa", distance: 250, duration: 210 } }),
    prisma.route.create({ data: { origin: "Constantine", destination: "Annaba", distance: 89, duration: 90 } }),
    prisma.route.create({ data: { origin: "Alger", destination: "Sétif", distance: 300, duration: 240 } }),
    prisma.route.create({ data: { origin: "Alger", destination: "Blida", distance: 45, duration: 60 } }),
    prisma.route.create({ data: { origin: "Oran", destination: "Mostaganem", distance: 85, duration: 75 } }),
  ]);

  console.log("✈️ Création des voyages...");
  const now = new Date();
  const d = (days: number, hours: number, minutes = 0) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() + days);
    dt.setHours(hours, minutes, 0, 0);
    return dt;
  };

  const trips = await Promise.all([
    prisma.trip.create({
      data: {
        routeId: routes[0].id,
        busId: bus1.id,
        driverProfileId: driver1.id,
        departureTime: d(1, 7),
        arrivalTime: d(1, 11, 30),
        price: 1200,
        status: TripStatus.SCHEDULED,
      },
    }),
    prisma.trip.create({
      data: {
        routeId: routes[0].id,
        busId: bus2.id,
        driverProfileId: driver2.id,
        departureTime: d(1, 14),
        arrivalTime: d(1, 18, 30),
        price: 1200,
        status: TripStatus.SCHEDULED,
      },
    }),
    prisma.trip.create({
      data: {
        routeId: routes[1].id,
        busId: bus3.id,
        driverProfileId: driver1.id,
        departureTime: d(2, 6),
        arrivalTime: d(2, 11),
        price: 1500,
        status: TripStatus.SCHEDULED,
      },
    }),
    prisma.trip.create({
      data: {
        routeId: routes[2].id,
        busId: bus1.id,
        departureTime: d(1, 9),
        arrivalTime: d(1, 11),
        price: 800,
        status: TripStatus.SCHEDULED,
      },
    }),
    prisma.trip.create({
      data: {
        routeId: routes[3].id,
        busId: bus2.id,
        driverProfileId: driver2.id,
        departureTime: d(2, 8),
        arrivalTime: d(2, 11, 30),
        price: 1000,
        status: TripStatus.SCHEDULED,
      },
    }),
    prisma.trip.create({
      data: {
        routeId: routes[5].id,
        busId: bus3.id,
        driverProfileId: driver1.id,
        departureTime: d(3, 7),
        arrivalTime: d(3, 11),
        price: 1100,
        status: TripStatus.SCHEDULED,
      },
    }),
    prisma.trip.create({
      data: {
        routeId: routes[6].id,
        busId: bus1.id,
        departureTime: d(0, 16),
        arrivalTime: d(0, 17),
        price: 300,
        status: TripStatus.SCHEDULED,
      },
    }),
  ]);

  console.log("🎫 Création des réservations...");
  const bus1Seats = await prisma.seat.findMany({ where: { busId: bus1.id }, orderBy: { seatNumber: "asc" } });
  const bus3Seats = await prisma.seat.findMany({ where: { busId: bus3.id }, orderBy: { seatNumber: "asc" } });

  const genTicketNum = (suffix: string) => `AHT-${Date.now().toString(36).toUpperCase()}-${suffix}`;

  const res1 = await prisma.reservation.create({
    data: {
      tripId: trips[0].id,
      userId: client1.id,
      seatId: bus1Seats[0].id,
      passengerName: "Ahmed Benali",
      passengerPhone: "0555 00 00 02",
      totalPrice: 1200,
      status: "CONFIRMED",
    },
  });
  await prisma.ticket.create({
    data: {
      reservationId: res1.id,
      ticketNumber: genTicketNum("R001"),
      qrCode: JSON.stringify({ r: res1.id, ts: Date.now() }),
      status: "ISSUED",
    },
  });

  const res2 = await prisma.reservation.create({
    data: {
      tripId: trips[0].id,
      userId: client2.id,
      seatId: bus1Seats[1].id,
      passengerName: "Nadia Ouali",
      passengerPhone: "0555 00 00 05",
      totalPrice: 1200,
      status: "CONFIRMED",
    },
  });
  await prisma.ticket.create({
    data: {
      reservationId: res2.id,
      ticketNumber: genTicketNum("R002"),
      qrCode: JSON.stringify({ r: res2.id, ts: Date.now() }),
      status: "ISSUED",
    },
  });

  const res3 = await prisma.reservation.create({
    data: {
      tripId: trips[2].id,
      userId: client1.id,
      seatId: bus3Seats[0].id,
      passengerName: "Ahmed Benali",
      passengerPhone: "0555 00 00 02",
      totalPrice: 1500,
      status: "CONFIRMED",
      agentId: agentUser.id,
    },
  });
  await prisma.ticket.create({
    data: {
      reservationId: res3.id,
      ticketNumber: genTicketNum("R003"),
      qrCode: JSON.stringify({ r: res3.id, ts: Date.now() }),
      status: "ISSUED",
    },
  });

  console.log("\n✅ Seed terminé !\n");
  console.log("📋 Comptes créés:");
  console.log(`  Admin     → ${admin.email}    / admin123`);
  console.log(`  Client    → ${client1.email}  / client123`);
  console.log(`  Client    → ${client2.email}  / client123`);
  console.log(`  Chauffeur → ${driverUser.email} / driver123`);
  console.log(`  Chauffeur → ${driverUser2.email} / driver123`);
  console.log(`  Agent     → ${agentUser.email} / agent123`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
