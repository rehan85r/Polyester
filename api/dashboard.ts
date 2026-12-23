import { createHash, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { dashboardData } from "../src/dashboard-data.js";
import { PAGE } from "../src/dashboard-page.js";

const hash = (value: string) => createHash("sha256").update(value).digest();

/** HTTP Basic auth: any username, password from DASHBOARD_PASSWORD. */
function authorized(header: string | undefined, password: string): boolean {
  if (!header?.startsWith("Basic ")) return false;
  const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
  return timingSafeEqual(hash(decoded.slice(decoded.indexOf(":") + 1)), hash(password));
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Frame-Options", "DENY");
  const reply = (status: number, type: string, body: string) => {
    res.statusCode = status;
    res.setHeader("Content-Type", `${type}; charset=utf-8`);
    res.end(body);
  };
  if (req.method !== "GET") return reply(405, "text/plain", "Method not allowed");
  const password = process.env.DASHBOARD_PASSWORD;
  if (!password || password.length < 8) {
    return reply(503, "text/plain", "Dashboard is off. Add DASHBOARD_PASSWORD (8+ characters) in Vercel and redeploy.");
  }
  if (!authorized(req.headers.authorization, password)) {
    // A short pause slows down password guessing.
    if (req.headers.authorization) await new Promise((resolve) => setTimeout(resolve, 1500));
    res.setHeader("WWW-Authenticate", 'Basic realm="Polyester Dashboard", charset="UTF-8"');
    return reply(401, "text/plain", "Password required");
  }
  if (new URL(req.url ?? "/", "http://x").searchParams.get("data")) {
    return reply(200, "application/json", JSON.stringify(await dashboardData()));
  }
  return reply(200, "text/html", PAGE);
}
