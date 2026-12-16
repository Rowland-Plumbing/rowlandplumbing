# RP Manager

Jobs, quotes, invoices, customers and truck inventory for **Rowland Plumbing**.
A plain static web app: no build step, no server. Open `index.html` or host the folder anywhere.

## What it does

- **Home**: today's jobs, materials to buy, stock running low, unpaid invoices, quotes waiting on a yes, and a business card to share by text or email.
- **Jobs**: a card per job with customer, address, crew, start and end time. Progress is weighted by each task's estimated hours. Service templates fill in the usual tasks and materials. Before and after photos, receipts, and a completion report PDF.
- **Quotes and invoices**: a full invoice generator. Automatic numbering that never reuses a number, flat fees, discounts, deposits and part payments, a customer-ready PDF with the balance due, Approved / Not Approved on estimates, one-tap estimate to invoice, a history on every invoice, and void instead of delete.
- **Reports**: income, sales tax, payments and material receipts for any date range, as an Excel file or a PDF.
- **Backup**: one file with everything, downloaded and restored from Settings.
- **Customers**: everyone a job was done for, with history grouped by address.
- **Maintenance plan and referrals**: enroll a customer for a visit once or twice a year. A task reminds the office when a visit is due, and the member rate goes on that visit's invoice by itself. Nothing is collected up front. A customer who refers a new paying customer earns a discount on one maintenance visit.
- **Inventory**: stock per location (Main Truck, John's Truck, Home Garage), low alerts, a restock list per truck with a tick-box PDF, and a price book of about 385 common plumbing materials.

## Where the data lives

Everything is saved in Supabase, so every phone and laptop that signs in sees the same jobs, invoices, customers and stock. Each person's access depends on their role (Owner, Admin, Clerk or Crew). The repository holds code only, never customer data.

## How the pieces connect

| Piece | Where it lives | What it does |
|---|---|---|
| The app | This repository, served by GitHub Pages at `app.rowlandplumbing.com` | Everything the team sees. `sw.js` keeps a copy on each phone so it opens with no signal. |
| The database | Supabase project `nocsbsddrpklglxpuqjc` | Three tables hold everything: `docs` (every job, invoice, customer, item, service, photo, task, time entry and setting, one row each), `members` (who can sign in and their role) and `invites`. `push_subs` holds each phone's notification address and `portal_fails` counts wrong Customer Portal links. |
| Access rules | `supabase/roles.sql` | Row level security on `docs`. Owner: everything. Admin: everything except changing Settings and the team. Clerk: the same as Admin, except the database refuses any change to services, stock, stock places and equipment (the app also keeps a Clerk from changing jobs). Crew: jobs, services, inventory and their own time card. No invoices, books or pay. |
| Customer Portal | `portal/` in this repository, at `app.rowlandplumbing.com/portal/` | A customer opens a private link. The page can only call three database functions (`supabase/customer-portal.sql`) and gets a customer-safe copy of one job. |
| Website requests | `supabase/functions/wix-quote` | The Get a Free Quote form on rowlandplumbing.com (Wix) posts here. It saves a New Request job, and the app saves the person as a customer. |
| Card payments | `supabase/functions/square-link` and `square-webhook` | Makes a Square checkout link for an invoice, and records the payment when Square says it went through. |
| Notifications | `supabase/functions/notify` and `supabase/push.sql` | A schedule in the database calls `notify` every minute for task reminders, new requests and the 7 AM summary. |
| PDF links | Storage bucket `invoices` (`supabase/invoice-links.sql`) | One-Tap Email and Text save a PDF copy here for a day so the message can link to it. |

Keys and secrets (Square, the notification key pair, the cron secret, the Wix key) live only in Supabase, under Edge Functions, Secrets. None are in this repository.

## Database setup, in order

Each file is pasted into Supabase, SQL Editor, and is safe to run more than once.

1. `supabase-setup.sql`: the tables, sign-in and invites, and the access rules.
2. `supabase/roles.sql`: the access rules by role. Run this one again any time the rules need repairing.
3. `supabase/push.sql`: notifications and the every-minute schedule.
4. `supabase/customer-portal.sql`: the Customer Portal.
5. `supabase/invoice-links.sql`: the PDF link storage.
6. `supabase/turn-off-web-form.sql`: closes the old request form, now that requests come through `wix-quote`.

`requests.sql`, `crew-delete-lock.sql` and `pdf-size-15mb.sql` are earlier steps that the files above already include. `lock-books.sql` is retired and does nothing.

## Files

| Path | What it is |
|---|---|
| `index.html` | Page shell and all styles |
| `app.js` | Everything the app does. Sections are listed in the comment at the top |
| `catalog.js` | The materials price book: category, type, item, sizes and rough prices |
| `content.js` | Business details, the services and job templates |
| `assets.js` | The Rowland Plumbing logo and RP mark, embedded |
| `jspdf.umd.min.js` | jsPDF 2.5.1, used to make the PDFs |
| `manifest.webmanifest`, `icons/` | App name and RP icon for Add to Home Screen |
| `sw.js` | Keeps the app working with no signal and shows notifications |
| `help/` | The Help Center guides and their pictures |
| `portal/` | The Customer Portal page customers open from a link |
| `supabase/` | Database scripts and the four server functions |

## Put it online

1. Repository > Settings > Pages. Source: **Deploy from a branch**, Branch: **main**, folder: **/ (root)**, Save.
   On a free GitHub plan the repository has to be public for Pages. The code holds no customer data.
2. After a minute it is live at `https://app.rowlandplumbing.com/` (custom domain set in Settings → Pages; the CNAME file must stay in the repo).
3. On a phone, open that address, then Share > **Add to Home Screen**. It installs as "RP Manager" with the RP icon.

## Phone and laptop

The same app works on an iPhone and on a laptop. Phones get bottom tabs. Screens 1024 pixels or wider get a left sidebar and a centered page.

## Changing things

- Prices and materials: `catalog.js`. Each line is `Name|unit|size=price,size=price`.
- Services, templates, business details: `content.js`.
- Labor rate, tax, crew, quote terms and the warranty note: Settings, inside the app.

## Customer Portal

A private, view-only page for each job that the customer opens from a link. Setup and how it is kept safe: [CUSTOMER-PORTAL-SETUP.md](CUSTOMER-PORTAL-SETUP.md).
