# Fairshare

Fairshare is an installable expense-sharing PWA focused on itemized receipt splitting. People claim the items they actually had, and the app saves shared group expenses so members can review the breakdown.

## Current architecture

This is a static, browser-based PWA (not a Next.js app).

- `index.html`: app shell, screens, and core receipt-splitting interface.
- `auth.js`: Supabase email magic-link authentication and profile creation.
- `groups.js`: create groups, load memberships, and join by invite code.
- `expenses.js`: load group expenses and persist expenses, receipt line items, and item claims.
- `manifest.webmanifest`, `sw.js`, `icons/`: installability metadata, app icons, and an offline app-shell cache.
- `supabase/migrations/`: tracked database changes made after migration tracking was introduced.

## Live services

- **GitHub:** `sophie-harpool-roux/fairshare`, production branch `main`.
- **Vercel:** project `fairshare`, connected to the GitHub repository. Production domain: https://fairshare-brown.vercel.app
- **Supabase:** project ref `ghoazlvswjocuhzfbkzi`, region `us-east-2`.

Vercel deploys the static site from the repository. The browser modules connect directly to Supabase using the project URL and publishable key. A Supabase publishable key is intended for browser use; access to user data is controlled by Row Level Security (RLS). Never put a Supabase service-role/secret key or an Anthropic API key in browser code.

## Supabase data model

The live database currently contains these public tables:

- `profiles`: user display names and dietary preferences.
- `groups` and `group_members`: shared groups, invite codes, and membership roles.
- `expenses`: group expenses, payer, subtotal, tax, tip, and total in integer cents.
- `expense_items` and `item_claims`: receipt lines and the members claiming each item.
- `settlements`: settlement records (the current test database has no settlement rows).

All listed tables have Row Level Security enabled. Group and expense access is intended to be limited to authenticated group members.

### Existing database setup note

The original tables and policies were created directly in the Supabase project before migration tracking was established. The Supabase migration history was empty when this repository was audited on 2026-12-18. Therefore, the migration folder does **not yet contain a complete reproducible baseline** of the existing database. Keep the live schema intact; do not replay a guessed initial schema over production. Capture a reviewed baseline before setting up a fresh environment.

The first tracked migration, `20261218000000_restrict_security_definer_helpers.sql`, limits execution of membership-checking SECURITY DEFINER functions to authenticated users and removes direct client execution of the group-creator trigger function.

## Supabase Edge Function

The project currently has an active `fairshare-ai` Edge Function with JWT verification enabled. It supports receipt extraction and balance explanations through server-side Anthropic API calls. The frontend modules should be explicitly wired to this function before describing those AI capabilities as part of the live user flow. Configure `ANTHROPIC_API_KEY` as a Supabase Function secret, never as a Vercel public variable or browser-side value.

## Run locally

The app is static and can be served from the repository root:

```bash
npx serve .
```

Use HTTPS or localhost for service-worker testing. Supabase Auth redirect URLs must include the local origin used for testing.

## Deploy

Push changes to `main`; the connected Vercel project builds and deploys the repository. After a successful production deployment, verify the live site, email sign-in, group creation/invites, receipt save, and cross-user visibility.

## Before public launch

- Capture and review a complete baseline migration for the existing Supabase schema and policies.
- Keep RLS enabled and test access with at least two separate accounts.
- Review Supabase security and performance advisories; enable leaked-password protection.
- Test receipt parsing against printed subtotals/tax/tip and require human review before saving.
- Add account data export/deletion and receipt retention controls.
- Make clear that Fairshare calculates balances; it does not move money.
