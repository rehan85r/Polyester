import { getPolyesterBalances, polyesterConnectRpc } from "./polyester-auth.js";
import { num, qty } from "./format.js";
import { aim, jobFees, jobVolume, LATE_NOTE, settledVolume, shown, type Baseline } from "./stats.js";

/** SOL/USDT round-trip volume trader. State lives in an Upstash/Vercel KV store so a job survives across serverless invocations. */
const E18 = 10n ** 18n;
const JOB_KEY = "polyester:trader:job";

export type Job = {
  active: boolean;
  targetVolume: number;
  doneVolume: number;
  legs: number;
  minUsdt: number;
  startedAt: string;
  note?: string;
  /** "all" rotates through every USDT market, "sol" trades SOL/USDT only. */
  mode?: "all" | "sol";
  /** The token currently held from the last buy leg, and how much of it was bought. */
  holding?: { symbol: string; amount: string };
  cursor?: number;
  skip?: string[];
  /** Polyester volume already on the account when the job started. */
  base?: Baseline;
  /** When the job ended and the volume it reported then. */
  endedAt?: string;
  finalVolume?: number;
  finalFees?: number;
  /** How many swaps did not fill. */
  unfilled?: number;
  /** Progress notifications already sent (0-3 for 25%, 50%, 75%). */
  milestones?: number;
};

type E18Value = { hi?: string; lo?: string };

function kvConfig(): { url: string; token: string } {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("KV store is not configured (KV_REST_API_URL / KV_REST_API_TOKEN)");
  return { url: url.replace(/\/$/, ""), token };
}

export async function kv(command: string[]): Promise<unknown> {
  const { url, token } = kvConfig();
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command)
  });
  if (!response.ok) throw new Error(`KV request failed with HTTP ${response.status}`);
  return ((await response.json()) as { result?: unknown }).result;
}

export async function loadJob(): Promise<Job | null> {
  const raw = await kv(["GET", JOB_KEY]);
  return typeof raw === "string" ? (JSON.parse(raw) as Job) : null;
}

export async function saveJob(job: Job): Promise<void> {
  await kv(["SET", JOB_KEY, JSON.stringify(job)]);
}

function e18ToBig(value: E18Value | undefined): bigint {
  if (!value) return 0n;
  return (BigInt(value.hi ?? "0") << 64n) + BigInt(value.lo ?? "0");
}

export function decToBig(value: string): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole || "0") * E18 + BigInt((fraction + "0".repeat(18)).slice(0, 18));
}

export function toNumber(units: bigint): number {
  return Number(units / 10n ** 12n) / 1_000_000;
}

function toE18(value: string): { hi: string; lo: string } {
  const units = decToBig(value);
  const mask = (1n << 64n) - 1n;
  return { hi: (units >> 64n).toString(), lo: (units & mask).toString() };
}

export async function balanceOf(symbol: string): Promise<bigint> {
  const rows = await getPolyesterBalances();
  const row = rows.find((item) => item.symbol === symbol);
  return row ? decToBig(row.available) : 0n;
}

type SwapResult = { swap?: { status?: string; isTerminal?: boolean; receivedAmountE18?: E18Value } };

/** Latest moment (ms epoch) this serverless invocation may still be working; swaps must finish before it. */
let hardDeadline = Number.POSITIVE_INFINITY;
export function setHardDeadline(ms: number): void {
  hardDeadline = ms;
}

/** One swap: quote, execute immediately, wait for a terminal state. Returns the received amount (E18). */
export class ImpactTooHigh extends Error {}
/** The swap did not fill (cancelled or not finished); funds stay in the account. */
export class SwapNotFilled extends Error {}

