import type { Intent } from "./nl.js";
import { kv } from "./trader.js";

type Turn = { role: "user" | "assistant"; content: string };
const HISTORY_KEY = "polyester:chat:history";

async function loadHistory(): Promise<Turn[]> {
  try {
    const raw = await kv(["GET", HISTORY_KEY]);
    return typeof raw === "string" ? (JSON.parse(raw) as Turn[]) : [];
  } catch {
    return [];
  }
}

async function saveHistory(history: Turn[]): Promise<void> {
  try {
    await kv(["SET", HISTORY_KEY, JSON.stringify(history.slice(-10)), "EX", "86400"]);
  } catch {
    // History is a convenience only.
  }
}

/** AI fallback (OpenRouter). Replies conversationally, or turns a trading request into a structured intent; trades still need a button confirmation. */
export async function aiParse(text: string, symbols: string[]): Promise<Intent | null> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return null;
  const model = process.env.OPENROUTER_MODEL ?? "google/gemini-2.5-flash-lite";
  const system = [
    "You are a friendly, general-purpose AI assistant (like ChatGPT, Gemini or Claude) living inside a private Telegram bot. The bot can also trade on the user's Polyester TESTNET account (play money), but you are NOT limited to trading: answer any question on any topic, explain things, brainstorm, write, translate, and keep replies short and clear. Never say you can only help with trading.",
    "Language: the user usually writes Roman Urdu (Urdu in English letters) or English. Always reply in the same language and style as their latest message; if they write Roman Urdu, reply in Roman Urdu. If they ask you to switch language or style, do it for your next replies. Do not use heavy formatting.",
    "You do not have access to the user's Polyester account details such as VIP level, fee tier, rewards, volume or prices. If asked, say plainly you can't see that from here and tell them where to look in the Polyester app, or answer the general part of the question.",
    "You must output ONE JSON object only, no text outside it.",
    'For normal conversation or questions: {"kind":"chat","reply":"<your answer>"}.',
    'For a trading request use one of: {"kind":"swap","amount":<positive number or "all">,"from":"SYMBOL","to":"SYMBOL"} | {"kind":"volume","target":<positive number>,"solOnly":<boolean>} | {"kind":"stop"} | {"kind":"status"} | {"kind":"balance"} | {"kind":"claim"} | {"kind":"vip"} (user asks for their Polyester account VIP tier / 30-day volume).',
    `Allowed symbols: ${symbols.join(", ")}.`,
    'Numbers: k=1000, m=1000000, lakh=100000. "sab", "all", "max" mean amount "all". "from" is the asset sold/spent, "to" the asset bought (e.g. "1k USDT ke BTC le lo" = swap 1000 USDT to BTC).',
    '"volume" means running a trading-volume job of a target size. Use solOnly true only if the user says SOL only.',
    "The bot asks the user to confirm swaps and volume jobs with buttons, so never claim a trade has already happened. You cannot see live balances or prices; for balances use the balance action; for prices or market views say you do not have live data.",
    'If a trading request is unclear (missing amount or asset), ask a short clarifying question using {"kind":"chat","reply":"..."}.'
  ].join("\n");
  const history = await loadHistory();
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      max_tokens: 500,
      messages: [{ role: "system", content: system }, ...history, { role: "user", content: text.slice(0, 800) }]
    }),
    signal: AbortSignal.timeout(25_000)
  });
  if (!response.ok) throw new Error(`OpenRouter HTTP ${response.status}: ${(await response.text()).slice(0, 200)}`);
  const payload = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const content = payload.choices?.[0]?.message?.content ?? "";
  const match = content.match(/\{[\s\S]*\}/);
  if (!match) {
    // The model answered in plain text: treat it as a chat reply.
    const reply = content.trim().slice(0, 3500);
    if (!reply) return null;
    await saveHistory([...history, { role: "user", content: text }, { role: "assistant", content: reply }]);
    return { kind: "chat", reply };
  }
  let parsed: Record<string, unknown>;
  try { parsed = JSON.parse(match[0]) as Record<string, unknown>; } catch { return null; }
  const intent = validate(parsed, symbols);
  if (intent) {
    const summary = intent.kind === "chat" ? intent.reply : `[${JSON.stringify(intent)}]`;
    await saveHistory([...history, { role: "user", content: text }, { role: "assistant", content: summary }]);
  }
  return intent;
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
    case "chat": {
      const reply = String(value.reply ?? "").trim().slice(0, 3500);
      return reply ? { kind: "chat", reply } : null;
    }
    case "stop":
    case "status":
    case "balance":
    case "claim":
    case "vip":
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
