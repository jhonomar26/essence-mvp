import type { HealthStatus } from '../../../shared/lib/healthStatus';

export type ChecklistCriterion = {
  id: number;
  criterionText: string;
  isAchieved: boolean;
};

export type AlphaState = {
  stateNumber: number;
  stateName: string;
  criteria: ChecklistCriterion[];
};

export type AlphaDetail = {
  alphaId: number;
  alphaName: string;
  areaOfConcern: string;
  currentStateNumber: number;
  maxStateNumber: number;
  currentStateName: string;
  progress: number;
  states: AlphaState[];
};

export type ProjectDetail = {
  id: number;
  name: string;
  description: string | null;
  phase: string | null;
  overallHealth: HealthStatus;
  healthScore: number;
  healthClassification: string;
  averageProgress: number;
  progressDispersion: number;
  alphas: AlphaDetail[];
};
