import { screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../shared/api/client';
import { renderWithProviders } from '../../test/render';
import { useAuthStore } from '../../stores/useAuthStore';
import { MainLayout } from './MainLayout';

function renderLayout(route = '/projects') {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<p>login page</p>} />
      <Route path="*" element={<MainLayout><p>page content</p></MainLayout>} />
    </Routes>,
    { route },
  );
}

describe('MainLayout', () => {
  beforeEach(() => {
    useAuthStore.getState().setSession('token', { id: 1, email: 'ana@example.com', displayName: 'Ana' });
  });

  it('renders the page content with the sidebar navigation', () => {
    renderLayout();

    expect(screen.getByText('page content')).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Navegación principal' });
    const projectsLink = within(nav).getByRole('link', { name: 'Proyectos' });
    expect(projectsLink).toHaveAttribute('href', '/projects');
    expect(projectsLink).toHaveClass('Mui-selected');
  });

  it('offers the color mode toggle in the header', async () => {
    renderLayout();

    expect(await screen.findByRole('button', { name: 'Activar modo oscuro' })).toBeInTheDocument();
  });

  it('shows the display name of the signed-in user', () => {
    renderLayout();

    expect(screen.getByText('Ana')).toBeInTheDocument();
  });

  it('falls back to the email when the user has no display name', () => {
    useAuthStore.getState().setSession('token', { id: 1, email: 'ana@example.com', displayName: null });
    renderLayout();

    expect(screen.getByText('ana@example.com')).toBeInTheDocument();
  });

  it('clears the session and goes to login on logout', async () => {
    const { user } = renderLayout();

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(await screen.findByText('login page')).toBeInTheDocument();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().token).toBeNull();
  });

  it('revokes the session on the server and clears it locally even if the request fails', async () => {
    const post = vi.spyOn(apiClient, 'post').mockRejectedValue(new Error('network down'));
    const { user } = renderLayout();

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(post).toHaveBeenCalledWith('/auth/logout');
    expect(await screen.findByText('login page')).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
    post.mockRestore();
  });
});
