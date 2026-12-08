import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  IconButton,
  Link,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import { projectDetailPath } from '../../../app/router/paths';
import { useProjects } from '../hooks/useProjects';
import type { Project } from '../types/project';
import { CreateProjectDialog } from './CreateProjectDialog';
import { DeleteProjectDialog } from './DeleteProjectDialog';

export function ProjectsPage() {
  const { data: projects, isPending, isError } = useProjects();
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Project | null>(null);

  return (
    <Stack spacing={3}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Stack spacing={0.5}>
          <Typography variant="h5" component="h1">
            Proyectos
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Gestiona tus proyectos y la salud de cada uno con SEMAT Essence.
          </Typography>
        </Stack>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreating(true)}>
          Nuevo proyecto
        </Button>
      </Stack>

      {isPending && <CircularProgress aria-label="Cargando proyectos" sx={{ alignSelf: 'center' }} />}

      {isError && <Alert severity="error">No se pudieron cargar los proyectos.</Alert>}

      {projects?.length === 0 && (
        <Paper
          variant="outlined"
          sx={{ p: { xs: 4, sm: 6 }, textAlign: 'center', borderStyle: 'dashed', bgcolor: 'transparent' }}
        >
          <Stack spacing={1} sx={{ alignItems: 'center' }}>
            <FolderOutlinedIcon sx={{ fontSize: 40, color: 'primary.light' }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              Tus proyectos aparecerán aquí
            </Typography>
          </Stack>
        </Paper>
      )}

      {projects?.map((project) => (
        <Card key={project.id} variant="outlined">
          <CardContent>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <Link
                component={RouterLink}
                to={projectDetailPath(project.id)}
                variant="subtitle1"
                underline="hover"
                sx={{ fontWeight: 600 }}
              >
                {project.name}
              </Link>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                {project.phase && <Chip size="small" label={project.phase} />}
                <IconButton aria-label={`Eliminar ${project.name}`} size="small" onClick={() => setDeleting(project)}>
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </Stack>
            </Stack>
            {project.description && (
              <Typography variant="body2" color="text.secondary">
                {project.description}
              </Typography>
            )}
          </CardContent>
        </Card>
      ))}

      <CreateProjectDialog open={creating} onClose={() => setCreating(false)} />
      <DeleteProjectDialog project={deleting} onClose={() => setDeleting(null)} />
    </Stack>
  );
}
