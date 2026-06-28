import { PrismaClient, Role, TripStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const prisma = new PrismaClient();

const genCode = () => crypto.randomBytes(4).toString("hex").toUpperCase();

async function main() {
  console.log("🌱 Nettoyage des données...");
  await prisma.actionHistory.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.colisPayment.deleteMany();
  await prisma.colis.deleteMany();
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
      email: "admin@transbus.td",
      passwordHash: await hash("admin123"),
      role: Role.ADMIN,
      phone: "+235 66 00 00 01",
    },
  });

  const client1 = await prisma.user.create({
    data: {
      name: "Moussa Mahamat",
      email: "moussa@example.com",
      passwordHash: await hash("client123"),
      role: Role.CLIENT,
      phone: "+235 66 00 00 02",
      clientProfile: { create: { loyaltyPoints: 0, totalTrips: 0 } },
    },
  });

  const client2 = await prisma.user.create({
    data: {
      name: "Fatime Abderamane",
      email: "fatime@example.com",
      passwordHash: await hash("client123"),
      role: Role.CLIENT,
      phone: "+235 66 00 00 05",
      clientProfile: { create: { loyaltyPoints: 30, totalTrips: 3 } },
    },
  });

  const driverUser = await prisma.user.create({
    data: {
      name: "Karim Hassan",
      email: "karim@transbus.td",
      passwordHash: await hash("driver123"),
      role: Role.DRIVER,
      phone: "+235 66 00 00 03",
      driverProfile: { create: { licenseNumber: "TD-12345-B", experience: 8, isAvailable: true } },
    },
  });

  const driverUser2 = await prisma.user.create({
    data: {
      name: "Ibrahim Oumar",
      email: "ibrahim@transbus.td",
      passwordHash: await hash("driver123"),
      role: Role.DRIVER,
      phone: "+235 66 00 00 06",
      driverProfile: { create: { licenseNumber: "TD-98765-A", experience: 5, isAvailable: true } },
    },
  });

  const agentUser = await prisma.user.create({
    data: {
      name: "Aisha Saleh",
      email: "aisha@transbus.td",
      passwordHash: await hash("agent123"),
      role: Role.AGENT,
      phone: "+235 66 00 00 04",
    },
  });

  const secretaireUser = await prisma.user.create({
    data: {
      name: "Mariama Djibrine",
      email: "mariama@transbus.td",
      passwordHash: await hash("secretaire123"),
      role: Role.SECRETAIRE,
      phone: "+235 66 00 00 07",
    },
  });

  const controleurUser = await prisma.user.create({
    data: {
      name: "Hassan Brahim",
      email: "hassan@transbus.td",
      passwordHash: await hash("controleur123"),
      role: Role.CONTROLEUR,
      phone: "+235 66 00 00 08",
    },
  });

  const driver1 = await prisma.driverProfile.findUniqueOrThrow({ where: { userId: driverUser.id } });
  const driver2 = await prisma.driverProfile.findUniqueOrThrow({ where: { userId: driverUser2.id } });

  console.log("🚌 Création des bus...");
  const bus1 = await prisma.bus.create({
    data: {
      plateNumber: "TD-2020-001",
      model: "Tourismo",
      brand: "Mercedes",
      year: 2020,
      capacity: 40,
      amenities: ["Climatisation", "USB"],
    },
  });
  for (let i = 1; i <= 40; i++) {
    await prisma.seat.create({
      data: {
        busId: bus1.id,
        seatNumber: String(i).padStart(2, "0"),
        seatClass: i <= 4 ? "VIP" : "STANDARD",
      },
    });
  }

  const bus2 = await prisma.bus.create({
    data: {
      plateNumber: "CM-2019-002",
      model: "Crossway",
      brand: "Iveco",
      year: 2019,
      capacity: 35,
      amenities: ["Climatisation"],
    },
  });
  for (let i = 1; i <= 35; i++) {
    await prisma.seat.create({
      data: { busId: bus2.id, seatNumber: String(i).padStart(2, "0") },
    });
  }

  const bus3 = await prisma.bus.create({
    data: {
      plateNumber: "TD-2021-003",
      model: "ZK6122H",
      brand: "Yutong",
      year: 2021,
      capacity: 45,
      amenities: ["Climatisation", "WiFi", "USB"],
    },
  });
  for (let i = 1; i <= 45; i++) {
    await prisma.seat.create({
      data: {
        busId: bus3.id,
        seatNumber: String(i).padStart(2, "0"),
        seatClass: i <= 6 ? "PREMIUM" : "STANDARD",
      },
    });
  }

  console.log("🗺️  Création des trajets (routes)...");
  const routes = await Promise.all([
    prisma.route.create({ data: { origin: "N'Djamena",  destination: "Abéché",    distance: 870, duration: 720 } }),
    prisma.route.create({ data: { origin: "N'Djamena",  destination: "Moundou",   distance: 520, duration: 480 } }),
    prisma.route.create({ data: { origin: "N'Djamena",  destination: "Sarh",      distance: 590, duration: 540 } }),
    prisma.route.create({ data: { origin: "Moundou",    destination: "Douala",    distance: 980, duration: 840 } }),
    prisma.route.create({ data: { origin: "N'Djamena",  destination: "Maroua",    distance: 410, duration: 360 } }),
    prisma.route.create({ data: { origin: "Yaoundé",    destination: "Douala",    distance: 240, duration: 210 } }),
    prisma.route.create({ data: { origin: "N'Djamena",  destination: "Bongor",    distance: 250, duration: 240 } }),
    prisma.route.create({ data: { origin: "Douala",     destination: "Bafoussam", distance: 250, duration: 240 } }),
  ]);

  console.log("✈️  Création des voyages...");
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
        routeId: routes[0].id, busId: bus1.id, driverProfileId: driver1.id,
        departureTime: d(1, 6), arrivalTime: d(1, 18), price: 12000, status: TripStatus.SCHEDULED,
      },
    }),
    prisma.trip.create({
      data: {
        routeId: routes[1].id, busId: bus2.id, driverProfileId: driver2.id,
        departureTime: d(1, 8), arrivalTime: d(1, 16), price: 8000, status: TripStatus.SCHEDULED,
      },
    }),
    prisma.trip.create({
      data: {
        routeId: routes[2].id, busId: bus3.id, driverProfileId: driver1.id,
        departureTime: d(2, 7), arrivalTime: d(2, 16), price: 9000, status: TripStatus.SCHEDULED,
      },
    }),
    prisma.trip.create({
      data: {
        routeId: routes[4].id, busId: bus1.id, driverProfileId: driver2.id,
        departureTime: d(1, 7), arrivalTime: d(1, 13), price: 6500, status: TripStatus.SCHEDULED,
      },
    }),
    prisma.trip.create({
      data: {
        routeId: routes[5].id, busId: bus2.id,
        departureTime: d(2, 6), arrivalTime: d(2, 9, 30), price: 3500, status: TripStatus.SCHEDULED,
      },
    }),
    prisma.trip.create({
      data: {
        routeId: routes[6].id, busId: bus3.id, driverProfileId: driver2.id,
        departureTime: d(0, 14), arrivalTime: d(0, 18), price: 4000, status: TripStatus.BOARDING,
      },
    }),
  ]);

  console.log("🎫 Création des réservations et tickets...");
  const bus1Seats = await prisma.seat.findMany({ where: { busId: bus1.id }, orderBy: { seatNumber: "asc" } });
  const bus3Seats = await prisma.seat.findMany({ where: { busId: bus3.id }, orderBy: { seatNumber: "asc" } });

  const genTicketNum = (suffix: string) => `TBD-${Date.now().toString(36).toUpperCase()}-${suffix}`;

  const res1 = await prisma.reservation.create({
    data: {
      tripId: trips[0].id, userId: client1.id, seatId: bus1Seats[0].id,
      passengerName: "Moussa Mahamat", passengerPhone: "+235 66 00 00 02",
      totalPrice: 12000, status: "CONFIRMED", agentId: secretaireUser.id,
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
  await prisma.payment.create({
    data: {
      reservationId: res1.id, amount: 12000, method: "CASH", status: "COMPLETED",
      paidAt: new Date(),
    },
  });

  const res2 = await prisma.reservation.create({
    data: {
      tripId: trips[0].id, userId: client2.id, seatId: bus1Seats[1].id,
      passengerName: "Fatime Abderamane", passengerPhone: "+235 66 00 00 05",
      totalPrice: 12000, status: "CONFIRMED", agentId: agentUser.id,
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
      tripId: trips[2].id, userId: client1.id, seatId: bus3Seats[0].id,
      passengerName: "Moussa Mahamat", passengerPhone: "+235 66 00 00 02",
      totalPrice: 9000, status: "CONFIRMED",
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

  console.log("📦 Création des colis...");
  await prisma.colis.create({
    data: {
      tripId: trips[1].id,
      enregistreParId: secretaireUser.id,
      expediteurNom: "Ali Mahamat",
      expediteurPhone: "+235 66 11 22 33",
      destinataireNom: "Omar Ibrahim",
      destinatairePhone: "+235 66 44 55 66",
      description: "Vêtements et chaussures",
      poids: 12.5,
      prix: 3000,
      status: "ENREGISTRE",
      qrCode: `COLIS-${genCode()}-${Date.now().toString(36).toUpperCase()}`,
      codeTracking: `TBD-COL-${genCode()}`,
    },
  });

  await new Promise((r) => setTimeout(r, 10)); // avoid duplicate timestamps

  await prisma.colis.create({
    data: {
      tripId: trips[1].id,
      enregistreParId: secretaireUser.id,
      expediteurNom: "Hawa Djibrine",
      expediteurPhone: "+235 66 77 88 99",
      destinataireNom: "Mariam Ali",
      description: "Produits alimentaires",
      poids: 25.0,
      prix: 5000,
      status: "ENREGISTRE",
      qrCode: `COLIS-${genCode()}-${(Date.now() + 1).toString(36).toUpperCase()}`,
      codeTracking: `TBD-COL-${genCode()}`,
    },
  });

  console.log("\n✅ Seed terminé !\n");
  console.log("📋 Comptes créés :");
  console.log(`  Admin        → ${admin.email}          / admin123`);
  console.log(`  Client       → ${client1.email}     / client123`);
  console.log(`  Client       → ${client2.email}      / client123`);
  console.log(`  Chauffeur    → ${driverUser.email}     / driver123`);
  console.log(`  Chauffeur    → ${driverUser2.email}   / driver123`);
  console.log(`  Agent        → ${agentUser.email}       / agent123`);
  console.log(`  Secrétaire   → ${secretaireUser.email}   / secretaire123`);
  console.log(`  Contrôleur   → ${controleurUser.email}   / controleur123`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
