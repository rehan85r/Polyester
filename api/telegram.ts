import { timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { waitUntil } from "@vercel/functions";
import { getPolyesterBalances, polyesterConnectRpc } from "../src/polyester-auth.js";
import { assetMeta, decToBig, floorToScale, loadJob, runChunk, totalVolume, saveJob, swapOnce, toNumber, type Job } from "../src/trader.js";
import { parseIntent, type Intent } from "../src/nl.js";
import { aiParse, savePending, takePending } from "../src/ai.js";

type VercelRequest = IncomingMessage & { body?: unknown };
type TelegramUpdate = {
  message?: { text?: string; chat?: { id?: number } };
  callback_query?: { id?: string; data?: string; message?: { chat?: { id?: number } } };
};

const CHUNK_MS = 40_000;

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
  return `${job.active ? "🟢 Chal raha hai" : "🔴 Ruka hua"}\nVolume: ${job.doneVolume.toFixed(0)} / ${job.targetVolume}\nSwaps: ${job.legs}\nUSDT floor: ${job.minUsdt}\nPairs: ${job.mode === "sol" ? "SOL/USDT" : "all"}${job.holding ? `\nHolding: ${job.holding.amount} ${job.holding.symbol}` : ""}${job.note ? `\nNote: ${job.note}` : ""}`;
}

async function runSwap(amount: number | "all", from: string, to: string): Promise<void> {
  const job = await loadJob();
  if (job?.active) return send("Volume job chal rahi hai. Pehle /stop karo, phir swap karo.");
  const meta = await assetMeta();
  if (from === to || !meta[from] || !meta[to]) return send(`Asset samajh nahi aaya: ${from} → ${to}`);
  const rows = await getPolyesterBalances();
  const available = decToBig(rows.find((row) => row.symbol === from)?.available ?? "0");
  const units = amount === "all" ? (available * 9999n) / 10000n : decToBig(String(amount));
  if (units <= 0n || units > available) {
    return send(`${from} balance kam hai: ${toNumber(available)} available`);
  }
  const text = floorToScale(units, meta[from].scale);
  if (decToBig(text) <= 0n) return send(`Amount bohot chhota hai ${from} ke liye.`);
  await send(`🔄 Swap: ${text} ${from} → ${to} ...`);
  const received = await swapOnce(meta[from].id, meta[to].id, text, `tg-nl-${Date.now()}`);
  await send(`✅ Ho gaya: ${text} ${from} → ${toNumber(received)} ${to}`);
}

async function execute(intent: Intent, host: string): Promise<void> {
  if (intent.kind === "swap") return runSwap(intent.amount, intent.from, intent.to);
  if (intent.kind === "volume") return command(`/volume ${intent.target}${intent.solOnly ? " 100 sol" : ""}`, host);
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
    const intent = parseIntent(text, Object.keys(await assetMeta()));
    if (intent.kind === "swap") return runSwap(intent.amount, intent.from, intent.to);
    if (intent.kind === "volume") return command(`/volume ${intent.target}${/\bsol\b/i.test(text) ? " 100 sol" : ""}`, host);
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
          : `${ai.target} volume job${ai.solOnly ? " (sirf SOL/USDT)" : " (saare USDT pairs)"}`;
        await savePending(id, { intent: ai, label });
        return send(`🤖 Maine ye samjha: ${label}\nConfirm karo?`, [
          { text: "✅ Confirm", callback_data: `ok:${id}` },
          { text: "❌ Cancel", callback_data: `no:${id}` }
        ]);
      }
      return execute(ai, host);
    }
    return send("Samajh nahi aaya. Aise likho:\n• swap 1k USDT to BTC\n• 500 usdt ko sol me swap karo\n• volume 1M\n• stop / status / balance / claim");
  }
  const [raw, ...args] = text.trim().split(/\s+/);
  const name = raw.split("@")[0].toLowerCase();
  if (name === "/volume") {
    const target = Number(args[0]);
    const mode = args.some((arg) => arg.toLowerCase() === "sol") ? "sol" : "all";
    const minUsdt = args[1] && !Number.isNaN(Number(args[1])) ? Number(args[1]) : 100;
    if (!Number.isFinite(target) || target <= 0 || !Number.isFinite(minUsdt) || minUsdt < 0) {
      return send("Use: /volume 3000000 [min_usdt_floor]");
    }
    await saveJob({ active: true, targetVolume: target, doneVolume: 0, legs: 0, minUsdt, mode, startedAt: new Date().toISOString() });
    await send(`▶️ Start: ${target} volume ka target, ${mode === "sol" ? "sirf SOL/USDT" : "saare USDT pairs"}, USDT floor ${minUsdt}`);
    return work(host);
  }
  if (name === "/stop") {
    const job = await loadJob();
    if (job) await saveJob({ ...job, active: false, note: "stopped by user" });
    return send(`⏹ Stop kar diya.\n${statusText(job ? { ...job, active: false } : null)}`);
  }
  if (name === "/status") return send(`${statusText(await loadJob())}\n\nBot ka total volume (sab jobs): ${(await totalVolume()).toFixed(0)}`);
  if (name === "/balance") return send(await balanceText());
  if (name === "/vip") {
    try {
      const r = await polyesterConnectRpc<Record<string, unknown>>("vip.v1.VIPService/GetVIPStatus", {});
      const num = (v: unknown) => Number(v ?? 0);
      const usd = (n: number) => "$" + Math.round(n).toLocaleString("en-US");
      const next = r.nextTierThresholds as { tier?: number; volumeThresholdUsd?: string } | undefined;
      const vol = num(r.settledVolume30dUsd);
      const lines = [
        "📊 Polyester account",
        `🏅 VIP tier: ${r.tier}`,
        `📈 Pichle 30 din ki volume: ${usd(vol)}`,
        `💼 Average portfolio: ${usd(num(r.averageAop30dUsd))}`
      ];
      if (next?.volumeThresholdUsd) {
        const need = num(next.volumeThresholdUsd);
        lines.push(`🎯 VIP ${next.tier} ke liye: ${usd(need)} volume chahiye, abhi ${usd(Math.max(0, need - vol))} baki`);
      }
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
      if (sw.isTerminal) return send(`Swap ${key} pehle hi khatam hai: ${sw.status}`);
      if (!id) return send(`Swap id nahi mili. Raw: ${JSON.stringify(got).slice(0, 600)}`);
      const res = await polyesterConnectRpc<{ swap?: Record<string, unknown> }>("swap.v1.SwapService/CancelSwap", { swapId: id });
      return send(`🛑 Cancel bheja. Status: ${res.swap?.status ?? "?"}\n${JSON.stringify(res).slice(0, 500)}`);
    } catch (error) {
      return send(`⚠️ Cancel error: ${error instanceof Error ? error.message : error}`);
    }
  }
  if (name === "/claim") {
    const result = await polyesterConnectRpc("claims.v1.ClaimsService/ClaimDailyReward", {});
    return send(`Claim: ${JSON.stringify(result).slice(0, 500)}`);
  }
  return send("Commands:\n/volume <target> [usdt_floor]\n/stop\n/status\n/balance\n/claim\n/vip");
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
      await answerCallback(callback.id, action === "ok" ? "Chal raha hai..." : "Cancel");
      const pending = id ? await takePending(id) : null;
      if (!pending) return send("Ye request expire ho gayi (5 minute). Dobara likho.");
      if (action !== "ok") return send("❌ Cancel kar diya.");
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
