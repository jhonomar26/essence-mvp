import { Box } from '@mui/material';

type BrandMarkProps = {
  size?: number;
  variant?: 'solid' | 'onPrimary';
};

/** Square "E" mark used in the sidebar and the auth panel. */
export function BrandMark({ size = 40, variant = 'solid' }: BrandMarkProps) {
  const onPrimary = variant === 'onPrimary';

  return (
    <Box
      aria-hidden
      sx={{
        width: size,
        height: size,
        borderRadius: `${Math.round(size * 0.28)}px`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 700,
        fontSize: size * 0.45,
        color: onPrimary ? 'primary.dark' : 'primary.contrastText',
        bgcolor: onPrimary ? 'rgba(255, 255, 255, 0.85)' : 'primary.main',
        flexShrink: 0,
      }}
    >
      E
    </Box>
  );
}
