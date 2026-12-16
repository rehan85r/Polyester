import type { Intent } from "./nl.js";
import { kv } from "./trader.js";

/** Optional AI fallback (OpenRouter). It only turns a chat message into a structured intent; trades still need a button confirmation. */
export async function aiParse(text: string, symbols: string[]): Promise<Intent | null> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return null;
  const model = process.env.OPENROUTER_MODEL ?? "google/gemini-2.5-flash-lite";
  const system = [
    "You convert one trading chat message (English or Roman Urdu) into a single JSON object. Output JSON only, no prose.",
    'Shapes: {"kind":"swap","amount":<positive number or "all">,"from":"SYMBOL","to":"SYMBOL"} | {"kind":"volume","target":<positive number>,"solOnly":<boolean>} | {"kind":"stop"} | {"kind":"status"} | {"kind":"balance"} | {"kind":"claim"} | {"kind":"unknown"}.',
    `Allowed symbols: ${symbols.join(", ")}.`,
    'Numbers: k=1000, m=1000000, lakh=100000. "sab", "all", "max" mean amount "all". "from" is the asset being sold/spent, "to" the asset being bought.',
    '"volume" means generating trading volume of a target size. Use solOnly true only if the user says SOL only.',
    'If the message is not clearly one of these, or is ambiguous, answer {"kind":"unknown"}. Never invent symbols or amounts.'
  ].join("\n");
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      temperature: 0,
      max_tokens: 150,
      messages: [{ role: "system", content: system }, { role: "user", content: text.slice(0, 500) }]
    }),
    signal: AbortSignal.timeout(20_000)
  });
  if (!response.ok) throw new Error(`OpenRouter HTTP ${response.status}: ${(await response.text()).slice(0, 200)}`);
  const payload = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const content = payload.choices?.[0]?.message?.content ?? "";
  const match = content.match(/\{[\s\S]*\}/);
  if (!match) return null;
  let parsed: Record<string, unknown>;
  try { parsed = JSON.parse(match[0]) as Record<string, unknown>; } catch { return null; }
  return validate(parsed, symbols);
}

function validate(value: Record<string, unknown>, symbols: string[]): Intent | null {
  const allowed = new Set(symbols.map((symbol) => symbol.toUpperCase()));
  switch (value.kind) {
    case "swap": {
      const from = String(value.from ?? "").toUpperCase();
      const to = String(value.to ?? "").toUpperCase();
      const amount = value.amount === "all" ? "all" : Number(value.amount);
      if (!allowed.has(from) || !allowed.has(to) || from === to) return null;
      if (amount !== "all" && !(Number.isFinite(amount) && amount > 0)) return null;
      return { kind: "swap", amount, from, to };
    }
    case "volume": {
      const target = Number(value.target);
      if (!Number.isFinite(target) || target <= 0 || target > 1e8) return null;
      return { kind: "volume", target, solOnly: value.solOnly === true };
    }
    case "stop":
    case "status":
    case "balance":
    case "claim":
      return { kind: value.kind };
    default:
      return null;
  }
}

export type Pending = { intent: Intent; label: string };

export async function savePending(id: string, pending: Pending): Promise<void> {
  await kv(["SET", `polyester:pending:${id}`, JSON.stringify(pending), "EX", "300"]);
}

export async function takePending(id: string): Promise<Pending | null> {
  const raw = await kv(["GET", `polyester:pending:${id}`]);
  if (typeof raw !== "string") return null;
  await kv(["DEL", `polyester:pending:${id}`]);
  return JSON.parse(raw) as Pending;
}
