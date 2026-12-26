import { timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { waitUntil } from "@vercel/functions";
import { getPolyesterBalances, polyesterConnectRpc } from "../src/polyester-auth.js";
import { kv, setHardDeadline, assetMeta, jobSummary, decToBig, floorToScale, loadJob, runChunk, sellHolding, saveJob, swapOnce, toNumber, type Job } from "../src/trader.js";
import { loadMakerJob, saveMakerJob, runMakerChunk, makerStatus, makerSummary, sellOnStop, parseAmount, startMakerJob, livePrice } from "../src/maker.js";
import { parseIntent, type Intent, isSwapAll } from "../src/nl.js";
import { toTelegramHtml, num, qty } from "../src/format.js";
import { baseline, jobFees, jobVolume, shown } from "../src/stats.js";
import { convertDust } from "../src/dust.js";
import { runAgent, type Action, type Readers } from "../src/ai.js";

type VercelRequest = IncomingMessage & { body?: unknown };
type TelegramUpdate = {
  message?: { text?: string; chat?: { id?: number } };
};

const CHUNK_MS = 230_000;
const LOCK_KEY = "polyester:trader:lock";

function equal(a: string | undefined, b: string | undefined): boolean {
  if (!a || !b || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

/** Calls the Telegram Bot API for the owner's chat. Does nothing until the bot is configured. */
async function telegram(method: string, body: Record<string, unknown>): Promise<Response | null> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return null;
  return fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, ...body })
  });
}

async function send(text: string): Promise<void> {
  await telegram("sendMessage", { text });
}

/** Sends an AI reply with bold text and bullets; falls back to plain text if Telegram rejects the markup. */
async function sendRich(text: string): Promise<void> {
  const response = await telegram("sendMessage", { text: toTelegramHtml(text), parse_mode: "HTML" });
  if (response && !response.ok) await send(text);
}

/** Shows "typing..." while the agent thinks. */
async function typing(): Promise<void> {
  await telegram("sendChatAction", { action: "typing" }).catch(() => undefined);
}

/** Puts a Dashboard button in the chat's menu and sends one in a message. */
async function openDashboard(host: string): Promise<void> {
  const web_app = { url: `https://${host}/api/dashboard` };
  await telegram("setChatMenuButton", { menu_button: { type: "web_app", text: "Open", web_app } });
  const response = await telegram("sendMessage", { text: "📊 Dashboard", reply_markup: { inline_keyboard: [[{ text: "Open Dashboard", web_app }]] } });
  if (response && !response.ok) await send("⚠️ Could not add the Dashboard button.");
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
  await endIdleJobs(`Could not continue the job (${lastError}).`);
}

// Set while one chunk hands over to the next, when no worker holds the lock.
const CHAIN_KEY = "polyester:trader:chaining";
const markChaining = () => kv(["SET", CHAIN_KEY, "1", "EX", "120"]);
const workerAlive = async () => !!(await kv(["GET", LOCK_KEY])) || !!(await kv(["GET", CHAIN_KEY]));

/** Ends whatever job is still marked active. A job that stopped for any reason is over and is never resumed. */
async function endJobs(reason: string): Promise<void> {
  await kv(["DEL", CHAIN_KEY]).catch(() => undefined);
  const mj = await loadMakerJob();
  if (mj?.active) {
    const ended = { ...mj, active: false, note: reason };
    await saveMakerJob(ended);
    await sellOnStop(ended);
    await saveMakerJob(ended);
    await send(await makerSummary(ended));
  }
  const job = await loadJob();
  if (job?.active) {
    const ended = { ...job, active: false, note: reason };
    await saveJob(ended);
    await sellHolding(ended);
    await saveJob(ended);
    await send(reason === "stopped by user" ? await jobSummary(ended) : `⚠️ ${reason}\n\n${await jobSummary(ended)}`);
  }
}

/** Ends jobs under the worker lock. Returns false if a worker is running, which then finishes the job itself. */
async function endIdleJobs(reason: string): Promise<boolean> {
  if ((await kv(["SET", LOCK_KEY, String(Date.now()), "NX", "EX", "300"])) !== "OK") return false;
  try {
    await endJobs(reason);
  } finally {
    await kv(["DEL", LOCK_KEY]).catch(() => undefined);
  }
  return true;
}

/** A job marked active with no worker behind it has died (crash or timeout): close it. */
async function closeDeadJobs(): Promise<void> {
  if (await workerAlive()) return;
  if ((await loadMakerJob())?.active || (await loadJob())?.active) await endIdleJobs("The bot stopped unexpectedly.");
}

