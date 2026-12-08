import { screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/render';
import { getProjectDetail } from '../services/projectsApi';
import type { ProjectDetail } from '../types/projectDetail';
import { ProjectDetailPage } from './ProjectDetailPage';

vi.mock('../services/projectsApi', () => ({
  getProjectDetail: vi.fn(),
}));

const alpha = (alphaId: number, alphaName: string, current = 0, currentStateName = '') => ({
  alphaId,
  alphaName,
  areaOfConcern: 'Customer',
  currentStateNumber: current,
  maxStateNumber: 6,
  currentStateName,
  progress: (current / 6) * 100,
  states: [],
});

const detail: ProjectDetail = {
  id: 5,
  name: 'Billing',
  description: 'Invoices',
  phase: 'Discovery',
  overallHealth: 'yellow',
  healthScore: 42.5,
  healthClassification: 'EN RIESGO',
  averageProgress: 30,
  progressDispersion: 12,
  alphas: [
    alpha(1, 'Stakeholders', 2, 'Involved'),
    alpha(2, 'Opportunity'),
    alpha(3, 'Requirements'),
    alpha(4, 'Software System'),
    alpha(5, 'Team'),
    alpha(6, 'Work'),
    alpha(7, 'Way-of-Working'),
  ],
};

function renderAt(route: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
    </Routes>,
    { route },
  );
}

describe('ProjectDetailPage', () => {
  beforeEach(() => vi.resetAllMocks());

  it('loads the project from the URL id and shows its header and health', async () => {
    vi.mocked(getProjectDetail).mockResolvedValueOnce(detail);
    renderAt('/projects/5');

    expect(await screen.findByRole('heading', { name: 'Billing' })).toBeInTheDocument();
    expect(getProjectDetail).toHaveBeenCalledWith(5);
    expect(screen.getByText('Invoices')).toBeInTheDocument();
    expect(screen.getByText('Discovery')).toBeInTheDocument();
    expect(screen.getByText('En alerta')).toBeInTheDocument();
    expect(screen.getByText('42.5%')).toBeInTheDocument();
    expect(screen.getByText('EN RIESGO')).toBeInTheDocument();
  });

  it('shows one card per alpha with its state and progress', async () => {
    vi.mocked(getProjectDetail).mockResolvedValueOnce(detail);
    renderAt('/projects/5');

    const cards = await screen.findAllByRole('article');
    expect(cards).toHaveLength(7);

    const stakeholders = within(cards[0]);
    expect(stakeholders.getByText('Stakeholders')).toBeInTheDocument();
    expect(stakeholders.getByText('2/6')).toBeInTheDocument();
    expect(stakeholders.getByText('Involved')).toBeInTheDocument();
    const progress = Number(stakeholders.getByRole('progressbar').getAttribute('aria-valuenow'));
    expect(progress).toBeCloseTo(33.33, 1);

    const opportunity = within(cards[1]);
    expect(opportunity.getByText('0/6')).toBeInTheDocument();
    expect(opportunity.getByText('No iniciado')).toBeInTheDocument();
  });

  it('shows an error alert when the project cannot be loaded', async () => {
    vi.mocked(getProjectDetail).mockRejectedValueOnce(new Error('404'));
    renderAt('/projects/99');

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo cargar el proyecto.');
  });
});
