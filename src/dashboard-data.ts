import { getPolyesterBalances, polyesterConnectRpc } from "./polyester-auth.js";
import { loadJob } from "./trader.js";
import { livePrice, loadMakerJob } from "./maker.js";
import { jobFees, jobVolume } from "./stats.js";

type Stats = { volumeUsd?: string; realizedPnlUsd?: string; tradeCount?: string; windowStart?: string };
const DAY = 86_400_000;

const stats = (period: Record<string, unknown>) =>
  polyesterConnectRpc<Stats>("pnl.v1.ProfitAndLossService/GetTradingStatistics", period);
const pick = (s: Stats) => ({ volume: Number(s.volumeUsd ?? 0), fees: 0 - Number(s.realizedPnlUsd ?? 0), trades: Number(s.tradeCount ?? 0), since: s.windowStart });

async function account() {
  const [today, month, lifetime] = await Promise.all(
    ["TODAY", "DAYS_30", "LIFETIME"].map((w) => stats({ window: `PROFIT_AND_LOSS_WINDOW_${w}` }))
  );
  return { today: pick(today), month: pick(month), lifetime: pick(lifetime) };
}

/** Volume per UTC day for the last 7 days, today included. */
async function daily() {
  const midnight = Math.floor(Date.now() / DAY) * DAY;
  return Promise.all(Array.from({ length: 7 }, async (_, i) => {
    const start = midnight - (6 - i) * DAY;
    const s = await stats({ range: { startTime: new Date(start).toISOString(), endTime: new Date(start + DAY).toISOString() } });
    return { day: new Date(start).toISOString().slice(0, 10), volume: Number(s.volumeUsd ?? 0) };
  }));
}

async function vip() {
  const r = await polyesterConnectRpc<{ tier?: number; settledVolume30dUsd?: string; nextTierThresholds?: { tier?: number; volumeThresholdUsd?: string } }>("vip.v1.VIPService/GetVIPStatus", {});
  return {
    tier: Number(r.tier ?? 0),
    volume: Number(r.settledVolume30dUsd ?? 0),
    nextTier: r.nextTierThresholds?.tier,
    nextVolume: Number(r.nextTierThresholds?.volumeThresholdUsd ?? 0)
  };
}

async function balances() {
  return (await getPolyesterBalances())
    .filter((row) => Number(row.available) + Number(row.reserved) > 0)
    .map((row) => ({ symbol: row.symbol, available: Number(row.available), reserved: Number(row.reserved) }));
}

/** Total balance in USD at current mid prices. Null if any asset has no price, so a partial sum is never shown. */
async function totalUsd(rows: Awaited<ReturnType<typeof balances>>) {
  const values = await Promise.all(rows.map(async (row) => {
    const amount = row.available + row.reserved;
    if (row.symbol === "USDT" || row.symbol === "USDC") return amount;
    const price = await livePrice(row.symbol);
    return price ? amount * (price.bid + price.ask) / 2 : null;
  }));
  return values.every((value) => value !== null) ? values.reduce((sum, value) => sum! + value!, 0) : null;
}

async function bot() {
  const [maker, market] = await Promise.all([loadMakerJob(), loadJob()]);
  if (maker?.active) {
    return { job: { type: "Limit", done: await jobVolume(maker.base, maker.done), fees: await jobFees(maker.base), target: maker.target, fills: maker.fills, canceled: maker.canceled ?? maker.requotes, startedAt: maker.startedAt } };
  }
  if (market?.active) {
    return { job: { type: "Market", done: await jobVolume(market.base, market.doneVolume), fees: await jobFees(market.base), target: market.targetVolume, fills: market.legs, startedAt: market.startedAt } };
  }
  // Idle: describe whichever job was started last.
  const runs = [
    ...(maker ? [{ type: "Limit", job: maker, counted: maker.done, orders: maker.fills }] : []),
    ...(market ? [{ type: "Market", job: market, counted: market.doneVolume, orders: market.legs }] : [])
  ].sort((a, b) => b.job.startedAt.localeCompare(a.job.startedAt));
  if (!runs.length) return { job: null };
  const { type, job, counted, orders } = runs[0];
  const minutes = job.endedAt ? Math.max(1, Math.round((Date.parse(job.endedAt) - Date.parse(job.startedAt)) / 60000)) : null;
  return { job: null, last: { type, orders, minutes, completed: job.note === "target reached", volume: job.finalVolume ?? counted, fees: job.finalFees ?? null, ended: job.endedAt ?? null } };
}

/** Everything the dashboard shows. A section that fails is null so the rest still loads. Read-only. */
export async function dashboardData() {
  const safe = <T>(p: Promise<T>): Promise<T | null> => p.catch((error) => { console.error(error); return null; });
  const [b, a, d, v, w] = await Promise.all([safe(bot()), safe(account()), safe(daily()), safe(vip()), safe(balances())]);
  const total = w ? await safe(totalUsd(w)) : null;
  return { updatedAt: new Date().toISOString(), bot: b, account: a, daily: d, vip: v, balanceUsd: total };
}
