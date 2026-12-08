export type SnapshotAlpha = {
  alphaId: number;
  alphaName: string;
  currentStateNumber: number;
  maxStateNumber: number;
  progress: number;
};

export type Snapshot = {
  id: number;
  createdAt: string;
  /** HealthStatus enum index: 0 green, 1 yellow, 2 red. */
  globalStatus: number;
  healthScore: number;
  classification: string;
  alphas: SnapshotAlpha[];
};
