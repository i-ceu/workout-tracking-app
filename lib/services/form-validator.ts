import {
  Pose,
  ExerciseType,
  FormIssue,
  RepData,
  Keypoint,
} from '@/lib/types';
import {
  getKeypoint,
  calculateAngle,
  isKeyPointVisible,
  calculateDistance,
} from '@/lib/services/pose-detection';
import { getExerciseDefinition } from '@/lib/services/exercise-library';

interface FormValidationResult {
  formScore: number; // 0-100
  issues: FormIssue[];
  isGoodForm: boolean;
  recommendations: string[];
}

// ────────────────────────────────────────────────────────────────
// Angle-based rep detection
// ────────────────────────────────────────────────────────────────

/**
 * Each exercise defines a PRIMARY joint angle that we track through
 * the full range of motion. A rep is:
 *
 *   REST  →  angle crosses into CONTRACTED zone
 *         →  angle returns to REST zone
 *         =  1 rep
 *
 * We measure the angle of the primary joint trio (e.g. shoulder-elbow-wrist
 * for push-ups, hip-knee-ankle for squats). When the angle leaves the
 * "rest" range and enters the "contracted" range, we know the user is
 * performing the rep. When it returns to the "rest" range, the rep is
 * complete.
 */

interface RepMotionDefinition {
  /** Three keypoint names that define the primary angle */
  joint1: string;
  joint2: string; // centre / vertex of the angle
  joint3: string;

  /** Fallback trio (other side of the body) */
  altJoint1?: string;
  altJoint2?: string;
  altJoint3?: string;

  /**
   * Angle threshold that separates the "rest" (starting) zone from the
   * "contracted" (mid-rep) zone.
   *
   * For exercises where the angle DECREASES during the rep (push-up,
   * pull-up, crunch): the user is at rest when angle > restThreshold
   * and contracted when angle < contractedThreshold.
   *
   * For exercises where the angle INCREASES during the rep: set
   * `invertDirection = true`. Then the user is at rest when
   * angle < restThreshold and contracted when angle > contractedThreshold.
   */
  restThreshold: number;
  contractedThreshold: number;

  /**
   * When true, the angular motion is inverted: the angle goes UP
   * during the effort phase instead of down.
   */
  invertDirection?: boolean;
}

/**
 * Map each exercise type to its primary rep-motion definition.
 * Plank is an isometric hold, so it has no rep motion.
 */
const REP_MOTION: Record<ExerciseType, RepMotionDefinition | null> = {
  pushup: {
    joint1: 'right_shoulder',
    joint2: 'right_elbow',
    joint3: 'right_wrist',
    altJoint1: 'left_shoulder',
    altJoint2: 'left_elbow',
    altJoint3: 'left_wrist',
    restThreshold: 150,      // arms nearly straight
    contractedThreshold: 100, // arms bent at bottom of push-up
  },
  squat: {
    joint1: 'right_hip',
    joint2: 'right_knee',
    joint3: 'right_ankle',
    altJoint1: 'left_hip',
    altJoint2: 'left_knee',
    altJoint3: 'left_ankle',
    restThreshold: 155,       // standing upright
    contractedThreshold: 120, // knees bent in squat
  },
  pullup: {
    joint1: 'right_shoulder',
    joint2: 'right_elbow',
    joint3: 'right_wrist',
    altJoint1: 'left_shoulder',
    altJoint2: 'left_elbow',
    altJoint3: 'left_wrist',
    restThreshold: 150,       // arms fully extended (hanging)
    contractedThreshold: 90,  // arms bent at top of pull-up
  },
  lunge: {
    joint1: 'right_hip',
    joint2: 'right_knee',
    joint3: 'right_ankle',
    altJoint1: 'left_hip',
    altJoint2: 'left_knee',
    altJoint3: 'left_ankle',
    restThreshold: 155,
    contractedThreshold: 110,
  },
  crunch: {
    joint1: 'right_shoulder',
    joint2: 'right_hip',
    joint3: 'right_knee',
    altJoint1: 'left_shoulder',
    altJoint2: 'left_hip',
    altJoint3: 'left_knee',
    restThreshold: 140,       // lying flat-ish
    contractedThreshold: 90,  // crunched up
  },
  plank: null, // isometric – no reps
};

// ────────────────────────────────────────────────────────────────
// Rep-detection state machine
// ────────────────────────────────────────────────────────────────

type MotionPhase = 'rest' | 'contracting' | 'contracted' | 'returning';

interface RepDetectionState {
  /** Current phase of motion */
  motionPhase: MotionPhase;

