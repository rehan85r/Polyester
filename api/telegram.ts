import { timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { waitUntil } from "@vercel/functions";
import { getPolyesterBalances, polyesterConnectRpc } from "../src/polyester-auth.js";
import { loadJob, runChunk, saveJob, type Job } from "../src/trader.js";

type VercelRequest = IncomingMessage & { body?: unknown };
type TelegramUpdate = { message?: { text?: string; chat?: { id?: number } } };

const CHUNK_MS = 40_000;

function equal(a: string | undefined, b: string | undefined): boolean {
  if (!a || !b || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

async function send(text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text })
  });
}

async function chain(host: string): Promise<void> {
  await fetch(`https://${host}/api/telegram`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-chain-secret": process.env.TELEGRAM_WEBHOOK_SECRET ?? "" },
    body: JSON.stringify({ chain: true })
  });
}

async function work(host: string): Promise<void> {
  const job = await runChunk(Date.now() + CHUNK_MS, send);
  if (job?.active) await chain(host);
}

async function balanceText(): Promise<string> {
  const rows = await getPolyesterBalances();
  const pick = (symbol: string) => rows.find((row) => row.symbol === symbol)?.available ?? "0";
  return `USDT: ${pick("USDT")}\nSOL: ${pick("SOL")}`;
}

function statusText(job: Job | null): string {
  if (!job) return "Koi job nahi chali.";
  return `${job.active ? "🟢 Chal raha hai" : "🔴 Ruka hua"}\nVolume: ${job.doneVolume.toFixed(0)} / ${job.targetVolume}\nSwaps: ${job.legs}\nUSDT floor: ${job.minUsdt}${job.note ? `\nNote: ${job.note}` : ""}`;
}

async function command(text: string, host: string): Promise<void> {
  const [raw, ...args] = text.trim().split(/\s+/);
  const name = raw.split("@")[0].toLowerCase();
  if (name === "/volume") {
    const target = Number(args[0]);
    const minUsdt = args[1] ? Number(args[1]) : 100;
    if (!Number.isFinite(target) || target <= 0 || !Number.isFinite(minUsdt) || minUsdt < 0) {
      return send("Use: /volume 3000000 [min_usdt_floor]");
    }
    await saveJob({ active: true, targetVolume: target, doneVolume: 0, legs: 0, minUsdt, startedAt: new Date().toISOString() });
    await send(`▶️ Start: ${target} volume ka target, USDT floor ${minUsdt}`);
    return work(host);
  }
  if (name === "/stop") {
    const job = await loadJob();
    if (job) await saveJob({ ...job, active: false, note: "stopped by user" });
    return send(`⏹ Stop kar diya.\n${statusText(job ? { ...job, active: false } : null)}`);
  }
  if (name === "/status") return send(statusText(await loadJob()));
  if (name === "/balance") return send(await balanceText());
  if (name === "/claim") {
    const result = await polyesterConnectRpc("claims.v1.ClaimsService/ClaimDailyReward", {});
    return send(`Claim: ${JSON.stringify(result).slice(0, 500)}`);
  }
  return send("Commands:\n/volume <target> [usdt_floor]\n/stop\n/status\n/balance\n/claim");
}

export default async function handler(req: VercelRequest, res: ServerResponse): Promise<void> {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const host = String(req.headers.host ?? "");
  if (req.method !== "POST" || !secret || !host) {
    res.statusCode = 405;
    return void res.end();
  }

  // Internal self-call that continues a running job.
  if (equal(String(req.headers["x-chain-secret"] ?? ""), secret)) {
    res.statusCode = 202;
    res.end("ok");
    waitUntil(work(host).catch((error) => send(`⚠️ Chain error: ${error instanceof Error ? error.message : error}`)));
    return;
  }

  if (!equal(String(req.headers["x-telegram-bot-api-secret-token"] ?? ""), secret)) {
    res.statusCode = 401;
    return void res.end();
  }

  const update = (req.body ?? {}) as TelegramUpdate;
  const text = update.message?.text;
  const chatId = update.message?.chat?.id;
  res.statusCode = 200;
  res.end("ok");
  if (!text || String(chatId) !== process.env.TELEGRAM_CHAT_ID) return;
  waitUntil(command(text, host).catch((error) => send(`⚠️ ${error instanceof Error ? error.message : error}`)));
}
