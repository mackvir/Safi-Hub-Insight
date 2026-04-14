import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import type { Express, Request, Response } from "express";
import * as db from "../db";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";

function getQueryParam(req: Request, key: string): string | undefined {
  const value = req.query[key];
  return typeof value === "string" ? value : undefined;
}

export function registerOAuthRoutes(app: Express) {
  app.get("/api/oauth/callback", async (req: Request, res: Response) => {
    // ... existing logic ...
  });

  // Development Bypass: Auto-login as the seeded admin user
  app.get("/api/auth/mock-login", async (req: Request, res: Response) => {
    try {
      const openId = process.env.OWNER_OPEN_ID || "admin-user";
      
      const sessionToken = await sdk.createSessionToken(openId, {
        name: "Admin User",
        expiresInMs: ONE_YEAR_MS,
      });

      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      res.redirect(302, "/");
    } catch (error) {
      console.error("[Auth] Mock login failed", error);
      res.status(500).json({ error: "Mock login failed" });
    }
  });
}
