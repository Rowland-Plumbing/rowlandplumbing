# RP Management

Jobs, quotes, invoices, customers and truck inventory for **Rowland Plumbing**.
A plain static web app: no build step, no server. Open `index.html` or host the folder anywhere.

## What it does

- **Home**: today's jobs, materials to buy, stock running low, unpaid invoices, quotes waiting on a yes, and a business card to share by text or email.
- **Jobs**: a card per job with customer, address, crew, start and end time. Progress is weighted by each task's estimated hours. Service templates fill in the usual tasks and materials. Before and after photos, receipts, and a completion report PDF.
- **Quotes and invoices**: a full invoice generator. Automatic numbering that never reuses a number, flat fees, discounts, deposits and part payments, a customer-ready PDF with the balance due, on-phone signatures for quotes, one-tap quote to invoice, a history on every invoice, and void instead of delete.
- **Reports**: income, sales tax, payments and material receipts for any date range, as an Excel file or a PDF.
- **Backup**: one file with everything, downloaded and restored from Settings.
- **Customers**: everyone a job was done for, with history grouped by address.
- **Inventory**: stock per location (Main Truck, John's Truck, Home Garage), low alerts, a restock list per truck with a tick-box PDF, and a price book of about 385 common plumbing materials.

## Where the data lives

Hosted as a website (GitHub Pages), everything is saved **in the browser on that device**. Nothing is uploaded, and two phones do not share data yet. Clearing the browser's site data erases it.
Sharing one set of data between phones needs a small database (Supabase is the plan). The app already keeps all saving in one place (`put`, `drop`, `write` in `app.js`) so that can be added without touching the screens.

The app starts empty, ready for real jobs. Settings > Clear all data wipes jobs, invoices, customers and stock, and keeps settings and services.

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
2. After a minute it is live at `https://<user>.github.io/rowlandplumbing/`.
3. On a phone, open that address, then Share > **Add to Home Screen**. It installs as "RP Management" with the RP icon.

## Changing things

- Prices and materials: `catalog.js`. Each line is `Name|unit|size=price,size=price`.
- Services, templates, business details: `content.js`.
- Labor rate, tax, crew, quote terms and the warranty note: Settings, inside the app.
