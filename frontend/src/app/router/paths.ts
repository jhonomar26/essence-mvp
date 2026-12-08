export const paths = {
  home: '/',
  login: '/login',
  register: '/register',
  projects: '/projects',
  projectDetail: '/projects/:projectId',
  healthDemo: '/health-demo',
} as const;

export const projectDetailPath = (projectId: number) => `/projects/${projectId}`;
