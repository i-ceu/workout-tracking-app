import { ExerciseDefinition, AngleCheck, ExerciseType } from '@/lib/types';

export const EXERCISE_LIBRARY: Record<ExerciseType, ExerciseDefinition> = {
  pushup: {
    id: 'pushup',
    name: 'Push-Up',
    description: 'Upper body pushing exercise',
    category: 'upper',
    muscleGroups: ['chest', 'triceps', 'shoulders'],
    formGuidelines: [
      'Keep your body in a straight line from head to heels',
      'Lower your body until chest nearly touches the floor',
      'Elbows should be at a 45-degree angle from your body',
      'Full range of motion from extended arms to chest near floor',
    ],
    referenceKeypoints: ['nose', 'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow', 'left_wrist', 'right_wrist'],
    keyAngleChecks: [
      {
        joint1: 'right_shoulder',
        joint2: 'right_elbow',
        joint3: 'right_wrist',
        min: 45,
        max: 120,
        importance: 'critical',
        feedbackText: 'Keep your right elbow bent properly',
      },
      {
        joint1: 'left_shoulder',
        joint2: 'left_elbow',
        joint3: 'left_wrist',
        min: 45,
        max: 120,
        importance: 'critical',
        feedbackText: 'Keep your left elbow bent properly',
      },
      {
        joint1: 'right_hip',
        joint2: 'right_knee',
        joint3: 'right_ankle',
        min: 170,
        max: 180,
        importance: 'important',
        feedbackText: 'Keep your body straight - do not sag your hips',
      },
    ],
  },

  squat: {
    id: 'squat',
    name: 'Squat',
    description: 'Lower body exercise for legs and glutes',
    category: 'lower',
    muscleGroups: ['quadriceps', 'glutes', 'hamstrings'],
    formGuidelines: [
      'Feet shoulder-width apart',
      'Lower your body by bending knees and hips',
      'Keep chest up and core tight',
      'Knees should track over toes',
      'Lower until knees are roughly 90 degrees or lower',
    ],
    referenceKeypoints: ['left_hip', 'right_hip', 'left_knee', 'right_knee', 'left_ankle', 'right_ankle'],
    keyAngleChecks: [
      {
        joint1: 'left_hip',
        joint2: 'left_knee',
        joint3: 'left_ankle',
        min: 60,
        max: 120,
        importance: 'critical',
        feedbackText: 'Squat deeper - bend your knees more',
      },
      {
        joint1: 'right_hip',
        joint2: 'right_knee',
        joint3: 'right_ankle',
        min: 60,
        max: 120,
        importance: 'critical',
        feedbackText: 'Squat deeper - bend your knees more',
      },
      {
        joint1: 'left_knee',
        joint2: 'left_ankle',
        joint3: 'left_wrist',
        min: 60,
        max: 90,
        importance: 'important',
        feedbackText: 'Keep your knee aligned over your ankle',
      },
    ],
  },

  pullup: {
    id: 'pullup',
    name: 'Pull-Up',
    description: 'Upper body pulling exercise',
    category: 'upper',
    muscleGroups: ['lat', 'biceps', 'back'],
    formGuidelines: [
      'Grip slightly wider than shoulder-width',
      'Pull your body up until chin is above the bar',
      'Keep core engaged',
      'Avoid excessive swinging',
      'Full range of motion from dead hang to chin above bar',
    ],
    referenceKeypoints: ['nose', 'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow', 'left_wrist', 'right_wrist'],
    keyAngleChecks: [
      {
        joint1: 'right_shoulder',
        joint2: 'right_elbow',
        joint3: 'right_wrist',
        min: 30,
        max: 160,
        importance: 'critical',
        feedbackText: 'Pull higher - get your chin above the bar',
      },
      {
        joint1: 'left_shoulder',
        joint2: 'left_elbow',
        joint3: 'left_wrist',
        min: 30,
        max: 160,
        importance: 'critical',
        feedbackText: 'Pull higher - get your chin above the bar',
      },
    ],
  },

  lunge: {
    id: 'lunge',
    name: 'Lunge',
    description: 'Single leg exercise for strength and balance',
    category: 'lower',
    muscleGroups: ['quadriceps', 'glutes', 'hamstrings'],
    formGuidelines: [
      'Step forward with one leg',
      'Lower body until back knee nearly touches ground',
      'Keep front knee over ankle',
      'Keep torso upright',
      'Push back to starting position',
    ],
    referenceKeypoints: ['left_hip', 'right_hip', 'left_knee', 'right_knee', 'left_ankle', 'right_ankle'],
    keyAngleChecks: [
      {
        joint1: 'left_hip',
        joint2: 'left_knee',
        joint3: 'left_ankle',
        min: 70,
        max: 110,
        importance: 'critical',
        feedbackText: 'Front knee angle needs adjustment',
      },
      {
        joint1: 'right_hip',
        joint2: 'right_knee',
        joint3: 'right_ankle',
        min: 60,
        max: 100,
        importance: 'important',
        feedbackText: 'Back knee should lower more',
      },
    ],
  },

  plank: {
    id: 'plank',
    name: 'Plank',
    description: 'Core stability exercise',
    category: 'core',
    muscleGroups: ['abs', 'core', 'shoulders'],
    formGuidelines: [
      'Body in straight line from head to heels',
      'Engage your core',
      'Shoulders over elbows',
      'Do not let hips sag',
      'Keep neck neutral',
    ],
    referenceKeypoints: ['nose', 'left_shoulder', 'right_shoulder', 'left_hip', 'right_hip', 'left_ankle', 'right_ankle'],
    keyAngleChecks: [
      {
        joint1: 'left_shoulder',
        joint2: 'left_hip',
        joint3: 'left_ankle',
        min: 170,
        max: 180,
        importance: 'critical',
        feedbackText: 'Keep your body straight - do not sag your hips',
      },
      {
        joint1: 'right_shoulder',
        joint2: 'right_hip',
        joint3: 'right_ankle',
        min: 170,
        max: 180,
        importance: 'critical',
        feedbackText: 'Keep your body straight - do not sag your hips',
      },
    ],
  },

  crunch: {
    id: 'crunch',
    name: 'Crunch',
    description: 'Abdominal exercise',
    category: 'core',
    muscleGroups: ['abs', 'core'],
    formGuidelines: [
      'Lie on your back with knees bent',
      'Feet flat on the floor',
      'Lift chest towards knees',
      'Controlled movement up and down',
      'Do not pull on neck',
    ],
    referenceKeypoints: ['nose', 'left_shoulder', 'right_shoulder', 'left_hip', 'right_hip'],
    keyAngleChecks: [
      {
        joint1: 'left_shoulder',
        joint2: 'left_hip',
        joint3: 'left_knee',
        min: 30,
        max: 90,
        importance: 'critical',
        feedbackText: 'Crunch up higher - bring chest towards knees',
      },
      {
        joint1: 'right_shoulder',
        joint2: 'right_hip',
        joint3: 'right_knee',
        min: 30,
        max: 90,
        importance: 'critical',
        feedbackText: 'Crunch up higher - bring chest towards knees',
      },
    ],
  },
};

export function getExerciseDefinition(exerciseType: ExerciseType): ExerciseDefinition {
  return EXERCISE_LIBRARY[exerciseType];
}

export function getAllExercises(): ExerciseDefinition[] {
  return Object.values(EXERCISE_LIBRARY);
}
