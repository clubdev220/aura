import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2];
  const password = process.argv[3];
  const prenom = process.argv[4] ?? "Admin";
  const nom = process.argv[5] ?? "AURA";

  if (!email || !password) {
    console.error("Usage: npx tsx prisma/seed-admin.ts <email> <mot-de-passe> [prenom] [nom]");
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    create: {
      email,
      passwordHash,
      role: "ADMIN",
      membre: { create: { prenom, nom, categorie: "FONDATEUR" } },
    },
    update: { passwordHash, role: "ADMIN" },
  });

  console.log(`Administrateur créé/mis à jour : ${user.email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
