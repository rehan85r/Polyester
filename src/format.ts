/** Turns the light Markdown that models write into the HTML subset Telegram understands. */
export function toTelegramHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/^#{1,6}[ \t]+(.+)$/gm, "**$1**")
    .replace(/^([ \t]*)[-*][ \t]+/gm, "$1• ")
    .replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>")
    .replace(/`([^`\n]+)`/g, "<code>$1</code>");
}
