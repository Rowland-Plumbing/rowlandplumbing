// RP Management: Square tells this function when a card payment finishes.
// It finds the invoice the payment link was made for, records the payment
// and marks the invoice paid when the balance is covered.
// Secrets it reads:
//   SQUARE_ACCESS_TOKEN         (required) to look up the order behind a payment
//   SQUARE_WEBHOOK_SIGNATURE_KEY (required) from the Square webhook subscription
//   SQUARE_WEBHOOK_URL          (optional) the exact URL saved in Square, if different
//   SQUARE_ENV                  (optional) "sandbox" to test
import { createClient } from 'npm:@supabase/supabase-js@2';

const SQ = Deno.env.get('SQUARE_ENV') === 'sandbox' ? 'https://connect.squareupsandbox.com' : 'https://connect.squareup.com';
const VERSION = '2026-11-18';
const ok = (msg = 'ok') => new Response(msg, { status: 200 });

async function sign(key: string, text: string) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text)))));
}
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
// Square signs (the exact notification URL saved in Square) + (the raw body). Try the likely spellings of that URL.
async function validSignature(body: string, sig: string, reqUrl: string) {
  const key = (Deno.env.get('SQUARE_WEBHOOK_SIGNATURE_KEY') || '').trim();
  if (!key) return 'SQUARE_WEBHOOK_SIGNATURE_KEY is missing in Supabase secrets';
  if (!sig) return 'no x-square-hmacsha256-signature header';
  const base = (Deno.env.get('SUPABASE_URL') || '').replace(/\/+$/, '');
  const urls = new Set([Deno.env.get('SQUARE_WEBHOOK_URL') || '', `${base}/functions/v1/square-webhook`, `${base}/functions/v1/square-webhook/`, reqUrl, reqUrl.replace(/^http:/, 'https:')].filter(Boolean));
  for (const u of urls) if (same(await sign(key, u + body), sig)) return '';
  return 'signature does not match. Re-copy the Signature key from the Square webhook into SQUARE_WEBHOOK_SIGNATURE_KEY';
}

// The webhook has no signed-in person, so it uses the project's secret key.
// RP_SECRET_KEY (an sb_secret_ key from Project Settings, API Keys) wins if set; otherwise the built-in service key.
const admin = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('RP_SECRET_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

Deno.serve(async req => {
  if (req.method !== 'POST') {
    // Open this URL in a browser to check the setup without showing any keys.
    const { error } = await admin().from('docs').select('path').limit(1);
    const has = (k: string) => (Deno.env.get(k) ? 'set' : 'MISSING');
    return ok(`RP Management Square webhook is running.\nDatabase: ${error ? 'NOT reachable: ' + error.message : 'ok'}\nSQUARE_ACCESS_TOKEN: ${has('SQUARE_ACCESS_TOKEN')}\nSQUARE_WEBHOOK_SIGNATURE_KEY: ${has('SQUARE_WEBHOOK_SIGNATURE_KEY')}\nRP_SECRET_KEY: ${Deno.env.get('RP_SECRET_KEY') ? 'set' : 'not set (using the built-in key)'}`);
  }
  const body = await req.text();
  const bad = await validSignature(body, req.headers.get('x-square-hmacsha256-signature') || '', req.url);
  if (bad) { console.log('square-webhook rejected:', bad); return new Response('RP Management: ' + bad, { status: 401 }); }

  const ev = JSON.parse(body);
  const pay = ev?.data?.object?.payment;
  if (!/^payment\.(created|updated)$/.test(ev?.type || '') || !pay || pay.status !== 'COMPLETED' || !pay.order_id) return ok('ignored');

  // The payment link's order carries the invoice id as its reference.
  const res = await fetch(`${SQ}/v2/orders/${pay.order_id}`, { headers: { 'Square-Version': VERSION, Authorization: `Bearer ${(Deno.env.get('SQUARE_ACCESS_TOKEN') || '').trim()}` } });
  const invoiceId = res.ok ? (await res.json())?.order?.reference_id : '';
  if (!invoiceId) return ok('not an RP Management invoice');

  const db = admin();
  const path = `invoices/${invoiceId}`;
  const { data: row } = await db.from('docs').select('data').eq('path', path).maybeSingle();
  if (!row) return ok('invoice not found');

  const v = row.data, pid = 'sq-' + pay.id;
  v.payments = v.payments || [];
  if (v.payments.some((p: { id?: string }) => p.id === pid)) return ok('already recorded');
  const amount = (pay.amount_money?.amount || 0) / 100;
  const date = new Date(pay.updated_at || Date.now()).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
  v.payments.push({ id: pid, amount, method: 'Card', date, note: `Square${pay.receipt_number ? ' receipt ' + pay.receipt_number : ''}`, square: true });
  if (v.status !== 'void' && v.sq && amount >= Number(v.sq.amount) - 0.005) { v.status = 'paid'; v.paidOn = date; }
  v.sqSettle = true; // the app double-checks the balance next time it opens
  v.log = (v.log || []).concat({ at: new Date().toISOString(), what: `Paid ${amount.toFixed(2)} by card through Square` }).slice(-60);
  const { error } = await db.from('docs').update({ data: v, updated_at: new Date().toISOString() }).eq('path', path);
  if (error) { console.log('square-webhook save failed:', error.message); return new Response('save failed: ' + error.message, { status: 500 }); } // Square retries
  return ok('recorded');
});