export async function swapOnce(source: number, destination: number, amount: string, key: string, maxImpactBps?: number): Promise<bigint> {
  const quote = await polyesterConnectRpc<{ quote: { minAmountOutE18: { hi: string; lo: string }; expiresAt: string; priceImpactBps?: number } }>(
    "swap.v1.SwapService/QuoteSwap",
    { terms: { sourceAssetId: source, destinationAssetId: destination, amountE18: toE18(amount) }, maxSlippageBps: 100 }
  );
  if (maxImpactBps !== undefined && (quote.quote.priceImpactBps ?? 0) > maxImpactBps) {
    throw new ImpactTooHigh(`price impact ${quote.quote.priceImpactBps} bps`);
  }
  await polyesterConnectRpc("swap.v1.SwapService/CreateSwap", {
    idempotencyKey: key,
    terms: { sourceAssetId: source, destinationAssetId: destination, amountE18: toE18(amount) },
    minAmountOutE18: quote.quote.minAmountOutE18,
    quoteExpiresAt: quote.quote.expiresAt
  });
  const pollUntil = Math.min(Date.now() + 25_000, hardDeadline - 10_000);
  for (let attempt = 0; attempt === 0 || Date.now() < pollUntil; attempt++) {
    let result: SwapResult;
    try {
      result = await polyesterConnectRpc<SwapResult>("swap.v1.SwapService/GetSwap", { idempotencyKey: key });
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      continue;
    }
    if (result.swap?.isTerminal) {
      if (result.swap.status !== "COMPLETED") throw new SwapNotFilled(`Swap ${key} ended as ${result.swap.status}`);
      return e18ToBig(result.swap.receivedAmountE18);
    }
    await new Promise((resolve) => setTimeout(resolve, attempt < 10 ? 500 : 1000));
  }
  // Still not finished (e.g. resting as a limit order): cancel it so the funds are released.
  try {
    const got = await polyesterConnectRpc<{ swap?: { swapId?: string; id?: string } }>("swap.v1.SwapService/GetSwap", { idempotencyKey: key });
    const id = got.swap?.swapId ?? got.swap?.id;
    if (id) await polyesterConnectRpc("swap.v1.SwapService/CancelSwap", { swapId: id });
  } catch { /* best effort */ }
  const settleUntil = Math.min(Date.now() + 8_000, hardDeadline - 1_000);
  while (Date.now() < settleUntil) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    try {
      const result = await polyesterConnectRpc<SwapResult>("swap.v1.SwapService/GetSwap", { idempotencyKey: key });
      if (result.swap?.isTerminal) {
        if (result.swap.status === "COMPLETED") return e18ToBig(result.swap.receivedAmountE18);
        break;
      }
    } catch { /* retry */ }
  }
  throw new SwapNotFilled(`Swap ${key} did not fill in time and was cancelled`);
}

const MARKET_ORDER = ["SOL", "BTC", "ETH", "BNB", "XRP", "HYPE", "LTC", "AVAX", "TRX", "DOGE", "ZEC", "XAUT", "WLD", "POL", "ARB", "BCH", "ETC", "BONK", "SHIB"];

/** Base assets that have an ENABLED market against USDT, in a stable rotation order. */
async function usdtMarkets(meta: Record<string, AssetMeta>): Promise<string[]> {
  let enabled: string[] = MARKET_ORDER;
  try {
    const base = (process.env.POLYESTER_BASE_URL ?? "https://api.testnet.polyester.com").replace(/\/$/, "");
    const response = await fetch(`${base}/v1/spot/config`);
    if (response.ok) {
      const config = (await response.json()) as { pairs?: Array<{ baseAsset?: string; quoteAsset?: string; status?: string }> };
      const live = new Set((config.pairs ?? []).filter((pair) => pair.quoteAsset === "USDT" && pair.status === "ENABLED").map((pair) => pair.baseAsset));
      enabled = MARKET_ORDER.filter((symbol) => live.has(symbol));
    }
  } catch {
    // Use the built-in order.
  }
  return enabled.filter((symbol) => meta[symbol]);
}

const MAX_BUY_IMPACT_BPS = 15;

/** Plain-text report of a finished or stopped job. */
const elapsed = (job: Job) => `${Math.max(1, Math.round((Date.now() - new Date(job.startedAt).getTime()) / 60000))}m`;

export async function jobSummary(job: Job): Promise<string> {
  const { volume, late } = await settledVolume(job.base, job.doneVolume);
  job.endedAt = new Date().toISOString();
  job.finalVolume = volume ?? undefined;
  const fees = await jobFees(job.base);
  job.finalFees = fees ?? undefined;
  await saveJob(job).catch(() => undefined);
  const lines = [
    "📋 Market Order Summary",
    "",
    `📊 Volume: ${shown(volume)}`,
    `🔃 Swap: ${num(job.legs)}`,
    `⏳ Time: ${elapsed(job)}`
  ];
  lines.push(`💵 Fees: ${fees === null ? "—" : `$${num(fees)}`}`);
  if (late) lines.push(LATE_NOTE);
  if (!job.holding) {
    try {
      lines.push(`💰 Balance: $${num(toNumber(await balanceOf("USDT")))}`);
    } catch { /* balance unavailable */ }
  } else {
    lines.push(`Still holding: ${qty(job.holding.amount)} ${job.holding.symbol}`);
  }
  return lines.join("\n");
}

