import { getPolyesterBalances, polyesterConnectRpc } from "./polyester-auth.js";
import { num } from "./format.js";
import { kv, addTotalVolume } from "./trader.js";

/**
 * Maker-mode volume trader: quotes post-only limit orders at the best bid/ask (so fills pay the lower maker fee),
 * waits briefly, cancels and re-quotes. BUY at the bid, then SELL at the ask, one pair at a time.
 * Post-only orders never take liquidity; they are rejected instead (POST_ONLY_CROSS), and self-trade prevention stays on.
 */
const MAKER_KEY = "polyester:maker:job";
const QUOTE_WAIT_MS = 20_000;
const SELL_FALLBACK_TRIES = 12;
const POLL_MS = 2_000;

export type MakerJob = {
  active: boolean;
  symbol: string;
  target: number;
  done: number;
  fills: number;
  orderUsd: number;
  phase: "BUY" | "SELL";
  holdScaled: string;
  sellTries: number;
  requotes: number;
  fallbackSells: number;
  canceled?: number;
  /** Consecutive buys skipped because the freed USDT had not shown up yet. */
  lowFunds?: number;
  startUsdt?: number;
  cost: number;
  proceeds: number;
  startedAt: string;
  milestones?: number;
  errors?: number;
  /** Pick the tightest-spread USDT pair at the start of every buy; orderUsd 0 means use all available USDT. */
  auto?: boolean;
  lastSymbol?: string;
  note?: string;
  openClientId?: string;
  openSide?: "BUY" | "SELL";
};

type Pair = {
  symbolId: number;
  baseQuantityScale: number;
  tickSize: string;
  stepSize: string;
  minQtyBase: string;
  minNotionalQuote: string;
  status?: string;
};
type RpcError = Error & { message: string };
type Order = { status?: string; cumQtyScaled?: string; avgPriceTicks?: string; leavesQtyScaled?: string };

export async function loadMakerJob(): Promise<MakerJob | null> {
  const raw = await kv(["GET", MAKER_KEY]);
  return typeof raw === "string" ? (JSON.parse(raw) as MakerJob) : null;
}
export async function saveMakerJob(job: MakerJob): Promise<void> {
  await kv(["SET", MAKER_KEY, JSON.stringify(job)]);
}

function parseDec(value: string, scale: number): bigint {
  const [whole, frac = ""] = String(value).split(".");
  return BigInt(whole + (frac + "0".repeat(scale)).slice(0, scale));
}
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));

type NamedPair = Pair & { symbol: string; baseAsset?: string; quoteAsset?: string; maxLimitQtyBase?: string };

async function getPairs(): Promise<NamedPair[]> {
  const cfg = await polyesterConnectRpc<{ pairs?: NamedPair[] }>("marketdata.v1.MarketDataService/GetSpotConfig", {});
  // ConnectRPC JSON omits zero values, so a pair whose base asset has 0 decimals arrives without baseQuantityScale.
  return (cfg.pairs ?? []).map((p) => ({
    ...p,
    baseQuantityScale: Number(p.baseQuantityScale ?? 0),
    stepSize: p.stepSize ?? "1",
    minQtyBase: p.minQtyBase ?? "0",
    minNotionalQuote: p.minNotionalQuote ?? "0"
  }));
}
const tradable = (p: Pair) => !p.status || p.status === "PAIR_STATUS_ENABLED";

async function getPair(symbol: string): Promise<NamedPair> {
  const pair = (await getPairs()).find((p) => p.symbol === symbol);
  if (!pair) throw new Error(`Unknown pair ${symbol}`);
  if (!tradable(pair)) throw new Error(`${symbol} is not tradable (${pair.status})`);
  return pair;
}

/** Live best bid / best ask in USDT for one asset, or null if there is no book. */
export async function livePrice(asset: string): Promise<{ bid: number; ask: number } | null> {
  const pair = (await getPairs()).find((p) => p.symbol === `${asset}-USDT` || (p.baseAsset === asset && p.quoteAsset === "USDT"));
  if (!pair) return null;
  const top = await topOfBook(pair);
  return top ? { bid: Number(top.bid) / 1e9, ask: Number(top.ask) / 1e9 } : null;
}

