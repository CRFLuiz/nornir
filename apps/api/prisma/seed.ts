import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL ?? "";
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database...");

  // Create demo user
  const user = await prisma.user.upsert({
    where: { email: "demo@nornir.app" },
    update: {},
    create: {
      email: "demo@nornir.app",
      passwordHash: "$2b$10$demohashdemohashdemohashdemohashdemohashdemo", // placeholder
      name: "Demo User",
      timezone: "America/Sao_Paulo",
    },
  });

  console.log("Created user:", user.email);

  // Create default dashboard
  const dashboard = await prisma.dashboard.upsert({
    where: { id: "default-dashboard" },
    update: {},
    create: {
      id: "default-dashboard",
      userId: user.id,
      name: "Geral",
      description: "Dashboard padrao - todos os eventos",
      isDefault: true,
    },
  });

  console.log("Created dashboard:", dashboard.name);

  // Create sample events
  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const events = [
    {
      userId: user.id,
      title: "Reuniao de equipe",
      description: "Daily standup com o time",
      startTime: yesterday,
      endTime: new Date(yesterday.getTime() + 30 * 60 * 1000),
      source: "GOOGLE_CALENDAR" as const,
      temporalDimension: "URD" as const,
      priority: "MEDIUM" as const,
    },
    {
      userId: user.id,
      title: "Almoco com cliente",
      description: "Apresentacao do projeto",
      startTime: now,
      endTime: new Date(now.getTime() + 60 * 60 * 1000),
      source: "GOOGLE_CALENDAR" as const,
      temporalDimension: "VERDANDI" as const,
      priority: "HIGH" as const,
    },
    {
      userId: user.id,
      title: "Revisao de codigo",
      description: "PR review do feature de alertas",
      startTime: tomorrow,
      endTime: new Date(tomorrow.getTime() + 45 * 60 * 1000),
      source: "MANUAL" as const,
      temporalDimension: "SKULD" as const,
      priority: "LOW" as const,
    },
  ];

  for (const event of events) {
    await prisma.event.create({ data: event });
  }

  console.log(`Created ${events.length} events`);
  console.log("Seeding complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
