import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/render';
import { ColorModeToggle } from './ColorModeToggle';

describe('ColorModeToggle', () => {
  it('follows the system preference by default (light in tests)', async () => {
    renderWithProviders(<ColorModeToggle />);

    expect(await screen.findByRole('button', { name: 'Activar modo oscuro' })).toBeInTheDocument();
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('switches to dark mode and remembers the choice', async () => {
    const { user } = renderWithProviders(<ColorModeToggle />);

    await user.click(await screen.findByRole('button', { name: 'Activar modo oscuro' }));

    expect(await screen.findByRole('button', { name: 'Activar modo claro' })).toBeInTheDocument();
    expect(document.documentElement).toHaveClass('dark');
    expect(window.localStorage.getItem('mui-mode')).toBe('dark');
  });

  it('switches back to light mode', async () => {
    window.localStorage.setItem('mui-mode', 'dark');
    const { user } = renderWithProviders(<ColorModeToggle />);

    await user.click(await screen.findByRole('button', { name: 'Activar modo claro' }));

    expect(await screen.findByRole('button', { name: 'Activar modo oscuro' })).toBeInTheDocument();
    expect(document.documentElement).not.toHaveClass('dark');
    expect(window.localStorage.getItem('mui-mode')).toBe('light');
  });
});