  /** Whether we have seen the contracted position for this rep attempt */
  reachedContracted: boolean;

  /** Smoothed primary angle (exponential moving average) */
  smoothedAngle: number | null;

  /** Timestamp when the current rep attempt started */
  repStartTime: number;

  /** All poses collected during the current rep attempt */
  repPoses: Pose[];

  /** Debounce: minimum frames a phase must be held to count as valid */
  phaseFrameCount: number;

  /** Cooldown: timestamp of the last completed rep (prevent double-counting) */
  lastRepCompletedAt: number;
}

const repDetectionStates: Map<ExerciseType, RepDetectionState> = new Map();

/** Minimum milliseconds between two counted reps */
const MIN_REP_COOLDOWN_MS = 400;

/** Minimum number of frames a new phase must be held before we accept it */
const MIN_PHASE_FRAMES = 3;

/** Smoothing factor for the exponential moving average (0-1, smaller = smoother) */
const ANGLE_SMOOTHING = 0.4;

/**
 * Returns the primary angle for the given exercise, or null if not
 * enough keypoints are visible.
 */
function getPrimaryAngle(pose: Pose, motion: RepMotionDefinition): number | null {
  // Try the primary side first
  const j1 = getKeypoint(pose, motion.joint1);
  const j2 = getKeypoint(pose, motion.joint2);
  const j3 = getKeypoint(pose, motion.joint3);

  if (isKeyPointVisible(j1) && isKeyPointVisible(j2) && isKeyPointVisible(j3)) {
    return calculateAngle(j1!, j2!, j3!);
  }

  // Fall back to the alternate (other-side) trio
  if (motion.altJoint1 && motion.altJoint2 && motion.altJoint3) {
    const a1 = getKeypoint(pose, motion.altJoint1);
    const a2 = getKeypoint(pose, motion.altJoint2);
    const a3 = getKeypoint(pose, motion.altJoint3);

    if (isKeyPointVisible(a1) && isKeyPointVisible(a2) && isKeyPointVisible(a3)) {
      return calculateAngle(a1!, a2!, a3!);
    }
  }

  return null;
}

/**
 * Determine whether the current angle is in the "rest" zone or the
 * "contracted" zone for the given exercise.
 */
function angleInRestZone(angle: number, motion: RepMotionDefinition): boolean {
  if (motion.invertDirection) {
    return angle < motion.restThreshold;
  }
  return angle > motion.restThreshold;
}

function angleInContractedZone(angle: number, motion: RepMotionDefinition): boolean {
  if (motion.invertDirection) {
    return angle > motion.contractedThreshold;
  }
  return angle < motion.contractedThreshold;
}

// ────────────────────────────────────────────────────────────────
// Public API
// ────────────────────────────────────────────────────────────────

/**
 * Validate form for a given exercise based on current pose
 */
export function validateExerciseForm(
  pose: Pose,
  exerciseType: ExerciseType,
  strictness: 'easy' | 'medium' | 'hard' = 'medium'
): FormValidationResult {
  const exercise = getExerciseDefinition(exerciseType);
  const issues: FormIssue[] = [];
  let totalScore = 100;
  const recommendations: string[] = [];

  // Check each angle requirement
  for (const angleCheck of exercise.keyAngleChecks) {
    const joint1 = getKeypoint(pose, angleCheck.joint1);
    const joint2 = getKeypoint(pose, angleCheck.joint2);
    const joint3 = getKeypoint(pose, angleCheck.joint3);

    // All keypoints must be visible
    if (
      !isKeyPointVisible(joint1) ||
      !isKeyPointVisible(joint2) ||
      !isKeyPointVisible(joint3)
    ) {
      continue; // Skip if keypoints not detected
    }

    const angle = calculateAngle(joint1!, joint2!, joint3!);

    // Check if angle is within acceptable range
    if (angle < angleCheck.min || angle > angleCheck.max) {
      const penalty = angleCheck.importance === 'critical' ? 20 : angleCheck.importance === 'important' ? 10 : 5;
      totalScore -= penalty;

      // Determine severity based on strictness
      let severity: 'critical' | 'warning' | 'info' = 'warning';
      if (angleCheck.importance === 'critical' && strictness === 'hard') {
        severity = 'critical';
      }

      issues.push({
        timestamp: pose.timestamp,
        joint: angleCheck.joint2,
        angle,
        expected: { min: angleCheck.min, max: angleCheck.max },
        severity,
        suggestion: angleCheck.feedbackText,
      });

      recommendations.push(angleCheck.feedbackText);
    }
  }

  // Check for stable pose (enough visible keypoints)
  const visibleKeypoints = pose.keypoints.filter((kp) => kp.score > 0.3);
  if (visibleKeypoints.length < 8) {
    totalScore -= 5;
    recommendations.push('Adjust camera angle for better visibility');
  }

  // Ensure score is between 0-100
  const formScore = Math.max(0, Math.min(100, totalScore));
  const isGoodForm = formScore >= (strictness === 'hard' ? 80 : strictness === 'medium' ? 70 : 60);

  return {
    formScore,
    issues,
    isGoodForm,
    recommendations: [...new Set(recommendations)], // Deduplicate
  };
}

