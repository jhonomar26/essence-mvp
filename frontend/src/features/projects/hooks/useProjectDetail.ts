import { useQuery } from '@tanstack/react-query';
import { getProjectDetail } from '../services/projectsApi';
import { projectsQueryKey } from './useProjects';

export const projectDetailQueryKey = (projectId: number) => [...projectsQueryKey, projectId] as const;

export function useProjectDetail(projectId: number) {
  return useQuery({ queryKey: projectDetailQueryKey(projectId), queryFn: () => getProjectDetail(projectId) });
}
