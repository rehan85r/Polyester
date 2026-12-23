import { getPolyesterBalances, polyesterConnectRpc } from "./polyester-auth.js";
import { loadJob, totalVolume } from "./trader.js";
import { loadMakerJob } from "./maker.js";

type Stats = { volumeUsd?: string; feesUsd?: string; tradeCount?: string; windowStart?: string };
const DAY = 86_400_000;

const stats = (period: Record<string, unknown>) =>
  polyesterConnectRpc<Stats>("pnl.v1.ProfitAndLossService/GetTradingStatistics", period);
const pick = (s: Stats) => ({ volume: Number(s.volumeUsd ?? 0), fees: Number(s.feesUsd ?? 0), trades: Number(s.tradeCount ?? 0), since: s.windowStart });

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
  const r = await polyesterConnectRpc<{ tier?: number; settledVolume30dUsd?: string; averageAop30dUsd?: string; nextTierThresholds?: { tier?: number; volumeThresholdUsd?: string } }>("vip.v1.VIPService/GetVIPStatus", {});
  return {
    tier: Number(r.tier ?? 0),
    volume: Number(r.settledVolume30dUsd ?? 0),
    portfolio: Number(r.averageAop30dUsd ?? 0),
    nextTier: r.nextTierThresholds?.tier,
    nextVolume: Number(r.nextTierThresholds?.volumeThresholdUsd ?? 0),
    nextEquity: Number(r.nextTierThresholds?.aopThresholdUsd ?? r.nextTierThresholds?.portfolioThresholdUsd ?? 0)
  };
}

async function balances() {
  return (await getPolyesterBalances())
    .filter((row) => Number(row.available) + Number(row.reserved) > 0)
    .map((row) => ({ symbol: row.symbol, available: Number(row.available), reserved: Number(row.reserved) }));
}

async function bot() {
  const [maker, market, lifetime] = await Promise.all([loadMakerJob(), loadJob(), totalVolume()]);
  if (maker?.active) {
    return { lifetime, job: { type: "Limit", done: maker.done, target: maker.target, fills: maker.fills, canceled: maker.canceled ?? maker.requotes, startedAt: maker.startedAt } };
  }
  if (market?.active) {
    return { lifetime, job: { type: "Market", done: market.doneVolume, target: market.targetVolume, fills: market.legs, startedAt: market.startedAt } };
  }
  return { lifetime, job: null };
}

/** Everything the dashboard shows. A section that fails is null so the rest still loads. Read-only. */
export async function dashboardData() {
  const safe = <T>(p: Promise<T>): Promise<T | null> => p.catch((error) => { console.error(error); return null; });
  const [b, a, d, v, w] = await Promise.all([safe(bot()), safe(account()), safe(daily()), safe(vip()), safe(balances())]);
  return { updatedAt: new Date().toISOString(), bot: b, account: a, daily: d, vip: v, balances: w };
}
