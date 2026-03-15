# FlowScrape Mobile App

Control your FlowScrape workflows from anywhere — **zero lag**, live execution monitoring, instant run controls.

## Tech Stack

| Layer         | Technology                               |
| ------------- | ---------------------------------------- |
| Framework     | Expo SDK 52 + expo-router                |
| Language      | TypeScript                               |
| Auth          | @clerk/clerk-expo                        |
| Data Fetching | @tanstack/react-query                    |
| Animations    | react-native-reanimated 3                |
| Lists         | @shopify/flash-list                      |
| State         | zustand                                  |
| HTTP          | axios                                    |
| UI            | Custom components + Expo Linear Gradient |

## Features

- **Dashboard** — live stats, recent executions, upcoming schedules
- **Workflows** — browse, search, filter, one-tap run with haptic feedback
- **Live Execution Viewer** — pulsing phase indicators, real-time log streaming (1s polling when RUNNING), per-phase timing
- **Analytics** — success rate, credit usage, execution breakdown
- **Credentials** — securely add/remove API keys
- **Billing** — credit balance, buy packs, purchase history
- **Settings** — profile, notifications toggle, sign out

## Performance Design

- **FlashList** instead of FlatList — virtualized rendering for large workflow lists
- **React Native Reanimated** for 60fps animations on the native thread
- **React Query** stale-while-revalidate — users always see data instantly
- **useCallback/useMemo** throughout to prevent unnecessary re-renders
- Skeleton loading states on every screen — no blank screens ever
- Background refetch every 60s on dashboard; 1s polling only when execution is active

## Setup

### 1. Install dependencies

```bash
cd mobile
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```
# Your Next.js server LAN IP (find with `ipconfig` on Windows)
EXPO_PUBLIC_API_URL=http://192.168.1.100:3000

# From https://dashboard.clerk.com → API Keys → Publishable key
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...

# Optional: your web app URL for deep-link to billing
EXPO_PUBLIC_WEB_URL=http://localhost:3000
```

### 3. Run

```bash
# Start Expo dev server
npx expo start

# Open on Android emulator
npx expo start --android

# Build APK for testing
npx eas build --platform android --profile preview
```

## Project Structure

```
mobile/
├── app/
│   ├── _layout.tsx          ← Root layout (Clerk, React Query, Reanimated)
│   ├── index.tsx            ← Entry redirect
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   └── sign-in.tsx      ← Google SSO sign-in
│   ├── (tabs)/
│   │   ├── _layout.tsx      ← Bottom tab navigator
│   │   ├── index.tsx        ← Dashboard
│   │   ├── workflows.tsx    ← Workflow list + run controls
│   │   ├── analytics.tsx    ← Charts and stats
│   │   └── settings.tsx     ← Profile, credits, sign out
│   ├── workflow/[id].tsx    ← Workflow detail + history
│   ├── execution/[id].tsx   ← Live execution viewer
│   ├── credentials/index.tsx
│   └── billing/index.tsx
├── src/
│   ├── api/                 ← Typed API functions
│   ├── constants/           ← Theme colors, typography, spacing
│   ├── hooks/               ← useWorkflows, useExecution, useDashboard
│   ├── store/               ← Zustand auth store
│   ├── types/               ← Shared TypeScript types
│   └── utils/               ← formatDuration, timeAgo, statusColor
├── .env.example
├── app.json
├── babel.config.js
├── eas.json                 ← EAS Build config (preview = APK)
└── package.json
```

## Backend API Routes Added

Located in `../app/api/mobile/` — all protected by Clerk JWT:

| Method          | Route                                   | Purpose                               |
| --------------- | --------------------------------------- | ------------------------------------- |
| GET             | `/api/mobile/dashboard`                 | Stats + recent executions + schedules |
| GET             | `/api/mobile/workflows`                 | Paginated workflow list               |
| GET             | `/api/mobile/workflows/[id]`            | Workflow detail + recent runs         |
| POST            | `/api/mobile/workflows/[id]/run`        | Trigger execution immediately         |
| GET             | `/api/mobile/workflows/[id]/executions` | Execution history                     |
| GET             | `/api/mobile/executions/[id]`           | Execution with all phases + logs      |
| GET/POST/DELETE | `/api/mobile/credentials`               | Manage API credentials                |
| GET             | `/api/mobile/billing`                   | Credits, packs, purchase history      |

## Build for Android APK

1. Install EAS CLI: `npm install -g eas-cli`
2. Login: `eas login`
3. Build preview APK: `eas build --platform android --profile preview`
4. Download and install the APK on your device
