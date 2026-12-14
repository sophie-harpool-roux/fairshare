# Fairshare

Fairshare helps groups split shared expenses at the item level. It is designed for roommates, friends, and groups who need to track who paid, who shared each item, and what each person owes.

## Current workflow

- Create a group or join one with an invite code.
- Add an itemized expense by uploading a receipt photo or pasting receipt text.
- Read receipt photos with Tesseract.js OCR in the browser, or paste receipt text manually. No paid AI API is required.
- Review and correct every extracted item and amount before saving.
- Save optional sharing preferences on each member's own profile.
- Use preference matches to suggest who should be excluded from an item. Every assignment can be manually changed.
- Split tax and tip in proportion to the value of each person's claimed items.
- Review saved expenses, item-level claims, group balances, and suggested transfers.
- View a plain-language breakdown of the current group's balances and suggested transfers. This is calculated locally from saved data.

Fairshare calculates suggested balances. It does not transfer money or mark payments as completed.

## Stack

- Static web app / PWA
- Supabase Auth and Postgres with row-level security
- Tesseract.js for in-browser receipt OCR

The browser contains only the Supabase project URL and publishable key. No paid AI provider key is used or required.

## Supabase setup

1. Apply the SQL migrations in the supabase/migrations folder to the Fairshare Supabase project. The preference-aware feature adds profiles.dietary_preferences in 002_dietary_preferences.sql.
2. Configure Supabase Auth Site URL and Redirect URLs for the deployed HTTPS domain.
3. No third-party AI API key or Edge Function deployment is required for the current workflow.

   ```sh
   ```

   ```sh
   ```

## Important safeguards and limitations

- Receipt OCR runs in the browser using Tesseract.js. OCR can misread text, so users must verify item names, amounts, subtotal, tax, and tip before saving.
- Receipt photos are not sent to an external AI provider by the current workflow.
- The app checks extracted item subtotal and total against printed receipt totals when those values are available.
- Preference matching is keyword-based. It can miss ingredients or misclassify ambiguous menu names. It is a convenience suggestion, not allergy detection, ingredient verification, or halal certification.
- Users can manually change every suggested item assignment.
- Balance explanations are generated from the saved expense and balance summary in the browser. The saved item claims and cent-based calculations remain the source of truth.
- Suggested transfers are informational only. Fairshare does not move money.
- Use fake receipts and test accounts for classroom demonstrations. Do not upload sensitive personal or payment information.

## Local preview

The app is a static site. With Node.js installed:

```sh
npx serve .
```

Open the local HTTPS/localhost URL. Supabase Auth redirect settings must include the local origin for sign-in to work.
