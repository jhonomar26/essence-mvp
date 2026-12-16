import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Box, Typography, useTheme } from '@mui/material';
import type { Snapshot } from '../../snapshots';
import { RADAR_HEIGHT, RADAR_WIDTH, RadarGrid, RadarShape } from './ProgressRadar';

type RadarAlpha = { alphaId: number; alphaName: string; progress: number };

const LAYER_GAP = 70; // px between snapshot layers along the depth axis
const KEY_STEP = 10; // degrees per arrow key press
const START = { x: -18, y: -35 };

const clamp = (value: number) => Math.max(-80, Math.min(80, value));
const formatDate = (iso: string) => new Date(iso).toLocaleDateString('es', { dateStyle: 'medium' });

/**
 * Snapshot history as a stack of radar layers drawn with CSS 3D transforms:
 * oldest snapshot at the back, current state in front. Drag or use the arrow keys to rotate.
 */
export function ProgressRadar3D({ alphas, snapshots }: { alphas: RadarAlpha[]; snapshots: Snapshot[] }) {
  const theme = useTheme();
  const [rotation, setRotation] = useState(START);
  const drag = useRef<{ x: number; y: number } | null>(null);

  // API sends newest first; the stack reads back (oldest) to front (current).
  const history = [...snapshots].reverse().map((snapshot) => ({
    id: String(snapshot.id),
    label: formatDate(snapshot.createdAt),
    title: `${formatDate(snapshot.createdAt)} · puntaje ${snapshot.healthScore.toFixed(1)}%`,
    progress: alphas.map((a) => snapshot.alphas.find((s) => s.alphaId === a.alphaId)?.progress ?? 0),
  }));
  const layers = [
    ...history,
    { id: 'current', label: 'Actual', title: 'Estado actual', progress: alphas.map((a) => a.progress) },
  ];
  const last = layers.length - 1;

  const onKeyDown = (event: KeyboardEvent) => {
    const delta = { ArrowLeft: [0, -KEY_STEP], ArrowRight: [0, KEY_STEP], ArrowUp: [KEY_STEP, 0], ArrowDown: [-KEY_STEP, 0] }[
      event.key
    ];
    if (!delta) return;
    event.preventDefault();
    setRotation((r) => ({ x: clamp(r.x + delta[0]), y: r.y + delta[1] }));
  };

  const onPointerDown = (event: PointerEvent) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY };
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!drag.current) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    drag.current = { x: event.clientX, y: event.clientY };
    setRotation((r) => ({ x: clamp(r.x - dy * 0.4), y: r.y + dx * 0.4 }));
  };

  return (
    <Box>
      <Box
        role="img"
        tabIndex={0}
        aria-label={`Evolución del avance en 3D: ${history.length} snapshots y el estado actual. Arrastra o usa las flechas para girar.`}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        sx={{ perspective: '1200px', py: 4, cursor: 'grab', touchAction: 'none', userSelect: 'none', '&:active': { cursor: 'grabbing' } }}
      >
        <Box
          data-testid="radar-scene"
          style={{ transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)` }}
          sx={{
            position: 'relative',
            width: '100%',
            maxWidth: 440,
            mx: 'auto',
            aspectRatio: `${RADAR_WIDTH} / ${RADAR_HEIGHT}`,
            transformStyle: 'preserve-3d',
          }}
        >
          {layers.map((layer, i) => (
            <Box
              key={layer.id}
              data-testid="radar-layer"
              data-snapshot-id={layer.id}
              sx={{ position: 'absolute', inset: 0, transform: `translateZ(${(i - last / 2) * LAYER_GAP}px)` }}
            >
              <svg viewBox={`0 0 ${RADAR_WIDTH} ${RADAR_HEIGHT}`} width="100%" height="100%" overflow="visible">
                <title>{layer.title}</title>
                <RadarGrid names={alphas.map((a) => a.alphaName)} compact={i !== last} />
                {/* One hue; older layers fade so the newest reads first. */}
                <RadarShape progress={layer.progress} opacity={last === 0 ? 1 : 0.3 + (0.7 * i) / last} />
                {(i === 0 || i === last) && (
                  <text
                    x={RADAR_WIDTH - 8}
                    y={16}
                    textAnchor="end"
                    fontSize={12}
                    fontWeight={i === last ? 600 : 400}
                    fill={i === last ? theme.palette.text.primary : theme.palette.text.secondary}
                  >
                    {layer.label}
                  </text>
                )}
              </svg>
            </Box>
          ))}
        </Box>
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center' }}>
        {history.length === 0
          ? 'Guarda snapshots para ver la evolución en el tiempo.'
          : 'Atrás, los snapshots más antiguos; adelante, el estado actual. Arrastra o usa las flechas para girar.'}
      </Typography>
    </Box>
  );
}
