# Polyester Telegram Bot

A private Telegram bot that trades on a Polyester **Testnet** account through the Swap API. Use your own accounts for everything below (Telegram, GitHub, Vercel, Polyester). Never share keys with anyone, and never paste them into chats or commit them.

## Commands

- `swap 1k USDT to BTC` (also plain chat; asks for confirmation)
- `volume 1M` runs a volume job across all USDT pairs
- `/stop`, `/status`, `/balance`, `/claim`, `/vip`, `/cancelswap <key>`

## Setup guide (about 15 minutes)

### 1. Telegram bot
1. In Telegram open **@BotFather**, send `/newbot`, pick a name and a username. Copy the **bot token**.
2. Open **@userinfobot** and send any message. Copy your numeric **chat ID**. Only this chat can control the bot.

### 2. Polyester API key
1. In the Polyester testnet app create an **API key** (Main Account key).
2. Enable only what the bot needs: read balances, swap (write), and read VIP status. Do not enable withdrawals.
3. Copy the key ID and the private key. The private key is shown once.

### 3. GitHub
Fork this repository to your own GitHub account. It contains no secrets.

### 4. Redis (job state)
In Vercel go to **Storage**, create an **Upstash for Redis** database and connect it to your project (Production and Preview). Do not share a database with anyone else, jobs would mix.

### 5. Vercel project
1. In Vercel choose **Add New > Project**, import your fork.
2. Add these environment variables (see the table below), then deploy.

### 6. Set the webhook
Choose a webhook secret made only of letters, digits, `_` or `-`. Put it in `TELEGRAM_WEBHOOK_SECRET`, redeploy, then open this link in a browser with your own values:

`https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://<your-project>.vercel.app/api/telegram&secret_token=<SECRET>`

You should see `"Webhook was set"`.

### 7. Test
Open your bot in Telegram and send `/balance`, then `/vip`. If `/balance` answers, everything is connected.

## Environment variables (Vercel)

| Name | Purpose |
| --- | --- |
| `POLYESTER_BASE_URL` | `https://api.testnet.polyester.com` |
| `POLYESTER_API_KEY_ID`, `POLYESTER_API_PRIVATE_KEY` | Polyester API key |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_WEBHOOK_SECRET` | Bot token, the only allowed chat, webhook secret |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Upstash Redis (added automatically when connected) |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | AI agent. The model defaults to `anthropic/claude-haiku-5.5`; set `OPENROUTER_MODEL` to use another one that supports tools |

## Dashboard (Telegram Mini App, read-only)

Send `dashboard` to the bot once. It adds a Dashboard button to the chat that opens inside Telegram. Only the account in `TELEGRAM_CHAT_ID` can see the data; there is no password. It cannot trade. In a normal browser the address shows only "404 - Not found".

## Troubleshooting

- **Bot does not answer:** check the webhook link returned "Webhook was set", the secret has no special characters, and you redeployed after setting variables.
- **"Not enough USDT":** USDT may be locked in an unfinished swap or open order. Use `/cancelswap <key>` with the key from the error message, then `/balance`.
- **Job stopped with an error:** start it again with `volume 200k`. The bot cancels unfilled swaps automatically.

Testnet only. Never commit keys.
