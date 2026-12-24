import { createHmac, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { dashboardData } from "../src/dashboard-data.js";
import { PAGE } from "../src/dashboard-page.js";

const DAY_SECONDS = 60 * 60 * 24;

/**
 * Checks the signed data Telegram hands a Mini App. It is signed with the bot token,
 * so it cannot be made up, and only the bot owner's own account is let in.
 */
export function fromOwner(initData: string, botToken: string, ownerId: string): boolean {
  const params = new URLSearchParams(initData);
  const given = Buffer.from(params.get("hash") ?? "", "hex");
  params.delete("hash");
  const check = [...params].map(([key, value]) => `${key}=${value}`).sort().join("\n");
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expected = createHmac("sha256", secret).update(check).digest();
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false;
  if (!(Date.now() / 1000 - Number(params.get("auth_date")) < DAY_SECONDS)) return false;
  try {
    return String((JSON.parse(params.get("user") ?? "{}") as { id?: number }).id) === ownerId;
  } catch {
    return false;
  }
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.setHeader("Cache-Control", "no-store");
  // Telegram's web client shows Mini Apps in a frame; nobody else may.
  res.setHeader("Content-Security-Policy", "frame-ancestors https://web.telegram.org https://*.web.telegram.org");
  res.setHeader("Referrer-Policy", "no-referrer");
  const reply = (status: number, type: string, body: string) => {
    res.statusCode = status;
    res.setHeader("Content-Type", `${type}; charset=utf-8`);
    res.end(body);
  };

  if (req.method !== "GET") return reply(405, "text/plain", "Method not allowed");
  // The page itself holds no account data, so it is served to anyone.
  if (!new URL(req.url ?? "/", "http://x").searchParams.get("data")) return reply(200, "text/html", PAGE);

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const ownerId = process.env.TELEGRAM_CHAT_ID;
  const initData = String(req.headers["x-telegram-init-data"] ?? "");
  if (!botToken || !ownerId || !fromOwner(initData, botToken, ownerId)) return reply(401, "application/json", "{}");
  return reply(200, "application/json", JSON.stringify(await dashboardData()));
}