/** Tightest spread among liquid, enabled USDT pairs (stable-stable excluded). Skips the pair just used when another is close. */
async function pickPair(pairs: NamedPair[], last?: string): Promise<NamedPair | null> {
  const candidates = pairs.filter((p) => tradable(p) && p.quoteAsset === "USDT" && p.baseAsset !== "USDC");
  const scored = (
    await Promise.all(
      candidates.map(async (p) => {
        try {
          const r = await polyesterConnectRpc<{ available?: boolean; bids?: { priceTicks: string; qtyScaled: string }[]; asks?: { priceTicks: string; qtyScaled: string }[] }>(
            "orderbook.v1.OrderbookService/GetOrderBook", { symbolId: p.symbolId, depth: "DEPTH_5" });
          if (!r.available || !r.bids?.length || !r.asks?.length) return null;
          const bid = BigInt(r.bids[0].priceTicks);
          const ask = BigInt(r.asks[0].priceTicks);
          const depthUsd = Math.min(usdOf(p, BigInt(r.bids[0].qtyScaled), bid), usdOf(p, BigInt(r.asks[0].qtyScaled), ask));
          if (depthUsd < 150) return null;
          return { pair: p, spreadBps: (Number(ask - bid) / Number(bid)) * 1e4 };
        } catch { return null; }
      })
    )
  ).filter((x): x is { pair: NamedPair; spreadBps: number } => !!x).sort((a, b) => a.spreadBps - b.spreadBps);
  if (!scored.length) return null;
  const best = scored[0];
  if (best.pair.symbol === last) {
    const alt = scored.find((x) => x.pair.symbol !== last && x.spreadBps <= best.spreadBps * 2 + 2);
    if (alt) return alt.pair;
  }
  return best.pair;
}

async function topOfBook(pair: Pair): Promise<{ bid: bigint; ask: bigint } | null> {
  const book = await polyesterConnectRpc<{ available?: boolean; bids?: { priceTicks: string }[]; asks?: { priceTicks: string }[] }>(
    "orderbook.v1.OrderbookService/GetOrderBook",
    { symbolId: pair.symbolId, depth: "DEPTH_5" }
  );
  if (!book.available || !book.bids?.length || !book.asks?.length) return null;
  return { bid: BigInt(book.bids[0].priceTicks), ask: BigInt(book.asks[0].priceTicks) };
}

function qtyFor(pair: Pair, usd: number, priceTicks: bigint): bigint {
  const bs = BigInt(pair.baseQuantityScale);
  let qty = (BigInt(Math.round(usd * 1e6)) * 10n ** bs * 1000n) / priceTicks;
  const step = parseDec(pair.stepSize, pair.baseQuantityScale);
  if (step > 0n) qty -= qty % step;
  return qty;
}
function floorQty(pair: Pair, qty: bigint): bigint {
  const step = parseDec(pair.stepSize, pair.baseQuantityScale);
  return step > 0n ? qty - (qty % step) : qty;
}
function usdOf(pair: Pair, qtyScaled: bigint, priceTicks: bigint): number {
  return (Number(qtyScaled) / 10 ** pair.baseQuantityScale) * (Number(priceTicks) / 1e9);
}

