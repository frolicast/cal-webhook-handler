# Cal.com Webhook Automation

Automated booking management using Cal.com webhooks, Supabase database, and Telegram notifications.

## Architecture

```
Cal.com → Webhook → Render (Node.js) → Supabase (Database)
                                        ↓
                                   Telegram (Notifications)
```

## Setup Steps

### 1. Create Supabase Account (Free Database)

1. Go to [supabase.com](https://supabase.com)
2. Sign up with GitHub
3. Create new project
4. Go to Settings > API and copy:
   - Project URL
   - Anon Key

### 2. Create Database

1. In Supabase, go to SQL Editor
2. Copy contents from `database-schema.sql`
3. Click "Run" to create tables

### 3. Create Telegram Bot (Free Notifications)

1. Open Telegram
2. Search for @BotFather
3. Send `/newbot`
4. Follow instructions to create bot
5. Copy the bot token
6. Send a message to your bot
7. Visit: `https://api.telegram.org/bot<YOUR_TOKEN>/getUpdates`
8. Copy your chat ID from the response

### 4. Create Cal.com Webhook Secret

1. Go to [cal.com](https://cal.com)
2. Create account and event type
3. Generate a random webhook secret (save this)

### 5. Deploy to Render

1. Create GitHub repository
2. Push these files:
   - `server.js`
   - `package.json`
   - `render.yaml`
   - `.env.example` (rename to `.env` locally)

3. Go to [render.com](https://render.com)
4. Sign up with GitHub
5. Click "New +" > "Web Service"
6. Connect your GitHub repository
7. Configure:
   - Name: cal-webhook-handler
   - Runtime: Node
   - Build Command: npm install
   - Start Command: node server.js

8. Add Environment Variables:
   ```
   SUPABASE_URL: https://your-project.supabase.co
   SUPABASE_KEY: your-anon-key
   CAL_WEBHOOK_SECRET: your-secret
   TELEGRAM_BOT_TOKEN: your-bot-token
   TELEGRAM_CHAT_ID: your-chat-id
   ```

9. Click "Create Web Service"

### 6. Configure Cal.com Webhook

1. In Cal.com, go to Settings > Integrations > Webhooks
2. Add webhook:
   - URL: `https://your-app.onrender.com/webhook/cal`
   - Events: booking.created, booking.rescheduled, booking.cancelled
   - Secret: (same as CAL_WEBHOOK_SECRET)

### 7. Test

1. Create a test booking in Cal.com
2. Check Render logs
3. Check Supabase database
4. Check Telegram for notification

## API Endpoints

- `POST /webhook/cal` - Receives Cal.com webhooks
- `GET /bookings` - Lists all bookings
- `GET /health` - Health check

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| SUPABASE_URL | Yes | Supabase project URL |
| SUPABASE_KEY | Yes | Supabase anon key |
| CAL_WEBHOOK_SECRET | Yes | Cal.com webhook secret |
| TELEGRAM_BOT_TOKEN | No | Telegram bot token |
| TELEGRAM_CHAT_ID | No | Telegram chat ID |
| PORT | No | Server port (default: 3000) |

## Free Tier Limits

- **Render**: Free tier spins down after 15 min inactivity
- **Supabase**: Always free (500MB storage)
- **Telegram**: Always free (unlimited messages)
- **Cal.com**: Free (3 event types)

## Files

- `server.js` - Main webhook handler
- `package.json` - Node.js dependencies
- `database-schema.sql` - Supabase table schema
- `render.yaml` - Render deployment config
- `.env.example` - Environment variables template
