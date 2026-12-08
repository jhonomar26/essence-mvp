import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/render';
import { ProgressRadar } from './ProgressRadar';

const alphas = [
  { alphaName: 'Stakeholders', progress: 100 },
  { alphaName: 'Opportunity', progress: 50 },
  { alphaName: 'Requirements', progress: 0 },
  { alphaName: 'Software System', progress: 0 },
  { alphaName: 'Team', progress: 0 },
  { alphaName: 'Work', progress: 0 },
  { alphaName: 'Way-of-Working', progress: 0 },
];

describe('ProgressRadar', () => {
  it('draws one axis per alpha with its name', () => {
    renderWithProviders(<ProgressRadar alphas={alphas} />);

    expect(screen.getByRole('img', { name: 'Avance por Alpha' })).toBeInTheDocument();
    for (const { alphaName } of alphas) expect(screen.getByText(alphaName)).toBeInTheDocument();
  });

  it('places each vertex at its progress along its axis', () => {
    renderWithProviders(<ProgressRadar alphas={alphas} />);

    const shape = screen.getByTestId('progress-shape');
    const points = shape.getAttribute('points')!.split(' ').map((p) => p.split(',').map(Number));
    expect(points).toHaveLength(7);
    // First axis points straight up: 100% sits at the full radius above the center.
    const [cx, cy, radius] = [220, 170, 120];
    expect(points[0][0]).toBeCloseTo(cx);
    expect(points[0][1]).toBeCloseTo(cy - radius);
    // 0% collapses to the center.
    expect(points[2][0]).toBeCloseTo(cx);
    expect(points[2][1]).toBeCloseTo(cy);
    // 50% sits halfway out along the second axis.
    expect(Math.hypot(points[1][0] - cx, points[1][1] - cy)).toBeCloseTo(radius / 2);
  });

  it('shows the alpha and its progress when a vertex gets focus', async () => {
    const { user } = renderWithProviders(<ProgressRadar alphas={alphas} />);

    await user.tab();
    await user.tab();

    expect(await screen.findByRole('tooltip')).toHaveTextContent('Opportunity: 50.0%');
  });
});
