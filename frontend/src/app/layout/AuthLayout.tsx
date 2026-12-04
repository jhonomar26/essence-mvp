import type { ReactNode } from 'react';
import { Box, Paper, Stack, Typography } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { ColorModeToggle } from '../../shared/components/ui/ColorModeToggle';
import { BrandMark } from './BrandMark';

// Slow drift for the background blobs. Only transform is animated (GPU-composited,
// no layout work) and the whole animation is disabled for prefers-reduced-motion.
const drift = keyframes`
  0%   { transform: translate3d(0, 0, 0) scale(1); }
  50%  { transform: translate3d(4%, -6%, 0) scale(1.08); }
  100% { transform: translate3d(0, 0, 0) scale(1); }
`;

// Light/dark tones per blob; dark ones are deeper so the glow stays subtle on dark surfaces.
const blobs = [
  { light: '#8F9BD6', dark: '#3E4A8C', size: 520, top: '-12%', left: '-10%', duration: 26, delay: 0 },
  { light: '#7FA8A3', dark: '#3F6460', size: 420, top: '55%', left: '18%', duration: 32, delay: -8 },
  { light: '#C9CEEC', dark: '#2E3566', size: 480, top: '8%', left: '58%', duration: 38, delay: -16 },
];

function AuthBackground() {
  return (
    <Box
      aria-hidden="true"
      data-testid="auth-background"
      sx={(theme) => ({
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        bgcolor: '#EEF0F9',
        pointerEvents: 'none',
        ...theme.applyStyles('dark', { bgcolor: '#10121A' }),
      })}
    >
      {blobs.map((blob) => (
        <Box
          key={blob.light}
          sx={(theme) => ({
            position: 'absolute',
            top: blob.top,
            left: blob.left,
            width: blob.size,
            height: blob.size,
            borderRadius: '50%',
            bgcolor: blob.light,
            opacity: 0.35,
            ...theme.applyStyles('dark', { bgcolor: blob.dark, opacity: 0.45 }),
            filter: 'blur(80px)',
            willChange: 'transform',
            animation: `${drift} ${blob.duration}s ease-in-out ${blob.delay}s infinite`,
            '@media (prefers-reduced-motion: reduce)': {
              animation: 'none',
            },
          })}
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

      <Box sx={{ position: 'absolute', top: 16, right: 16, zIndex: 1 }}>
        <ColorModeToggle />
      </Box>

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
          <Typography variant="h6" component="span" sx={{ color: 'text.primary' }}>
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
            <Typography variant="h6" component="span" sx={{ color: 'text.primary' }}>
              Essence
            </Typography>
          </Stack>

          <Paper
            elevation={2}
            sx={(theme) => ({
              p: { xs: 3, sm: 4.5 },
              borderRadius: 3,
              bgcolor: 'rgba(255, 255, 255, 0.88)',
              backdropFilter: 'blur(12px)',
              ...theme.applyStyles('dark', { bgcolor: 'rgba(28, 31, 43, 0.85)' }),
            })}
          >
            {children}
          </Paper>
        </Stack>
      </Box>
    </Box>
  );
}
