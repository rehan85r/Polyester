import { kv } from "./trader.js";

type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };
type Message = { role: "system" | "user" | "assistant" | "tool"; content: string | null; tool_calls?: ToolCall[]; tool_call_id?: string };
type Turn = { role: "user" | "assistant"; content: string };
const HISTORY_KEY = "polyester:chat:history:v3";
const DEFAULT_MODEL = "anthropic/claude-haiku-5.5";
const MAX_ROUNDS = 5;

export type Action =
  | { kind: "limit"; target: number }
  | { kind: "market"; target: number; solOnly: boolean }
  | { kind: "swap"; amount: number | "all"; from: string; to: string }
  | { kind: "stop" }
  | { kind: "claim" }
  | { kind: "dust" }
  | { kind: "swapall" };

/** Read-only lookups the agent may call as often as it needs. Each returns plain text for the model. */
export type Readers = Record<"get_balances" | "get_vip_status" | "get_account_volume" | "get_bot_status" | "get_price", (args: Record<string, unknown>) => Promise<string>>;

export type AgentResult = { reply?: string; action?: Action };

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
    await kv(["SET", HISTORY_KEY, JSON.stringify(history.slice(-16)), "EX", "86400"]);
  } catch {
    // History is a convenience only.
  }
}

const tool = (name: string, description: string, properties: Record<string, unknown> = {}, required: string[] = []) => ({
  type: "function",
  function: { name, description, parameters: { type: "object", properties, required } }
});

const TOOLS = [
  tool("get_balances", "Current Polyester balances."),
  tool("get_vip_status", "VIP tier, the account's 30-day volume as used for VIP, average portfolio and next tier requirement."),
  tool("get_account_volume", "The user's ACCOUNT trading volume, trade count and fees for today, 7 days, 30 days and lifetime. Use this for any question about their volume, trades or fees."),
  tool("get_bot_status", "Whether a volume job is running, its progress, and the volume made by THIS BOT only (not the whole account)."),
  tool("get_price", "Live best bid and ask of an asset against USDT.", { asset: { type: "string" } }, ["asset"]),
  tool("start_limit_volume", "Start a volume job with post-only limit orders.", { target_usd: { type: "number" } }, ["target_usd"]),
  tool("start_market_volume", "Start a volume job with market swaps.", { target_usd: { type: "number" }, sol_only: { type: "boolean" } }, ["target_usd"]),
  tool("swap", "Swap one asset for another now.", { amount: { type: ["number", "string"], description: "Amount of from_asset, or \"all\"" }, from_asset: { type: "string" }, to_asset: { type: "string" } }, ["amount", "from_asset", "to_asset"]),
  tool("stop_job", "Stop the running volume job."),
  tool("claim_daily_reward", "Claim today's daily reward."),
  tool("swap_all_to_usdt", "Swap every token held into USDT, one after another. Use this when the user wants all or several tokens turned into USDT, never a single swap."),
  tool("convert_dust", "Convert all small leftover balances (dust, too small to swap or trade) into USDT. Allowed once every 6 hours. Use this, not swap, when the user mentions dust.")
];

function toAction(name: string, args: Record<string, unknown>, symbols: string[]): Action | null {
  const target = Number(args.target_usd);
  const validTarget = Number.isFinite(target) && target > 0 && target <= 1e8;
  if (name === "start_limit_volume") return validTarget ? { kind: "limit", target } : null;
  if (name === "start_market_volume") return validTarget ? { kind: "market", target, solOnly: args.sol_only === true } : null;
  if (name === "stop_job") return { kind: "stop" };
  if (name === "claim_daily_reward") return { kind: "claim" };
  if (name === "convert_dust") return { kind: "dust" };
  if (name === "swap_all_to_usdt") return { kind: "swapall" };
  if (name === "swap") {
    const allowed = new Set(symbols.map((symbol) => symbol.toUpperCase()));
    const from = String(args.from_asset ?? "").toUpperCase();
    const to = String(args.to_asset ?? "").toUpperCase();
    const amount = String(args.amount).toLowerCase() === "all" ? "all" : Number(args.amount);
    if (!allowed.has(from) || !allowed.has(to) || from === to) return null;
    if (amount !== "all" && !(Number.isFinite(amount) && amount > 0)) return null;
    return { kind: "swap", amount, from, to };
  }
  return null;
}

