# Customer Portal setup

The Customer Portal is optional. Customers still get their invoice and ways to pay the usual way; the portal is there for anyone who wants a closer look. It is a private, view-only web page for one job. The customer opens it from a link you send once and sees the job status, the estimate and invoice, ways to pay and the reports. A maintenance plan member also sees the month of their next visit, and nothing else about the plan. It updates by itself.

## One-time setup (about 2 minutes)

1. Open [Supabase](https://supabase.com/dashboard/project/nocsbsddrpklglxpuqjc/sql/new), SQL Editor, New query.
2. Open [supabase/customer-portal.sql](supabase/customer-portal.sql), copy all of it, paste it in and click **Run**. It is safe to run more than once.
3. In the app, open **Settings, Customer Portal**. Under "Wrong links tried" it should show numbers, not "One step left".

No keys or passwords are needed, and no Edge Function changes.

## Using it

- Open a job. On the **Customer** card tap **Share with Customer**, then **Customer Portal**, then **Email**, **Text** or **More**. Send it once; there is nothing to resend.
- From then on the page follows the job by itself: tasks checked off, tasks added, estimate changes, the invoice, photos and payments. Owner, Admin and Crew changes all show up.
- Set the job to **In Progress** when work starts. The first time, the page shows the arrival time.
- On a Progress or Completion Report, tap **Save to Customer Portal** and the customer can open and download it there. No need to send it.
- Invoice, estimate and report messages sent from the app include the link automatically.
- If the customer taps **I Sent My Payment** (Zelle, Venmo, Cash App, check), the owner gets a task and a phone alert. Their page shows "Payment pending" until you record the payment on the invoice. Card payments through Square mark the invoice paid by themselves.

## Turning a link off

- **One job:** open the job, tap **Share with Customer**, then **Turn Off Portal Link** at the bottom (Owner or Admin). The old link can never work again. **Replace Link** makes a new one and kills the old one in the same step.
- **Everything at once:** Settings, Customer Portal, untick "Customer Portal is on" (Owner). Every link shows "please call us" until you turn it back on.

## What keeps it safe

- Each link holds a 43-character random key. A wrong, turned-off or expired key gets the same "not active" answer.
- The page cannot read the database. It can only ask three database functions for the customer-safe copy of that one job, and that copy never contains the address, phone, email, notes, costs or other customers.
- The page cannot change a job or an invoice. A customer can only tap "I Sent My Payment", which a person then confirms.
- Wrong keys are counted. Eight from one connection in ten minutes locks that connection out for a while, and the owner gets a task if attempts spike.
- A link closes by itself 24 hours after the job is completed and every invoice on it is paid, or 90 days after completion if an invoice is never paid.
- Card numbers are typed only on Square's checkout page.

## Files

- `portal/index.html`, `portal/portal.js`: the Customer Portal the customer sees, at `app.rowlandplumbing.com/portal/`.
- `supabase/customer-portal.sql`: the database functions and rules.
- `app.js`, section "Customer Portal": the box on a job, sharing, and the customer-safe copy (`portalSnap`).
