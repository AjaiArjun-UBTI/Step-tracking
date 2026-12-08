# Step Tracking

A friendly team step-count challenge.

## Requirements

- Log in and add daily steps.
- View a weekly leaderboard.
- Edit only your own entries.

## Current State

Next.js App Router project with TypeScript, Tailwind CSS, and ESLint.

- Email/password sign-up, sign-in and sign-out through Supabase Auth.
- Daily entries with whole-number steps from 0 to 100,000, no future dates,
	and one entry per account per day.
- Monday-to-Sunday leaderboard with week selection, totals, days logged, and
	shared ranks for ties. Members with zero total steps are shown as unranked.
- Personal entry history with editing restricted to the signed-in account,
	enforced by Row Level Security in the database.
- Data is stored in Supabase Postgres (`profiles`, `step_entries`, `goals`), so it is
	shared across browsers and devices. Changes made elsewhere appear after a reload.
- "Meadow" interface: a trail with a hill unlocked per 100,000 total steps,
	teammates shown on the trail, and Meadow/Forest/Desert/Alpine biomes (the
	other biomes unlock after six hills). Follows the system light/dark setting.
- Bento / Dashboard switch. Bento has a today tracker (ring, quick-add chips),
	a heatmap calendar with a same-size pulsing highlight on today, week bars,
	the weekly leaderboard, and recent entries. Dashboard has KPIs, a 30-day
	trend, and a filterable table of entries.
- Selecting a calendar day (or Edit on an entry) logs or edits that day, for the
	signed-in member only. A successful day has steps at or above the daily goal.
- An adjustable daily goal, initially 8,000 steps, saved per account in the
	`goals` table. Changing the goal re-evaluates all displayed historical days;
	historical goal versions are not stored. Zero-step entries are distinct from
	missing entries, and all charts use real logged data, not sample results.

## Backend Setup

The app uses Supabase. Create a project, run the schema (tables, Row Level
Security policies and the signup trigger) in the SQL Editor, then add
`.env.local` with:

```
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable key>
```

Restart `npm run dev` after changing it. Never put the `service_role` key in
this app. An automated test suite remains for a later stage.

## Development

Use Node.js 20.9 or newer and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Next.js selects another port if 3000 is occupied;
check the development server output for the actual address.

```bash
npm run lint
npm run build
npm start
```

`npm start` serves the production build after `npm run build` succeeds.

## Delivery Stages

1. Base complete: UI and basic functionality using local demo data. The dashboard
	now uses a bento layout with weekly charts and monthly goal tracking. Further
	design refinements and unique challenge features can be added next.
2. Connect a database and enforce authentication and entry ownership on the server.
3. Add automated tests for login, daily step entry, weekly ranking, and ownership.
