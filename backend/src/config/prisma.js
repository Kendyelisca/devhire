import "dotenv/config";

import { PrismaClient } from "../../generated/prisma/client.ts";
import { PrismaPg } from "@prisma/adapter-pg";

import { databaseConfig } from "./database.js";

const adapter = new PrismaPg({
  ...databaseConfig,
});

export const prisma = new PrismaClient({
  adapter,
});
