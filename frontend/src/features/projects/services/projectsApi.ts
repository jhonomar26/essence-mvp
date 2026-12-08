import { apiClient } from '../../../shared/api/client';
import type { Project } from '../types/project';
import type { ProjectDetail } from '../types/projectDetail';

export async function listProjects(): Promise<Project[]> {
  const { data } = await apiClient.get<Project[]>('/projects');
  return data;
}

export type CreateProjectPayload = {
  name: string;
  description?: string;
  phase?: string;
};

export async function createProject(payload: CreateProjectPayload): Promise<Project> {
  const { data } = await apiClient.post<Project>('/projects', payload);
  return data;
}

export async function getProjectDetail(projectId: number): Promise<ProjectDetail> {
  const { data } = await apiClient.get<ProjectDetail>(`/projects/${projectId}`);
  return data;
}

export async function deleteProject(projectId: number): Promise<void> {
  await apiClient.delete(`/projects/${projectId}`);
}
