import { Box, Tooltip, useTheme } from '@mui/material';

type RadarAlpha = { alphaName: string; progress: number };

// SVG geometry, in viewBox units. Shared with the 3D view so every layer lines up.
export const RADAR_WIDTH = 440;
export const RADAR_HEIGHT = 340;
const CX = 220;
const CY = 170;
const RADIUS = 120;
const RINGS = [25, 50, 75, 100];

// Point at `percent` of the radius along axis `index`; axis 0 points straight up, then clockwise.
function polar(index: number, count: number, percent: number) {
  const angle = -Math.PI / 2 + (2 * Math.PI * index) / count;
  const r = (RADIUS * percent) / 100;
  return { x: CX + r * Math.cos(angle), y: CY + r * Math.sin(angle) };
}

const toPoints = (points: { x: number; y: number }[]) => points.map((p) => `${p.x},${p.y}`).join(' ');

/** Rings, axes and alpha names. `compact` keeps only the outer ring (for the back layers of the 3D stack). */
export function RadarGrid({ names, compact = false }: { names: string[]; compact?: boolean }) {
  const theme = useTheme();
  const grid = theme.palette.divider;
  const count = names.length;

  if (compact) {
    return (
      <polygon
        points={toPoints(names.map((_, i) => polar(i, count, 100)))}
        fill="none"
        stroke={grid}
        strokeWidth={1}
      />
    );
  }

  return (
    <g>
      {RINGS.map((ring) => (
        <polygon
          key={ring}
          points={toPoints(names.map((_, i) => polar(i, count, ring)))}
          fill="none"
          stroke={grid}
          strokeWidth={1}
        />
      ))}
      {RINGS.map((ring) => (
        <text key={ring} x={CX + 4} y={CY - (RADIUS * ring) / 100 - 3} fontSize={10} fill={theme.palette.text.secondary}>
          {ring}%
        </text>
      ))}
      {names.map((name, i) => {
        const end = polar(i, count, 100);
        const label = polar(i, count, 113);
        const anchor = Math.abs(label.x - CX) < 1 ? 'middle' : label.x > CX ? 'start' : 'end';
        return (
          <g key={name}>
            <line x1={CX} y1={CY} x2={end.x} y2={end.y} stroke={grid} strokeWidth={1} />
            <text
              x={label.x}
              y={label.y}
              textAnchor={anchor}
              dominantBaseline="middle"
              fontSize={12}
              fill={theme.palette.text.primary}
            >
              {name}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** The progress polygon. `progress` holds one 0-100 value per axis, in axis order. */
export function RadarShape({ progress, opacity = 1 }: { progress: number[]; opacity?: number }) {
  const series = useTheme().palette.primary.main;
  return (
    <polygon
      data-testid="progress-shape"
      points={toPoints(progress.map((value, i) => polar(i, progress.length, value)))}
      fill={series}
      fillOpacity={0.18 * opacity}
      stroke={series}
      strokeOpacity={opacity}
      strokeWidth={2}
      strokeLinejoin="round"
    />
  );
}

/** One-series radar: one axis per alpha, 0-100% progress. Exact values live in the alpha cards. */
export function ProgressRadar({ alphas }: { alphas: RadarAlpha[] }) {
  const theme = useTheme();
  const series = theme.palette.primary.main;
  const count = alphas.length;

  return (
    <Box
      component="svg"
      viewBox={`0 0 ${RADAR_WIDTH} ${RADAR_HEIGHT}`}
      role="img"
      aria-label="Avance por Alpha"
      sx={{ width: '100%', maxWidth: 520, display: 'block', mx: 'auto', overflow: 'visible' }}
    >
      <RadarGrid names={alphas.map((a) => a.alphaName)} />
      <RadarShape progress={alphas.map((a) => a.progress)} />

      {alphas.map((alpha, i) => {
        const p = polar(i, count, alpha.progress);
        return (
          <Tooltip key={alpha.alphaName} title={`${alpha.alphaName}: ${alpha.progress.toFixed(1)}%`} arrow>
            <g tabIndex={0} style={{ cursor: 'pointer' }}>
              {/* Hit area larger than the 8px marker so it is easy to hover. */}
              <circle cx={p.x} cy={p.y} r={12} fill="transparent" />
              <circle cx={p.x} cy={p.y} r={4} fill={series} stroke={theme.palette.background.paper} strokeWidth={2} />
            </g>
          </Tooltip>
        );
      })}
    </Box>
  );
}
