import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/render';
import { PasswordField } from './PasswordField';

describe('PasswordField', () => {
  it('hides the password by default', () => {
    renderWithProviders(<PasswordField label="Contraseña" />);

    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: 'Mostrar contraseña' })).toBeInTheDocument();
  });

  it('toggles between showing and hiding the password', async () => {
    const { user } = renderWithProviders(<PasswordField label="Contraseña" />);
    const input = screen.getByLabelText('Contraseña');

    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(input).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect(input).toHaveAttribute('type', 'password');
  });

  it('keeps the typed value when toggling', async () => {
    const { user } = renderWithProviders(<PasswordField label="Contraseña" />);
    const input = screen.getByLabelText('Contraseña');

    await user.type(input, 'secret');
    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));

    expect(input).toHaveValue('secret');
  });
});
