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
  const lines = list.slice(0, 40).map((row) => {
    const parts = Object.entries(row).map(([k, v]) => `${k}=${typeof v === "object" ? JSON.stringify(v) : v}`);
    return "• " + parts.join(", ");
  });
  return `💸 Spot fee rates (${list.length} markets)\n${lines.join("\n")}`.slice(0, 3800);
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
