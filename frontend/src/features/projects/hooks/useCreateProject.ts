import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createProject, type CreateProjectPayload } from '../services/projectsApi';
import { projectsQueryKey } from './useProjects';

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateProjectPayload) => createProject(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: projectsQueryKey }),
  });
}
