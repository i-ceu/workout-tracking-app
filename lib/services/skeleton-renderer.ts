import { Pose, Keypoint } from '@/lib/types';

// ── Body Part Colors ──────────────────────────────────────────────────
// Each body region gets its own color for easy visual identification
const BODY_PART_COLORS = {
  head: '#A78BFA',      // Purple — face/head
  shoulders: '#60A5FA', // Blue — shoulder line
  leftArm: '#34D399',   // Green — left arm
  rightArm: '#F472B6',  // Pink — right arm
  torso: '#FBBF24',     // Amber — torso
  leftLeg: '#2DD4BF',   // Teal — left leg
  rightLeg: '#FB923C',  // Orange — right leg
};

// ── Skeleton Connections (grouped by body part) ───────────────────────
interface Connection {
  from: string;
  to: string;
  color: string;
  bodyPart: string;
}

const SKELETON_CONNECTIONS: Connection[] = [
  // Head
  { from: 'left_eye', to: 'nose', color: BODY_PART_COLORS.head, bodyPart: 'head' },
  { from: 'right_eye', to: 'nose', color: BODY_PART_COLORS.head, bodyPart: 'head' },
  { from: 'left_eye', to: 'left_ear', color: BODY_PART_COLORS.head, bodyPart: 'head' },
  { from: 'right_eye', to: 'right_ear', color: BODY_PART_COLORS.head, bodyPart: 'head' },

  // Shoulders
  { from: 'left_shoulder', to: 'right_shoulder', color: BODY_PART_COLORS.shoulders, bodyPart: 'shoulders' },

  // Left Arm
  { from: 'left_shoulder', to: 'left_elbow', color: BODY_PART_COLORS.leftArm, bodyPart: 'leftArm' },
  { from: 'left_elbow', to: 'left_wrist', color: BODY_PART_COLORS.leftArm, bodyPart: 'leftArm' },

  // Right Arm
  { from: 'right_shoulder', to: 'right_elbow', color: BODY_PART_COLORS.rightArm, bodyPart: 'rightArm' },
  { from: 'right_elbow', to: 'right_wrist', color: BODY_PART_COLORS.rightArm, bodyPart: 'rightArm' },

  // Torso
  { from: 'left_shoulder', to: 'left_hip', color: BODY_PART_COLORS.torso, bodyPart: 'torso' },
  { from: 'right_shoulder', to: 'right_hip', color: BODY_PART_COLORS.torso, bodyPart: 'torso' },
  { from: 'left_hip', to: 'right_hip', color: BODY_PART_COLORS.torso, bodyPart: 'torso' },

  // Left Leg
  { from: 'left_hip', to: 'left_knee', color: BODY_PART_COLORS.leftLeg, bodyPart: 'leftLeg' },
  { from: 'left_knee', to: 'left_ankle', color: BODY_PART_COLORS.leftLeg, bodyPart: 'leftLeg' },

  // Right Leg
  { from: 'right_hip', to: 'right_knee', color: BODY_PART_COLORS.rightLeg, bodyPart: 'rightLeg' },
  { from: 'right_knee', to: 'right_ankle', color: BODY_PART_COLORS.rightLeg, bodyPart: 'rightLeg' },
];

// Map each keypoint to its body-part color
const KEYPOINT_COLOR_MAP: Record<string, string> = {
  nose: BODY_PART_COLORS.head,
  left_eye: BODY_PART_COLORS.head,
  right_eye: BODY_PART_COLORS.head,
  left_ear: BODY_PART_COLORS.head,
  right_ear: BODY_PART_COLORS.head,
  left_shoulder: BODY_PART_COLORS.leftArm,
  right_shoulder: BODY_PART_COLORS.rightArm,
  left_elbow: BODY_PART_COLORS.leftArm,
  right_elbow: BODY_PART_COLORS.rightArm,
  left_wrist: BODY_PART_COLORS.leftArm,
  right_wrist: BODY_PART_COLORS.rightArm,
  left_hip: BODY_PART_COLORS.leftLeg,
  right_hip: BODY_PART_COLORS.rightLeg,
  left_knee: BODY_PART_COLORS.leftLeg,
  right_knee: BODY_PART_COLORS.rightLeg,
  left_ankle: BODY_PART_COLORS.leftLeg,
  right_ankle: BODY_PART_COLORS.rightLeg,
};

