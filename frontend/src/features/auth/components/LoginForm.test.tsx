import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '../../../stores/useAuthStore';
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

  it('stores the session and lands on the projects page after a successful login', async () => {
    vi.mocked(login).mockResolvedValueOnce({
      token: 'jwt',
      user: { id: 1, email: 'ana@example.com', displayName: 'Ana' },
    });
    const { user } = renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginForm />} />
        <Route path="/projects" element={<p>projects page</p>} />
      </Routes>,
      { route: '/login' },
    );

    await user.type(screen.getByLabelText(/email/i), 'ana@example.com');
    await user.type(screen.getByLabelText('Contraseña'), 'secret');
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByText('projects page')).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBe('jwt');
  });

  it('shows an error alert when the API rejects the credentials', async () => {
    vi.mocked(login).mockRejectedValueOnce(new Error('401'));
    const { user } = renderWithProviders(<LoginForm />);

    await user.type(screen.getByLabelText(/email/i), 'ana@example.com');
    await user.type(screen.getByLabelText('Contraseña'), 'secret');
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Credenciales inválidas.');
    expect(login).toHaveBeenCalledWith({ email: 'ana@example.com', password: 'secret' });
  });
});
