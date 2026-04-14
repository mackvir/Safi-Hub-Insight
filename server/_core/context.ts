import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { PrismaClient } from '@prisma/client';
import type { User } from "../../drizzle/schema";
import { sdk } from "./sdk";

// Singleton Prisma Client
let prisma: PrismaClient | null = null;

// Lazy init Prisma
function getPrismaClient() {
  if (!prisma) {
    try {
      prisma = new PrismaClient();
    } catch (error) {
      console.warn('Failed to initialize Prisma:', error);
      prisma = null;
    }
  }
  return prisma;
}

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
  db: any;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  const db = getPrismaClient();
  let user: any = null;

  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    user = null;
  }

  // Development Bypass
  if (!user && (process.env.NODE_ENV === "development" || !process.env.NODE_ENV)) {
    try {
      user = await db.user.findUnique({
        where: { openId: "admin-user" }
      });
      if (user) {
        console.log(`[Auth Bypass] Logged in as: ${user.name}`);
      }
    } catch (e) {
      console.warn("[Auth Bypass] Admin user not found in DB.");
    }
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
    db,
  };
}
