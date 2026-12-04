import { describe, expect, it } from 'vitest';
import type { CssVarsTheme } from '@mui/material/styles';
import { shadows, theme as appTheme } from './theme';

// createTheme with `cssVariables` returns a CSS-vars theme, but its public type is `Theme`.
const theme = appTheme as unknown as CssVarsTheme;

describe('theme', () => {
  it('uses the soft indigo palette in light mode', () => {
    const palette = theme.colorSchemes.light!.palette;
    expect(palette.primary.main).toBe('#5B6BBF');
    expect(palette.primary.light).toBe('#8F9BD6');
    expect(palette.primary.dark).toBe('#3E4A8C');
    expect(palette.secondary.main).toBe('#7FA8A3');
    expect(palette.background.default).toBe('#F6F7FB');
    expect(palette.background.paper).toBe('#FFFFFF');
    expect(palette.text.primary).toBe('#2A2D3E');
    expect(palette.text.secondary).toBe('#6E7287');
  });

  it('defines a dark scheme with soft indigo accents on deep neutral surfaces', () => {
    const palette = theme.colorSchemes.dark!.palette;
    expect(palette.mode).toBe('dark');
    expect(palette.primary.main).toBe('#8F9BD6');
    expect(palette.secondary.main).toBe('#9CC2BD');
    expect(palette.background.default).toBe('#14161F');
    expect(palette.background.paper).toBe('#1C1F2B');
    expect(palette.text.primary).toBe('#E6E8F2');
    expect(palette.text.secondary).toBe('#A3A7BD');
  });

  it('switches schemes with a class on the root element', () => {
    expect(theme.vars).toBeDefined();
    expect(theme.getColorSchemeSelector('dark')).toBe('.dark &');
  });

  it('keeps shadows neutral instead of tinted with the primary color', () => {
    const values = Object.values(shadows).flatMap((scheme) => Object.values(scheme));

    expect(values.length).toBeGreaterThan(0);
    for (const shadow of values) {
      expect(shadow).not.toMatch(/rgba\((30, 77, 224|91, 107, 191|143, 155, 214)/);
    }
  });
});