async function create(pair: Pair, side: "BUY" | "SELL", qty: bigint, kind: { limit: bigint } | { marketBps: number }, clientOrderId: string): Promise<void> {
  const order: Record<string, unknown> = { symbolId: pair.symbolId, side, baseQtyScaled: qty.toString(), clientOrderId };
  if ("limit" in kind) order.limitGtc = { priceTicks: kind.limit.toString(), postOnly: true };
  else order.marketIoc = { maxSlippageBps: kind.marketBps };
  await polyesterConnectRpc("orders.v1.OrdersService/CreateOrder", { order });
}
async function readOrder(clientOrderId: string): Promise<Order | undefined> {
  const r = await polyesterConnectRpc<{ order?: Order }>("orders.v1.OrdersReadService/GetOrder", { clientOrderId, includeExecutionHistory: false });
  return r.order;
}
async function cancel(pair: Pair, clientOrderId: string): Promise<void> {
  try {
    await polyesterConnectRpc("orders.v1.OrdersService/CancelOrder", { clientOrderId, symbolId: pair.symbolId });
  } catch (e) {
    if (!/ALREADY_TERMINAL|ORDER_UNKNOWN/i.test(errText(e))) throw e;
  }
}
const terminal = (o?: Order) => !!o && ["FILLED", "CANCELED", "REJECTED"].includes(String(o.status));

/** Waits for a fill up to maxMs, then cancels what is left and returns the final order state. */
async function waitAndCancel(pair: Pair, clientId: string, maxMs: number): Promise<Order | undefined> {
  const end = Date.now() + Math.max(0, maxMs);
  let order: Order | undefined;
  while (Date.now() < end) {
    await sleep(POLL_MS);
    try { order = await readOrder(clientId); } catch { /* order may not be visible yet */ }
    if (terminal(order)) return order;
  }
  await cancel(pair, clientId);
  for (let i = 0; i < 5; i++) {
    await sleep(1_200);
    try { order = await readOrder(clientId); } catch { /* retry */ }
    if (terminal(order)) break;
  }
  return order;
}

function applyFill(job: MakerJob, pair: Pair, side: "BUY" | "SELL", order: Order | undefined): number {
  const cum = BigInt(order?.cumQtyScaled ?? "0");
  if (cum <= 0n) return 0;
  const usd = usdOf(pair, cum, BigInt(order?.avgPriceTicks ?? "0"));
  job.done += usd;
  job.fills += 1;
  if (side === "BUY") {
    job.holdScaled = (BigInt(job.holdScaled) + cum).toString();
    job.cost += usd;
    job.phase = "SELL";
    job.sellTries = 0;
  } else {
    job.holdScaled = (BigInt(job.holdScaled) - cum).toString();
    job.proceeds += usd;
  }
  return usd;
}

const LOW_FUNDS_TRIES = 8;

/** When a buy uses all USDT, funds from the last order can show up late, so wait before treating the balance as too low. */
async function waitForFunds(job: MakerJob, side: "BUY" | "SELL"): Promise<boolean> {
  if (side !== "BUY" || job.orderUsd > 0 || (job.lowFunds ?? 0) >= LOW_FUNDS_TRIES) return false;
  job.lowFunds = (job.lowFunds ?? 0) + 1;
  await sleep(4_000);
  return true;
}

const minsSince = (iso: string) => Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));

async function usdtAvailable(): Promise<number> {
  const rows = await getPolyesterBalances();
  return Number(rows.find((r) => r.symbol === "USDT")?.available ?? "0");
}

export async function makerSummary(job: MakerJob): Promise<string> {
  const mins = Math.max(1, Math.round((Date.now() - new Date(job.startedAt).getTime()) / 60000));
  const holding = BigInt(job.holdScaled) > 0n;
  const completed = job.note === "target reached";
  let end: number | undefined;
  try { end = await usdtAvailable(); } catch { /* balance is optional */ }
  const lines = [
    ...(completed ? ["✅ Limit Order Completed", "", "📋 Trading Summary"] : ["🔴 Limit Order Stopped", "", "📋 Trading Summary"]),
    "",
    `📊 Volume: ${num(job.done)}`,
    `✅ Filled Orders: ${num(job.fills)}`,
    `⚠️ Canceled Orders: ${num(job.canceled ?? job.requotes)}`
  ];
  if (end !== undefined && job.startUsdt !== undefined) {
    // Fees = price result minus the change in USDT: start + (proceeds - cost) - end.
    const fees = Math.max(0, job.startUsdt + (job.proceeds - job.cost) - end);
    lines.push(`💵 Fees: $${num(fees)}`);
  }
  lines.push(`⏳ Time: ${mins}m`);
  if (end !== undefined) lines.push(`💰 Balance: $${num(end)}`);
  if (holding) lines.push("Still holding some token (check /balance).");
  // Error stops carry their reason inside the same message.
  if (!completed && job.note && job.note !== "stopped by user") lines.push(`⚠️ ${job.note}`);
  return lines.join("\n");
}

