import { NextResponse } from 'next/server';
import { rateLimit } from '@ddots/api/lib/security';
import { processInbound, verifyCrmSignature } from '@ddots/api/lib/whatsapp';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type CrmEvent = {
  event?: string;
  data?: {
    from?: string;
    type?: string;
    body?: string | null;
    media?: { mime?: string; url?: string } | null;
  };
};

export async function GET(): Promise<NextResponse> {
  return new NextResponse('ok', { status: 200 });
}

/**
 * ddotscrm.com inbound webhook (event message.received) → admin job-posting bot.
 * Verifies x-crm-signature (sha256 HMAC of raw body) before parsing; dedups by x-crm-delivery.
 * Env: DDOTSCRM_WEBHOOK_SECRET, DDOTSCRM_API_KEY. Replies go out via the ddotscrm API.
 */
export async function POST(req: Request): Promise<NextResponse> {
  const secret = process.env.DDOTSCRM_WEBHOOK_SECRET;
  if (!secret) return new NextResponse('Not configured', { status: 503 });

  const raw = await req.text();
  if (!verifyCrmSignature(raw, req.headers.get('x-crm-signature'), secret)) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  // Retries re-send the same delivery id: process once.
  const delivery = req.headers.get('x-crm-delivery');
  if (delivery) {
    const dup = await rateLimit(`crm-delivery:${delivery}`, 1, 86400);
    if (!dup.ok) return new NextResponse('OK', { status: 200 });
  }

  try {
    const evt = JSON.parse(raw) as CrmEvent;
    const d = evt.data;
    if (evt.event !== 'message.received' || !d?.from) return new NextResponse('OK', { status: 200 });
    await processInbound({
      from: '+' + d.from.replace(/\D/g, ''),
      type: d.type ?? 'text',
      text: d.body ?? '',
      mediaUrl: d.media?.url,
      mime: d.media?.mime,
    });
  } catch (err) {
    console.error('[ddotscrm webhook]', err);
  }
  // 2xx always once authenticated, so ddotscrm doesn't retry-loop (8 retries).
  return new NextResponse('OK', { status: 200 });
}
