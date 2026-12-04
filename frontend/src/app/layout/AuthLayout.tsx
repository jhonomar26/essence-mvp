import type { ReactNode } from 'react';
import { Box, Paper, Stack, Typography } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { BrandMark } from './BrandMark';

// Slow drift for the background blobs. Only transform is animated (GPU-composited,
// no layout work) and the whole animation is disabled for prefers-reduced-motion.
const drift = keyframes`
  0%   { transform: translate3d(0, 0, 0) scale(1); }
  50%  { transform: translate3d(4%, -6%, 0) scale(1.08); }
  100% { transform: translate3d(0, 0, 0) scale(1); }
`;

const blobs = [
  { color: '#8F9BD6', size: 520, top: '-12%', left: '-10%', duration: 26, delay: 0 },
  { color: '#7FA8A3', size: 420, top: '55%', left: '18%', duration: 32, delay: -8 },
  { color: '#C9CEEC', size: 480, top: '8%', left: '58%', duration: 38, delay: -16 },
];

function AuthBackground() {
  return (
    <Box
      aria-hidden="true"
      data-testid="auth-background"
      sx={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        bgcolor: '#EEF0F9',
        pointerEvents: 'none',
      }}
    >
      {blobs.map((blob) => (
        <Box
          key={blob.color}
          sx={{
            position: 'absolute',
            top: blob.top,
            left: blob.left,
            width: blob.size,
            height: blob.size,
            borderRadius: '50%',
            bgcolor: blob.color,
            opacity: 0.35,
            filter: 'blur(80px)',
            willChange: 'transform',
            animation: `${drift} ${blob.duration}s ease-in-out ${blob.delay}s infinite`,
            '@media (prefers-reduced-motion: reduce)': {
              animation: 'none',
            },
          }}
        />
      ))}
    </Box>
  );
}

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        position: 'relative',
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
      }}
    >
      <AuthBackground />

      <Box
        component="aside"
        aria-label="Essence"
        sx={{
          position: 'relative',
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: 6,
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <BrandMark size={36} />
          <Typography variant="h6" component="span" sx={{ color: 'primary.dark' }}>
            Essence
          </Typography>
        </Stack>

        <Stack spacing={1.5} sx={{ maxWidth: 420 }}>
          <Typography variant="h4" component="p" sx={{ color: 'text.primary' }}>
            Mide la salud de tus proyectos con SEMAT Essence.
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Evalúa el estado de cada alpha y sigue su evolución en un solo lugar.
          </Typography>
        </Stack>

        <Typography variant="caption" color="text.secondary">
          © {new Date().getFullYear()} Essence
        </Typography>
      </Box>

      <Box
        sx={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: { xs: 2, sm: 4 },
        }}
      >
        <Stack spacing={3} sx={{ width: '100%', maxWidth: 420 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', display: { md: 'none' } }}>
            <BrandMark size={32} />
            <Typography variant="h6" component="span" sx={{ color: 'primary.dark' }}>
              Essence
            </Typography>
          </Stack>

          <Paper
            elevation={2}
            sx={{
              p: { xs: 3, sm: 4.5 },
              borderRadius: 3,
              bgcolor: 'rgba(255, 255, 255, 0.88)',
              backdropFilter: 'blur(12px)',
            }}
          >
            {children}
          </Paper>
        </Stack>
      </Box>
    </Box>
  );
}
