import { createPolyesterAuthHeaders } from "./polyester-auth.js";

/** Read-only: fetches the spot fee rates for this account (GET /v1/spot/fee-rates). */
export async function feesText(): Promise<string> {
  const base = (process.env.POLYESTER_BASE_URL ?? "https://api.testnet.polyester.com").replace(/\/$/, "");
  const url = `${base}/v1/spot/fee-rates`;
  const headers = createPolyesterAuthHeaders({ url, method: "GET" });
  const res = await fetch(url, { method: "GET", headers: { ...headers, Accept: "application/json" } });
  const text = await res.text();
  if (!res.ok) return `Fee rates request failed (HTTP ${res.status}): ${text.slice(0, 300)}`;
  let data: unknown;
  try { data = JSON.parse(text); } catch { return `Unexpected response: ${text.slice(0, 500)}`; }
  const list = findList(data);
  if (!list) return `Fee rates (raw):\n${JSON.stringify(data).slice(0, 1500)}`;
  const n = (v: unknown) => Number(v);
  const rows = list
    .map((r) => {
      const bd = (r.breakdown ?? {}) as Record<string, unknown>;
      const mm = (bd.marketMultiplier ?? {}) as Record<string, unknown>;
      const disc = Array.isArray(bd.accountDiscounts) ? bd.accountDiscounts.length : 0;
      return {
        symbol: String(r.symbol),
        maker: n(r.makerFeeRatePercent),
        taker: n(r.takerFeeRatePercent),
        tier: r.vipTier,
        promo: n(mm.makerMultiplierPercent ?? 100) !== 100 || n(mm.takerMultiplierPercent ?? 100) !== 100 || disc > 0
      };
    })
    .sort((x, y) => x.taker - y.taker || x.maker - y.maker);
  const f = (v: number) => (Number.isFinite(v) ? `${+v.toFixed(4)}%` : "?");
  const lines = rows.map((r) => `${r.promo ? "🎁 " : ""}${r.symbol}: maker ${f(r.maker)} / taker ${f(r.taker)}`);
  const promos = rows.filter((r) => r.promo).length;
  return [
    `💸 Spot fees (VIP ${rows[0]?.tier}), cheapest taker first`,
    ...lines,
    promos ? `🎁 = promotion/discount active (${promos})` : "No promotions or discounts active."
  ].join("\n").slice(0, 3800);
}

function findList(v: unknown): Record<string, unknown>[] | undefined {
  if (Array.isArray(v) && v.length && typeof v[0] === "object") return v as Record<string, unknown>[];
  if (v && typeof v === "object") {
    for (const x of Object.values(v)) {
      const r = findList(x);
      if (r) return r;
    }
  }
  return undefined;
}