async function work(host: string): Promise<void> {
  // One worker at a time: a watchdog ping while a chunk is running must not start a second one.
  const got = await kv(["SET", LOCK_KEY, String(Date.now()), "NX", "EX", "300"]);
  if (got !== "OK") return;
  let active = false;
  setHardDeadline(Date.now() + 285_000);
  try {
    await kv(["DEL", CHAIN_KEY]);
    const maker = await loadMakerJob();
    if (maker?.active) {
      active = !!(await runMakerChunk(Date.now() + CHUNK_MS, send))?.active;
    } else {
      active = !!(await runChunk(Date.now() + CHUNK_MS, send))?.active;
    }
    if (active) await markChaining();
  } catch (error) {
    await endJobs(`Error: ${(error instanceof Error ? error.message : String(error)).slice(0, 300)}`);
  } finally {
    await kv(["DEL", LOCK_KEY]).catch(() => undefined);
    setHardDeadline(Number.POSITIVE_INFINITY);
  }
  if (active) await chain(host);
}

/** Dollar figures in the balance reply: $999 stays, 1,000 and above become $1K, $5.4K, $1.25M. */
function usdShort(value: number): string {
  return value < 1000 ? `$${num(value)}` : `$${new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(value)}`;
}

/** $999, then $1K, $1.1K ... $1M, $1.5M. Cut to one decimal, so a step shows only once it is reached. */
function vipUsd(value: number): string {
  const step = value >= 1e9 ? 1e8 : value >= 1e6 ? 1e5 : value >= 1e3 ? 100 : 1;
  return `$${new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(Math.floor(value / step) * step)}`;
}

/** Every held token with its USD value (null when it has no price), and the total of the priced ones. */
async function portfolio() {
  const rows = (await getPolyesterBalances()).filter((row) => Number(row.available) >= 1e-6);
  const priced = await Promise.all(rows.map(async (row) => {
    const amount = Number(row.available);
    const stable = row.symbol === "USDT" || row.symbol === "USDC";
    const price = stable ? null : await livePrice(row.symbol).catch(() => null);
    const usd = stable ? amount : price ? amount * (price.bid + price.ask) / 2 : null;
    return { symbol: row.symbol, available: row.available, usd };
  }));
  priced.sort((a, b) => (b.usd ?? 0) - (a.usd ?? 0));
  return { priced, total: priced.reduce((sum, row) => sum + (row.usd ?? 0), 0) };
}

async function balanceText(): Promise<string> {
  const { priced, total } = await portfolio();
  if (!priced.length) return "💰 Balance: $0";
  const lines = priced.map((row) => `${row.symbol}: ${qty(row.available)} • ${row.usd === null ? "price not available" : usdShort(row.usd)}`);
  return [`💰 Balance: ${usdShort(total)}`, "", ...lines].join("\n");
}

async function accountText(): Promise<string> {
  try {
    const [held, vip, stats] = await Promise.all([
      portfolio(),
      polyesterConnectRpc<{ tier?: number; settledVolume30dUsd?: string; nextTierThresholds?: { tier?: number; volumeThresholdUsd?: string } }>("vip.v1.VIPService/GetVIPStatus", {}),
      polyesterConnectRpc<{ tradeCount?: string; realizedPnlUsd?: string }>("pnl.v1.ProfitAndLossService/GetTradingStatistics", { window: "PROFIT_AND_LOSS_WINDOW_DAYS_30" })
    ]);
    const next = vip.nextTierThresholds;
    return [
      "👤 Polyester Account",
      "",
      `💰 Balance: $${num(held.total)}`,
      `📊 Volume: $${num(vip.settledVolume30dUsd ?? 0)}`,
      `👑 Current Tier: VIP${vip.tier ?? 0}`,
      ...(next?.volumeThresholdUsd ? [`🎯 Next Tier: VIP${next.tier} ${vipUsd(Number(next.volumeThresholdUsd))}`] : []),
      `🔃 Trades: ${num(stats.tradeCount ?? 0)}`,
      `💵 Fees: $${num(0 - Number(stats.realizedPnlUsd ?? 0))}`
    ].join("\n");
  } catch (error) {
    return `⚠️ Account update failed: ${error instanceof Error ? error.message.slice(0, 200) : error}`;
  }
}

