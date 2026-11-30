import { ImageResponse } from 'next/og';

/** Square brand icon: the 4-dot 2x2 mark on white, padded so it also works as a maskable icon. */
export function brandIcon(size: number): ImageResponse {
  const dot = Math.round(size * 0.24);
  const gap = Math.round(size * 0.06);
  const colors = ['#f4d23f', '#ea7a3c', '#b3cb4f', '#f3ca3d'];
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#ffffff' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', width: dot * 2 + gap, gap }}>
          {colors.map((c) => (
            <div key={c} style={{ width: dot, height: dot, borderRadius: dot, background: c }} />
          ))}
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
