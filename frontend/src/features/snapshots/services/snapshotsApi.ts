import { apiClient } from '../../../shared/api/client';
import type { Snapshot } from '../types/snapshot';

// Newest first, at most the last 10.
export async function listSnapshots(projectId: number): Promise<Snapshot[]> {
  const { data } = await apiClient.get<Snapshot[]>(`/projects/${projectId}/snapshots`);
  return data;
}

export async function createSnapshot(projectId: number): Promise<Snapshot> {
  const { data } = await apiClient.post<Snapshot>(`/projects/${projectId}/snapshots`);
  return data;
}

export async function deleteSnapshot(projectId: number, snapshotId: number): Promise<void> {
  await apiClient.delete(`/projects/${projectId}/snapshots/${snapshotId}`);
}
