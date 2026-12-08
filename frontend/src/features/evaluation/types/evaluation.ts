export type ChecklistAnswer = {
  stateChecklistId: number;
  isAchieved: boolean;
};

export type EvaluateAlphaPayload = {
  projectId: number;
  alphaId: number;
  answers: ChecklistAnswer[];
};

export type AlphaStateResult = {
  currentStateNumber: number;
  currentStateName: string;
  maxStateNumber: number;
};

// What the dialog needs from an alpha: its states with their checklist criteria.
export type EvaluableAlpha = {
  alphaId: number;
  alphaName: string;
  states: {
    stateNumber: number;
    stateName: string;
    criteria: { id: number; criterionText: string; isAchieved: boolean }[];
  }[];
};
