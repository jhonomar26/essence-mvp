import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteProject } from '../services/projectsApi';
import { projectsQueryKey } from './useProjects';

export function useDeleteProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (projectId: number) => deleteProject(projectId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: projectsQueryKey }),
  });
}
