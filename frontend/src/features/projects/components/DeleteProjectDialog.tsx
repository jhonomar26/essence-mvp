import { Alert, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material';
import { useDeleteProject } from '../hooks/useDeleteProject';
import type { Project } from '../types/project';

type Props = { project: Project | null; onClose: () => void };

export function DeleteProjectDialog({ project, onClose }: Props) {
  const deleteMutation = useDeleteProject();

  const close = () => {
    deleteMutation.reset();
    onClose();
  };

  return (
    <Dialog open={project !== null} onClose={close}>
      <DialogTitle>Eliminar proyecto</DialogTitle>
      <DialogContent>
        <DialogContentText>
          ¿Eliminar "{project?.name}"? Se borrarán también sus alphas y evaluaciones. Esta acción no se puede deshacer.
        </DialogContentText>
        {deleteMutation.isError && (
          <Alert severity="error" sx={{ mt: 2 }}>
            No se pudo eliminar el proyecto.
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={close}>Cancelar</Button>
        <Button
          color="error"
          variant="contained"
          disabled={deleteMutation.isPending}
          onClick={() => project && deleteMutation.mutate(project.id, { onSuccess: close })}
        >
          Eliminar
        </Button>
      </DialogActions>
    </Dialog>
  );
}
