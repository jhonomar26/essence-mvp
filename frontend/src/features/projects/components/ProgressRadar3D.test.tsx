import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/render';
import { ProgressRadar3D } from './ProgressRadar3D';

const names = ['Stakeholders', 'Opportunity', 'Requirements', 'Software System', 'Team', 'Work', 'Way-of-Working'];
const current = names.map((alphaName, i) => ({ alphaId: i + 1, alphaName, progress: i === 0 ? 100 : 0 }));

const snapshot = (id: number, createdAt: string, progress: number[]) => ({
  id,
  createdAt,
  globalStatus: 2,
  healthScore: 0,
  classification: 'CRÍTICO',
  alphas: names.map((alphaName, i) => ({
    alphaId: i + 1,
    alphaName,
    currentStateNumber: 0,
    maxStateNumber: 6,
    progress: progress[i] ?? 0,
  })),
});

// API order: newest first.
const snapshots = [snapshot(2, '2026-12-05T10:00:00Z', [50]), snapshot(1, '2026-12-01T10:00:00Z', [25])];

const layerPoints = (layer: HTMLElement) =>
  layer
    .querySelector('[data-testid="progress-shape"]')!
    .getAttribute('points')!
    .split(' ')
    .map((p) => p.split(',').map(Number));

describe('ProgressRadar3D', () => {
  it('stacks one layer per snapshot, oldest first, and the current state last', () => {
    renderWithProviders(<ProgressRadar3D alphas={current} snapshots={snapshots} />);

    const stage = screen.getByRole('img', { name: /Evolución del avance en 3D/ });
    const layers = within(stage).getAllByTestId('radar-layer');
    expect(layers).toHaveLength(3);
    expect(layers[0]).toHaveAttribute('data-snapshot-id', '1');
    expect(layers[1]).toHaveAttribute('data-snapshot-id', '2');
    expect(layers[2]).toHaveAttribute('data-snapshot-id', 'current');
    expect(within(layers[2]).getByText('Actual')).toBeInTheDocument();
    // Stakeholders (first axis, straight up) grows 25% → 50% → 100%; radius 120 around (220, 170).
    expect(layerPoints(layers[0])[0][1]).toBeCloseTo(170 - 30);
    expect(layerPoints(layers[1])[0][1]).toBeCloseTo(170 - 60);
    expect(layerPoints(layers[2])[0][1]).toBeCloseTo(170 - 120);
  });

  it('matches snapshot alphas to the axes by id, not by position', () => {
    const shuffled = { ...snapshot(3, '2026-12-06T10:00:00Z', [50]) };
    shuffled.alphas = [...shuffled.alphas].reverse();
    renderWithProviders(<ProgressRadar3D alphas={current} snapshots={[shuffled]} />);

    const [layer] = screen.getAllByTestId('radar-layer');
    expect(layerPoints(layer)[0][1]).toBeCloseTo(170 - 60);
  });

  it('rotates with the arrow keys', () => {
    renderWithProviders(<ProgressRadar3D alphas={current} snapshots={snapshots} />);

    const stage = screen.getByRole('img', { name: /Evolución del avance en 3D/ });
    const scene = screen.getByTestId('radar-scene');
    const before = scene.style.transform;
    fireEvent.keyDown(stage, { key: 'ArrowRight' });

    expect(scene.style.transform).not.toBe(before);
    expect(scene.style.transform).toContain('rotateY');
  });

  it('suggests saving snapshots when there is no history yet', () => {
    renderWithProviders(<ProgressRadar3D alphas={current} snapshots={[]} />);

    expect(screen.getAllByTestId('radar-layer')).toHaveLength(1);
    expect(screen.getByText('Guarda snapshots para ver la evolución en el tiempo.')).toBeInTheDocument();
  });
});
