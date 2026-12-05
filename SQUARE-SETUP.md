# Connect Square to RP Management

When this is set up, every unpaid invoice gets its own Square card link for the exact balance. When the customer pays, the invoice records the card payment and marks itself paid.

Never send anyone the Square login, the access token or the signature key. They only go into Supabase.

## Part A: Square (Mike, about 10 minutes)

1. Open https://developer.squareup.com/apps and sign in with the normal Square login.
2. Click **+ Create your first application** (or **+**), name it `RP Management`, and save.
3. Open the app. At the top, switch from **Sandbox** to **Production**.
4. Click **Credentials**. Next to **Production Access token**, click **Show** and copy it. This is `SQUARE_ACCESS_TOKEN`.
5. Click **Webhooks**, then **Subscriptions**, and make sure **Production** is selected. Click **Add subscription**.
   - Name: `RP Management payments`
   - URL: `https://nocsbsddrpklglxpuqjc.supabase.co/functions/v1/square-webhook`
   - API version: the newest one listed
   - Events: check `payment.created` and `payment.updated`
   - Save, open the subscription, and copy the **Signature key**. This is `SQUARE_WEBHOOK_SIGNATURE_KEY`.

## Part B: Supabase (whoever has the Supabase login)

6. Open https://supabase.com/dashboard/project/nocsbsddrpklglxpuqjc/functions/secrets and add two secrets:
   - `SQUARE_ACCESS_TOKEN` = the token from step 4
   - `SQUARE_WEBHOOK_SIGNATURE_KEY` = the key from step 5
7. Open https://supabase.com/dashboard/project/nocsbsddrpklglxpuqjc/functions and click **Deploy a new function**, then **Via Editor**.
   - Name it exactly `square-link`.
   - Delete the sample code and paste everything from https://raw.githubusercontent.com/SolomonRowland/rowlandplumbing/main/supabase/functions/square-link/index.ts
   - Click **Deploy function**.
8. Do the same again with the name exactly `square-webhook` and the code from https://raw.githubusercontent.com/SolomonRowland/rowlandplumbing/main/supabase/functions/square-webhook/index.ts
9. For each of the two functions, open it, go to its **Details** (settings) and turn **Verify JWT** (Enforce JWT verification) **off**, then save. Square can't sign in, and `square-link` checks the person itself.

## Part C: The app (Mike, on the website)

10. Open https://solomonrowland.github.io/rowlandplumbing/ and sign in.
11. Tap the gear, open **Ways Customers Can Pay**, and in **Card or Bank** check **Make a Square card link for each invoice**.
12. Change **Card fee note** to Square's online rate, `3.3% + $0.30 card fee applies.`, or clear it to hide it.
13. Optional backup: in Square Dashboard, make a payment link where the customer enters the amount and paste it into **Pay-online link** in place of the placeholder. It's used only if a Square invoice link can't be made.
14. Save.

## Part D: Test with $1

15. Make a test job and invoice for $1.00, open **Send Invoice**. Within a few seconds it should say "Card link ready for $1.00".
16. Open the link from the message, pay with your own card.
17. Within a minute the invoice shows **Paid**, with a Card payment and the Square receipt number. Then refund the $1 in Square Dashboard and delete the test invoice.

If the send screen shows "Square link didn't work", it says why (usually a missing secret or a function name typo). Square's webhook page also shows each delivery and whether it got an OK.
