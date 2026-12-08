export type HealthStatus = 'green' | 'yellow' | 'red';

export const healthLabel: Record<HealthStatus, string> = { green: 'Saludable', yellow: 'En alerta', red: 'Crítico' };
export const healthColor = { green: 'success', yellow: 'warning', red: 'error' } as const;

// Endpoints without a string enum converter send HealthStatus as its enum index.
export const healthStatusFromIndex = (index: number): HealthStatus => (['green', 'yellow', 'red'] as const)[index];
