import { useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  LinearProgress,
  Link,
  Paper,
  ToggleButton,
  ToggleButtonGroup,
  Stack,
  Typography,
} from '@mui/material';
import { paths } from '../../../app/router/paths';
import { healthColor, healthLabel } from '../../../shared/lib/healthStatus';
import { EvaluateAlphaDialog } from '../../evaluation';
import { SnapshotHistory, useSnapshots } from '../../snapshots';
import { projectDetailQueryKey, useProjectDetail } from '../hooks/useProjectDetail';
import { ProgressRadar } from './ProgressRadar';
import { ProgressRadar3D } from './ProgressRadar3D';
import type { AlphaDetail } from '../types/projectDetail';

// Same thresholds the old Razor view used for the progress bar color.
const progressColor = (progress: number) => (progress < 33 ? 'error' : progress < 67 ? 'warning' : 'success');

export function ProjectDetailPage() {
  const projectId = Number(useParams().projectId);
  const { data: project, isPending, isError } = useProjectDetail(projectId);
  const queryClient = useQueryClient();
  const [evaluating, setEvaluating] = useState<AlphaDetail | null>(null);
  const [radarView, setRadarView] = useState<'2d' | '3d'>('2d');
  // Same query SnapshotHistory uses, so the cache is shared and saving a snapshot updates the 3D view.
  const { data: snapshots = [] } = useSnapshots(projectId);

  if (isPending) return <CircularProgress aria-label="Cargando proyecto" sx={{ display: 'block', mx: 'auto' }} />;
  if (isError) return <Alert severity="error">No se pudo cargar el proyecto.</Alert>;

  return (
    <Stack spacing={3}>
      <Breadcrumbs>
        <Link component={RouterLink} to={paths.projects} underline="hover" color="inherit">
          Proyectos
        </Link>
        <Typography color="text.primary">{project.name}</Typography>
      </Breadcrumbs>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between' }}>
        <Stack spacing={1}>
          <Typography variant="h5" component="h1">
            {project.name}
          </Typography>
          <Stack direction="row" spacing={1}>
            {project.phase && <Chip size="small" label={project.phase} />}
            <Chip size="small" color={healthColor[project.overallHealth]} label={healthLabel[project.overallHealth]} />
          </Stack>
          {project.description && (
            <Typography variant="body2" color="text.secondary">
              {project.description}
            </Typography>
          )}
        </Stack>

        <Paper variant="outlined" sx={{ p: 2, minWidth: 180, textAlign: 'center' }}>
          <Typography variant="h4" color="primary">
            {`${project.healthScore.toFixed(1)}%`}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {project.healthClassification}
          </Typography>
        </Paper>
      </Stack>

      <Paper
        variant="outlined"
        component="section"
        aria-label="Métricas de salud"
        sx={{ p: 2, display: 'grid', gap: 2, gridTemplateColumns: 'repeat(3, 1fr)' }}
      >
        {[
          ['Promedio', project.averageProgress],
          ['Dispersión', project.progressDispersion],
          // Same penalty HealthCalculationService subtracts from the score.
          ['Penalización', project.progressDispersion * 0.2],
        ].map(([label, value]) => (
          <Box key={label}>
            <Typography variant="caption" color="text.secondary">
              {label}
            </Typography>
            <Typography variant="subtitle1">{`${Number(value).toFixed(1)}%`}</Typography>
          </Box>
        ))}
      </Paper>

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
          <Typography variant="h6" component="h2">
            Avance por Alpha
          </Typography>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={radarView}
            onChange={(_, view) => view && setRadarView(view)}
            aria-label="Vista del radar"
          >
            <ToggleButton value="2d">2D</ToggleButton>
            <ToggleButton value="3d">3D</ToggleButton>
          </ToggleButtonGroup>
        </Stack>
        {radarView === '2d' ? (
          <ProgressRadar alphas={project.alphas} />
        ) : (
          <ProgressRadar3D alphas={project.alphas} snapshots={snapshots} />
        )}
      </Paper>

      <Typography variant="h6" component="h2">
        Estados de las Alphas
      </Typography>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
        {project.alphas.map((alpha) => (
          <AlphaCard key={alpha.alphaId} alpha={alpha} onEvaluate={() => setEvaluating(alpha)} />
        ))}
      </Box>

      <SnapshotHistory projectId={projectId} />

      <EvaluateAlphaDialog
        key={evaluating?.alphaId ?? 'closed'}
        projectId={projectId}
        alpha={evaluating}
        onClose={() => setEvaluating(null)}
        onSaved={() => queryClient.invalidateQueries({ queryKey: projectDetailQueryKey(projectId) })}
      />
    </Stack>
  );
}

function AlphaCard({ alpha, onEvaluate }: { alpha: AlphaDetail; onEvaluate: () => void }) {
  return (
    <Card variant="outlined" component="article">
      <CardContent>
        <Stack spacing={1.5}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                {alpha.alphaName}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {alpha.areaOfConcern}
              </Typography>
            </Box>
            <Chip size="small" variant="outlined" label={`${alpha.currentStateNumber}/${alpha.maxStateNumber}`} />
          </Stack>
          <LinearProgress
            variant="determinate"
            value={alpha.progress}
            color={progressColor(alpha.progress)}
            aria-label={`Progreso de ${alpha.alphaName}`}
            sx={{ height: 8, borderRadius: 4 }}
          />
          <Typography variant="body2" color="text.secondary">
            {alpha.currentStateNumber === 0 ? 'No iniciado' : alpha.currentStateName}
          </Typography>
          <Button
            size="small"
            variant="outlined"
            aria-label={`Evaluar ${alpha.alphaName}`}
            onClick={onEvaluate}
            sx={{ alignSelf: 'flex-start' }}
          >
            Evaluar
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