/** Saves progress without losing a /stop that arrived while a swap was in flight. */
async function persistJob(job: Job): Promise<void> {
  const current = await loadJob().catch(() => null);
  if (current && !current.active && current.note === "stopped by user") {
    job.active = false;
    job.note = current.note;
  }
  await saveJob(job);
}

/** When a job ends for any reason: sells the token it is still holding, so the funds end up in USDT. */
export async function sellHolding(job: Job): Promise<void> {
  if (!job.holding) return;
  try {
    const meta = await assetMeta();
    const token = meta[job.holding.symbol];
    for (let attempt = 0; attempt < 3 && job.holding; attempt++) {
      try {
        const balance = await balanceOf(job.holding.symbol);
        const bought = decToBig(job.holding.amount);
        const units = bought < balance ? bought : balance;
        const amount = floorToScale((units * 9999n) / 10000n, token.scale);
        if (decToBig(amount) <= 0n) break;
        const received = await swapOnce(token.id, meta.USDT.id, amount, `tg-${Date.now()}-${job.legs}-end${attempt}`);
        job.doneVolume += toNumber(received);
        job.legs += 1;
        job.holding = undefined;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
    }
  } catch { /* the summary reports anything still held */ }
}

/** Runs legs until the deadline, the target is reached, the job is stopped, or something goes wrong. */
export async function runChunk(deadlineMs: number, notify: (text: string) => Promise<void>): Promise<Job | null> {
  let job = await loadJob();
  // An already finished job stays finished: nothing to run and no second summary.
  if (!job?.active) return job;
  const meta = await assetMeta();
  const markets = await usdtMarkets(meta);
  while (job?.active && Date.now() < deadlineMs) {
    const current = await loadJob();
    if (!current) return current;
    job = current;
    if (!job.active) break;

    if (job.doneVolume >= aim(job.targetVolume) && !job.holding) {
      job.active = false;
      job.note = "target reached";
      await persistJob(job);
      const summary = await jobSummary(job);
      await notify(`✅ Completed: Volume ${shown(job.finalVolume ?? null)}`);
      await notify(summary);
      return job;
    }

    try {
      const key = `tg-${Date.now()}-${job.legs}`;
      const usdtMeta = meta.USDT;
      if (job.holding) {
        // Sell leg: sell exactly what the previous buy leg bought (never other holdings of the same token).
        const symbol = job.holding.symbol;
        const tokenMeta = meta[symbol];
        const balance = await balanceOf(symbol);
        const bought = decToBig(job.holding.amount);
        const units = bought < balance ? bought : balance;
        const amount = floorToScale((units * 9999n) / 10000n, tokenMeta.scale);
        if (decToBig(amount) <= 0n) throw new Error(`Nothing to sell for ${symbol}`);
        let received: bigint;
        try {
          received = await swapOnce(tokenMeta.id, usdtMeta.id, amount, `${key}-s`);
        } catch (error) {
          if (error instanceof SwapNotFilled) {
            job.unfilled = (job.unfilled ?? 0) + 1;
            await persistJob(job);
            await new Promise((resolve) => setTimeout(resolve, 2000));
            continue;
          }
          throw error;
        }
        job.doneVolume += toNumber(received);
        job.holding = undefined;
        job.legs += 1;
        const usdtAfter = toNumber(await balanceOf("USDT"));
        if (usdtAfter < job.minUsdt) {
          job.active = false;
          job.note = "balance floor reached";
          await persistJob(job);
          await notify(`⛔ Stopped: USDT ${num(usdtAfter)} (floor ${num(job.minUsdt)}). Volume ${shown(await jobVolume(job.base, job.doneVolume))}`);
          await notify(await jobSummary(job));
          return job;
        }
      } else {
        // Buy leg: spend (almost) all USDT on the next market in the rotation.
        const usdtBalance = await balanceOf("USDT");
        if (usdtBalance < 50n * E18) throw new Error("Not enough USDT to trade");
        const spend = floorToScale((usdtBalance * 9999n) / 10000n, usdtMeta.scale);
        const pool = job.mode === "sol" ? ["SOL"] : markets.filter((symbol) => !(job!.skip ?? []).includes(symbol));
        if (pool.length === 0) throw new Error("No market with acceptable price impact");
        const symbol = pool[(job.cursor ?? 0) % pool.length];
        const tokenMeta = meta[symbol];
        const before = await balanceOf(symbol);
        try {
          await swapOnce(usdtMeta.id, tokenMeta.id, spend, `${key}-b`, job.mode === "sol" ? undefined : MAX_BUY_IMPACT_BPS);
        } catch (error) {
          if (error instanceof SwapNotFilled) {
            // fall through: the balance check below decides whether anything was bought
          } else if (error instanceof ImpactTooHigh) {
            job.skip = [...(job.skip ?? []), symbol];
            await persistJob(job);
            continue;
          }
          else throw error;
        }
        const after = await balanceOf(symbol);
        const gained = after - before;
        if (gained <= 0n) {
          job.cursor = (job.cursor ?? 0) + 1;
          job.unfilled = (job.unfilled ?? 0) + 1;
          await persistJob(job);
          continue;
        }
        job.holding = { symbol, amount: floorToScale(gained, tokenMeta.scale) };
        job.cursor = (job.cursor ?? 0) + 1;
        job.doneVolume += toNumber(decToBig(spend));
        job.legs += 1;
      }
      await persistJob(job);
      const reached = Math.floor(job.legs / 25);
      if (reached > (job.milestones ?? 0) && job.doneVolume < job.targetVolume) {
        job.milestones = reached;
        await persistJob(job);
        await notify(`🚨 Volume Update\n\n📊 Volume: ${shown(await jobVolume(job.base, job.doneVolume))}\n🔃 Swap: ${num(reached * 25)}\n⏳ Time: ${elapsed(job)}`);
      }
    } catch (error) {
      job.active = false;
      job.note = error instanceof Error ? error.message : "unknown error";
      await persistJob(job);
      await sellHolding(job);
      await persistJob(job);
      await notify(`⚠️ Error, bot stopped: ${job.note}\nVolume ${shown(await jobVolume(job.base, job.doneVolume))} (${num(job.legs)} swaps)${job.holding ? `\nHolding: ${qty(job.holding.amount)} ${job.holding.symbol}` : ""}`);
      await notify(await jobSummary(job));
      return job;
    }
  }
  if (job && !job.active && job.note === "stopped by user") {
    await sellHolding(job);
    await saveJob(job);
    await notify(await jobSummary(job));
  }
  return job;
}

export type AssetMeta = { id: number; scale: number };

// Fallback from the public spot config (assets[].asset / ledgerId / quantityScale), used if the live config cannot be read.
const FALLBACK_ASSETS: Record<string, AssetMeta> = {
  USDT: { id: 1, scale: 6 }, USDC: { id: 2, scale: 6 }, BTC: { id: 3, scale: 8 }, SOL: { id: 4, scale: 6 },
  BNB: { id: 5, scale: 6 }, ETH: { id: 6, scale: 6 }, BONK: { id: 7, scale: 0 }, XRP: { id: 17, scale: 6 },
  LTC: { id: 18, scale: 8 }, DOGE: { id: 19, scale: 8 }, BCH: { id: 20, scale: 8 }, AVAX: { id: 22, scale: 6 },
  HYPE: { id: 23, scale: 6 }, POL: { id: 24, scale: 6 }, TRX: { id: 25, scale: 6 }, ETC: { id: 26, scale: 8 },
  XAUT: { id: 40, scale: 6 }, SHIB: { id: 41, scale: 0 }, ARB: { id: 42, scale: 6 }, ZEC: { id: 43, scale: 8 },
  WLD: { id: 44, scale: 6 }
};

/** Symbol -> {id, scale} for tradable (non-testnet) assets, read live from the public spot config with a built-in fallback. */
export async function assetMeta(): Promise<Record<string, AssetMeta>> {
  const meta = { ...FALLBACK_ASSETS };
  try {
    const base = (process.env.POLYESTER_BASE_URL ?? "https://api.testnet.polyester.com").replace(/\/$/, "");
    const response = await fetch(`${base}/v1/spot/config`);
    if (!response.ok) return meta;
    const config = (await response.json()) as { assets?: Array<{ asset?: string; ledgerId?: number; quantityScale?: number; includedInEquity?: boolean }> };
    for (const row of config.assets ?? []) {
      if (typeof row.asset === "string" && Number.isInteger(row.ledgerId) && row.includedInEquity !== false) {
        meta[row.asset.toUpperCase()] = { id: row.ledgerId as number, scale: row.quantityScale ?? 6 };
      }
    }
  } catch {
    // Use the fallback.
  }
  return meta;
}

/** Floors an E18 amount to `scale` decimals and returns the decimal string. */
export function floorToScale(units: bigint, scale: number): string {
  const step = 10n ** BigInt(18 - scale);
  const scaled = units / step;
  if (scale === 0) return scaled.toString();
  const unit = 10n ** BigInt(scale);
  return `${scaled / unit}.${(scaled % unit).toString().padStart(scale, "0")}`;
}
