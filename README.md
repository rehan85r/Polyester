# Polyester Telegram Bot

A private Telegram bot that trades on a Polyester **Testnet** account through the Swap API.

## Commands

- `swap 1k USDT to BTC` (also plain chat; asks for confirmation)
- `volume 1M` runs a volume job across all USDT pairs
- `/stop`, `/status`, `/balance`, `/claim`, `/vip`, `/cancelswap <key>`

## Environment variables (Vercel)

| Name | Purpose |
| --- | --- |
| `POLYESTER_BASE_URL`, `POLYESTER_API_KEY_ID`, `POLYESTER_API_PRIVATE_KEY` | Polyester API key |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_WEBHOOK_SECRET` | Bot token, the only allowed chat, webhook secret (letters, digits, `_`, `-`) |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Upstash Redis for job state |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | Optional AI chat |

Webhook: `https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://<your-domain>/api/telegram&secret_token=<SECRET>`

Never commit keys. Testnet only.
