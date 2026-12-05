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

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: { ...CORS, 'Access-Control-Allow-Headers': req.headers.get('Access-Control-Request-Headers') || CORS['Access-Control-Allow-Headers'], 'Access-Control-Max-Age': '86400' } });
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
    const { invoiceId, amount, num, customer } = body;
    const cents = Math.round(Number(amount) * 100);
    if (!invoiceId || !(cents >= 100)) return json({ error: 'The invoice needs a balance of at least $1.00.' }, 400);
    const { data: row, error: rErr } = await db.from('docs').select('path').eq('path', `invoices/${invoiceId}`).maybeSingle();
    if (rErr) return json({ error: `Couldn't read the invoice (${rErr.message}).` }, 500);
    if (!row) return json({ error: 'Invoice not found. Wait a moment for it to save, then tap Try Again.' }, 404);

    const label = num ? `Invoice #${num}` : 'Plumbing invoice';
    const { payment_link: link } = await square('/v2/online-checkout/payment-links', {
      method: 'POST',
      body: JSON.stringify({
        idempotency_key: `${invoiceId}-${cents}`.slice(0, 190),
        description: label,
        order: {
          location_id: await locationId(),
          reference_id: String(invoiceId).slice(0, 40),
          line_items: [{ name: `${label}${customer ? ' for ' + customer : ''}`.slice(0, 500), quantity: '1', base_price_money: { amount: cents, currency: 'USD' } }],
        },
        payment_note: `${label} (RP Management)`,
        checkout_options: { allow_tipping: false, ask_for_shipping_address: false },
      }),
    });
    return json({ url: link.url, id: link.id, orderId: link.order_id, amount: cents / 100, made: new Date().toISOString() });
  } catch (e) {
    return json({ error: (e as Error).message || 'Could not reach Square.' }, 502);
  }
});
