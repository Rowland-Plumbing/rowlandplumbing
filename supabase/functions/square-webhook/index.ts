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

async function validSignature(body: string, sig: string) {
  const key = Deno.env.get('SQUARE_WEBHOOK_SIGNATURE_KEY') || '';
  const url = Deno.env.get('SQUARE_WEBHOOK_URL') || `${Deno.env.get('SUPABASE_URL')}/functions/v1/square-webhook`;
  if (!key || !sig) return false;
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(url + body)));
  const want = btoa(String.fromCharCode(...mac));
  if (want.length !== sig.length) return false;
  let diff = 0; for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async req => {
  if (req.method !== 'POST') return ok('RP Management Square webhook is running.');
  const body = await req.text();
  if (!(await validSignature(body, req.headers.get('x-square-hmacsha256-signature') || ''))) return new Response('bad signature', { status: 401 });

  const ev = JSON.parse(body);
  const pay = ev?.data?.object?.payment;
  if (!/^payment\.(created|updated)$/.test(ev?.type || '') || !pay || pay.status !== 'COMPLETED' || !pay.order_id) return ok('ignored');

  // The payment link's order carries the invoice id as its reference.
  const res = await fetch(`${SQ}/v2/orders/${pay.order_id}`, { headers: { 'Square-Version': VERSION, Authorization: `Bearer ${Deno.env.get('SQUARE_ACCESS_TOKEN')}` } });
  const invoiceId = res.ok ? (await res.json())?.order?.reference_id : '';
  if (!invoiceId) return ok('not an RP Management invoice');

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const path = `invoices/${invoiceId}`;
  const { data: row } = await db.from('docs').select('data').eq('path', path).maybeSingle();
  if (!row) return ok('invoice not found');

  const v = row.data, pid = 'sq-' + pay.id;
  v.payments = v.payments || [];
  if (v.payments.some((p: { id?: string }) => p.id === pid)) return ok('already recorded');
  const amount = (pay.amount_money?.amount || 0) / 100;
  const date = new Date(pay.updated_at || Date.now()).toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
  v.payments.push({ id: pid, amount, method: 'Card', date, note: `Square${pay.receipt_number ? ' receipt ' + pay.receipt_number : ''}`, square: true });
  if (v.status !== 'void' && v.sq && amount >= Number(v.sq.amount) - 0.005) { v.status = 'paid'; v.paidOn = date; }
  v.sqSettle = true; // the app double-checks the balance next time it opens
  v.log = (v.log || []).concat({ at: new Date().toISOString(), what: `Paid ${amount.toFixed(2)} by card through Square` }).slice(-60);
  const { error } = await db.from('docs').update({ data: v, updated_at: new Date().toISOString() }).eq('path', path);
  if (error) return new Response('save failed', { status: 500 }); // Square retries
  return ok('recorded');
});
