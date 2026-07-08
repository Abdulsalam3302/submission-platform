import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const researcher = await prisma.user.upsert({
    where: { email: "researcher@demo.com" },
    update: {},
    create: {
      email: "researcher@demo.com",
      name: "Demo Researcher",
      role: "RESEARCHER",
    },
  });

  const physician = await prisma.user.upsert({
    where: { email: "physician@demo.com" },
    update: {},
    create: {
      email: "physician@demo.com",
      name: "Dr. Demo Physician",
      role: "PHYSICIAN",
    },
  });

  console.log("Seeded users:", researcher.email, physician.email);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
