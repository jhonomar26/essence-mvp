import { useState } from 'react';
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  FormGroup,
  Stack,
  Typography,
} from '@mui/material';
import { useEvaluateAlpha } from '../hooks/useEvaluateAlpha';
import type { EvaluableAlpha } from '../types/evaluation';

type Props = {
  projectId: number;
  alpha: EvaluableAlpha | null;
  onClose: () => void;
  onSaved: () => void;
};

// Mount with key={alpha.alphaId} so the checked set starts from that alpha's saved answers.
export function EvaluateAlphaDialog({ projectId, alpha, onClose, onSaved }: Props) {
  const evaluation = useEvaluateAlpha();
  const criteria = alpha?.states.flatMap((state) => state.criteria) ?? [];
  const [achieved, setAchieved] = useState(() => new Set(criteria.filter((c) => c.isAchieved).map((c) => c.id)));

  const toggle = (id: number) =>
    setAchieved((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const save = () => {
    if (!alpha) return;
    evaluation.mutate(
      {
        projectId,
        alphaId: alpha.alphaId,
        // The backend recalculates the state from every criterion, so all answers are sent.
        answers: criteria.map((c) => ({ stateChecklistId: c.id, isAchieved: achieved.has(c.id) })),
      },
      {
        onSuccess: () => {
          onSaved();
          onClose();
        },
      },
    );
  };

  return (
    <Dialog open={alpha !== null} onClose={onClose} maxWidth="md" fullWidth scroll="paper">
      <DialogTitle>Evaluar: {alpha?.alphaName}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={3}>
          {criteria.length === 0 && <Alert severity="info">No hay criterios para evaluar.</Alert>}
          {alpha?.states.map((state) => (
            <Stack key={state.stateNumber} spacing={1}>
              <Typography variant="subtitle2" component="h3">
                Estado {state.stateNumber}: {state.stateName}
              </Typography>
              <FormGroup>
                {state.criteria.map((criterion) => (
                  <FormControlLabel
                    key={criterion.id}
                    label={criterion.criterionText}
                    control={<Checkbox checked={achieved.has(criterion.id)} onChange={() => toggle(criterion.id)} />}
                  />
                ))}
              </FormGroup>
            </Stack>
          ))}
          {evaluation.isError && <Alert severity="error">No se pudo guardar la evaluación.</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={criteria.length === 0 || evaluation.isPending} onClick={save}>
          Guardar evaluación
        </Button>
      </DialogActions>
    </Dialog>
  );
}
