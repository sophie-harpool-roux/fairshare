# Fairshare PWA — first build

This project wraps the supplied `Fairshare.html` prototype as an installable Progressive Web App and adds a production-oriented Supabase data foundation.

## What's included

- `index.html`: your original Fairshare interface and expense-splitting logic, preserved as the starting point.
- `manifest.webmanifest`, `sw.js`, `icons/`: installability metadata, app icons and an offline app-shell cache.
- `supabase/migrations/001_initial_schema.sql`: shared accounts, profiles, groups, memberships, expenses, receipt line items, claims and settlements, with row-level security policies.
- `supabase/functions/receipt-ai/index.ts`: authenticated server-side receipt-image extraction. The Anthropic key stays on the server, not in browser code.
- `.env.example`: configuration names (no secrets).

## Authentication milestone

- Email magic-link sign-in is wired to the Supabase project.
- Signed-in users get a profile row created in `profiles`.
- The browser uses only the project URL and publishable key.
- Before production, set Supabase Auth **Site URL** and **Redirect URLs** to the deployed HTTPS origin (and your localhost origin for local testing).

This is the first live-backend connection. Group and expense screens still contain the original demo data and are not yet persisted or shared.

## Important current limitation

The supplied HTML explicitly labels the dashboard people and balances as demo data. It stores only the optional dietary preferences in browser `localStorage`; it does not yet persist groups, expenses or settlements to a shared database. This first build makes the interface installable and prepares the backend, but it is **not yet a multi-user launch**. The next integration step is to replace the demo seed/state in `index.html` with authenticated Supabase reads and writes, then connect invitations, shared balances and the receipt function.

## Run locally

Requires Node.js 20+.

```bash
npx serve .
```

Open the local URL on desktop or mobile. Service workers require HTTPS or localhost. For local PWA testing, `npx serve` is sufficient.

## Deploy the PWA shell

Deploy the folder to any static HTTPS host (for example, Netlify, Vercel static hosting, or Cloudflare Pages). Keep `index.html` at the site root so the service worker scope remains `/`.

## Configure Supabase

1. Create a Supabase project.
2. Install the Supabase CLI and link this folder to your project.
3. Apply the migration:

   ```bash
   supabase db push
   ```

4. Set function secrets:

   ```bash
   supabase secrets set ANTHROPIC_API_KEY=... APP_ORIGIN=https://your-domain.example
   ```

5. Deploy the receipt function:

   ```bash
   supabase functions deploy receipt-ai
   ```

6. Configure Supabase Auth providers and allowed redirect URLs for your deployed domain.

Do not put the Supabase service-role key or Anthropic API key in frontend code. The browser may use only the Supabase project URL and anon/publishable key.

## Next engineering milestone

Implement auth and onboarding, create/join group flows with invite links, persist all expenses and item claims, calculate balances from canonical cent amounts, and add settlement confirmation. Before public launch, add automated tests for RLS and group invitation abuse, receipt upload limits/retention, account deletion/export, accessibility, and payment/settlement wording. Fairshare calculates who owes whom; it does not move money in this build.