/** Claims today's reward. Retrying returns the same claim, so an older claim time means it was already claimed. */
async function claimText(): Promise<string> {
  const started = Date.now();
  try {
    const claim = await polyesterConnectRpc<{ state?: string; claimedAt?: string; resetAt?: string }>("claims.v1.ClaimsService/ClaimDailyReward", {});
    const now = new Date();
    const reset = claim.resetAt ? Date.parse(claim.resetAt) : Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
    const minutes = Math.max(0, Math.floor((reset - now.getTime()) / 60_000));
    const left = `⏳ Time Left: ${Math.floor(minutes / 60)}h:${String(minutes % 60).padStart(2, "0")}m`;
    if (claim.state === "CLAIM_CLAIMED") {
      const already = claim.claimedAt !== undefined && Date.parse(claim.claimedAt) < started - 15_000;
      return `✅ ${already ? "Already Claimed" : "Reward Claimed"}\n\n${left}`;
    }
    if (claim.state === "CLAIM_PROCESSING" || claim.state === "CLAIM_PAYOUT_DELAYED") return `⏳ Claim is processing\n\n${left}`;
    return "No reward is available right now.";
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    if (text.includes("SOCIAL_VERIFICATION_REQUIRED")) return "⚠️ Verify an X or Discord account on Polyester first, then claim.";
    if (/permission_denied|PERMISSION_DENIED/.test(text)) return "⚠️ This API key is not allowed to claim. Enable the \"Claim Daily Reward\" permission on the key.";
    if (text.includes("CLAIM_UNAVAILABLE")) return "No reward is available today.";
    return `⚠️ Claim failed: ${text.slice(0, 200)}`;
  }
}

async function feesText(job: Job): Promise<string> {
  const fees = await jobFees(job.base);
  return fees === null ? "—" : `$${num(fees)}`;
}

async function statusText(job: Job | null): Promise<string> {
  if (!job) return "No job has run yet.";
  return `${job.active ? "🟢 Running" : "🔴 Stopped"}\nVolume: ${shown(await jobVolume(job.base, job.doneVolume))} / ${num(job.targetVolume)}\nSwaps: ${num(job.legs)}\nFees: ${await feesText(job)}\nUSDT floor: ${num(job.minUsdt)}\nPairs: ${job.mode === "sol" ? "SOL/USDT" : "all"}${job.holding ? `\nHolding: ${qty(job.holding.amount)} ${job.holding.symbol}` : ""}${job.note ? `\nNote: ${job.note}` : ""}`;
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
    return send(`Not enough ${from}: ${qty(toNumber(available))} available`);
  }
  const text = floorToScale(units, meta[from].scale);
  if (decToBig(text) <= 0n) return send(`Amount is too small for ${from}.`);
  await send(`🔄 Swap: ${qty(text)} ${from} → ${to} ...`);
  let received: bigint;
  try {
    received = await swapOnce(meta[from].id, meta[to].id, text, `tg-nl-${Date.now()}`);
  } catch (error) {
    if (String(error).includes("AMOUNT_OUT_OF_RANGE")) return send(`⚠️ ${qty(text)} ${from} is outside the swap limits. For small leftover balances send: convert dust`);
    throw error;
  }
  await send(`✅ Done: ${qty(text)} ${from} → ${qty(toNumber(received))} ${to}`);
}

/** Swaps every available token into USDT, one by one, and reports them together. */
async function swapAll(): Promise<void> {
  if ((await loadMakerJob())?.active || (await loadJob())?.active) return send("A volume job is running. Send /stop first, then swap.");
  const deadline = Date.now() + 270_000;
  const meta = await assetMeta();
  const held = (await getPolyesterBalances()).filter((row) => row.symbol !== "USDT" && meta[row.symbol] && decToBig(row.available) > 0n);
  if (!held.length) return send("No tokens to swap. Everything is already in USDT.");
  await send(`🔄 Swapping ${held.map((row) => row.symbol).join(", ")} → USDT ...`);
  const done: string[] = [];
  const small: string[] = [];
  const failed: string[] = [];
  const later: string[] = [];
  let total = 0;
  for (const row of held) {
    if (Date.now() > deadline - 30_000) {
      later.push(row.symbol);
      continue;
    }
    const amount = floorToScale((decToBig(row.available) * 9999n) / 10000n, meta[row.symbol].scale);
    if (decToBig(amount) <= 0n) {
      small.push(row.symbol);
      continue;
    }
    try {
      const received = toNumber(await swapOnce(meta[row.symbol].id, meta.USDT.id, amount, `tg-all-${Date.now()}-${row.symbol}`));
      total += received;
      done.push(`${row.symbol}: ${qty(amount)} → ${qty(received)}`);
    } catch (error) {
      (String(error).includes("AMOUNT_OUT_OF_RANGE") ? small : failed).push(row.symbol);
    }
  }
  const lines = done.length ? ["✅ Swapped to USDT", "", ...done, "", `Total: ${qty(total)} USDT`] : ["Nothing was swapped."];
  if (small.length) lines.push("", `Too small to swap: ${small.join(", ")} (send: convert dust)`);
  if (failed.length) lines.push("", `⚠️ Not completed: ${failed.join(", ")} (check /balance, then send again)`);
  if (later.length) lines.push("", `Still left: ${later.join(", ")} (send again)`);
  await send(lines.join("\n"));
}

