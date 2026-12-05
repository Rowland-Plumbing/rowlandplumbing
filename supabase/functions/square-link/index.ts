// RP Management: makes a Square card payment link for one invoice.
// Called by the app (signed-in team members only). Secrets it reads:
//   SQUARE_ACCESS_TOKEN  (required)  Square production access token
//   SQUARE_LOCATION_ID   (optional)  defaults to the first active Square location
//   SQUARE_ENV           (optional)  "sandbox" to test, anything else is live
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const SQ = Deno.env.get('SQUARE_ENV') === 'sandbox' ? 'https://connect.squareupsandbox.com' : 'https://connect.squareup.com';
const VERSION = '2026-11-18';

async function square(path: string, init: RequestInit = {}) {
  const res = await fetch(SQ + path, { ...init, headers: { 'Square-Version': VERSION, Authorization: `Bearer ${(Deno.env.get('SQUARE_ACCESS_TOKEN') || '').trim()}`, 'Content-Type': 'application/json' } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body.errors || []).map((e: { detail?: string; code?: string }) => e.detail || e.code).join('; ') || `Square said ${res.status}`);
  return body;
}
async function locationId() {
  const set = Deno.env.get('SQUARE_LOCATION_ID'); if (set) return set;
  const { locations = [] } = await square('/v2/locations');
  const loc = locations.find((l: { status: string }) => l.status === 'ACTIVE') || locations[0];
  if (!loc) throw new Error('No Square location found on this account.');
  return loc.id;
}

// One Square checkout per invoice and balance. The same invoice and amount always give the same link.
async function createLink(invoiceId: string, cents: number, num?: string) {
  const label = num ? `Invoice #${num}` : 'Plumbing invoice';
  const { payment_link: link } = await square('/v2/online-checkout/payment-links', {
    method: 'POST',
    body: JSON.stringify({
      idempotency_key: `rp-${invoiceId}-${cents}`.slice(0, 190),
      description: label,
      order: {
        location_id: await locationId(),
        reference_id: String(invoiceId).slice(0, 40),
        line_items: [{ name: `${label}, Rowland Plumbing`, quantity: '1', base_price_money: { amount: cents, currency: 'USD' } }],
      },
      payment_note: `${label} (RP Management)`,
      checkout_options: { allow_tipping: false, ask_for_shipping_address: false },
    }),
  });
  return link;
}
const text = (t: string, status = 200) => new Response(t, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
const admin = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('RP_SECRET_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

// The permanent "Pay by card" link printed on every invoice: ?i=<invoice id>.
// It looks up the invoice's current balance and sends the customer straight to Square checkout.
async function payRedirect(id: string) {
  const db = admin();
  const { data: row, error } = await db.from('docs').select('data').eq('path', `invoices/${id}`).maybeSingle();
  if (error) return text('Card payment is not available right now. Please call or text Rowland Plumbing at (717) 577-6929.', 500);
  if (!row) return text('We could not find this invoice. Please call or text Rowland Plumbing at (717) 577-6929.', 404);
  const v = row.data || {};
  if (v.status === 'paid') return text(`Invoice #${v.num || ''} is paid in full. Thank you for your business!`);
  if (v.status === 'void') return text('This invoice was cancelled. Please call or text Rowland Plumbing at (717) 577-6929.');
  const cents = Math.round(Number(v.bal) * 100);
  if (!(cents >= 100)) return text('Nothing is due on this invoice right now. Please call or text Rowland Plumbing at (717) 577-6929 with any questions.');
  if (v.sq && v.sq.url && Math.round(Number(v.sq.amount) * 100) === cents) return Response.redirect(v.sq.url, 302);
  const link = await createLink(id, cents, v.num);
  v.sq = { url: link.url, id: link.id, orderId: link.order_id, amount: cents / 100, made: new Date().toISOString() };
  await db.from('docs').update({ data: v, updated_at: new Date().toISOString() }).eq('path', `invoices/${id}`);
  return Response.redirect(link.url, 302);
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: { ...CORS, 'Access-Control-Allow-Headers': req.headers.get('Access-Control-Request-Headers') || CORS['Access-Control-Allow-Headers'], 'Access-Control-Max-Age': '86400' } });
  const pay = new URL(req.url).searchParams.get('i');
  if (req.method === 'GET' && pay) {
    try { return await payRedirect(pay); } catch (e) { console.log('pay link failed:', (e as Error).message); return text('Card payment is not available right now. Please call or text Rowland Plumbing at (717) 577-6929.', 502); }
  }
  if (req.method === 'GET') {
    // Open this URL in a browser to check the Square side without showing any keys.
    let sq = 'not checked';
    if (!Deno.env.get('SQUARE_ACCESS_TOKEN')) sq = 'SQUARE_ACCESS_TOKEN is MISSING in Supabase secrets';
    else try { const { locations = [] } = await square('/v2/locations'); sq = 'ok, locations: ' + locations.map((l: { name: string; status: string }) => `${l.name} (${l.status})`).join(', '); } catch (e) { sq = 'NOT working: ' + (e as Error).message; }
    return new Response(`RP Management square-link is running.\nSquare (${SQ.includes('sandbox') ? 'sandbox' : 'production'}): ${sq}`, { headers: CORS });
  }
  try {
    if (!Deno.env.get('SQUARE_ACCESS_TOKEN')) return json({ error: 'Square is not connected yet. Add SQUARE_ACCESS_TOKEN in Supabase Edge Function secrets.' }, 400);
    // Check the caller with their own sign-in, so the database rules decide (no admin key needed).
    const auth = req.headers.get('Authorization') || '';
    const apikey = req.headers.get('apikey') || Deno.env.get('SUPABASE_ANON_KEY') || '';
    if (!/^Bearer\s+\S+/i.test(auth)) return json({ error: 'Please sign in again.' }, 401);
    const db = createClient(Deno.env.get('SUPABASE_URL')!, apikey, { auth: { persistSession: false }, global: { headers: { Authorization: auth } } });
    const { data: isMember, error: mErr } = await db.rpc('is_member');
    if (mErr) return json({ error: `Couldn't check your account (${mErr.message}). Sign out and back in, then try again.` }, 401);
    if (!isMember) return json({ error: 'Only team members can make payment links.' }, 403);

    const body = await req.json().catch(() => ({}));
    if (body.check) {
      const { locations = [] } = await square('/v2/locations');
      const loc = locations.find((l: { status: string }) => l.status === 'ACTIVE') || locations[0];
      return json({ ok: true, location: loc ? loc.name : '' });
    }
    const { invoiceId, amount, num } = body;
    const cents = Math.round(Number(amount) * 100);
    if (!invoiceId || !(cents >= 100)) return json({ error: 'The invoice needs a balance of at least $1.00.' }, 400);
    const { data: row, error: rErr } = await db.from('docs').select('path').eq('path', `invoices/${invoiceId}`).maybeSingle();
    if (rErr) return json({ error: `Couldn't read the invoice (${rErr.message}).` }, 500);
    if (!row) return json({ error: 'Invoice not found. Wait a moment for it to save, then tap Try Again.' }, 404);

    const link = await createLink(invoiceId, cents, num);
    return json({ url: link.url, id: link.id, orderId: link.order_id, amount: cents / 100, made: new Date().toISOString() });
  } catch (e) {
    return json({ error: (e as Error).message || 'Could not reach Square.' }, 502);
  }
});
