export const paths = {
  home: '/',
  login: '/login',
  register: '/register',
  projects: '/projects',
  projectDetail: '/projects/:projectId',
} as const;

export const projectDetailPath = (projectId: number) => `/projects/${projectId}`;
