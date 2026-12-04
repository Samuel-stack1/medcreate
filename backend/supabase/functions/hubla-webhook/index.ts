import { configuredOffers, readEvent } from './event.ts';
import { boundedJson, PayloadTooLarge } from '../request-body.ts';

const inviteRedirect = 'https://app.sejamedcreate.com.br/?auth=invite';
const respond = (status: number, code: string) =>
  Response.json({ code }, { status, headers: { 'Cache-Control': 'no-store' } });
async function tokenMatches(value: string, secret: string) {
  const encoder = new TextEncoder();
  const digest = (input: string) => crypto.subtle.digest('SHA-256', encoder.encode(input));
  const [received, expected] = await Promise.all([digest(value), digest(secret)]);
  const bytes = new Uint8Array(expected);
  return new Uint8Array(received).reduce((diff, byte, i) => diff | (byte ^ bytes[i]), 0) === 0;
}

Deno.serve(async (request: Request) => {
  if (request.method !== 'POST') return respond(405, 'method_not_allowed');
  const secret = Deno.env.get('HUBLA_WEBHOOK_TOKEN');
  const seller = Deno.env.get('HUBLA_SELLER_ID');
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!secret || !seller || !url || !key) return respond(503, 'billing_not_configured');
  if (!await tokenMatches(request.headers.get('x-hubla-token') || '', secret)) return respond(401, 'invalid_token');
  const id = request.headers.get('x-hubla-idempotency');
  if (!id || id.length > 256) return respond(422, 'invalid_event_id');
  if (request.headers.get('x-hubla-delivery-mode') !== 'standard') return respond(422, 'use_standard_delivery');
  if (request.headers.get('x-hubla-sandbox') === 'true' || request.headers.get('x-hubla-test') === 'true') return respond(200, 'test_ignored');

  let offers;
  try { offers = configuredOffers(Deno.env.get('HUBLA_OFFERS')); }
  catch { return respond(503, 'billing_not_configured'); }
  let event;
  try { event = readEvent(await boundedJson(request, 262144), offers, seller); }
  catch (error) { return error instanceof PayloadTooLarge ? respond(413, 'payload_too_large') : respond(422, 'invalid_event'); }
  if (!event) return respond(200, 'ignored');

  const headers = { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' };
  const post = (path: string, body: unknown) => fetch(url + path, {
    method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(9000),
  });
  try {
    const saved = await post('/rest/v1/rpc/hubla_record', { p_event_id: id, p_data: event });
    if (!saved.ok) return respond(503, 'event_retry');
    const result = await saved.json();
    if (result.invite === 'busy') return respond(503, 'invite_in_progress');
    if (result.invite !== 'send' || !('email' in event)) return respond(200, 'recorded');

    let sent = false;
    try {
      const response = await post('/auth/v1/invite?redirect_to=' + encodeURIComponent(inviteRedirect),
        { email: event.email, data: { medcreate_invite: true } });
      sent = response.ok;
    } catch { /* Keep delivery retryable. */ }
    const completed = await post('/rest/v1/rpc/hubla_finish_invite',
      { p_email: event.email, p_claim: result.claim, p_sent: sent });
    return sent && completed.ok ? respond(200, 'recorded') : respond(503, 'invite_retry');
  } catch {
    return respond(503, 'event_retry');
  }
});
