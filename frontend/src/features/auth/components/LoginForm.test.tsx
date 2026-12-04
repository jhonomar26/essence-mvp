import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/render';
import { login } from '../services/authApi';
import { LoginForm } from './LoginForm';

vi.mock('../services/authApi', () => ({
  login: vi.fn(),
}));

describe('LoginForm', () => {
  it('shows validation errors and does not call the API when fields are empty', async () => {
    const { user } = renderWithProviders(<LoginForm />);

    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByText('Email inválido')).toBeInTheDocument();
    expect(screen.getByText('La contraseña es obligatoria')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('shows an error alert when the API rejects the credentials', async () => {
    vi.mocked(login).mockRejectedValueOnce(new Error('401'));
    const { user } = renderWithProviders(<LoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'ana@example.com');
    await user.type(screen.getByLabelText(/contraseña/i), 'secret');
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Credenciales inválidas.');
    expect(login).toHaveBeenCalledWith({ email: 'ana@example.com', password: 'secret' });
  });
});
