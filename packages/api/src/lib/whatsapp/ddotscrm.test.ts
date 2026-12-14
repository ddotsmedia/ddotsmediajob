import { describe, it, expect } from 'vitest';
import { createHmac } from 'node:crypto';
import { verifyCrmSignature, crmMediaUrl } from './ddotscrm';

const sig = (b: string, s: string) => 'sha256=' + createHmac('sha256', s).update(b).digest('hex');

describe('ddotscrm', () => {
  it('accepts a valid signature and rejects tampered/missing ones', () => {
    const body = '{"event":"message.received"}';
    expect(verifyCrmSignature(body, sig(body, 'k'), 'k')).toBe(true);
    expect(verifyCrmSignature(body + ' ', sig(body, 'k'), 'k')).toBe(false);
    expect(verifyCrmSignature(body, sig(body, 'x'), 'k')).toBe(false);
    expect(verifyCrmSignature(body, null, 'k')).toBe(false);
    expect(verifyCrmSignature(body, 'sha256=abc', 'k')).toBe(false);
  });
  it('resolves relative media URLs and refuses foreign hosts', () => {
    expect(crmMediaUrl('/api/v1/messages/9/media')).toBe('https://ddotscrm.com/api/v1/messages/9/media');
    expect(crmMediaUrl('https://evil.example/x')).toBeNull();
  });
});
