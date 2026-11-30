# Step Tracking

A friendly team step-count challenge.

## Requirements

- Log in and add daily steps.
- View a weekly leaderboard.
- Edit only your own entries.

## Current State

Next.js App Router project with TypeScript, Tailwind CSS, and ESLint.

- Demo sign-in with four team accounts and sign-out.
- Daily entries with whole-number steps from 0 to 100,000, no future dates,
	and one entry per account per day.
- Monday-to-Sunday leaderboard with week selection, totals, days logged, and
	shared ranks for ties. Members with zero total steps are shown as unranked.
- Personal entry history with editing restricted to the signed-in demo account,
	including validation in the save function.
- Browser-local persistence across reloads and account switches; each tab has
	its own session. Other tabs update when saved entries change.
- Responsive bento dashboard with weekly daily-step bars, a daily-goal line,
	weekly totals, a seven-day average, goal days, and team rankings.
- A top-level Bento / Dashboard switch, saved per demo account. Bento is the
	default compact, asymmetric overview; Dashboard retains the full panels.
	Each bento tile opens its chart, calendar, goal settings, leaderboard, entry
	form, or history in a native modal dialog with Escape-to-close and focus return.
	Editing from history opens the entry form; an existing entry for today is
	opened for editing when selecting the daily-steps tile.
- A monthly activity calendar with month navigation and a successful-day count.
	A successful day has logged steps at or above the current daily goal.
- An adjustable daily goal, initially 8,000 steps, saved per demo account in
	browser storage. Changing the goal re-evaluates all displayed historical days;
	historical goal versions are not stored. Zero-step entries are distinct from
	missing entries, and all charts use real logged data, not sample results.

## Demo Limitations

Sign-in is an account selector, not password-based authentication. Entries are
stored in localStorage, and the selected account is stored in sessionStorage.
Anyone with access to this browser can select another demo account or change
browser data. Ownership checks are functional demo behavior, not a security
boundary. Data is not shared across browsers or devices.

Database persistence, real authentication, server-enforced authorization, and
an automated test suite remain for later stages. Domain smoke checks, lint,
production builds, and browser checks are used to verify this first layer.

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
