import type { StoneKind } from '@/components/StoneSurface';

/**
 * The picture a shared link shows when there is no product photo: a stone
 * surface with the name on it, 1200×630, the size WhatsApp, Facebook and X
 * use for a large preview. Satori supports flexbox and gradients only, so the
 * stone is built from gradients and thin rotated bars.
 */
const SURFACES: Record<StoneKind, { base: string; vein: string; text: string; sub: string }> = {
  calacatta: { base: 'linear-gradient(135deg, #fbf9f5 0%, #efe9df 55%, #e3dacb 100%)', vein: 'rgba(160,140,112,0.55)', text: '#2d2416', sub: '#8b6a45' },
  marble: { base: 'linear-gradient(135deg, #f6f3ee 0%, #e7e1d8 55%, #d6cec2 100%)', vein: 'rgba(120,110,98,0.55)', text: '#2d2416', sub: '#7a6a58' },
  quartz: { base: 'linear-gradient(135deg, #f4f2ef 0%, #e9e6e1 55%, #dcd7cf 100%)', vein: 'rgba(150,142,132,0.5)', text: '#2d2416', sub: '#7a6a58' },
  quartzite: { base: 'linear-gradient(135deg, #e9e2d6 0%, #d6ccbb 55%, #c2b49e 100%)', vein: 'rgba(120,100,76,0.55)', text: '#2d2416', sub: '#6b5636' },
  granite: { base: 'linear-gradient(135deg, #3b3631 0%, #2a2622 55%, #1c1a17 100%)', vein: 'rgba(217,203,182,0.22)', text: '#fbf6ee', sub: '#e0a56c' },
  onyx: { base: 'linear-gradient(135deg, #ecd0a4 0%, #d9a868 55%, #b37a3b 100%)', vein: 'rgba(255,243,221,0.6)', text: '#2d1a08', sub: '#5a3410' },
};

const VEINS = [
  { top: 110, left: -100, width: 1500, rotate: -8, thick: 4 },
  { top: 360, left: -120, width: 1500, rotate: 6, thick: 3 },
  { top: 520, left: -80, width: 1500, rotate: -4, thick: 5 },
  { top: 60, left: 600, width: 900, rotate: 58, thick: 2 },
  { top: 300, left: 900, width: 700, rotate: -38, thick: 2 },
];

export function OgCard({ kind, eyebrow, title, footer }: { kind: StoneKind; eyebrow: string; title: string; footer?: string }) {
  const s = SURFACES[kind];
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', backgroundImage: s.base, overflow: 'hidden' }}>
      {VEINS.map((v, i) => (
        <div key={i} style={{ position: 'absolute', top: v.top, left: v.left, width: v.width, height: v.thick, backgroundColor: s.vein, transform: `rotate(${v.rotate}deg)`, borderRadius: 4 }} />
      ))}
      <div style={{ position: 'absolute', inset: 0, display: 'flex', backgroundImage: 'radial-gradient(circle at 25% 30%, rgba(255,255,255,0.35), rgba(255,255,255,0) 60%)' }} />
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '64px 72px', width: '100%', height: '100%', position: 'relative' }}>
        <div style={{ display: 'flex', width: 56, height: 6, backgroundColor: '#c7691f', borderRadius: 3, marginBottom: 28 }} />
        <div style={{ display: 'flex', fontSize: 28, letterSpacing: 6, textTransform: 'uppercase', color: s.sub, fontWeight: 600, marginBottom: 16 }}>{eyebrow}</div>
        <div style={{ display: 'flex', fontSize: title.length > 36 ? 64 : 84, lineHeight: 1.05, color: s.text, fontWeight: 600, maxWidth: 1000 }}>{title}</div>
        <div style={{ display: 'flex', marginTop: 36, fontSize: 26, color: s.sub, fontWeight: 500 }}>{footer ?? 'World of Stone · Trinidad & Tobago'}</div>
      </div>
    </div>
  );
}

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_HEADERS = { 'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400' };
