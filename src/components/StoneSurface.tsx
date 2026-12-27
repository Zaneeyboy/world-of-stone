import type { CSSProperties } from 'react';

/**
 * A stone surface drawn in SVG, so a section never shows blank white while a
 * photo is missing or still loading. Each kind has its own colours and grain.
 * Output is the same on every render (no random numbers), so server and
 * browser agree and nothing shifts after load.
 */
export type StoneKind = 'marble' | 'granite' | 'quartz' | 'quartzite' | 'onyx' | 'calacatta';

interface Palette {
  base: [string, string, string];
  vein: string;
  veinSoft: string;
  speck?: string[];
}

const PALETTES: Record<StoneKind, Palette> = {
  calacatta: { base: ['#fbf9f5', '#f1ece4', '#e8e0d4'], vein: '#b9a68e', veinSoft: '#d8cbb8' },
  marble: { base: ['#f6f3ee', '#e9e4dc', '#dcd5ca'], vein: '#8d8478', veinSoft: '#bdb4a8' },
  quartz: { base: ['#f4f2ef', '#ebe8e3', '#e2ded7'], vein: '#a9a199', veinSoft: '#cfc9c1', speck: ['#d6d0c8', '#c4bdb3'] },
  quartzite: { base: ['#e9e2d6', '#d9cfbf', '#c8bba6'], vein: '#8c7a62', veinSoft: '#b3a38c' },
  granite: { base: ['#3b3631', '#2c2824', '#211e1b'], vein: '#5a524a', veinSoft: '#4a433c', speck: ['#d9cbb6', '#8f8273', '#c7691f', '#151311'] },
  onyx: { base: ['#e9c99a', '#d9a868', '#b97f3f'], vein: '#fff3dd', veinSoft: '#f3dbb2' },
};

/** Fixed vein paths on a 1600×1000 canvas. */
const VEINS = [
  'M-60 180 C 220 120, 380 320, 640 260 S 1040 120, 1280 240 S 1560 380, 1700 300',
  'M-40 620 C 180 560, 420 700, 700 640 S 1100 480, 1360 600 S 1600 700, 1700 660',
  'M200 -40 C 260 160, 180 360, 320 520 S 520 800, 460 1060',
  'M1180 -60 C 1120 140, 1260 300, 1200 480 S 1080 760, 1220 1060',
  'M-80 860 C 260 820, 520 900, 860 840 S 1320 760, 1700 880',
];

const HAIRLINES = [
  'M80 300 C 260 280, 360 380, 520 360',
  'M700 120 C 820 180, 900 140, 1040 200',
  'M900 720 C 1020 680, 1120 760, 1260 720',
  'M300 760 C 420 720, 500 800, 640 770',
  'M1300 420 C 1380 460, 1460 420, 1560 470',
  'M520 520 C 600 480, 680 540, 780 500',
];

/** Deterministic speckle positions for a 240×240 tile. */
function speckles(colors: string[]) {
  const dots: Array<{ x: number; y: number; r: number; c: string }> = [];
  let s = 7;
  const next = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 140; i++) {
    dots.push({ x: next() * 240, y: next() * 240, r: 0.6 + next() * 2.2, c: colors[Math.floor(next() * colors.length)] });
  }
  return dots;
}

interface StoneSurfaceProps {
  kind?: StoneKind;
  className?: string;
  style?: CSSProperties;
  /** Unique per page when several surfaces share a page, to keep SVG ids apart. */
  id?: string;
}

export default function StoneSurface({ kind = 'calacatta', className = '', style, id = kind }: StoneSurfaceProps) {
  const p = PALETTES[kind];
  const gid = `stone-${id}`;
  return (
    <svg className={`absolute inset-0 h-full w-full ${className}`} style={style} viewBox='0 0 1600 1000' preserveAspectRatio='xMidYMid slice' aria-hidden='true' focusable='false'>
      <defs>
        <linearGradient id={`${gid}-base`} x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor={p.base[0]} />
          <stop offset='55%' stopColor={p.base[1]} />
          <stop offset='100%' stopColor={p.base[2]} />
        </linearGradient>
        <radialGradient id={`${gid}-glow`} cx='30%' cy='35%' r='70%'>
          <stop offset='0%' stopColor='#ffffff' stopOpacity={kind === 'granite' ? 0.06 : 0.55} />
          <stop offset='100%' stopColor='#ffffff' stopOpacity='0' />
        </radialGradient>
        {p.speck && (
          <pattern id={`${gid}-speck`} width='240' height='240' patternUnits='userSpaceOnUse'>
            {speckles(p.speck).map((d, i) => (
              <circle key={i} cx={d.x.toFixed(1)} cy={d.y.toFixed(1)} r={d.r.toFixed(2)} fill={d.c} opacity={kind === 'granite' ? 0.85 : 0.5} />
            ))}
          </pattern>
        )}
      </defs>
      <rect width='1600' height='1000' fill={`url(#${gid}-base)`} />
      {p.speck && <rect width='1600' height='1000' fill={`url(#${gid}-speck)`} />}
      <g fill='none' strokeLinecap='round'>
        {VEINS.map((d, i) => (
          <path key={`s${i}`} d={d} stroke={p.veinSoft} strokeWidth={kind === 'onyx' ? 46 : 22} opacity={kind === 'granite' ? 0.35 : 0.45} />
        ))}
        {VEINS.map((d, i) => (
          <path key={`v${i}`} d={d} stroke={p.vein} strokeWidth={i % 2 ? 2.2 : 3.4} opacity={kind === 'granite' ? 0.45 : 0.7} />
        ))}
        {HAIRLINES.map((d, i) => (
          <path key={`h${i}`} d={d} stroke={p.vein} strokeWidth={1} opacity={0.45} />
        ))}
      </g>
      <rect width='1600' height='1000' fill={`url(#${gid}-glow)`} />
    </svg>
  );
}

/** Which drawn surface stands in for each material type. */
export function stoneKindFor(material: string): StoneKind {
  switch (material) {
    case 'granite':
    case 'slate':
    case 'flagstone':
      return 'granite';
    case 'quartz':
      return 'quartz';
    case 'quartzite':
    case 'sandstone':
    case 'limestone':
    case 'travertine':
    case 'coral_stone':
      return 'quartzite';
    case 'onyx':
      return 'onyx';
    case 'marble':
      return 'marble';
    default:
      return 'calacatta';
  }
}
