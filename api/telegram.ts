import { timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { waitUntil } from "@vercel/functions";
import { getPolyesterBalances, polyesterConnectRpc } from "../src/polyester-auth.js";
import { kv, setHardDeadline, assetMeta, balanceOf, jobSummary, decToBig, floorToScale, loadJob, runChunk, totalVolume, saveJob, swapOnce, toNumber, type Job } from "../src/trader.js";
import { feesText } from "../src/fees.js";
import { loadMakerJob, saveMakerJob, runMakerChunk, makerTest, makerStatus, makerSummary, shortNum, parseAmount, startMakerJob } from "../src/maker.js";
import { parseIntent, type Intent } from "../src/nl.js";
import { aiParse, savePending, takePending } from "../src/ai.js";

type VercelRequest = IncomingMessage & { body?: unknown };
type TelegramUpdate = {
  message?: { text?: string; chat?: { id?: number } };
  callback_query?: { id?: string; data?: string; message?: { chat?: { id?: number } } };
};

const CHUNK_MS = 230_000;
const LOCK_KEY = "polyester:trader:lock";

function equal(a: string | undefined, b: string | undefined): boolean {
  if (!a || !b || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

type Button = { text: string; callback_data: string };

async function send(text: string, buttons?: Button[]): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, ...(buttons ? { reply_markup: { inline_keyboard: [buttons] } } : {}) })
  });
}

async function chain(host: string): Promise<void> {
  let lastError = "";
  const qstashToken = process.env.QSTASH_TOKEN;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      if (qstashToken) {
        // Upstash QStash calls us back from outside Vercel, so Vercel's self-call loop detection (HTTP 508) never triggers.
        const base = (process.env.QSTASH_URL ?? "https://qstash.upstash.io").replace(/\/$/, "");
        const response = await fetch(`${base}/v2/publish/https://${host}/api/telegram`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${qstashToken}`,
            "Content-Type": "application/json",
            "Upstash-Forward-x-chain-secret": process.env.TELEGRAM_WEBHOOK_SECRET ?? "",
            "Upstash-Retries": "0"
          },
          body: JSON.stringify({ chain: true })
        });
        if (response.ok) return;
        lastError = `QStash HTTP ${response.status}`;
        await new Promise((resolve) => setTimeout(resolve, 1000));
        continue;
      }
      const response = await fetch(`https://${host}/api/telegram`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-chain-secret": process.env.TELEGRAM_WEBHOOK_SECRET ?? "" },
        body: JSON.stringify({ chain: true })
      });
      if (response.ok) return;
      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  await send(`⚠️ Could not continue the job (${lastError}). Send /resume.`);
}

async function work(host: string): Promise<void> {
  // One worker at a time: a watchdog ping while a chunk is running must not start a second one.
  const got = await kv(["SET", LOCK_KEY, String(Date.now()), "NX", "EX", "300"]);
  if (got !== "OK") return;
  let active = false;
  setHardDeadline(Date.now() + 285_000);
  try {
    const maker = await loadMakerJob();
    if (maker?.active) {
      active = !!(await runMakerChunk(Date.now() + CHUNK_MS, send))?.active;
    } else {
      active = !!(await runChunk(Date.now() + CHUNK_MS, send))?.active;
    }
  } finally {
    await kv(["DEL", LOCK_KEY]).catch(() => undefined);
  }
  if (active) await chain(host);
}

async function balanceText(): Promise<string> {
  const rows = await getPolyesterBalances();
  const pick = (symbol: string) => rows.find((row) => row.symbol === symbol)?.available ?? "0";
  const fmt = (v: string) => Number(v).toLocaleString("en-US", { maximumFractionDigits: 2 });
  const lines = ["Available Balance 💰", "", `USDT: $${Math.round(Number(pick("USDT"))).toLocaleString("en-US")}`];
  if (Number(pick("SOL")) > 0) lines.push(`SOL: ${fmt(pick("SOL"))}`);
  return lines.join("\n");
}

function statusText(job: Job | null): string {
  if (!job) return "No job has run yet.";
  return `${job.active ? "🟢 Running" : "🔴 Stopped"}\nVolume: ${job.doneVolume.toFixed(0)} / ${job.targetVolume}\nSwaps: ${job.legs}\nUSDT floor: ${job.minUsdt}\nPairs: ${job.mode === "sol" ? "SOL/USDT" : "all"}${job.holding ? `\nHolding: ${job.holding.amount} ${job.holding.symbol}` : ""}${job.note ? `\nNote: ${job.note}` : ""}`;
}

