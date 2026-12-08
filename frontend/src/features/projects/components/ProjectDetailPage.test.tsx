import { screen, waitFor, within } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/render';
import { evaluateAlpha } from '../../evaluation/services/evaluationApi';
import { listSnapshots } from '../../snapshots/services/snapshotsApi';
import { getProjectDetail } from '../services/projectsApi';
import type { ProjectDetail } from '../types/projectDetail';
import { ProjectDetailPage } from './ProjectDetailPage';

vi.mock('../services/projectsApi', () => ({
  getProjectDetail: vi.fn(),
}));

vi.mock('../../snapshots/services/snapshotsApi', () => ({
  listSnapshots: vi.fn(),
}));

vi.mock('../../evaluation/services/evaluationApi', () => ({
  evaluateAlpha: vi.fn(),
}));

const alpha = (alphaId: number, alphaName: string, current = 0, currentStateName = '', states: ProjectDetail['alphas'][number]['states'] = []) => ({
  alphaId,
  alphaName,
  areaOfConcern: 'Customer',
  currentStateNumber: current,
  maxStateNumber: 6,
  currentStateName,
  progress: (current / 6) * 100,
  states,
});

const stakeholderStates = [
  {
    stateNumber: 1,
    stateName: 'Recognized',
    criteria: [
      { id: 11, criterionText: 'Stakeholder groups identified', isAchieved: true },
      { id: 12, criterionText: 'Key stakeholders represented', isAchieved: false },
    ],
  },
  {
    stateNumber: 2,
    stateName: 'Represented',
    criteria: [{ id: 21, criterionText: 'Representatives authorized', isAchieved: false }],
  },
];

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
    alpha(1, 'Stakeholders', 2, 'Involved', stakeholderStates),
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
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(listSnapshots).mockResolvedValue([]);
  });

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

  it('shows the health metrics: average, dispersion and penalty', async () => {
    vi.mocked(getProjectDetail).mockResolvedValueOnce(detail);
    renderAt('/projects/5');

    const metrics = within(await screen.findByRole('region', { name: 'Métricas de salud' }));
    expect(metrics.getByText('Promedio').nextSibling).toHaveTextContent('30.0%');
    expect(metrics.getByText('Dispersión').nextSibling).toHaveTextContent('12.0%');
    expect(metrics.getByText('Penalización').nextSibling).toHaveTextContent('2.4%');
  });

  it('switches the progress radar between 2D and 3D', async () => {
    vi.mocked(getProjectDetail).mockResolvedValueOnce(detail);
    const { user } = renderAt('/projects/5');

    expect(await screen.findByRole('img', { name: 'Avance por Alpha' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '3D' }));

    expect(await screen.findByRole('img', { name: /Evolución del avance en 3D/ })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Avance por Alpha' })).not.toBeInTheDocument();
  });

  it('shows one card per alpha with its state and progress', async () => {
    vi.mocked(getProjectDetail).mockResolvedValueOnce(detail);
    renderAt('/projects/5');

    expect(await screen.findByRole('img', { name: 'Avance por Alpha' })).toBeInTheDocument();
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

  describe('evaluate alpha', () => {
    it('opens the checklist grouped by state with the saved answers checked', async () => {
      vi.mocked(getProjectDetail).mockResolvedValue(detail);
      const { user } = renderAt('/projects/5');

      await user.click(await screen.findByRole('button', { name: 'Evaluar Stakeholders' }));

      const dialog = screen.getByRole('dialog');
      expect(within(dialog).getByText('Evaluar: Stakeholders')).toBeInTheDocument();
      expect(within(dialog).getByText('Estado 1: Recognized')).toBeInTheDocument();
      expect(within(dialog).getByText('Estado 2: Represented')).toBeInTheDocument();
      expect(within(dialog).getByRole('checkbox', { name: 'Stakeholder groups identified' })).toBeChecked();
      expect(within(dialog).getByRole('checkbox', { name: 'Key stakeholders represented' })).not.toBeChecked();
    });

    it('saves every criterion of the alpha, closes and reloads the project', async () => {
      const evaluated = { ...detail, alphas: [alpha(1, 'Stakeholders', 1, 'Recognized', stakeholderStates), ...detail.alphas.slice(1)] };
      vi.mocked(getProjectDetail).mockResolvedValueOnce(detail).mockResolvedValue(evaluated);
      vi.mocked(evaluateAlpha).mockResolvedValueOnce({ currentStateNumber: 1, currentStateName: 'Recognized', maxStateNumber: 6 });
      const { user } = renderAt('/projects/5');

      await user.click(await screen.findByRole('button', { name: 'Evaluar Stakeholders' }));
      await user.click(screen.getByRole('checkbox', { name: 'Key stakeholders represented' }));
      await user.click(screen.getByRole('button', { name: 'Guardar evaluación' }));

      expect(evaluateAlpha).toHaveBeenCalledWith({
        projectId: 5,
        alphaId: 1,
        answers: [
          { stateChecklistId: 11, isAchieved: true },
          { stateChecklistId: 12, isAchieved: true },
          { stateChecklistId: 21, isAchieved: false },
        ],
      });
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(await screen.findByText('1/6')).toBeInTheDocument();
    });

    it('keeps the dialog open with an error when saving fails', async () => {
      vi.mocked(getProjectDetail).mockResolvedValue(detail);
      vi.mocked(evaluateAlpha).mockRejectedValueOnce(new Error('400'));
      const { user } = renderAt('/projects/5');

      await user.click(await screen.findByRole('button', { name: 'Evaluar Stakeholders' }));
      await user.click(screen.getByRole('button', { name: 'Guardar evaluación' }));

      expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent(
        'No se pudo guardar la evaluación.',
      );
    });

    it('does not save when the user cancels', async () => {
      vi.mocked(getProjectDetail).mockResolvedValue(detail);
      const { user } = renderAt('/projects/5');

      await user.click(await screen.findByRole('button', { name: 'Evaluar Stakeholders' }));
      await user.click(screen.getByRole('checkbox', { name: 'Key stakeholders represented' }));
      await user.click(screen.getByRole('button', { name: 'Cancelar' }));

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(evaluateAlpha).not.toHaveBeenCalled();
    });

    it('says so when the alpha has no criteria', async () => {
      vi.mocked(getProjectDetail).mockResolvedValue(detail);
      const { user } = renderAt('/projects/5');

      await user.click(await screen.findByRole('button', { name: 'Evaluar Opportunity' }));

      expect(within(screen.getByRole('dialog')).getByText('No hay criterios para evaluar.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Guardar evaluación' })).toBeDisabled();
    });
  });
});