/**
 * Detect if a rep is starting, mid-rep, or completing.
 *
 * Uses a proper angle-based state machine rather than generic movement:
 *
 *   rest  ──(angle enters contracted zone)──▶  contracting
 *   contracting  ──(angle fully in contracted zone for N frames)──▶  contracted
 *   contracted  ──(angle starts returning to rest zone)──▶  returning
 *   returning  ──(angle back in rest zone for N frames)──▶  completing  →  rest
 *
 * A rep is only completed when the FULL cycle is observed.
 */
export function detectRepPhase(
  currentPose: Pose,
  exerciseType: ExerciseType,
  _minRepDuration: number = 500 // kept for API compat but unused now
): {
  phase: 'idle' | 'starting' | 'in_progress' | 'completing';
  repInProgress: boolean;
  confidence: number;
} {
  const motion = REP_MOTION[exerciseType];

  // Plank or unknown exercise — no rep detection
  if (!motion) {
    return { phase: 'idle', repInProgress: false, confidence: 0 };
  }

  // Get or initialize state
  let state = repDetectionStates.get(exerciseType);
  if (!state) {
    state = {
      motionPhase: 'rest',
      reachedContracted: false,
      smoothedAngle: null,
      repStartTime: 0,
      repPoses: [],
      phaseFrameCount: 0,
      lastRepCompletedAt: 0,
    };
    repDetectionStates.set(exerciseType, state);
  }

  // Measure the primary joint angle
  const rawAngle = getPrimaryAngle(currentPose, motion);
  if (rawAngle === null) {
    // Not enough keypoints visible — keep existing state, don't change phase
    return {
      phase: state.motionPhase === 'rest' ? 'idle' : 'in_progress',
      repInProgress: state.motionPhase !== 'rest',
      confidence: 0.3,
    };
  }

  // Apply exponential moving average to smooth out frame-to-frame jitter
  if (state.smoothedAngle === null) {
    state.smoothedAngle = rawAngle;
  } else {
    state.smoothedAngle = ANGLE_SMOOTHING * rawAngle + (1 - ANGLE_SMOOTHING) * state.smoothedAngle;
  }
  const angle = state.smoothedAngle;

  const inRestZone = angleInRestZone(angle, motion);
  const inContractedZone = angleInContractedZone(angle, motion);
  const now = currentPose.timestamp;

  let resultPhase: 'idle' | 'starting' | 'in_progress' | 'completing' = 'idle';
  let confidence = 0;

  // ── State machine transitions ──────────────────────────────────
  switch (state.motionPhase) {
    case 'rest':
      if (!inRestZone) {
        // User has started leaving the rest position
        state.motionPhase = 'contracting';
        state.reachedContracted = false;
        state.repStartTime = now;
        state.repPoses = [currentPose];
        state.phaseFrameCount = 1;
        resultPhase = 'starting';
        confidence = 0.5;
      } else {
        resultPhase = 'idle';
        confidence = 0;
      }
      break;

    case 'contracting':
      state.repPoses.push(currentPose);
      if (inContractedZone) {
        state.phaseFrameCount++;
        if (state.phaseFrameCount >= MIN_PHASE_FRAMES) {
          // Confirmed in contracted position
          state.motionPhase = 'contracted';
          state.reachedContracted = true;
          state.phaseFrameCount = 0;
          resultPhase = 'in_progress';
          confidence = 0.7;
        } else {
          resultPhase = 'in_progress';
          confidence = 0.5;
        }
      } else if (inRestZone) {
        // Went back to rest without reaching contracted — false start
        state.motionPhase = 'rest';
        state.repPoses = [];
        state.phaseFrameCount = 0;
        resultPhase = 'idle';
        confidence = 0;
      } else {
        // In between — still travelling toward contracted
        state.phaseFrameCount = 0; // reset contracted-frame count
        resultPhase = 'in_progress';
        confidence = 0.5;
      }
      break;

    case 'contracted':
      state.repPoses.push(currentPose);
      if (!inContractedZone) {
        // Starting to return to rest
        state.motionPhase = 'returning';
        state.phaseFrameCount = 0;
        resultPhase = 'in_progress';
        confidence = 0.8;
      } else {
        // Still in contracted position (holding the bottom)
        resultPhase = 'in_progress';
        confidence = 0.7;
      }
      break;

    case 'returning':
      state.repPoses.push(currentPose);
      if (inRestZone) {
        state.phaseFrameCount++;
        if (state.phaseFrameCount >= MIN_PHASE_FRAMES) {
          // ✅ Full rep completed: rest → contracted → rest
          const cooldownOk = (now - state.lastRepCompletedAt) > MIN_REP_COOLDOWN_MS;
          if (state.reachedContracted && cooldownOk) {
            state.lastRepCompletedAt = now;
            resultPhase = 'completing';
            confidence = 0.95;
          } else {
            resultPhase = 'idle';
            confidence = 0;
          }
          // Reset for next rep
          state.motionPhase = 'rest';
          state.reachedContracted = false;
          state.phaseFrameCount = 0;
        } else {
          resultPhase = 'in_progress';
          confidence = 0.8;
        }
      } else if (inContractedZone) {
        // Went back to contracted — another dip (e.g. partial rep, or bounce)
        state.motionPhase = 'contracted';
        state.phaseFrameCount = 0;
        resultPhase = 'in_progress';
        confidence = 0.6;
      } else {
        // Still in transit
        state.phaseFrameCount = 0;
        resultPhase = 'in_progress';
        confidence = 0.7;
      }
      break;
  }

  return {
    phase: resultPhase,
    repInProgress: state.motionPhase !== 'rest',
    confidence,
  };
}