async function runSwap(amount: number | "all", from: string, to: string): Promise<void> {
  const job = await loadJob();
  if (job?.active) return send("A volume job is running. Send /stop first, then swap.");
  const meta = await assetMeta();
  if (from === to || !meta[from] || !meta[to]) return send(`Unknown asset: ${from} → ${to}`);
  const rows = await getPolyesterBalances();
  const available = decToBig(rows.find((row) => row.symbol === from)?.available ?? "0");
  const units = amount === "all" ? (available * 9999n) / 10000n : decToBig(String(amount));
  if (units <= 0n || units > available) {
    return send(`Not enough ${from}: ${toNumber(available)} available`);
  }
  const text = floorToScale(units, meta[from].scale);
  if (decToBig(text) <= 0n) return send(`Amount is too small for ${from}.`);
  await send(`🔄 Swap: ${text} ${from} → ${to} ...`);
  const received = await swapOnce(meta[from].id, meta[to].id, text, `tg-nl-${Date.now()}`);
  await send(`✅ Done: ${text} ${from} → ${toNumber(received)} ${to}`);
}

async function execute(intent: Intent, host: string): Promise<void> {
  if (intent.kind === "swap") return runSwap(intent.amount, intent.from, intent.to);
  if (intent.kind === "volume") return command(`/market ${intent.target}${intent.solOnly ? " 100 sol" : ""}`, host);
  if (intent.kind === "stop") return command("/stop", host);
  if (intent.kind === "status") return command("/status", host);
  if (intent.kind === "balance") return command("/balance", host);
  if (intent.kind === "claim") return command("/claim", host);
  if (intent.kind === "vip") return command("/vip", host);
}

async function answerCallback(id: string | undefined, text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !id) return;
  await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ callback_query_id: id, text })
  });
}

