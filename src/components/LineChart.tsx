import { useMemo, useState } from 'react';
import { fmtShortDate } from '../lib/units';

/** Single-series line chart with tap/hover tooltip. Values are already in display units. */
export function LineChart({ points, unitLabel }: { points: { x: number; y: number }[]; unitLabel: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 340;
  const H = 180;
  const pad = { l: 40, r: 12, t: 14, b: 26 };

  const geo = useMemo(() => {
    if (!points.length) return null;
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    let y0 = Math.min(...ys);
    let y1 = Math.max(...ys);
    if (y1 - y0 < 1) {
      y0 -= 5;
      y1 += 5;
    }
    const span = y1 - y0;
    y0 = Math.max(0, y0 - span * 0.1);
    y1 = y1 + span * 0.1;
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const sx = (x: number) => (x1 === x0 ? (pad.l + W - pad.r) / 2 : pad.l + ((x - x0) / (x1 - x0)) * (W - pad.l - pad.r));
    const sy = (y: number) => pad.t + (1 - (y - y0) / (y1 - y0)) * (H - pad.t - pad.b);
    const ticks = [0, 0.5, 1].map((t) => y0 + (y1 - y0) * t);
    return { sx, sy, ticks, x0, x1 };
  }, [points]);

  if (!geo || points.length === 0) return <div className="muted small center" style={{ padding: 30 }}>No data yet</div>;
  const { sx, sy, ticks } = geo;
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
  const hp = hover != null ? points[hover] : null;

  const pick = (clientX: number, rect: DOMRect) => {
    const x = ((clientX - rect.left) / rect.width) * W;
    let best = 0;
    let bd = Infinity;
    points.forEach((p, i) => {
      const dd = Math.abs(sx(p.x) - x);
      if (dd < bd) {
        bd = dd;
        best = i;
      }
    });
    setHover(best);
  };

  return (
    <div className="popover">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        style={{ display: 'block', touchAction: 'pan-y' }}
        onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
        onPointerDown={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label={`Estimated 1RM over time, ${points.length} sessions`}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={sy(t)} y2={sy(t)} stroke="#2a3040" strokeWidth="1" />
            <text x={pad.l - 6} y={sy(t) + 4} fill="#6c7486" fontSize="10" textAnchor="end">
              {Math.round(t)}
            </text>
          </g>
        ))}
        <text x={pad.l} y={H - 6} fill="#6c7486" fontSize="10">{fmtShortDate(points[0].x)}</text>
        {points.length > 1 && (
          <text x={W - pad.r} y={H - 6} fill="#6c7486" fontSize="10" textAnchor="end">{fmtShortDate(points[points.length - 1].x)}</text>
        )}
        {hp && <line x1={sx(hp.x)} x2={sx(hp.x)} y1={pad.t} y2={H - pad.b} stroke="#6c7486" strokeDasharray="3 3" />}
        <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={hover === i ? 5 : 4} fill="var(--accent)" stroke="var(--card)" strokeWidth="2" />
        ))}
      </svg>
      {hp && (
        <div className="chart-tip" style={{ left: `${(sx(hp.x) / W) * 100}%`, top: `${(sy(hp.y) / H) * 100}%` }}>
          <b>{Math.round(hp.y * 10) / 10} {unitLabel}</b> · {fmtShortDate(hp.x)}
        </div>
      )}
    </div>
  );
}
