# Reddit Alert Service

A full-stack web application that monitors Reddit subreddits for posts matching your configured rules. Features AI-powered filtering, email/SMS notifications, and a web UI for management.

## Features

- **Two-stage filtering**: Keyword matching (fast) + AI analysis (smart)
- **Multiple AI providers**: OpenRouter gateway (Claude, GPT-4, Gemini, etc.)
- **Web UI**: No login required
  - Rules management with CRUD
  - Matches grouped by rule with filters
  - Prompt testing with sample posts
  - Notes and ratings on matches
- **Notifications**: Email (Gmail SMTP) and SMS (D7 Networks)
- **Auto-reply**: AI-generated messages to posters

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy the example environment file and fill in your credentials:

```bash
cp .env.example .env
```

Required credentials:

| Variable | Description |
|----------|-------------|
| `REDDIT_CLIENT_ID` | Reddit app client ID |
| `REDDIT_CLIENT_SECRET` | Reddit app client secret |
| `REDDIT_REFRESH_TOKEN` | Reddit OAuth refresh token |
| `OPENROUTER_API_KEY` | OpenRouter API key |
| `GMAIL_USER` | Gmail address for notifications |
| `GMAIL_APP_PASSWORD` | Gmail app password |

### 3. Run Development Server

```bash
npm run dev
```

- Backend API: http://localhost:3001
- Web UI: http://localhost:5173

## Getting Credentials

### Reddit API

1. Go to https://www.reddit.com/prefs/apps
2. Create a new "script" application
3. Note the client ID (under app name) and client secret
4. For refresh token, use a library like `snoowrap` or follow OAuth2 flow

### OpenRouter API

1. Go to https://openrouter.ai
2. Sign up and get an API key
3. Add credits to your account

### Gmail App Password

1. Enable 2FA on your Google account
2. Go to https://myaccount.google.com/apppasswords
3. Generate an app password for "Mail"

### D7 Networks (Optional - SMS)

1. Go to https://d7networks.com
2. Sign up and get API credentials

## Project Structure

```
reddit_notification/
├── packages/
│   ├── server/          # Express API backend
│   │   └── src/
│   │       ├── routes/  # API endpoints
│   │       ├── services/# Business logic
│   │       ├── db/      # SQLite database
│   │       └── processors/# Keyword & AI processing
│   │
│   └── web/             # React frontend
│       └── src/
│           ├── pages/   # Page components
│           ├── components/
│           └── api/     # API client
│
├── .env.example         # Environment template
└── package.json         # Workspace root
```

## API Endpoints

### Rules
- `GET /api/rules` - List all rules
- `POST /api/rules` - Create rule
- `PUT /api/rules/:id` - Update rule
- `DELETE /api/rules/:id` - Delete rule
- `PATCH /api/rules/:id/toggle` - Enable/disable

### Matches
- `GET /api/matches/grouped` - Grouped by rule with counts
- `GET /api/matches?ruleId=xxx` - List matches for rule
- `GET /api/matches/:id` - Get match with notes
- `PATCH /api/matches/:id/status` - Update status
- `PATCH /api/matches/:id/rating` - Set rating

### Notes
- `POST /api/matches/:id/notes` - Add note
- `PUT /api/notes/:id` - Update note
- `DELETE /api/notes/:id` - Delete note

### Testing
- `POST /api/test/prompt` - Test AI prompt
- `POST /api/test/keywords` - Test keyword matching
- `GET /api/config/ai` - List available models

## Usage

### Creating a Rule

1. Go to **Rules** → **New Rule**
2. Enter a name (e.g., "Server Parts")
3. Add subreddits to monitor (e.g., `hardwareswap`, `homelabsales`)
4. Set tracking period (how far back to look)
5. Add include keywords (e.g., `SSD`, `RAM`, `[FS]`)
6. Add exclude keywords (e.g., `[W]`, `WTB`)
7. Enable AI analysis with a custom prompt
8. Add email recipients for notifications
9. Save the rule

### Testing Your Prompt

1. Go to **Test Prompt**
2. Select an AI model
3. Enter your prompt
4. Paste a sample Reddit post
5. Click "Test AI Prompt"
6. Review the result

### Viewing Matches

1. Go to **Matches**
2. Use time range filters (5m, 15m, 1h, 24h, 7d)
3. Click a rule to expand and see matches
4. Click "View on Reddit" to open the post
5. Mark as resolved when handled
6. Add notes and ratings

## Production Deployment

### Build

```bash
npm run build
```

### Run

```bash
npm start
```

The server serves both the API and the static web UI.

### Environment Variables

Set `NODE_ENV=production` for:
- File logging (logs/error.log, logs/combined.log)
- Static file serving from web build

## License

MIT
