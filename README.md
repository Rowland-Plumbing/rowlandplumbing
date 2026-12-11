# RP Management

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

Everything is saved in Supabase, so every phone and laptop that signs in sees the same jobs, invoices, customers and stock. Each person's access depends on their role (Owner, Admin or Crew). The repository holds code only, never customer data.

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

## Put it online

1. Repository > Settings > Pages. Source: **Deploy from a branch**, Branch: **main**, folder: **/ (root)**, Save.
   On a free GitHub plan the repository has to be public for Pages. The code holds no customer data.
2. After a minute it is live at `https://app.rowlandplumbing.com/` (custom domain set in Settings → Pages; the CNAME file must stay in the repo).
3. On a phone, open that address, then Share > **Add to Home Screen**. It installs as "RP Management" with the RP icon.

## Phone and laptop

The same app works on an iPhone and on a laptop. Phones get bottom tabs. Screens 1024 pixels or wider get a left sidebar and a centered page.

## Changing things

- Prices and materials: `catalog.js`. Each line is `Name|unit|size=price,size=price`.
- Services, templates, business details: `content.js`.
- Labor rate, tax, crew, quote terms and the warranty note: Settings, inside the app.

## Customer Portal

A private, view-only page for each job that the customer opens from a link. Setup and how it is kept safe: [CUSTOMER-PORTAL-SETUP.md](CUSTOMER-PORTAL-SETUP.md).