async function command(text: string, host: string): Promise<void> {
  if (!text.trim().startsWith("/")) {
    if (/^\s*resume\s*$/i.test(text)) return command("/resume", host);
    const lv = /^\s*(?:limit|maker)\s+(?:volume|vol)\s+([\d.,]+\s*[kKmM]?)\s*$/i.exec(text);
    if (lv) return command(`/limit ${lv[1].replace(/\s+/g, "")} auto all`, host);
    const mv = /^\s*market\s+(?:volume|vol)\s+([\d.,]+\s*[kKmM]?)\s*$/i.exec(text);
    if (mv) return command(`volume ${mv[1].replace(/\s+/g, "")}`, host);
    const intent = parseIntent(text, Object.keys(await assetMeta()));
    if (intent.kind === "swap") return runSwap(intent.amount, intent.from, intent.to);
    if (intent.kind === "volume") return command(`/market ${intent.target}${/\bsol\b/i.test(text) ? " 100 sol" : ""}`, host);
    if (intent.kind === "stop") return command("/stop", host);
    if (intent.kind === "status") return command("/status", host);
    if (intent.kind === "balance") return command("/balance", host);
    if (intent.kind === "claim") return command("/claim", host);
    if (intent.kind === "vip") return command("/vip", host);
    let ai: Intent | null = null;
    try {
      ai = await aiParse(text, Object.keys(await assetMeta()));
    } catch (error) {
      await send(`⚠️ AI error: ${error instanceof Error ? error.message : error}`);
    }
    if (ai && ai.kind === "chat") return send(ai.reply);
    if (ai && ai.kind !== "unknown") {
      if (ai.kind === "swap" || ai.kind === "volume") {
        const id = Math.random().toString(36).slice(2, 10);
        const label = ai.kind === "swap"
          ? `${ai.amount === "all" ? "Sab" : ai.amount} ${ai.from} → ${ai.to} swap`
          : `${ai.target} volume job${ai.solOnly ? " (SOL/USDT only)" : " (all USDT pairs)"}`;
        await savePending(id, { intent: ai, label });
        return send(`🤖 I understood: ${label}\nConfirm?`, [
          { text: "✅ Confirm", callback_data: `ok:${id}` },
          { text: "❌ Cancel", callback_data: `no:${id}` }
        ]);
      }
      return execute(ai, host);
    }
    return send("I did not understand. Try:\n• swap 1k USDT to BTC\n• volume 1M\n• stop / status / balance / claim / vip");
  }
  const [raw, ...args] = text.trim().split(/\s+/);
  const name = raw.split("@")[0].toLowerCase();
  if (name === "/limit") {
    const target = parseAmount(args[0]);
    const symbol = args[1] ? args[1].toUpperCase() : "AUTO";
    const orderUsd = args[2] && args[2].toLowerCase() !== "all" ? parseAmount(args[2]) : 0;
    if (!Number.isFinite(target) || target <= 0 || !Number.isFinite(orderUsd) || orderUsd < 0) {
      return send("Use: limit volume 500k\nor: /limit 100k [PAIR|auto] [order_usd|all]\nFirst run /limittest to check the API.");
    }
    if ((await loadJob())?.active) return send("A swap volume job is running. Send /stop first.");
    if ((await loadMakerJob())?.active) return send("A maker job is already running. Send /stop first.");
    if (await kv(["GET", LOCK_KEY])) return send("A worker is still active (or just stopped). Wait a few minutes and try again.");
    const mj = await startMakerJob(target, symbol, orderUsd);
    await send(`▶️ Limit Order Start\n\n📊 Volume: ${shortNum(mj.target)}\n📈 Order: Post Only`);
    return work(host);
  }
  if (name === "/limittest") {
    return send(await makerTest((args[0] ?? "BTC-USDT").toUpperCase()));
  }
  if (name === "/market") {
    if ((await loadMakerJob())?.active) return send("A maker job is running. Send /stop first.");
    const target = Number(args[0]);
    const mode = args.some((arg) => arg.toLowerCase() === "sol") ? "sol" : "all";
    const minUsdt = args[1] && !Number.isNaN(Number(args[1])) ? Number(args[1]) : 100;
    if (!Number.isFinite(target) || target <= 0 || !Number.isFinite(minUsdt) || minUsdt < 0) {
      return send("Use: /market 3000000 [min_usdt_floor]");
    }
    await saveJob({ active: true, targetVolume: target, doneVolume: 0, legs: 0, minUsdt, mode, startedAt: new Date().toISOString(), startUsdt: toNumber(await balanceOf("USDT")) });
    await send(`▶️ Market Order Start

📊 Volume: ${shortNum(target)}
📈 Order: Market Only`);
    return work(host);
  }
  if (name === "/resume") {
    const mj = await loadMakerJob();
    const sj = await loadJob();
    const makerNewer = !!mj && (!sj || new Date(mj.startedAt).getTime() > new Date(sj.startedAt).getTime());
    if (mj && makerNewer) {
      if (mj.done >= mj.target && BigInt(mj.holdScaled) <= 0n) return send("Nothing to resume. Start a job with: /limit 100k");
      if (await kv(["GET", LOCK_KEY])) return send("A worker is still active (or just stopped). Wait a few minutes, then send /resume again.");
      await saveMakerJob({ ...mj, active: true, note: "resumed" });
      await send(`▶️ Resuming maker job: ${mj.done.toFixed(0)} / ${mj.target}`);
      return work(host);
    }
    const job = await loadJob();
    if (!job || (job.doneVolume >= job.targetVolume && !job.holding)) return send("Nothing to resume. Start a job with: volume 200k");
    if (await kv(["GET", LOCK_KEY])) return send("A worker is still active (or just stopped). Wait a few minutes, then send /resume again.");
    await saveJob({ ...job, active: true, note: "resumed" });
    await send(`▶️ Resuming: ${job.doneVolume.toFixed(0)} / ${job.targetVolume}${job.holding ? `, holding ${job.holding.amount} ${job.holding.symbol}` : ""}`);
    return work(host);
  }
  if (name === "/stop") {
    const mj = await loadMakerJob();
    if (mj?.active) {
      await saveMakerJob({ ...mj, active: false, note: "stopped by user" });
      await send("⏹ Stopping maker job after the current quote (up to 30 seconds)...");
      if (!(await kv(["GET", LOCK_KEY]))) await send(await makerSummary({ ...mj, active: false }));
      return;
    }
    const job = await loadJob();
    if (!job?.active && !(await kv(["GET", LOCK_KEY]))) return send("No job is running right now. Use /status to see the last job.");
    if (job) await saveJob({ ...job, active: false, note: "stopped by user" });
    await send(`⏹ Stopped.\n${statusText(job ? { ...job, active: false } : null)}`);
    return job ? send(await jobSummary({ ...job, active: false })) : undefined;
  }
  if (name === "/status") {
    const mj = await loadMakerJob();
    if (mj?.active) return send(`${makerStatus(mj)}\n\nBot lifetime volume (all jobs): ${(await totalVolume()).toFixed(0)}`);
  }
  if (name === "/status") {
    const sj = await loadJob();
    if (!sj?.active) return send("🤖 Bot Not Running");
    return send(`${statusText(sj)}\n\nBot lifetime volume (all jobs): ${(await totalVolume()).toFixed(0)}`);
  }
  if (name === "/balance") return send(await balanceText());
  if (name === "/fees") {
    try { return send(await feesText()); } catch (e) { return send("Could not fetch fee rates: " + (e instanceof Error ? e.message : String(e))); }
  }
  if (name === "/vip") {
    try {
      const r = await polyesterConnectRpc<Record<string, unknown>>("vip.v1.VIPService/GetVIPStatus", {});
      const num = (v: unknown) => Number(v ?? 0);
      const usd = (n: number) => "$" + (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}K` : `${Math.round(n)}`);
      const next = r.nextTierThresholds as { tier?: number; volumeThresholdUsd?: string } | undefined;
      const lines = [
        "Polyester Account 👤",
        "",
        `🏆 Tier: VIP${r.tier}`,
        `📊 Volume: ${usd(num(r.settledVolume30dUsd))}`,
        `📈 Portfolio: ${usd(num(r.averageAop30dUsd))}`
      ];
      if (next?.volumeThresholdUsd) lines.push(`🎯 VIP${next.tier} Needs: ${usd(num(next.volumeThresholdUsd))}`);
      return send(lines.join("\n"));
    } catch (error) {
      return send(`⚠️ VIP status error: ${error instanceof Error ? error.message : error}`);
    }
  }
  if (name === "/cancelswap") {
    const key = text.trim().split(/\s+/)[1];
    if (!key) return send("Use: /cancelswap <swap key>, e.g. /cancelswap tg-1797483932645-4-b");
    try {
      const got = await polyesterConnectRpc<{ swap?: Record<string, unknown> }>("swap.v1.SwapService/GetSwap", { idempotencyKey: key });
      const sw = got.swap ?? {};
      const id = sw.swapId ?? sw.id;
      if (sw.isTerminal) return send(`Swap ${key} has already finished: ${sw.status}`);
      if (!id) return send(`Swap id not found. Raw: ${JSON.stringify(got).slice(0, 600)}`);
      const res = await polyesterConnectRpc<{ swap?: Record<string, unknown> }>("swap.v1.SwapService/CancelSwap", { swapId: id });
      return send(`🛑 Cancel sent. Status: ${res.swap?.status ?? "?"}\n${JSON.stringify(res).slice(0, 500)}`);
    } catch (error) {
      return send(`⚠️ Cancel error: ${error instanceof Error ? error.message : error}`);
    }
  }
  if (name === "/claim") {
    const result = await polyesterConnectRpc("claims.v1.ClaimsService/ClaimDailyReward", {});
    return send(`Claim: ${JSON.stringify(result).slice(0, 500)}`);
  }
  return send("Commands:\n/limit <target>  (limit orders)\n/market <target>  (market orders)\n/stop\n/status\n/balance\n/claim\n/vip\n/fees\n/resume\n/limittest\n\nOr type: limit volume 500k / market volume 500k");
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
  const callback = update.callback_query;
  if (callback) {
    res.statusCode = 200;
    res.end("ok");
    if (String(callback.message?.chat?.id) !== process.env.TELEGRAM_CHAT_ID) return;
    waitUntil((async () => {
      const [action, id] = String(callback.data ?? "").split(":");
      await answerCallback(callback.id, action === "ok" ? "Working..." : "Cancel");
      const pending = id ? await takePending(id) : null;
      if (!pending) return send("This request expired (5 minutes). Please send it again.");
      if (action !== "ok") return send("❌ Cancelled.");
      return execute(pending.intent, host);
    })().catch((error) => send(`⚠️ ${error instanceof Error ? error.message : error}`)));
    return;
  }
  const text = update.message?.text;
  const chatId = update.message?.chat?.id;
  res.statusCode = 200;
  res.end("ok");
  if (!text || String(chatId) !== process.env.TELEGRAM_CHAT_ID) return;
  waitUntil(command(text, host).catch((error) => send(`⚠️ ${error instanceof Error ? error.message : error}`)));
}
