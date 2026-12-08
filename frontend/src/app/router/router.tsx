import { createBrowserRouter, Navigate } from 'react-router-dom';
import { LoginForm, RegisterForm } from '../../features/auth';
import { ProjectDetailPage, ProjectsPage } from '../../features/projects';
import { AuthLayout } from '../layout/AuthLayout';
import { MainLayout } from '../layout/MainLayout';
import { paths } from './paths';
import { ProtectedRoute } from './ProtectedRoute';

export const router = createBrowserRouter([
  {
    path: paths.home,
    element: <Navigate to={paths.projects} replace />,
  },
  {
    path: paths.login,
    element: (
      <AuthLayout>
        <LoginForm />
      </AuthLayout>
    ),
  },
  {
    path: paths.register,
    element: (
      <AuthLayout>
        <RegisterForm />
      </AuthLayout>
    ),
  },
  {
    path: paths.projects,
    element: (
      <ProtectedRoute>
        <MainLayout>
          <ProjectsPage />
        </MainLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: paths.projectDetail,
    element: (
      <ProtectedRoute>
        <MainLayout>
          <ProjectDetailPage />
        </MainLayout>
      </ProtectedRoute>
    ),
  },
]);
