import { useState } from 'react';
import {
  Alert,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import CameraAltOutlinedIcon from '@mui/icons-material/CameraAltOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import { healthColor, healthLabel, healthStatusFromIndex } from '../../../shared/lib/healthStatus';
import { useCreateSnapshot, useDeleteSnapshot, useSnapshots } from '../hooks/useSnapshots';
import type { Snapshot } from '../types/snapshot';

const formatDate = (iso: string) => new Date(iso).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' });

export function SnapshotHistory({ projectId }: { projectId: number }) {
  const { data: snapshots, isPending, isError } = useSnapshots(projectId);
  const createMutation = useCreateSnapshot(projectId);
  const deleteMutation = useDeleteSnapshot(projectId);
  const [deleting, setDeleting] = useState<Snapshot | null>(null);

  const closeDelete = () => {
    deleteMutation.reset();
    setDeleting(null);
  };

  return (
    <Stack spacing={2} component="section" aria-label="Historial de snapshots">
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6" component="h2">
          Historial de snapshots
        </Typography>
        <Button
          variant="outlined"
          startIcon={<CameraAltOutlinedIcon />}
          disabled={createMutation.isPending}
          onClick={() => createMutation.mutate()}
        >
          Guardar snapshot
        </Button>
      </Stack>

      {createMutation.isError && <Alert severity="error">No se pudo guardar el snapshot.</Alert>}
      {isPending && <CircularProgress aria-label="Cargando historial" sx={{ alignSelf: 'center' }} />}
      {isError && <Alert severity="error">No se pudo cargar el historial.</Alert>}

      {snapshots?.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          Aún no hay snapshots guardados.
        </Typography>
      )}

      {snapshots && snapshots.length > 0 && (
        <Paper variant="outlined">
          <List disablePadding>
            {snapshots.map((snapshot) => {
              const status = healthStatusFromIndex(snapshot.globalStatus);
              const date = formatDate(snapshot.createdAt);
              return (
                <ListItem
                  key={snapshot.id}
                  divider
                  secondaryAction={
                    <IconButton
                      edge="end"
                      size="small"
                      aria-label={`Eliminar snapshot del ${date}`}
                      onClick={() => setDeleting(snapshot)}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  }
                >
                  <ListItemText
                    primary={date}
                    secondary={snapshot.classification}
                    slotProps={{ secondary: { component: 'span' } }}
                  />
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mr: 2 }}>
                    <Typography variant="subtitle2">{`${snapshot.healthScore.toFixed(1)}%`}</Typography>
                    {status && <Chip size="small" color={healthColor[status]} label={healthLabel[status]} />}
                  </Stack>
                </ListItem>
              );
            })}
          </List>
        </Paper>
      )}

      <Dialog open={deleting !== null} onClose={closeDelete}>
        <DialogTitle>Eliminar snapshot</DialogTitle>
        <DialogContent>
          <DialogContentText>
            ¿Eliminar el snapshot del {deleting && formatDate(deleting.createdAt)}? Esta acción no se puede deshacer.
          </DialogContentText>
          {deleteMutation.isError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              No se pudo eliminar el snapshot.
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDelete}>Cancelar</Button>
          <Button
            color="error"
            variant="contained"
            disabled={deleteMutation.isPending}
            onClick={() => deleting && deleteMutation.mutate(deleting.id, { onSuccess: closeDelete })}
          >
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