const readers: Readers = {
  get_balances: async () => {
    const rows = await getPolyesterBalances();
    return rows.filter((row) => Number(row.available) > 0 || Number(row.reserved) > 0)
      .map((row) => `${row.symbol}: available ${qty(row.available)}, reserved ${qty(row.reserved)}`).join("\n") || "No balances.";
  },
  get_vip_status: async () => {
    const r = await polyesterConnectRpc<Record<string, unknown>>("vip.v1.VIPService/GetVIPStatus", {});
    return JSON.stringify(r, (_key, v) => (typeof v === "string" && /^\d+(\.\d+)?$/.test(v) ? num(v) : v));
  },
  get_account_volume: async () => {
    const windows = { today: "TODAY", last_7_days: "DAYS_7", last_30_days: "DAYS_30", lifetime: "LIFETIME" };
    const rows = await Promise.all(Object.entries(windows).map(async ([label, window]) => {
      const r = await polyesterConnectRpc<Record<string, unknown>>("pnl.v1.ProfitAndLossService/GetTradingStatistics", { window: `PROFIT_AND_LOSS_WINDOW_${window}` });
      return `${label}: volume_usd ${num(String(r.volumeUsd ?? 0))}, trades ${num(String(r.tradeCount ?? 0))}, fees_usd ${num(0 - Number(r.realizedPnlUsd ?? 0))}, since ${r.windowStart ?? "unknown"}`;
    }));
    return rows.join("\n");
  },
  get_bot_status: async () => {
    const mj = await loadMakerJob();
    if (mj?.active) return makerStatus(mj);
    const job = await loadJob();
    if (job?.active) return statusText(job);
    return "No job is running.";
  },
  get_price: async (args) => {
    const asset = String(args.asset ?? "").toUpperCase();
    const price = await livePrice(asset);
    return price ? `${asset}-USDT best bid ${qty(price.bid)}, best ask ${qty(price.ask)}` : `No live price for ${asset}.`;
  }
};

async function perform(action: Action, host: string): Promise<void> {
  if (action.kind === "swapall") return swapAll();
  if (action.kind === "swap") return runSwap(action.amount, action.from, action.to);
  if (action.kind === "limit") return command(`/limit ${action.target} auto all`, host);
  if (action.kind === "market") return command(`/market ${action.target}${action.solOnly ? " 100 sol" : ""}`, host);
  return command(`/${action.kind}`, host);
}

/** Short exact commands, handled without the AI. Everything else goes to the agent. */
const EXACT = /^\s*(stop|bot|balance|claim|dust|dashboard)\s*$/i;

/** Rule-based handling, used when there is no AI key or the AI call fails. */
async function byRules(intent: Intent, host: string): Promise<boolean> {
  if (intent.kind === "swap") await runSwap(intent.amount, intent.from, intent.to);
  else if (intent.kind === "volume") await command(`/market ${intent.target}`, host);
  else if (intent.kind === "stop" || intent.kind === "balance" || intent.kind === "claim" || intent.kind === "dust" || intent.kind === "swapall") await command(`/${intent.kind}`, host);
  else if (intent.kind === "vip") await command("/update", host);
  else return false;
  return true;
}

