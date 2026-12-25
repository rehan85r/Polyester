/** Rule-based parser for plain English / Roman Urdu trading messages. No external AI service is used. */
export type Intent =
  | { kind: "swap"; amount: number | "all"; from: string; to: string }
  | { kind: "volume"; target: number; solOnly?: boolean }
  | { kind: "stop" }
  | { kind: "status" }
  | { kind: "balance" }
  | { kind: "claim" }
  | { kind: "vip" }
  | { kind: "dust" }
  | { kind: "swapall" }
  | { kind: "chat"; reply: string }
  | { kind: "unknown" };

export function parseAmount(text: string): number | null {
  // "1,000" and "200,000" are thousands, not decimals.
  const match = text.replace(/(\d),(?=\d{3}(?!\d))/g, "$1").match(/(\d+(?:[.,]\d+)?)\s*(k|m|mil|million|lakh|lac|thousand|hazar|hazaar)?\b/i);
  if (!match) return null;
  const base = Number(match[1].replace(",", "."));
  const unit = (match[2] ?? "").toLowerCase();
  const factor = ["k", "thousand", "hazar", "hazaar"].includes(unit) ? 1e3
    : ["m", "mil", "million"].includes(unit) ? 1e6
    : ["lakh", "lac"].includes(unit) ? 1e5 : 1;
  const value = base * factor;
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** "swap all tokens to USDT", "sab USDT me kar do": every holding, not one named token. */
export function isSwapAll(raw: string, symbols: string[]): boolean {
  const text = raw.trim().toLowerCase();
  if (/\?|\b(mat|nahi|nahin|nhi|don't|dont|not|volume|dust)\b/.test(text)) return false;
  if (!/\b(all|sab|sabhi|saare|sare|saray|sara|saara|every|everything)\b/.test(text)) return false;
  if (!/\b(to|into) usdt\b|\busdt (me|mein|main|mai|men|m)\b/.test(text)) return false;
  const named = new Set(text.split(/[^a-z0-9]+/));
  return !symbols.some((symbol) => symbol !== "USDT" && named.has(symbol.toLowerCase()));
}

export function parseIntent(raw: string, symbols: string[]): Intent {
  const text = raw.trim().toLowerCase();
  if (/^(stop|ruk|ruko|band|cancel)\b|\b(stop karo|band karo|ruk jao)\b/.test(text)) return { kind: "stop" };
  if (/\bdust\b/.test(text) && /\b(convert|karo|kardo|krdo|krlo|karlo|usdt)\b/.test(text)) return { kind: "dust" };
  if (/\b(claim)\b/.test(text)) return { kind: "claim" };
  if (/\b(vip|total volume|30d|30 day|polyester (ka )?volume|mera volume)\b/.test(text)) return { kind: "vip" };
  if (/\b(status|progress|kitna hua|kahan tak)\b/.test(text)) return { kind: "status" };
  if (/\b(balance|balances|kitne paise|kitna hai)\b/.test(text)) return { kind: "balance" };

  if (/\b(volume|vol)\b/.test(text)) {
    const target = parseAmount(text.replace(/.*\b(volume|vol)\b/, ""));
    if (target) return { kind: "volume", target };
  }

  const wanted = new Set(symbols.map((symbol) => symbol.toLowerCase()));
  const found: string[] = [];
  for (const token of text.split(/[^a-z0-9]+/)) {
    if (wanted.has(token) && !found.includes(token)) found.push(token);
  }
  const isSwap = /\b(swap|convert|exchange)\b/.test(text);
  if (isSwap && found.length >= 2) {
    const all = /\b(all|sab|saara|sara|max|everything)\b/.test(text);
    const withoutSymbols = text.replace(/\b[a-z]{2,6}\b/g, (word) => (wanted.has(word) ? " " : word));
    const amount = all ? "all" : parseAmount(withoutSymbols);
    if (amount) return { kind: "swap", amount, from: found[0].toUpperCase(), to: found[1].toUpperCase() };
  }
  return { kind: "unknown" };
}