/** Running fee estimate: start USDT + (proceeds - cost) - current USDT. Undefined if the balance is unavailable. */
async function runningFees(job: MakerJob): Promise<number | undefined> {
  if (job.startUsdt === undefined) return undefined;
  try {
    const nowUsdt = await usdtAvailable();
    return Math.max(0, job.startUsdt + (job.proceeds - job.cost) - nowUsdt);
  } catch { return undefined; }
}

export async function makerStatus(job: MakerJob | null, lifetime?: number): Promise<string> {
  if (!job) return "No maker job has run yet.";
  const lines = [
    `${job.active ? "🟢 Limit Order Running" : "🔴 Limit Order Stopped"}`,
    "",
    `📊 Volume: ${num(job.done)} / ${num(job.target)}`,
    `✅ Filled Orders: ${num(job.fills)}`,
    `⚠️ Canceled Orders: ${num(job.canceled ?? job.requotes)}`
  ];
  const fees = await runningFees(job);
  if (fees !== undefined) lines.push(`💵 Fees: $${num(fees)}`);
  lines.push(`⏳ Time: ${minsSince(job.startedAt)}m`);
  if (lifetime !== undefined) lines.push(`🤖 Bot Lifetime Volume: $${num(lifetime)}`);
  if (job.note) lines.push(`Note: ${job.note}`);
  return lines.join("\n");
}

/** Saves the job without losing a /stop that arrived while a quote was in flight. */
async function persist(job: MakerJob): Promise<void> {
  const current = await loadMakerJob().catch(() => null);
  if (current && !current.active && current.note === "stopped by user") {
    job.active = false;
    job.note = current.note;
  }
  await saveMakerJob(job);
}

/** When a job ends early (stop or error): cancels any open order, then market-sells the held token so the funds end up in USDT. */
export async function sellOnStop(job: MakerJob): Promise<void> {
  try {
    const pair = (await getPairs()).find((p) => p.symbol === job.symbol);
    if (!pair) return;
    if (job.openClientId && job.openSide) {
      await cancel(pair, job.openClientId);
      await sleep(1_500);
      applyFill(job, pair, job.openSide, await readOrder(job.openClientId));
      job.openClientId = undefined;
      job.openSide = undefined;
    }
    for (let attempt = 0; attempt < 3; attempt++) {
      const qty = floorQty(pair, BigInt(job.holdScaled));
      if (qty <= 0n || qty < parseDec(pair.minQtyBase, pair.baseQuantityScale)) break;
      try {
        const clientId = `mk-stop-${Date.now().toString(36)}-${attempt}`;
        await create(pair, "SELL", qty, { marketBps: attempt === 0 ? 50 : 100 }, clientId);
        let order: Order | undefined;
        for (let i = 0; i < 5 && !terminal(order); i++) {
          await sleep(1_200);
          order = await readOrder(clientId).catch(() => undefined);
        }
        applyFill(job, pair, "SELL", order);
      } catch {
        // Funds from the cancelled order can take a few seconds to free up, or the value is below the minimum.
        await sleep(3_000);
      }
    }
    // Anything below one minimum order is dust that cannot be sold.
    if (BigInt(job.holdScaled) < parseDec(pair.minQtyBase, pair.baseQuantityScale) || BigInt(job.holdScaled) <= 0n) {
      job.holdScaled = "0";
      job.phase = "BUY";
    }
  } catch { /* the summary reports anything still held */ }
}

