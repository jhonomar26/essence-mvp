import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/render';
import { createProject, deleteProject, listProjects } from '../services/projectsApi';
import { ProjectsPage } from './ProjectsPage';

vi.mock('../services/projectsApi', () => ({
  listProjects: vi.fn(),
  createProject: vi.fn(),
  deleteProject: vi.fn(),
}));

describe('ProjectsPage', () => {
  beforeEach(() => vi.resetAllMocks());

  it('lists the projects returned by the API with name, description and phase', async () => {
    vi.mocked(listProjects).mockResolvedValueOnce([
      { id: 2, name: 'Alpha', description: 'First project', phase: 'Discovery', createdAt: '2026-12-02T10:00:00Z' },
      { id: 1, name: 'Beta', description: null, phase: null, createdAt: '2026-12-01T10:00:00Z' },
    ]);
    renderWithProviders(<ProjectsPage />);

    expect(await screen.findByText('Alpha')).toBeInTheDocument();
    expect(screen.getByText('First project')).toBeInTheDocument();
    expect(screen.getByText('Discovery')).toBeInTheDocument();
    expect(screen.getByText('Beta')).toBeInTheDocument();
  });

  it('links each project name to its detail page', async () => {
    vi.mocked(listProjects).mockResolvedValueOnce([
      { id: 2, name: 'Alpha', description: null, phase: null, createdAt: '2026-12-02T10:00:00Z' },
    ]);
    renderWithProviders(<ProjectsPage />);

    expect(await screen.findByRole('link', { name: 'Alpha' })).toHaveAttribute('href', '/projects/2');
  });

  it('shows the empty state when the user has no projects', async () => {
    vi.mocked(listProjects).mockResolvedValueOnce([]);
    renderWithProviders(<ProjectsPage />);

    expect(await screen.findByText('Tus proyectos aparecerán aquí')).toBeInTheDocument();
  });

  it('shows an error alert when loading fails', async () => {
    vi.mocked(listProjects).mockRejectedValueOnce(new Error('500'));
    renderWithProviders(<ProjectsPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudieron cargar los proyectos.');
  });

  describe('create', () => {
    it('validates the name and does not call the API when it is empty', async () => {
      vi.mocked(listProjects).mockResolvedValue([]);
      const { user } = renderWithProviders(<ProjectsPage />);

      await user.click(await screen.findByRole('button', { name: 'Nuevo proyecto' }));
      await user.click(screen.getByRole('button', { name: 'Crear' }));

      expect(await screen.findByText('El nombre es obligatorio')).toBeInTheDocument();
      expect(createProject).not.toHaveBeenCalled();
    });

    it('rejects a name over 200 characters and a phase over 100', async () => {
      vi.mocked(listProjects).mockResolvedValue([]);
      const { user } = renderWithProviders(<ProjectsPage />);

      await user.click(await screen.findByRole('button', { name: 'Nuevo proyecto' }));
      await user.click(screen.getByLabelText('Nombre'));
      await user.paste('a'.repeat(201));
      await user.click(screen.getByLabelText('Fase (opcional)'));
      await user.paste('b'.repeat(101));
      await user.click(screen.getByRole('button', { name: 'Crear' }));

      expect(await screen.findByText('Máximo 200 caracteres')).toBeInTheDocument();
      expect(screen.getByText('Máximo 100 caracteres')).toBeInTheDocument();
      expect(createProject).not.toHaveBeenCalled();
    });

    it('creates the project, closes the dialog and shows the new project', async () => {
      const created = { id: 3, name: 'Gamma', description: 'Desc', phase: 'Plan', createdAt: '2026-12-03T10:00:00Z' };
      vi.mocked(listProjects).mockResolvedValueOnce([]).mockResolvedValue([created]);
      vi.mocked(createProject).mockResolvedValueOnce(created);
      const { user } = renderWithProviders(<ProjectsPage />);

      await user.click(await screen.findByRole('button', { name: 'Nuevo proyecto' }));
      await user.type(screen.getByLabelText('Nombre'), 'Gamma');
      await user.type(screen.getByLabelText('Descripción (opcional)'), 'Desc');
      await user.type(screen.getByLabelText('Fase (opcional)'), 'Plan');
      await user.click(screen.getByRole('button', { name: 'Crear' }));

      expect(await screen.findByText('Gamma')).toBeInTheDocument();
      expect(createProject).toHaveBeenCalledWith({ name: 'Gamma', description: 'Desc', phase: 'Plan' });
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('shows an error alert when the API rejects the creation', async () => {
      vi.mocked(listProjects).mockResolvedValue([]);
      vi.mocked(createProject).mockRejectedValueOnce(new Error('400'));
      const { user } = renderWithProviders(<ProjectsPage />);

      await user.click(await screen.findByRole('button', { name: 'Nuevo proyecto' }));
      await user.type(screen.getByLabelText('Nombre'), 'Gamma');
      await user.click(screen.getByRole('button', { name: 'Crear' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo crear el proyecto.');
    });
  });

  describe('delete', () => {
    const alpha = { id: 2, name: 'Alpha', description: null, phase: null, createdAt: '2026-12-02T10:00:00Z' };

    it('asks for confirmation, deletes the project and refreshes the list', async () => {
      vi.mocked(listProjects).mockResolvedValueOnce([alpha]).mockResolvedValue([]);
      vi.mocked(deleteProject).mockResolvedValueOnce(undefined);
      const { user } = renderWithProviders(<ProjectsPage />);

      await user.click(await screen.findByRole('button', { name: 'Eliminar Alpha' }));
      expect(deleteProject).not.toHaveBeenCalled();
      await user.click(screen.getByRole('button', { name: 'Eliminar' }));

      expect(await screen.findByText('Tus proyectos aparecerán aquí')).toBeInTheDocument();
      expect(deleteProject).toHaveBeenCalledWith(2);
    });

    it('keeps the project when the user cancels', async () => {
      vi.mocked(listProjects).mockResolvedValue([alpha]);
      const { user } = renderWithProviders(<ProjectsPage />);

      await user.click(await screen.findByRole('button', { name: 'Eliminar Alpha' }));
      await user.click(screen.getByRole('button', { name: 'Cancelar' }));

      expect(deleteProject).not.toHaveBeenCalled();
      expect(screen.getByText('Alpha')).toBeInTheDocument();
    });

    it('shows an error alert when the API rejects the deletion', async () => {
      vi.mocked(listProjects).mockResolvedValue([alpha]);
      vi.mocked(deleteProject).mockRejectedValueOnce(new Error('404'));
      const { user } = renderWithProviders(<ProjectsPage />);

      await user.click(await screen.findByRole('button', { name: 'Eliminar Alpha' }));
      await user.click(screen.getByRole('button', { name: 'Eliminar' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo eliminar el proyecto.');
    });
  });
});
