import { db, whatsappAdmins, whatsappBotLogs, eq, and } from '@ddots/db';
import { rateLimit } from '../security';
import { handleBotMessage, handlePosterMessage } from './bot';
import { sendWhatsApp } from './sender';
import { UNAUTHORIZED_MESSAGE } from './messages';

export type InboundMessage = {
  from: string; // E.164 with leading +
  type: string; // text | image | document | ...
  text?: string;
  mediaUrl?: string;
  mime?: string;
};

/** Provider-neutral admin job-posting bot pipeline: log → whitelist → rate limit → bot → reply. */
export async function processInbound(m: InboundMessage): Promise<void> {
  const from = m.from;
  const preview = m.type === 'text' ? (m.text ?? '') : `[${m.type || 'media'}]`;
  await db.insert(whatsappBotLogs).values({ phone: from, direction: 'in', message: preview }).catch(() => {});

  const admin = await db.query.whatsappAdmins.findFirst({
    where: and(eq(whatsappAdmins.phone, from), eq(whatsappAdmins.isActive, true)),
  });
  if (!admin) {
    await sendWhatsApp(from, UNAUTHORIZED_MESSAGE);
    return;
  }

  const rl = await rateLimit(`wa-bot:${from}`, 60, 3600);
  if (!rl.ok) {
    await sendWhatsApp(from, 'Too many messages this hour — please try again later.');
    return;
  }

  let reply: string;
  if (m.type === 'text') {
    reply = await handleBotMessage(from, (m.text ?? '').trim());
  } else if (m.type === 'image') {
    reply = await handlePosterMessage(from, m.mediaUrl, m.mime ?? 'image/jpeg');
  } else if (m.type === 'document' && (m.mime ?? '').includes('pdf')) {
    reply = await handlePosterMessage(from, m.mediaUrl, 'application/pdf');
  } else {
    reply = '⚠️ Only text messages and job posters (image/PDF) are supported.';
  }

  await sendWhatsApp(from, reply);
  await db.insert(whatsappBotLogs).values({ phone: from, direction: 'out', message: reply }).catch(() => {});
}