/** Runs quote cycles until the chunk deadline. Always leaves no resting order behind. */
export async function runMakerChunk(deadlineMs: number, notify: (text: string) => Promise<void>): Promise<MakerJob | null> {
  const job = await loadMakerJob();
  if (!job || !job.active) return job;
  const pairs = await getPairs();
  let pair = pairs.find((p) => p.symbol === job.symbol);
  if (!pair) throw new Error(`Unknown pair ${job.symbol}`);

  // Reconcile an order that was open when a previous worker stopped.
  if (job.openClientId && job.openSide) {
    try {
      await cancel(pair, job.openClientId);
      await sleep(1_500);
      applyFill(job, pair, job.openSide, await readOrder(job.openClientId));
    } catch { /* nothing to reconcile */ }
    job.openClientId = undefined;
    job.openSide = undefined;
  }

  let seq = 0;
  while (job.active && Date.now() < deadlineMs - 12_000) {
    const finishing = job.done >= job.target;
    if (finishing && BigInt(job.holdScaled) <= 0n) break;
    const fresh = await loadMakerJob();
    if (!fresh?.active) { job.active = false; break; }

    let side: "BUY" | "SELL" = job.phase;
    if (finishing) side = "SELL";
    if (side === "BUY" && job.auto) {
      const next = await pickPair(pairs, job.lastSymbol);
      if (next) { pair = next; job.symbol = next.symbol; job.lastSymbol = next.symbol; }
    }
    const top = await topOfBook(pair).catch(() => null);
    if (!top) { await sleep(3_000); continue; }
    let qty: bigint;
    let price: bigint;
    if (side === "BUY") {
      price = top.bid;
      let usd = job.orderUsd;
      if (usd <= 0) {
        // Use all available USDT, leaving room for the post-only fee reserve (about 0.1%).
        const rows = await getPolyesterBalances();
        usd = Math.floor((Number(rows.find((r) => r.symbol === "USDT")?.available ?? "0") / 1.002) * 100) / 100;
      }
      qty = qtyFor(pair, usd, price);
      const cap = pair.maxLimitQtyBase ? parseDec(pair.maxLimitQtyBase, pair.baseQuantityScale) : 0n;
      if (cap > 0n && qty > cap) qty = floorQty(pair, cap);
    } else {
      price = top.ask;
      qty = floorQty(pair, BigInt(job.holdScaled));
    }
    const minQty = parseDec(pair.minQtyBase, pair.baseQuantityScale);
    if (qty < minQty) {
      if (side === "SELL") { job.holdScaled = "0"; job.phase = "BUY"; continue; } // leftover dust
      if (await waitForFunds(job, side)) continue;
      job.active = false;
      job.note = job.orderUsd <= 0 ? "Not enough USDT available for a minimum order." : "Order size is below the pair minimum. Use a bigger size.";
      break;
    }

    // Below the pair's minimum order value: a leftover sell is dust we cannot sell, a buy means too little USDT.
    const notionalMicro = (qty * price) / (10n ** BigInt(pair.baseQuantityScale) * 1000n);
    if (notionalMicro < parseDec(pair.minNotionalQuote, 6)) {
      if (side === "SELL") { job.holdScaled = "0"; job.phase = "BUY"; job.note = "small leftover token not sold (below minimum order value)"; continue; }
      if (await waitForFunds(job, side)) continue;
      job.active = false;
      job.note = "Not enough USDT for a minimum order.";
      break;
    }

    job.lowFunds = 0;
    const clientId = `mk-${Date.now().toString(36)}-${seq++}`;
    job.openClientId = clientId;
    job.openSide = side;
    await persist(job);
    try {
      let order: Order | undefined;
      if (side === "SELL" && job.sellTries >= SELL_FALLBACK_TRIES) {
        await create(pair, side, qty, { marketBps: 50 }, clientId);
        await sleep(1_500);
        order = await readOrder(clientId).catch(() => undefined);
        job.fallbackSells += 1;
        job.sellTries = 0;
      } else {
        await create(pair, side, qty, { limit: price }, clientId);
        order = await waitAndCancel(pair, clientId, Math.min(QUOTE_WAIT_MS, deadlineMs - Date.now() - 8_000));
      }
      const before = job.done;
      applyFill(job, pair, side, order);
      if (String(order?.status) === "CANCELED") job.canceled = (job.canceled ?? 0) + 1;
      if (job.done === before) {
        job.requotes += 1;
        if (side === "SELL") job.sellTries += 1;
      }
      job.errors = 0;
    } catch (e) {
      const text = errText(e);
      await cancel(pair, clientId).catch(() => undefined);
      if (/POST_ONLY_CROSS/.test(text)) {
        await sleep(500);
      } else {
        job.errors = (job.errors ?? 0) + 1;
        // Funds from a just-cancelled order can take a few seconds to free up, so insufficient funds is retried.
        if (/PERMISSION|FORBIDDEN|UNAUTHORIZED|SYMBOL_|PAIR_/i.test(text) || job.errors >= 5) {
          job.active = false;
          job.note = `Stopped: ${text.slice(0, 400)}`;
        } else {
          await sleep(/INSUFFICIENT_FUNDS|Insufficient funds/i.test(text) ? 4_000 : 1_500);
        }
      }
    }
    job.openClientId = undefined;
    job.openSide = undefined;

    const reached = Math.floor(job.fills / 25);
    if (job.active && reached > (job.milestones ?? 0) && job.done < job.target) {
      job.milestones = reached;
      let feeLine = "";
      try {
        if (job.startUsdt !== undefined) {
          const nowUsdt = await usdtAvailable();
          feeLine = `\n💵 Fees: $${num(Math.max(0, job.startUsdt + (job.proceeds - job.cost) - nowUsdt))}`;
        }
      } catch { /* balance is optional */ }
      await notify(`🚨 Volume Update\n\n📊 Volume: ${num(job.done)}\n✅ Filled Orders: ${num(reached * 25)}${feeLine}\n⏳ Time: ${minsSince(job.startedAt)}m`);
    }
    await persist(job);
  }

  const done = job.done >= job.target && BigInt(job.holdScaled) <= 0n;
  if (done && job.active) {
    job.active = false;
    job.note = "target reached";
  }
  if (!job.active) {
    await persist(job); // picks up a /stop that arrived, including its note
    if (job.note !== "target reached") await sellOnStop(job);
    await addTotalVolume(job.done).catch(() => undefined);
    await persist(job);
    await notify(await makerSummary(job));
  } else {
    await persist(job);
  }
  return job;
}

