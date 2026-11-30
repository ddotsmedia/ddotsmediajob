import { brandIcon } from '@/lib/brand-icon';

// Favicon + PWA icons at their real sizes: /icon/32, /icon/192, /icon/512.
export function generateImageMetadata() {
  return [32, 192, 512].map((s) => ({ id: String(s), size: { width: s, height: s }, contentType: 'image/png' }));
}

export default async function Icon({ id }: { id: string | Promise<string> }) {
  return brandIcon(Number(await id) || 32);
}