// ── Render Options ────────────────────────────────────────────────────
interface SkeletonRenderOptions {
  keypointRadius?: number;
  lineWidth?: number;
  minConfidence?: number;
  showLabels?: boolean;
  colorScheme?: 'default' | 'heat' | 'form-feedback';
  highlightedJoints?: string[];
  glowEnabled?: boolean;
  glowIntensity?: number;
}

// ── Main Draw Function ────────────────────────────────────────────────
export function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  options: SkeletonRenderOptions = {}
): void {
  const {
    keypointRadius = 6,
    lineWidth = 4,
    minConfidence = 0.3,
    showLabels = false,
    colorScheme = 'default',
    highlightedJoints = [],
    glowEnabled = true,
    glowIntensity = 12,
  } = options;

  // Build keypoint map for fast lookup
  const keypointMap = new Map<string, Keypoint>();
  pose.keypoints.forEach((kp) => {
    if (kp.score > minConfidence) {
      keypointMap.set(kp.name, kp);
    }
  });

  // ── 1. Draw connections (bones) ──────────────────────────────────
  SKELETON_CONNECTIONS.forEach((conn) => {
    const startKp = keypointMap.get(conn.from);
    const endKp = keypointMap.get(conn.to);

    if (!startKp || !endKp) return;

    const color = resolveConnectionColor(conn, colorScheme, startKp.score, endKp.score);
    const avgConfidence = (startKp.score + endKp.score) / 2;

    // Outer glow layer
    if (glowEnabled) {
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = glowIntensity;
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth + 2;
      ctx.globalAlpha = 0.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startKp.x, startKp.y);
      ctx.lineTo(endKp.x, endKp.y);
      ctx.stroke();
      ctx.restore();
    }

    // Main bone line
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.globalAlpha = Math.max(0.6, avgConfidence);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(startKp.x, startKp.y);
    ctx.lineTo(endKp.x, endKp.y);
    ctx.stroke();
    ctx.restore();
  });

  // ── 2. Draw keypoints (joints) ──────────────────────────────────
  pose.keypoints.forEach((keypoint) => {
    if (keypoint.score <= minConfidence) return;

    const isHighlighted = highlightedJoints.includes(keypoint.name);
    const color = resolveKeypointColor(keypoint, colorScheme, isHighlighted);
    const isJoint = isMainJoint(keypoint.name);
    const radius = isJoint ? keypointRadius : keypointRadius * 0.6;

    // Glow behind the joint
    if (glowEnabled) {
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = glowIntensity * 1.5;
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(keypoint.x, keypoint.y, radius + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Outer ring (border)
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.globalAlpha = Math.max(0.5, keypoint.score);
    ctx.beginPath();
    ctx.arc(keypoint.x, keypoint.y, radius + 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Filled core
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = Math.max(0.7, keypoint.score);
    ctx.beginPath();
    ctx.arc(keypoint.x, keypoint.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Highlighted joint effect (pulsing red ring)
    if (isHighlighted) {
      ctx.save();
      ctx.strokeStyle = '#FF3333';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#FF3333';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(keypoint.x, keypoint.y, radius + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Optional: draw label
    if (showLabels) {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px Inter, Arial, sans-serif';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 3;
      ctx.fillText(keypoint.name, keypoint.x + radius + 4, keypoint.y + 3);
      ctx.restore();
    }
  });
}

// ── Pose Overlay (background + skeleton + text) ────────────────────
export function drawPoseOverlay(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  canvasWidth: number,
  canvasHeight: number,
  overlayText?: string[],
  options: SkeletonRenderOptions = {}
): void {
  // Light semi-transparent backdrop
  ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  drawSkeleton(ctx, pose, options);

  // Overlay text
  if (overlayText && overlayText.length > 0) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px Inter, Arial, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 1;

    overlayText.forEach((text, index) => {
      ctx.fillText(text, 12, 32 + index * 26);
    });
    ctx.restore();
  }
}

// ── Form Feedback Overlay (score bar + issues) ─────────────────────
export function drawFormFeedback(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  feedback: {
    formScore: number;
    issues: { joint: string; message: string }[];
  },
  canvasWidth: number,
  canvasHeight: number
): void {
  const barHeight = 10;
  const barWidth = 220;
  const barX = canvasWidth - barWidth - 16;
  const barY = 14;

  // Panel background
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.beginPath();
  ctx.roundRect(barX - 10, barY - 8, barWidth + 20, barHeight + 38, 8);
  ctx.fill();

  // Label
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px Inter, Arial, sans-serif';
  ctx.fillText(`Form Score: ${Math.round(feedback.formScore)}%`, barX, barY + 12);

  // Bar background
  ctx.fillStyle = '#333333';
  ctx.beginPath();
  ctx.roundRect(barX, barY + 18, barWidth, barHeight, 5);
  ctx.fill();

  // Bar fill (gradient)
  const scoreColor =
    feedback.formScore > 75 ? '#34D399' : feedback.formScore > 50 ? '#FBBF24' : '#EF4444';
  const grad = ctx.createLinearGradient(barX, 0, barX + barWidth, 0);
  grad.addColorStop(0, scoreColor);
  grad.addColorStop(1, adjustBrightness(scoreColor, -30));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(barX, barY + 18, (barWidth * feedback.formScore) / 100, barHeight, 5);
  ctx.fill();

  ctx.restore();

  // Issues at bottom
  if (feedback.issues.length > 0) {
    ctx.save();
    ctx.font = 'bold 13px Inter, Arial, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 3;

    feedback.issues.slice(0, 3).forEach((issue, index) => {
      const y = canvasHeight - 16 - index * 28;

      // Background pill
      ctx.fillStyle = 'rgba(239, 68, 68, 0.7)';
      const textWidth = ctx.measureText(`⚠ ${issue.joint}: ${issue.message}`).width;
      ctx.beginPath();
      ctx.roundRect(8, y - 16, textWidth + 16, 24, 6);
      ctx.fill();

      // Text
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`⚠ ${issue.joint}: ${issue.message}`, 16, y);
    });
    ctx.restore();
  }
}

// ── Angle annotation near a joint ──────────────────────────────────
export function drawAngleAnnotation(
  ctx: CanvasRenderingContext2D,
  center: Keypoint,
  angle: number,
  isIssue: boolean = false
): void {
  const color = isIssue ? '#EF4444' : '#34D399';

  ctx.save();
  // Background pill
  const text = `${Math.round(angle)}°`;
  ctx.font = 'bold 13px Inter, Arial, sans-serif';
  const textWidth = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  ctx.roundRect(center.x + 10, center.y - 22, textWidth + 10, 20, 4);
  ctx.fill();

  // Text
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 6;
  ctx.fillText(text, center.x + 15, center.y - 7);
  ctx.restore();
}

// ── Clear canvas ───────────────────────────────────────────────────
export function clearCanvas(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.clearRect(0, 0, width, height);
}

// ── Helpers ────────────────────────────────────────────────────────

/** Return the colour for a bone connection based on the chosen scheme. */
function resolveConnectionColor(
  conn: Connection,
  colorScheme: string,
  startScore: number,
  endScore: number
): string {
  if (colorScheme === 'heat') {
    const avg = (startScore + endScore) / 2;
    if (avg < 0.3) return '#EF4444';
    if (avg < 0.5) return '#F97316';
    if (avg < 0.7) return '#FBBF24';
    return '#34D399';
  }
  if (colorScheme === 'form-feedback') {
    const avg = (startScore + endScore) / 2;
    return avg > 0.7 ? '#34D399' : '#F97316';
  }
  // default: body-part color
  return conn.color;
}

/** Return the colour for a keypoint based on the chosen scheme. */
function resolveKeypointColor(
  kp: Keypoint,
  colorScheme: string,
  isHighlighted: boolean
): string {
  if (isHighlighted) return '#FF3333';

  if (colorScheme === 'heat') {
    if (kp.score < 0.3) return '#EF4444';
    if (kp.score < 0.5) return '#F97316';
    if (kp.score < 0.7) return '#FBBF24';
    return '#34D399';
  }
  if (colorScheme === 'form-feedback') {
    return kp.score > 0.7 ? '#34D399' : '#F97316';
  }
  // default: per-body-part
  return KEYPOINT_COLOR_MAP[kp.name] ?? '#60A5FA';
}

/** Major joints get bigger dots than facial landmarks. */
function isMainJoint(name: string): boolean {
  return [
    'left_shoulder', 'right_shoulder',
    'left_elbow', 'right_elbow',
    'left_wrist', 'right_wrist',
    'left_hip', 'right_hip',
    'left_knee', 'right_knee',
    'left_ankle', 'right_ankle',
  ].includes(name);
}

/** Shift a hex colour's brightness by `amount` (negative = darker). */
function adjustBrightness(hex: string, amount: number): string {
  const r = Math.max(0, Math.min(255, parseInt(hex.slice(1, 3), 16) + amount));
  const g = Math.max(0, Math.min(255, parseInt(hex.slice(3, 5), 16) + amount));
  const b = Math.max(0, Math.min(255, parseInt(hex.slice(5, 7), 16) + amount));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}