/**
 * Finalize a rep and return rep data
 */
export function finalizeRep(
  exerciseType: ExerciseType,
  isValid: boolean
): RepData | null {
  const state = repDetectionStates.get(exerciseType);
  if (!state || state.repPoses.length === 0) {
    return null;
  }

  const poses = state.repPoses;

  const repData: RepData = {
    id: `rep_${Date.now()}`,
    exerciseType,
    poses,
    startTime: poses[0].timestamp,
    endTime: poses[poses.length - 1].timestamp,
    durationMs: poses[poses.length - 1].timestamp - poses[0].timestamp,
    formScore: calculateAverageFormScore(poses, exerciseType),
    isValid,
    formIssues: aggregateFormIssues(poses, exerciseType),
  };

  // Clear collected poses (state machine phase is already reset in detectRepPhase)
  state.repPoses = [];

  return repData;
}

/**
 * Calculate average form score across all poses in a rep
 */
export function calculateAverageFormScore(poses: Pose[], exerciseType: ExerciseType): number {
  if (poses.length === 0) return 0;

  const scores = poses.map((pose) => {
    const validation = validateExerciseForm(pose, exerciseType);
    return validation.formScore;
  });

  return scores.reduce((a, b) => a + b, 0) / scores.length;
}

/**
 * Aggregate form issues across all poses in a rep
 */
export function aggregateFormIssues(poses: Pose[], exerciseType: ExerciseType): FormIssue[] {
  const issueMap = new Map<string, FormIssue>();

  poses.forEach((pose) => {
    const validation = validateExerciseForm(pose, exerciseType);
    validation.issues.forEach((issue) => {
      const key = issue.joint;
      if (!issueMap.has(key) || issue.severity === 'critical') {
        issueMap.set(key, issue);
      }
    });
  });

  return Array.from(issueMap.values());
}

/**
 * Calculate movement difference between two poses
 */
function calculatePoseMovement(pose1: Pose, pose2: Pose): number {
  let totalMovement = 0;
  let count = 0;

  pose1.keypoints.forEach((kp1) => {
    const kp2 = pose2.keypoints.find((kp) => kp.name === kp1.name);
    if (kp2 && isKeyPointVisible(kp1) && isKeyPointVisible(kp2)) {
      const distance = calculateDistance(kp1, kp2);
      totalMovement += distance;
      count++;
    }
  });

  return count > 0 ? totalMovement / count : 0;
}

/**
 * Reset all rep detection states
 */
export function resetRepDetection(): void {
  repDetectionStates.clear();
}

/**
 * Get rep detection state for debugging
 */
export function getRepDetectionState(exerciseType: ExerciseType): RepDetectionState | undefined {
  return repDetectionStates.get(exerciseType);
}