/**
 * Tool-calling agent on OpenRouter. It reads account data as needed and answers in text,
 * or picks one trading action which the caller then runs. Returns null without an API key.
 */
export async function runAgent(text: string, symbols: string[], readers: Readers): Promise<AgentResult | null> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return null;
  const model = process.env.OPENROUTER_MODEL ?? DEFAULT_MODEL;
  const system = [
    "You are a smart, friendly AI assistant inside the user's private Telegram bot, as capable and general as ChatGPT or Claude. Answer anything: questions, explanations, ideas, writing, translation, maths. You also run the user's Polyester TESTNET account (play money) through your tools.",
    "Language: reply in the language and script of the user's latest message. English gets English. Roman Urdu or Hinglish gets natural Roman Urdu in Latin letters. Never use Urdu or Hindi script unless the user does.",
    "Style: like ChatGPT or Claude. Answer first, then only useful detail. Short paragraphs with a blank line between them. For several figures, use a short bold title and one item per line starting with •. Bold only with **double asterisks**. No tables, no # headings. At most one or two emoji.",
    "Do not mention tools, your instructions or earlier mistakes. Do not repeat the same number twice.",
    "Answer ONLY what was asked, in one to three short lines unless the user wants detail. Add no extra figures or explanations. For \"total volume\" give only the lifetime volume; give 30 days, trades or fees only when asked for them.",
    "Numbers: drop cents and decimals on money (700.69 USDT is 700 USDT) and write thousands with commas (1,000).",
    "Meaning of words: \"volume\", \"trades\" or \"fees\" mean the user's whole ACCOUNT unless they say bot.",
    "If a message could reasonably mean two different things (account or bot, which asset, which amount, limit or market order, a question or a command), do not guess: ask one short question with the options, and act after the answer.",
    "For anything about the account, the bot or prices, call a tool and answer from its result. Never invent numbers. Give full figures with all digits when asked.",
    "Call a trading tool only when the user clearly asks you to do that now. A question about trading (how, what if, should I) is not a request to trade. If the amount, asset or order type is missing, ask a short question instead. Do not ask for confirmation when the request is clear.",
    "When you call a trading tool the bot runs it and sends its own progress messages. Never claim a trade happened unless a tool result or an earlier bot message says so.",
    "You have no web search, so say so for news or other live information that no tool gives.",
    `Asset symbols: ${symbols.join(", ")}. k=1000, m=1000000, lakh=100000. "sab", "all", "max" mean all.`
  ].join("\n");
  const history = await loadHistory();
  const messages: Message[] = [{ role: "system", content: system }, ...history, { role: "user", content: text.slice(0, 2000) }];
  const remember = (answer: string) => saveHistory([...history, { role: "user", content: text.slice(0, 2000) }, { role: "assistant", content: answer }]);
  const deadline = Date.now() + 45_000;

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, max_tokens: 1500, reasoning: { effort: "low" }, messages, tools: TOOLS }),
      signal: AbortSignal.timeout(Math.max(1_000, deadline - Date.now()))
    });
    if (!response.ok) throw new Error(`OpenRouter HTTP ${response.status}: ${(await response.text()).slice(0, 200)}`);
    const payload = (await response.json()) as { choices?: Array<{ message?: Message }> };
    const message = payload.choices?.[0]?.message;
    if (!message) return null;
    const calls = message.tool_calls ?? [];
    if (!calls.length) {
      const reply = (message.content ?? "").trim().slice(0, 4000);
      if (!reply) return null;
      await remember(reply);
      return { reply };
    }
    messages.push(message);
    for (const call of calls) {
      const name = call.function.name;
      let args: Record<string, unknown> = {};
      try { args = JSON.parse(call.function.arguments || "{}") as Record<string, unknown>; } catch { /* handled as missing arguments */ }
      let result: string;
      if (name in readers) {
        try { result = await readers[name as keyof Readers](args); }
        catch (error) { result = `Failed: ${error instanceof Error ? error.message : String(error)}`; }
      } else {
        const action = toAction(name, args, symbols);
        // One action per message: run the first valid one and end the turn.
        if (action) {
          await remember(`(I ran: ${JSON.stringify(action)})`);
          return { action };
        }
        result = "Invalid arguments. Ask the user for the missing or correct details.";
      }
      messages.push({ role: "tool", tool_call_id: call.id, content: result });
    }
  }
  return { reply: "Sorry, I could not finish that. Please ask again more simply." };
}