async function command(text: string, host: string): Promise<void> {
  if (!text.trim().startsWith("/")) {
    if (/^\s*(?:convert\s+dust|dust\s+convert)\s*$/i.test(text)) return command("/dust", host);
    if (isSwapAll(text, Object.keys(await assetMeta()))) return swapAll();
    const lv = /^\s*(?:limit|maker)\s+(?:volume|vol)\s+([\d.,]+\s*[kKmM]?)\s*$/i.exec(text);
    if (lv) return command(`/limit ${lv[1].replace(/\s+/g, "")} auto all`, host);
    const mv = /^\s*market\s+(?:volume|vol)\s+([\d.,]+\s*[kKmM]?)\s*$/i.exec(text);
    if (mv) return command(`/market ${mv[1].replace(/\s+/g, "")}`, host);
    if (/^\s*(?:vip(?:\s+status)?|status|update)\s*$/i.test(text)) return command("/update", host);
    const exact = EXACT.exec(text);
    if (exact) return command(`/${exact[1].toLowerCase()}`, host);
    const symbols = Object.keys(await assetMeta());
    let failure = "";
    try {
      await typing();
      const result = await runAgent(text, symbols, readers);
      if (result?.action) return perform(result.action, host);
      if (result?.reply) return sendRich(result.reply);
    } catch (error) {
      failure = error instanceof Error ? error.message : String(error);
    }
    if (await byRules(parseIntent(text, symbols), host)) return;
    if (failure) return send(`⚠️ AI error: ${failure}`);
    return send("I did not understand. Try:\n• swap 1k USDT to BTC\n• market volume 1M\n• stop / bot / balance / claim / update");
  }
  const [raw, ...args] = text.trim().split(/\s+/);
  const name = raw.split("@")[0].toLowerCase();
  if (name === "/limit" || name === "/market" || name === "/bot") await closeDeadJobs();
  if (name === "/limit") {
    const target = parseAmount(args[0]);
    const symbol = args[1] ? args[1].toUpperCase() : "AUTO";
    const orderUsd = args[2] && args[2].toLowerCase() !== "all" ? parseAmount(args[2]) : 0;
    if (!Number.isFinite(target) || target <= 0 || !Number.isFinite(orderUsd) || orderUsd < 0) {
      return send("Use: limit volume 500k\nor: /limit 100k [PAIR|auto] [order_usd|all]");
    }
    if ((await loadJob())?.active) return send("A swap volume job is running. Send /stop first.");
    if ((await loadMakerJob())?.active) return send("A maker job is already running. Send /stop first.");
    if (await kv(["GET", LOCK_KEY])) return send("A worker is still active (or just stopped). Wait a few minutes and try again.");
    const mj = await startMakerJob(target, symbol, orderUsd);
    await markChaining();
    await send(`▶️ Limit Order Start\n\n📊 Volume: ${num(mj.target)}\n📈 Order: Post Only`);
    return work(host);
  }
  if (name === "/market") {
    if ((await loadMakerJob())?.active || (await loadJob())?.active) return send("A job is already running. Send /stop first.");
    if (await kv(["GET", LOCK_KEY])) return send("A worker is still active (or just stopped). Wait a few minutes and try again.");
    const target = parseAmount(args[0]);
    const mode = args.some((arg) => arg.toLowerCase() === "sol") ? "sol" : "all";
    const minUsdt = args[1] && !Number.isNaN(Number(args[1])) ? Number(args[1]) : 100;
    if (!Number.isFinite(target) || target <= 0 || !Number.isFinite(minUsdt) || minUsdt < 0) {
      return send("Use: /market 3000000 [min_usdt_floor]");
    }
    await saveJob({ active: true, targetVolume: target, doneVolume: 0, legs: 0, minUsdt, mode, startedAt: new Date().toISOString(), base: await baseline() });
    await markChaining();
    await send(`▶️ Market Order Start

📊 Volume: ${num(target)}
📈 Order: Market Only`);
    return work(host);
  }
  if (name === "/stop") {
    const mj = await loadMakerJob();
    const job = await loadJob();
    if (mj?.active) await saveMakerJob({ ...mj, active: false, note: "stopped by user" });
    else if (job?.active) await saveJob({ ...job, active: false, note: "stopped by user" });
    else return send("🤖 Bot Not Running");
    // A running worker sends the one final message itself; finish here only when there is none.
    if ((await kv(["SET", LOCK_KEY, String(Date.now()), "NX", "EX", "300"])) !== "OK") return;
    try {
      if (mj?.active) await saveMakerJob({ ...mj, active: true });
      else if (job?.active) await saveJob({ ...job, active: true });
      await endJobs("stopped by user");
    } finally {
      await kv(["DEL", LOCK_KEY]).catch(() => undefined);
    }
    return;
  }
  if (name === "/bot") {
    const mj = await loadMakerJob();
    if (mj?.active) return send(await makerStatus(mj));
    const sj = await loadJob();
    if (!sj?.active) return send("🤖 Bot Not Running");
    return send(await statusText(sj));
  }
  if (name === "/balance") return send(await balanceText());
  if (name === "/dashboard") return openDashboard(host);
  if (name === "/swapall") return swapAll();
  if (name === "/dust") {
    if ((await loadMakerJob())?.active || (await loadJob())?.active) return send("A volume job is running. Send /stop first, then convert dust.");
    return send(await convertDust());
  }
  if (name === "/update" || name === "/vip" || name === "/status") return send(await accountText());
  if (name === "/claim") {
    return send(await claimText());
  }
  return send("Commands:\n/limit <target>  (limit orders)\n/market <target>  (market orders)\n/stop\n/bot\n/balance\n/claim\n/update\n/dust\n/swapall\n/dashboard\n\nOr type: limit volume 500k / market volume 500k");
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
