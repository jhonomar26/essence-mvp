import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from '@mui/material';
import { useCreateProject } from '../hooks/useCreateProject';

const schema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(200, 'Máximo 200 caracteres'),
  description: z.string().optional(),
  phase: z.string().max(100, 'Máximo 100 caracteres').optional(),
});

type Values = z.infer<typeof schema>;

type Props = { open: boolean; onClose: () => void };

export function CreateProjectDialog({ open, onClose }: Props) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) });
  const createMutation = useCreateProject();

  const close = () => {
    reset();
    createMutation.reset();
    onClose();
  };

  const onSubmit = (values: Values) =>
    createMutation.mutate(
      { name: values.name, description: values.description || undefined, phase: values.phase || undefined },
      { onSuccess: close },
    );

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle>Nuevo proyecto</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField label="Nombre" fullWidth error={!!errors.name} helperText={errors.name?.message} {...register('name')} />
            <TextField label="Descripción (opcional)" fullWidth multiline minRows={2} {...register('description')} />
            <TextField
              label="Fase (opcional)"
              fullWidth
              error={!!errors.phase}
              helperText={errors.phase?.message}
              {...register('phase')}
            />
            {createMutation.isError && <Alert severity="error">No se pudo crear el proyecto.</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={close}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={createMutation.isPending}>
            Crear
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
