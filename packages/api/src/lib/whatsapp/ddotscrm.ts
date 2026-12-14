import { createHmac, timingSafeEqual } from 'node:crypto';

/** ddotscrm.com WhatsApp CRM client. Env: DDOTSCRM_API_KEY, DDOTSCRM_WEBHOOK_SECRET, DDOTSCRM_API_URL (optional). */
export const crmBase = () => (process.env.DDOTSCRM_API_URL ?? 'https://ddotscrm.com').replace(/\/$/, '');

/** WA_PROVIDER=ddotscrm switches the bot to ddotscrm; anything else keeps Whapi. */
export const useDdotsCrm = () => process.env.WA_PROVIDER === 'ddotscrm';

/** Verify "sha256=<hex>" HMAC-SHA256 of the raw body (constant-time). */
export function verifyCrmSignature(rawBody: string, header: string | null, secret: string): boolean {
  if (!header) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  const provided = header.replace(/^sha256=/, '').trim();
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  return a.length === b.length && timingSafeEqual(a, b);
}

const authHeaders = (key: string) => ({ Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' });

/** Send text: upsert contact by phone, then post the message. Never throws. */
export async function sendCrmText(to: string, text: string): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.DDOTSCRM_API_KEY;
  if (!key) return { ok: false, error: 'DDOTSCRM_API_KEY not configured' };
  const phone = to.replace(/\D/g, '');
  try {
    const c = await fetch(`${crmBase()}/api/v1/contacts`, {
      method: 'POST',
      headers: authHeaders(key),
      body: JSON.stringify({ phone }),
    });
    if (!c.ok) return { ok: false, error: `ddotscrm contact ${c.status}` };
    const cj = (await c.json()) as { id?: number; contact?: { id?: number }; data?: { id?: number } };
    const id = cj.id ?? cj.contact?.id ?? cj.data?.id;
    if (id == null) return { ok: false, error: 'ddotscrm contact id missing' };
    const m = await fetch(`${crmBase()}/api/v1/contacts/${id}/messages`, {
      method: 'POST',
      headers: authHeaders(key),
      body: JSON.stringify({ text }),
    });
    if (!m.ok) {
      console.error('[ddotscrm] send failed', m.status);
      return { ok: false, error: `ddotscrm send ${m.status}` };
    }
    return { ok: true };
  } catch (err) {
    console.error('[ddotscrm] send error', err);
    return { ok: false, error: err instanceof Error ? err.message : 'send failed' };
  }
}

/** Resolve a (possibly relative) ddotscrm media URL; only ever sends the API key to the ddotscrm host. */
export function crmMediaUrl(url: string): string | null {
  const abs = new URL(url, crmBase());
  return abs.origin === new URL(crmBase()).origin ? abs.toString() : null;
}
