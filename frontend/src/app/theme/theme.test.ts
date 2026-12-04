import { describe, expect, it } from 'vitest';
import { theme } from './theme';

describe('theme', () => {
  it('uses the soft indigo palette', () => {
    expect(theme.palette.primary.main).toBe('#5B6BBF');
    expect(theme.palette.primary.light).toBe('#8F9BD6');
    expect(theme.palette.primary.dark).toBe('#3E4A8C');
    expect(theme.palette.secondary.main).toBe('#7FA8A3');
    expect(theme.palette.background.default).toBe('#F6F7FB');
    expect(theme.palette.background.paper).toBe('#FFFFFF');
    expect(theme.palette.text.primary).toBe('#2A2D3E');
    expect(theme.palette.text.secondary).toBe('#6E7287');
  });

  it('keeps shadows neutral instead of tinted with the primary color', () => {
    const shadows: string[] = [];
    JSON.stringify(theme.components, (key, value) => {
      if (key === 'boxShadow' && typeof value === 'string') shadows.push(value);
      return value;
    });

    expect(shadows.length).toBeGreaterThan(0);
    for (const shadow of shadows) {
      expect(shadow).not.toMatch(/rgba\((30, 77, 224|91, 107, 191)/);
    }
  });
});
