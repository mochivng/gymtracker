import { TIERS } from '../lib/ranks';

/** Original tier colours: [light, dark] */
export const TIER_COLORS: Record<string, [string, string]> = {
  Iron: ['#9aa3b2', '#4b5262'],
  Bronze: ['#e0a06a', '#8a4b22'],
  Silver: ['#e8edf5', '#8794a8'],
  Gold: ['#ffe27a', '#c98a12'],
  Platinum: ['#9ff3e6', '#2c9c95'],
  Emerald: ['#7cf0a7', '#138a4e'],
  Diamond: ['#b7d8ff', '#3c6fe0'],
  Master: ['#f2a8ff', '#8a2bd6'],
  Personal: ['#d59bff', '#6b3aa0'],
};

export const tierColor = (tier: string) => (TIER_COLORS[tier] ?? TIER_COLORS.Iron)[0];

function poly(n: number, r: number, rot = -Math.PI / 2, star = 0) {
  const pts: string[] = [];
  const count = star ? n * 2 : n;
  for (let i = 0; i < count; i++) {
    const rr = star && i % 2 ? r * star : r;
    const a = rot + (i * 2 * Math.PI) / count;
    pts.push(`${50 + rr * Math.cos(a)},${50 + rr * Math.sin(a)}`);
  }
  return pts.join(' ');
}

/** Shape grows in complexity with tier: shield → polygons → gem → star. */
function shape(tierIdx: number) {
  switch (tierIdx) {
    case 0: return 'M50 10 L84 22 L80 62 L50 90 L20 62 L16 22 Z';
    case 1: return 'M' + poly(5, 42).replace(/ /g, ' L') + ' Z';
    case 2: return 'M' + poly(6, 42).replace(/ /g, ' L') + ' Z';
    case 3: return 'M' + poly(7, 43).replace(/ /g, ' L') + ' Z';
    case 4: return 'M' + poly(8, 43, -Math.PI / 2 + Math.PI / 8).replace(/ /g, ' L') + ' Z';
    case 5: return 'M50 6 L80 24 L90 50 L50 94 L10 50 L20 24 Z';
    case 6: return 'M50 4 L94 50 L50 96 L6 50 Z';
    default: return 'M' + poly(8, 46, -Math.PI / 2, 0.72).replace(/ /g, ' L') + ' Z';
  }
}

export function TierEmblem({ pos, size = 48, personal = false }: { pos: number; size?: number; personal?: boolean }) {
  const tierIdx = Math.floor(pos / 3);
  const div = (pos % 3) + 1;
  const tier = TIERS[tierIdx];
  const [light, dark] = TIER_COLORS[tier];
  const id = `g${pos}${personal ? 'p' : ''}`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-label={`${tier} ${'I'.repeat(div)}`} style={{ flexShrink: 0 }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      <path d={shape(tierIdx)} fill={`url(#${id})`} stroke={personal ? TIER_COLORS.Personal[0] : 'rgba(255,255,255,.35)'} strokeWidth={personal ? 4 : 2} strokeDasharray={personal ? '6 4' : undefined} />
      <path d={shape(tierIdx)} fill="none" stroke="rgba(0,0,0,.25)" strokeWidth="1" transform="translate(50 50) scale(.78) translate(-50 -50)" />
      {/* division pips */}
      {Array.from({ length: div }).map((_, i) => {
        const w = 12;
        const gap = 4;
        const total = div * w + (div - 1) * gap;
        const x = 50 - total / 2 + i * (w + gap);
        return <rect key={i} x={x} y={44} width={w} height={12} rx={3} fill="rgba(15,15,20,.78)" />;
      })}
    </svg>
  );
}
