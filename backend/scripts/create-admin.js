import "dotenv/config";
import bcrypt from "bcrypt";
import { z } from "zod";
import { prisma } from "../src/config/prisma.js";

const adminSchema = z.object({
  name: z.string().trim().min(2).max(80),

  email: z.string().trim().email().max(254).toLowerCase(),

  password: z.string()
    .min(16)
    .max(72)
    .refine(
      (value) => Buffer.byteLength(value, "utf8") <= 72,
      "Password exceeds the bcrypt byte limit.",
    ),
});

async function createAdmin() {
  const parsed = adminSchema.safeParse({
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });

  if (!parsed.success) {
    console.error(
      "Invalid administrator details. Provide a valid name, email and password of at least 16 characters.",
    );

    process.exitCode = 1;
    return;
  }

  const { name, email, password } = parsed.data;

  delete process.env.ADMIN_PASSWORD;

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    console.error(
      "An account with this email already exists. No changes were made.",
    );

    process.exitCode = 1;
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: "ADMIN",
      isActive: true,
    },

    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  console.log("[PASS] Administrator account created.");
  console.table(admin);
}

try {
  await createAdmin();
} catch (error) {
  if (error.code === "P2002") {
    console.error("An account with this email already exists.");
  } else {
    console.error("Administrator provisioning failed.");
  }

  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