export function parseAmount(raw: string | undefined): number {
  const m = /^(\d+(?:\.\d+)?)([kKmM]?)$/.exec(String(raw ?? "").replace(/,/g, ""));
  if (!m) return NaN;
  return Number(m[1]) * (m[2].toLowerCase() === "m" ? 1e6 : m[2].toLowerCase() === "k" ? 1e3 : 1);
}

export async function startMakerJob(target: number, symbol: string | "AUTO", orderUsd: number): Promise<MakerJob> {
  const auto = symbol === "AUTO";
  const pairs = await getPairs();
  const first = auto ? await pickPair(pairs) : pairs.find((p) => p.symbol === symbol);
  if (!first) throw new Error(auto ? "No liquid USDT pair is available right now. Try again in a minute." : `Unknown pair ${symbol}`);
  if (orderUsd > 0) {
    const minNotional = Number(first.minNotionalQuote) || 10;
    if (orderUsd < minNotional * 1.1) throw new Error(`Order size must be at least $${num(Math.ceil(minNotional * 1.1))}.`);
  }
  const job: MakerJob = {
    active: true, symbol: first.symbol, auto, lastSymbol: undefined, target, done: 0, fills: 0, orderUsd, phase: "BUY", holdScaled: "0",
    sellTries: 0, requotes: 0, fallbackSells: 0, cost: 0, proceeds: 0, startedAt: new Date().toISOString(), milestones: 0,
    startUsdt: await usdtAvailable().catch(() => undefined)
  };
  await saveMakerJob(job);
  return job;
}
