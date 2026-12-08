import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createSnapshot, deleteSnapshot, listSnapshots } from '../services/snapshotsApi';

export const snapshotsQueryKey = (projectId: number) => ['snapshots', projectId] as const;

export function useSnapshots(projectId: number) {
  return useQuery({ queryKey: snapshotsQueryKey(projectId), queryFn: () => listSnapshots(projectId) });
}

export function useCreateSnapshot(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => createSnapshot(projectId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: snapshotsQueryKey(projectId) }),
  });
}

export function useDeleteSnapshot(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (snapshotId: number) => deleteSnapshot(projectId, snapshotId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: snapshotsQueryKey(projectId) }),
  });
}
