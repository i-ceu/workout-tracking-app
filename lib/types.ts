/**
 * Core data types for WorkoutAI application
 */

// Pose Detection Types
export interface Keypoint {
  x: number;
  y: number;
  score: number; // Confidence score (0-1)
  name: string;
}

export interface Pose {
  keypoints: Keypoint[];
  score: number; // Overall pose confidence
  timestamp: number;
}

// Exercise Types
export type ExerciseType = 'pushup' | 'squat' | 'pullup' | 'lunge' | 'plank' | 'crunch';

export interface ExerciseDefinition {
  id: ExerciseType;
  name: string;
  description: string;
  category: 'upper' | 'lower' | 'core';
  muscleGroups: string[];
  formGuidelines: string[];
  keyAngleChecks: AngleCheck[];
  referenceKeypoints: string[];
}

export interface AngleCheck {
  joint1: string; // First keypoint name
  joint2: string; // Center/elbow keypoint name
  joint3: string; // Third keypoint name
  min: number; // Minimum acceptable angle (degrees)
  max: number; // Maximum acceptable angle (degrees)
  importance: 'critical' | 'important' | 'secondary';
  feedbackText: string;
}

// Rep and Form Validation Types
export interface RepData {
  id: string;
  exerciseType: ExerciseType;
  poses: Pose[]; // All poses during this rep
  startTime: number;
  endTime: number;
  durationMs: number;
  formScore: number; // 0-100
  isValid: boolean; // Did it meet form standards?
  formIssues: FormIssue[];
  bestAngle?: RepAngleData;
  worstAngle?: RepAngleData;
}

export interface RepAngleData {
  jointPair: string; // "shoulder-elbow-wrist"
  angle: number;
  timestamp: number;
  isIssue: boolean;
}

export interface FormIssue {
  timestamp: number;
  joint: string;
  angle: number;
  expected: { min: number; max: number };
  severity: 'critical' | 'warning' | 'info';
  suggestion: string;
}

// Workout Session Types
export interface WorkoutSet {
  exerciseType: ExerciseType;
  targetReps: number;
  completedReps: number;
  reps: RepData[];
  averageFormScore: number;
}

export interface WorkoutSession {
  id: string;
  userId: string;
  startTime: number;
  endTime?: number;
  durationMs?: number;
  sets: WorkoutSet[];
  totalReps: number;
  averageFormScore: number;
  notes?: string;
}

export interface WorkoutHistory {
  sessions: WorkoutSession[];
  totalWorkouts: number;
  totalReps: number;
  averageFormScore: number;
  lastWorkoutDate: number;
}

// User Types
export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  height?: number; // cm
  weight?: number; // kg
  createdAt: number;
  updatedAt: number;
  photoURL?: string;
}

// Real-time Feedback Types
export interface FormFeedback {
  type: 'warning' | 'success' | 'info' | 'error';
  message: string;
  audioFile?: string; // Path to audio feedback
  displayDuration: number; // ms
  timestamp: number;
}

// Camera and ML Types
export interface CameraFrameData {
  canvas: OffscreenCanvas | HTMLCanvasElement;
  timestamp: number;
  width: number;
  height: number;
}

export interface PoseDetectionResult {
  poses: Pose[];
  inferenceTime: number;
  frameNumber: number;
}

// Rep Counter Types
export interface RepCounterState {
  currentRep: number;
  isInMotion: boolean;
  lastRepTime: number;
  repStartTime?: number;
  formScore: number;
  currentExercise: ExerciseType | null;
}

// Camera Permission and Settings
export interface CameraSettings {
  mirrorFrontCamera: boolean;
  showSkeleton: boolean;
  showConfidence: boolean;
  showAngleValues: boolean;
  showFPS: boolean;
  minConfidenceThreshold: number; // 0-1
}

// Audio Feedback Settings
export interface AudioSettings {
  enabled: boolean;
  volume: number; // 0-1
  speechRate: number; // 0.5-2.0
  formCorrectionAudio: boolean;
  repCompletionAudio: boolean;
  motivationalAudio: boolean;
}

// App Settings
export interface AppSettings {
  camera: CameraSettings;
  audio: AudioSettings;
  formValidationStrictness: 'easy' | 'medium' | 'hard';
  language: string;
  theme: 'light' | 'dark' | 'auto';
}
