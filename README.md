# Step Tracking

A friendly team step-count challenge.

## Requirements

- Log in and add daily steps.
- View a weekly leaderboard.
- Edit only your own entries.

## Current State

Fresh Next.js App Router project with TypeScript, Tailwind CSS, and ESLint.
The home page is a minimal shell. Authentication, step entries, a leaderboard,
database persistence, and automated tests are not implemented yet.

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

1. Build the UI and basic functionality using local demo data. Any simulated
	login and ownership controls at this stage are not production security.
2. Connect a database and enforce authentication and entry ownership on the server.
3. Add automated tests for login, daily step entry, weekly ranking, and ownership.
