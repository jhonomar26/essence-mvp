import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../test/render';
import { AuthLayout } from './AuthLayout';

describe('AuthLayout', () => {
  it('renders the brand panel next to the form', () => {
    renderWithProviders(
      <AuthLayout>
        <form aria-label="login form" />
      </AuthLayout>,
    );

    const brand = screen.getByRole('complementary', { name: 'Essence' });
    expect(brand).toHaveTextContent('Essence');
    expect(brand).toHaveTextContent('Mide la salud de tus proyectos con SEMAT Essence.');
    expect(screen.getByRole('form', { name: 'login form' })).toBeInTheDocument();
  });

  it('offers the color mode toggle before signing in', async () => {
    renderWithProviders(
      <AuthLayout>
        <p>form</p>
      </AuthLayout>,
    );

    expect(await screen.findByRole('button', { name: 'Activar modo oscuro' })).toBeInTheDocument();
  });

  it('keeps the decorative background out of the accessibility tree', () => {
    const { container } = renderWithProviders(
      <AuthLayout>
        <p>form</p>
      </AuthLayout>,
    );

    const decoration = container.querySelector('[data-testid="auth-background"]');
    expect(decoration).not.toBeNull();
    expect(decoration).toHaveAttribute('aria-hidden', 'true');
  });
});
