/** Turns the light Markdown that models write into the HTML subset Telegram understands. */
export function toTelegramHtml(text: string): string {
  return tidyNumbers(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/^#{1,6}[ \t]+(.+)$/gm, "**$1**")
    .replace(/^([ \t]*)[-*][ \t]+/gm, "$1• ")
    .replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>")
    .replace(/`([^`\n]+)`/g, "<code>$1</code>");
}

/** Whole number with thousands separators, cents dropped: 700.696986 -> "700", 1000 -> "1,000". */
export function num(value: number | string): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  return (Math.sign(n) * Math.floor(Math.abs(n) + 1e-6)).toLocaleString("en-US") || "0";
}

/** Token amounts and prices: large ones as whole numbers, small ones keep their decimals (0.4374 ETH stays). */
export function qty(value: number | string): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  return Math.abs(n) >= 100 ? num(n) : n.toLocaleString("en-US", { maximumFractionDigits: 6 });
}

/** Cleans figures in AI replies: drops decimals on 100 and above, adds separators to 5+ digit numbers. */
export function tidyNumbers(text: string): string {
  return text
    .replace(/(?<![\d.,])(\d{1,3}(?:,\d{3})+|\d{3,})\.\d+(?![\d.])/g, "$1")
    .replace(/(?<![\d.,A-Za-z_-])\d{5,}(?![\d,A-Za-z_-])/g, (n) => Number(n).toLocaleString("en-US"));
}
