# FlowScrape — Complete Setup Guide

FlowScrape is an AI-powered web-scraping workflow builder with a Next.js web dashboard, a React Native (Expo) mobile monitoring app, and a WebSocket-powered real-time update layer.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Repository Structure](#repository-structure)
3. [Web Application Setup](#web-application-setup)
4. [Mobile Application Setup](#mobile-application-setup)
5. [Environment Variables Reference](#environment-variables-reference)
6. [External API Keys](#external-api-keys)
7. [Running in Production](#running-in-production)
8. [WebSocket Server](#websocket-server)
9. [Cron Jobs](#cron-jobs)
10. [Troubleshooting](#troubleshooting)

---

## Prerequisites

| Requirement | Minimum version | Notes |
|---|---|---|
| Node.js | 18.17+ | LTS recommended; 20.x works |
| npm | 9+ | Project uses npm by default |
| SQLite | Bundled with Prisma | No separate install needed for dev |
| PostgreSQL | 14+ | **Production only** — swap `datasource` in `schema.prisma` |
| Expo CLI | Latest | `npm install -g expo-cli eas-cli` |
| Android Studio / Xcode | Latest | Needed for emulator / physical device builds |

---

## Repository Structure

```
flow-scrape/
├── app/                   # Next.js 14 App Router pages + API routes
│   ├── (dashbaord)/       # Dashboard route group (note: intentional typo in folder name)
│   ├── api/               # REST API routes (mobile + public endpoints)
│   └── workflow/          # Workflow editor + execution viewer
├── components/            # Shared React components
│   ├── accernity-ui/      # Custom Aceternity / Framer Motion animations
│   └── ui/                # Shadcn UI primitives + custom components
├── hooks/                 # React hooks (useWorkflowSocket, etc.)
├── lib/                   # Shared utilities, Prisma client, WebSocket client
├── actions/               # Next.js Server Actions
├── prisma/                # Prisma schema + migrations
│   └── schema.prisma
└── mobile/                # Expo React Native mobile app
    ├── app/               # Expo Router screens
    │   └── (tabs)/        # Bottom tab screens
    ├── components/        # Reusable mobile components
    └── src/               # API clients, hooks, constants
        ├── api/
        ├── hooks/
        ├── constants/
        └── utils/
```

---

## Web Application Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create your `.env` file at the project root (see [Environment Variables Reference](#environment-variables-reference) for all values):

```bash
cp .env.example .env
# then fill in your values
```

### 3. Set up the database

```bash
npx prisma generate
npx prisma db push
```

### 4. Run the development server

```bash
npm run dev
```

App available at `http://localhost:3000`.

### 5. Verify the setup

Sign in with Clerk and confirm you see:
- Workflow list with **AI Generate** and **Voice** buttons
- Notification bell in the header
- Sidebar: Home, Workflows, Billing, Credentials, Marketplace, Notifications, Change Detection

---

## Mobile Application Setup

### 1. Install dependencies

```bash
cd mobile
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Set `EXPO_PUBLIC_API_URL` to your web server's **LAN IP** (not `localhost`):
- Local dev: `http://192.168.x.x:3000`
- Production: `https://your-domain.com`

Find your LAN IP: `ipconfig` (Windows) or `ifconfig` (macOS/Linux).

### 3. Start the development build

```bash
npx expo start --android   # Android emulator
npx expo start --ios       # iOS simulator (macOS only)
```

### 4. Build a production APK

```bash
eas build --platform android --profile preview
```

---

## Environment Variables Reference

### Web App — `.env`

These are the **only** variables required to run the app:

```env
# ─── Database ──────────────────────────────────────────────────────────────
DATABASE_URL="file:./dev.db"
# Production PostgreSQL:
# DATABASE_URL="postgresql://user:password@localhost:5432/flowscrape"

# ─── Clerk Authentication ──────────────────────────────────────────────────
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/

# ─── OpenAI ────────────────────────────────────────────────────────────────
# Used for: AI workflow generation, voice transcription (Whisper), data cleaning
OPENAI_API_KEY=sk-...

# ─── Encryption ────────────────────────────────────────────────────────────
# Encrypts user-stored credentials in the database
# Generate: openssl rand -hex 32
ENCRYPTION_KEY=your_64_char_hex_key_here

# ─── Stripe ────────────────────────────────────────────────────────────────
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

# ─── API & Cron Secrets ────────────────────────────────────────────────────
# Protects the public data API endpoint (/api/data/[workflowId])
# Generate: openssl rand -hex 32
API_SECRET=your_32_byte_hex_here

# Protects the change-detection cron endpoint (/api/change-detection)
# Generate: openssl rand -hex 32
CRON_SECRET=your_32_byte_hex_here

# ─── App URL ───────────────────────────────────────────────────────────────
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Mobile App — `mobile/.env.local`

```env
EXPO_PUBLIC_API_URL=http://192.168.1.x:3000
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
```

---

## External API Keys

### OpenAI (required)

Used for:
- AI workflow generation from natural language
- Voice-to-text transcription via Whisper (mobile)
- `AI_DATA_CLEANER` task node
- `SELF_HEALING_EXTRACTOR` fallback

**Get a key**: https://platform.openai.com/api-keys
**Set**: `OPENAI_API_KEY=sk-...`

---

### Clerk (required)

Authentication for both web and mobile.

**Get keys**: https://dashboard.clerk.com → your app → API Keys
**Set**: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` + `CLERK_SECRET_KEY`

---

### Stripe (required for billing)

Used for the credits system — users buy credit packs.

**Get keys**: https://dashboard.stripe.com/apikeys
**Set**: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`

Test webhooks locally:
```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

---

### Optional: Notification Delivery

Only needed if you want to send notifications outside the app:

#### SendGrid (email)
```env
SENDGRID_API_KEY=SG.xxx
SENDGRID_FROM_EMAIL=noreply@yourdomain.com
```
Obtain: https://app.sendgrid.com/settings/api_keys

#### Twilio (SMS)
```env
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...
TWILIO_FROM_NUMBER=+1234567890
```
Obtain: https://console.twilio.com

---

## WebSocket Server

`lib/websocket.ts` exports a singleton `WorkflowSocketClient` that auto-reconnects with exponential backoff. It connects to:

- Same-origin `/api/ws` by default
- `NEXT_PUBLIC_WS_URL` if set (e.g. a standalone WS process)

If WebSocket is unavailable the app falls back to 1-second React Query polling with no code changes needed.

**Event types emitted by the server:**

| Event | Payload |
|---|---|
| `execution:started` | `{ executionId, workflowId, status }` |
| `execution:phase_started` | `{ executionId, phaseId, phaseName, status }` |
| `execution:phase_completed` | `{ executionId, phaseId, status, creditsConsumed }` |
| `execution:log` | `{ executionId, phaseId, message, level, timestamp }` |
| `execution:completed` | `{ executionId, workflowId, status, creditsConsumed }` |
| `execution:failed` | `{ executionId, workflowId, status }` |
| `notification:new` | `{ id, title, message, type }` |
| `change_detection:triggered` | `{ jobId, url }` |

---

## Cron Jobs

### Website Change Detection

Call `/api/change-detection` on a schedule. Requires `Authorization: Bearer <CRON_SECRET>`.

```bash
curl -X POST https://your-domain.com/api/change-detection \
  -H "Authorization: Bearer $CRON_SECRET"
```

Recommended every **15 minutes**. Vercel cron example (`vercel.json`):

```json
{
  "crons": [
    { "path": "/api/change-detection", "schedule": "*/15 * * * *" }
  ]
}
```

---

## Running in Production

### Web — Vercel (recommended)

1. Push to GitHub
2. Connect repo at vercel.com
3. Add all `.env` variables in the Vercel dashboard
4. Deploy

Self-hosted:
```bash
npm run build
npm start
```

### Database (PostgreSQL for production)

Update `DATABASE_URL` to your PostgreSQL connection string, then:
```bash
npx prisma migrate deploy
```

### Mobile — EAS Build

```bash
npm install -g eas-cli
eas login
eas build:configure

eas build --platform android --profile production  # Play Store .aab
eas build --platform ios --profile production      # App Store .ipa
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `window.SpeechRecognition is not defined` | Use Chrome or Edge — Web Speech API only. HTTPS required for mic access. |
| `PrismaClientInitializationError` | Run `npx prisma generate` after schema changes. |
| Mobile: `Network request failed` | Set `EXPO_PUBLIC_API_URL` to your LAN IP, not `localhost`. |
| Stripe webhooks not received locally | Run `stripe listen --forward-to localhost:3000/api/stripe/webhook`. |
| Puppeteer: browser not found | Run `npx puppeteer browsers install chrome`. |
| `ENCRYPTION_KEY` errors | Generate with `openssl rand -hex 32` (must be 32 bytes / 64 hex chars). |
| WS `connection refused` | Remove `NEXT_PUBLIC_WS_URL` to fall back to SSE polling automatically. |
| `API_SECRET` errors in `/api/data/*` | Set `API_SECRET` env var and regenerate keys in the workflow API dialog. |

---

## Component Reference

### Reusable Web Components

| Component | Path | Usage |
|---|---|---|
| `ExecutionStatusBadge` + `ExecutionStatusDot` | `components/ui/execution-status-badge.tsx` | Status badge / dot indicator |
| `MetricsCard` + `MetricsGrid` | `components/ui/metrics-card.tsx` | Animated KPI cards |
| `DataPreviewViewer` | `components/ui/data-preview-viewer.tsx` | JSON / CSV / text preview with table view |
| `WorkflowNodeComponent` | `components/ui/workflow-node-component.tsx` | Node card with icon, status, credits |

### Aceternity Animations

| Export | Usage |
|---|---|
| `SparklesText` | Spark particles floating around text |
| `AnimatedGradientText` | Shifting purple→blue gradient |
| `GlowingBeam` | Horizontal sweep light effect |
| `StaggeredContainer` + `StaggeredItem` | Fade-in-up stagger on scroll |
| `ShimmerBox` | Skeleton shimmer placeholder |
| `PulseRing` | Pulsing glow ring around active icons |

All from `components/accernity-ui/Animations.tsx`.

### Mobile Components (`mobile/components/index.tsx`)

`StatusBadge`, `MetricCard`, `WorkflowCard`, `DataPreview`, `SkeletonBox`, `WorkflowCardSkeleton`

### Mobile Screens

| Screen | Path |
|---|---|
| Voice Workflow | `mobile/app/voice.tsx` |
| Notifications | `mobile/app/(tabs)/notifications.tsx` |
| Marketplace | `mobile/app/marketplace.tsx` |
