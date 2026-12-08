import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/render';
import { createSnapshot, deleteSnapshot, listSnapshots } from '../services/snapshotsApi';
import type { Snapshot } from '../types/snapshot';
import { SnapshotHistory } from './SnapshotHistory';

vi.mock('../services/snapshotsApi', () => ({
  listSnapshots: vi.fn(),
  createSnapshot: vi.fn(),
  deleteSnapshot: vi.fn(),
}));

const snapshot = (id: number, globalStatus: number, healthScore: number, classification: string): Snapshot => ({
  id,
  createdAt: '2026-12-07T15:30:00+00:00',
  globalStatus,
  healthScore,
  classification,
  alphas: [],
});

describe('SnapshotHistory', () => {
  beforeEach(() => vi.resetAllMocks());

  it('lists the saved snapshots with status, score and classification', async () => {
    vi.mocked(listSnapshots).mockResolvedValueOnce([snapshot(2, 0, 81.5, 'SALUDABLE'), snapshot(1, 2, 0, 'CRÍTICO')]);
    renderWithProviders(<SnapshotHistory projectId={5} />);

    const rows = await screen.findAllByRole('listitem');
    expect(listSnapshots).toHaveBeenCalledWith(5);
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText('Saludable')).toBeInTheDocument();
    expect(within(rows[0]).getByText('81.5%')).toBeInTheDocument();
    expect(within(rows[0]).getByText('SALUDABLE')).toBeInTheDocument();
    expect(within(rows[1]).getByText('Crítico')).toBeInTheDocument();
  });

  it('shows the empty state when there are no snapshots', async () => {
    vi.mocked(listSnapshots).mockResolvedValueOnce([]);
    renderWithProviders(<SnapshotHistory projectId={5} />);

    expect(await screen.findByText('Aún no hay snapshots guardados.')).toBeInTheDocument();
  });

  it('saves a snapshot and refreshes the history', async () => {
    const saved = snapshot(1, 1, 45, 'EN RIESGO');
    vi.mocked(listSnapshots).mockResolvedValueOnce([]).mockResolvedValue([saved]);
    vi.mocked(createSnapshot).mockResolvedValueOnce(saved);
    const { user } = renderWithProviders(<SnapshotHistory projectId={5} />);

    await user.click(await screen.findByRole('button', { name: 'Guardar snapshot' }));

    expect(createSnapshot).toHaveBeenCalledWith(5);
    expect(await screen.findByText('EN RIESGO')).toBeInTheDocument();
  });

  it('shows an error when saving fails', async () => {
    vi.mocked(listSnapshots).mockResolvedValue([]);
    vi.mocked(createSnapshot).mockRejectedValueOnce(new Error('500'));
    const { user } = renderWithProviders(<SnapshotHistory projectId={5} />);

    await user.click(await screen.findByRole('button', { name: 'Guardar snapshot' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo guardar el snapshot.');
  });

  it('deletes a snapshot after confirming and refreshes the history', async () => {
    vi.mocked(listSnapshots).mockResolvedValueOnce([snapshot(1, 2, 0, 'CRÍTICO')]).mockResolvedValue([]);
    vi.mocked(deleteSnapshot).mockResolvedValueOnce(undefined);
    const { user } = renderWithProviders(<SnapshotHistory projectId={5} />);

    await user.click(await screen.findByRole('button', { name: /^Eliminar snapshot/ }));
    expect(deleteSnapshot).not.toHaveBeenCalled();
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));

    expect(deleteSnapshot).toHaveBeenCalledWith(5, 1);
    expect(await screen.findByText('Aún no hay snapshots guardados.')).toBeInTheDocument();
  });

  it('keeps the snapshot when the user cancels the deletion', async () => {
    vi.mocked(listSnapshots).mockResolvedValue([snapshot(1, 2, 0, 'CRÍTICO')]);
    const { user } = renderWithProviders(<SnapshotHistory projectId={5} />);

    await user.click(await screen.findByRole('button', { name: /^Eliminar snapshot/ }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(deleteSnapshot).not.toHaveBeenCalled();
    expect(screen.getByText('CRÍTICO')).toBeInTheDocument();
  });

  it('shows an error inside the dialog when deleting fails', async () => {
    vi.mocked(listSnapshots).mockResolvedValue([snapshot(1, 2, 0, 'CRÍTICO')]);
    vi.mocked(deleteSnapshot).mockRejectedValueOnce(new Error('404'));
    const { user } = renderWithProviders(<SnapshotHistory projectId={5} />);

    await user.click(await screen.findByRole('button', { name: /^Eliminar snapshot/ }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));

    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent(
      'No se pudo eliminar el snapshot.',
    );
  });
});
