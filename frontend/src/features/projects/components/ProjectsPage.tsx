import { Paper, Stack, Typography } from '@mui/material';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';

/**
 * Landing page after login. The project list itself arrives in projects-crud T3;
 * until then this shows the page header and a neutral placeholder.
 */
export function ProjectsPage() {
  return (
    <Stack spacing={3}>
      <Stack spacing={0.5}>
        <Typography variant="h5" component="h1">
          Proyectos
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Gestiona tus proyectos y la salud de cada uno con SEMAT Essence.
        </Typography>
      </Stack>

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
    </Stack>
  );
}
