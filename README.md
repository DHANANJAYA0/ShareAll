# ShareAll

A study workspace for sharing class notes, running focus sessions and working through problems together.

## Features

- Create, bookmark and share notes with optional PDF, text or image attachments.
- Review key sentences and practise with fill-in-the-blank questions. AI summaries require a browser with the Summarizer API.
- Chat and draw together in study rooms. Voice and video links open Jitsi.
- Plan tasks and time study sessions.

## Run locally

Use Node.js 22.13 or newer and npm. From the repository root run

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_nifty_dormammu.sql
npm run dev
```

Apply the migration once for a fresh local database. Use the URL printed by the development server.

## Architecture

React and TypeScript run on vinext. The Worker in worker/ serves the app. app/api/route.ts uses D1 for records and R2 for attachments. The schema and migrations live in db/ and drizzle/. The hosting manifest retains binding names only. Provision your own storage and hosting configuration before deploying independently.

## Privacy and limitations

Workspace identifiers are stored in browser storage. Clearing it can disconnect you from your notes. Shared URLs grant access to people who receive them. Display names are unverified. Avoid sensitive content. The board shows the latest 500 strokes. Add authentication, access controls and upload quotas before a wider rollout.
