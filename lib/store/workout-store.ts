import { create } from 'zustand';
import { WorkoutSession, WorkoutSet, RepData, ExerciseType, RepCounterState } from '@/lib/types';

interface WorkoutStore {
  // Session state
  currentSession: WorkoutSession | null;
  currentSet: WorkoutSet | null;
  repCounter: RepCounterState;

  // Actions
  startSession: () => void;
  endSession: () => void;
  startSet: (exerciseType: ExerciseType, targetReps: number) => void;
  endSet: () => void;
  addRep: (repData: RepData) => void;
  updateFormScore: (score: number) => void;
  resetWorkout: () => void;

  // Getters
  getCurrentExercise: () => ExerciseType | null;
  getTotalReps: () => number;
  getAverageFormScore: () => number;
  isWorkoutActive: () => boolean;
}

const initialRepCounter: RepCounterState = {
  currentRep: 0,
  isInMotion: false,
  lastRepTime: 0,
  formScore: 0,
  currentExercise: null,
};

export const useWorkoutStore = create<WorkoutStore>((set, get) => ({
  currentSession: null,
  currentSet: null,
  repCounter: initialRepCounter,

  startSession: () => {
    set({
      currentSession: {
        id: `session_${Date.now()}`,
        userId: 'current-user', // Will be replaced with actual user ID
        startTime: Date.now(),
        sets: [],
        totalReps: 0,
        averageFormScore: 0,
      },
      repCounter: initialRepCounter,
    });
  },

  endSession: () => {
    set((state) => {
      if (!state.currentSession) return state;
      return {
        currentSession: {
          ...state.currentSession,
          endTime: Date.now(),
          durationMs: Date.now() - state.currentSession.startTime,
        },
      };
    });
  },

  startSet: (exerciseType: ExerciseType, targetReps: number) => {
    const newSet: WorkoutSet = {
      exerciseType,
      targetReps,
      completedReps: 0,
      reps: [],
      averageFormScore: 0,
    };
    set({
      currentSet: newSet,
      repCounter: {
        ...initialRepCounter,
        currentExercise: exerciseType,
      },
    });
  },

  endSet: () => {
    set((state) => {
      if (!state.currentSession || !state.currentSet) return state;

      const updatedSession = {
        ...state.currentSession,
        sets: [...state.currentSession.sets, state.currentSet],
        totalReps: state.currentSession.totalReps + state.currentSet.completedReps,
      };

      // Calculate average form score
      const allReps = updatedSession.sets.flatMap((s) => s.reps);
      const avgFormScore =
        allReps.length > 0 ? allReps.reduce((sum, r) => sum + r.formScore, 0) / allReps.length : 0;

      return {
        currentSession: {
          ...updatedSession,
          averageFormScore: avgFormScore,
        },
        currentSet: null,
        repCounter: initialRepCounter,
      };
    });
  },

  addRep: (repData: RepData) => {
    set((state) => {
      if (!state.currentSet) return state;

      const updatedSet = {
        ...state.currentSet,
        reps: [...state.currentSet.reps, repData],
        completedReps: state.currentSet.completedReps + (repData.isValid ? 1 : 0),
      };

      // Calculate average form score for this set
      const avgFormScore =
        updatedSet.reps.length > 0
          ? updatedSet.reps.reduce((sum, r) => sum + r.formScore, 0) / updatedSet.reps.length
          : 0;

      return {
        currentSet: {
          ...updatedSet,
          averageFormScore: avgFormScore,
        },
        repCounter: {
          ...state.repCounter,
          currentRep: state.repCounter.currentRep + 1,
          lastRepTime: Date.now(),
        },
      };
    });
  },

  updateFormScore: (score: number) => {
    set((state) => ({
      repCounter: {
        ...state.repCounter,
        formScore: Math.max(0, Math.min(100, score)),
      },
    }));
  },

  resetWorkout: () => {
    set({
      currentSession: null,
      currentSet: null,
      repCounter: initialRepCounter,
    });
  },

  getCurrentExercise: () => {
    return get().repCounter.currentExercise;
  },

  getTotalReps: () => {
    const state = get();
    let total = 0;
    if (state.currentSession) {
      total += state.currentSession.sets.reduce((sum, s) => sum + s.completedReps, 0);
    }
    if (state.currentSet) {
      total += state.currentSet.completedReps;
    }
    return total;
  },

  getAverageFormScore: () => {
    const state = get();
    if (!state.currentSession) return 0;

    const allReps = state.currentSession.sets.flatMap((s) => s.reps);
    if (allReps.length === 0) return 0;

    return allReps.reduce((sum, r) => sum + r.formScore, 0) / allReps.length;
  },

  isWorkoutActive: () => {
    const state = get();
    return state.currentSession !== null && !state.currentSession.endTime;
  },
}));
