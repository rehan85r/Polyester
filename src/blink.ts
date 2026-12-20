/** Blink exchange (testnet): read-only helpers over the public REST API. Trading is not implemented yet. */
const BASE = "https://api.blink.trade/v1";

type Market = {
  market_id: number;
  market_type: string;
  symbol: string;
  base_token?: string;
  max_leverage?: number;
  default_taker_fee_100th_bps?: number;
  default_maker_fee_100th_bps?: number;
  quote_lots_per_base_unit_per_tick: string;
  quote_lots_per_quote_unit: string;
  status?: string;
};

async function get<T = Record<string, unknown>>(path: string): Promise<T> {
  const response = await fetch(`${BASE}${path}`, { headers: { Accept: "application/json" } });
  const text = await response.text();
  if (!response.ok) throw new Error(`Blink ${path} failed (HTTP ${response.status}): ${text.slice(0, 300)}`);
  return JSON.parse(text) as T;
}

async function markets(type: "perp" | "spot"): Promise<Market[]> {
  const data = await get<{ markets?: Market[] }>(`/markets?market_type=${type}`);
  return data.markets ?? [];
}

function bps(value?: number): string {
  return value === undefined ? "-" : `${(value / 100).toFixed(2)} bps`;
}

export async function blinkMarketsText(): Promise<string> {
  const perps = await markets("perp");
  const lines = ["🟠 Blink testnet markets", "", "Perps:"];
  for (const m of perps) {
    lines.push(`• ${m.symbol.toUpperCase()} (id ${m.market_id}) max ${m.max_leverage}x, taker ${bps(m.default_taker_fee_100th_bps)}${m.status !== "active" ? ` [${m.status}]` : ""}`);
  }
  const spot = await markets("spot");
  lines.push("", `Spot: ${spot.length} markets (tokens are listed by id only)`);
  return lines.join("\n");
}

function findBbo(data: unknown): { bid?: { price_ticks: string }; ask?: { price_ticks: string } } | null {
  if (!data || typeof data !== "object") return null;
  const obj = data as Record<string, unknown>;
  if ("bid" in obj || "ask" in obj) return obj as never;
  for (const value of Object.values(obj)) {
    const found = findBbo(value);
    if (found) return found;
  }
  return null;
}

export async function blinkPriceText(symbol: string): Promise<string> {
  const perps = await markets("perp");
  const market = perps.find((m) => m.symbol.toLowerCase() === symbol.toLowerCase());
  if (!market) return `Unknown perp market "${symbol}". Available: ${perps.map((m) => m.symbol.toUpperCase()).join(", ")}`;
  const bbo = findBbo(await get(`/bbo?market_type=perp&market_id=${market.market_id}`));
  if (!bbo) return `No order book data for ${market.symbol.toUpperCase()} right now.`;
  const toPrice = (ticks?: string) =>
    ticks === undefined ? null : (Number(ticks) * Number(market.quote_lots_per_base_unit_per_tick)) / Number(market.quote_lots_per_quote_unit);
  const bid = toPrice(bbo.bid?.price_ticks);
  const ask = toPrice(bbo.ask?.price_ticks);
  const fmt = (n: number | null) => (n === null ? "-" : n.toLocaleString("en-US", { maximumFractionDigits: 4 }));
  return `${market.symbol.toUpperCase()}-PERP\nBid: $${fmt(bid)}\nAsk: $${fmt(ask)}`;
}

export async function blinkBalanceText(): Promise<string> {
  const address = process.env.BLINK_ADDRESS;
  if (!address) return "BLINK_ADDRESS is not set in Vercel (your public Solana wallet address on Blink).";
  const data = await get(`/balances?address=${encodeURIComponent(address)}&subaccount_id=0`);
  return `🟠 Blink balances (subaccount 0)\n${JSON.stringify(data).slice(0, 900)}`;
}

export async function blinkCommand(args: string[]): Promise<string> {
  const sub = (args[0] ?? "").toLowerCase();
  if (sub === "markets") return blinkMarketsText();
  if (sub === "price" && args[1]) return blinkPriceText(args[1]);
  if (sub === "balance") return blinkBalanceText();
  return "Blink commands:\n/blink markets\n/blink price btc\n/blink balance\n\nTrading on Blink is not enabled yet.";
}
