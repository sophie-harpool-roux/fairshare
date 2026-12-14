# Fairshare

Fairshare helps groups split shared expenses at the item level. It is designed for roommates, friends, and groups who need to track who paid, who shared each item, and what each person owes.

## Current workflow

- Create a group or join one with an invite code.
- Add an itemized expense by uploading a receipt photo or pasting receipt text.
- Use AI receipt extraction when the Supabase AI function is deployed. Local OCR remains as a fallback.
- Review and correct every extracted item and amount before saving.
- Save optional sharing preferences on each member's own profile.
- Use preference matches to suggest who should be excluded from an item. Every assignment can be manually changed.
- Split tax and tip in proportion to the value of each person's claimed items.
- Review saved expenses, item-level claims, group balances, and suggested transfers.
- Ask the AI to explain the current group's balances and expense split.

Fairshare calculates suggested balances. It does not transfer money or mark payments as completed.

## Stack

- Static web app / PWA
- Supabase Auth and Postgres with row-level security
- Supabase Edge Function for server-side AI calls
- Anthropic Claude for receipt-image extraction and plain-language balance explanations
- Tesseract.js as a local OCR fallback

The browser contains only the Supabase project URL and publishable key. The Anthropic API key belongs in Supabase Edge Function secrets and must never be added to frontend code.

## Supabase setup

1. Apply the SQL migrations in the supabase/migrations folder to the Fairshare Supabase project. The preference-aware feature adds profiles.dietary_preferences in 002_dietary_preferences.sql.
2. Configure Supabase Auth Site URL and Redirect URLs for the deployed HTTPS domain.
3. Set the Anthropic key as a server-side secret:

   ```sh
   supabase secrets set ANTHROPIC_API_KEY=your_anthropic_api_key
   ```

4. Deploy the AI Edge Function:

   ```sh
   supabase functions deploy fairshare-ai
   ```

5. Keep JWT verification enabled for the fairshare-ai function. The browser invokes it only for signed-in users.

## Important safeguards and limitations

- Receipt extraction is a draft, not an authoritative record. Users must verify item names, amounts, subtotal, tax, and tip before saving.
- The app checks extracted item subtotal and total against printed receipt totals when those values are available.
- Preference matching is keyword-based. It can miss ingredients or misclassify ambiguous menu names. It is a convenience suggestion, not allergy detection, ingredient verification, or halal certification.
- Users can manually change every suggested item assignment.
- AI explanations are generated from the saved expense and balance summary. They may be inaccurate; the cent-based calculations and saved claims remain the source of truth.
- Suggested transfers are informational only. Fairshare does not move money.
- Use fake receipts and test accounts for classroom demonstrations. Do not upload sensitive personal or payment information.

## Local preview

The app is a static site. With Node.js installed:

```sh
npx serve .
```

Open the local HTTPS/localhost URL. Supabase Auth redirect settings must include the local origin for sign-in to work.
