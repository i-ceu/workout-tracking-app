// NOTE: @tensorflow/tfjs and @tensorflow-models/pose-detection are imported
// dynamically (not at the top level) to avoid SSR crashes.
import { Pose, Keypoint, PoseDetectionResult } from '@/lib/types';
import { installModelCacheInterceptor, isModelCached } from './model-cache';

let detector: any = null;
let isInitializing = false;
let initPromise: Promise<void> | null = null;
let interceptorInstalled = false;

/** Track initialization progress for UI feedback */
type InitStatusType =
  | 'idle'
  | 'checking_cache'
  | 'loading_tf'
  | 'setting_backend'
  | 'loading_model'
  | 'warming_up'
  | 'ready'
  | 'error';

let _initStatus: InitStatusType = 'idle';
let _initProgress: number = 0;
let _onProgressCallbacks: Array<(status: InitStatusType, progress: number) => void> = [];

function notifyProgress() {
  _onProgressCallbacks.forEach((cb) => cb(_initStatus, _initProgress));
}

/** Subscribe to initialization progress updates */
export function onInitProgress(cb: (status: InitStatusType, progress: number) => void): () => void {
  _onProgressCallbacks.push(cb);
  // Immediately call with current state
  cb(_initStatus, _initProgress);
  return () => {
    _onProgressCallbacks = _onProgressCallbacks.filter((c) => c !== cb);
  };
}

export function getInitStatus(): { status: InitStatusType; progress: number } {
  return { status: _initStatus, progress: _initProgress };
}

export function isModelReady(): boolean {
  return detector !== null;
}

function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
}

// ── Initialize the pose detection model ────────────────────────
export async function initializePoseDetection(): Promise<void> {
  if (detector) return;
  if (isInitializing && initPromise) return initPromise;

  isInitializing = true;
  _initStatus = 'checking_cache';
  _initProgress = 2;
  notifyProgress();

  initPromise = (async () => {
    try {
      // ── Step 0: Install Cache Interceptor ───────────────────
      if (!interceptorInstalled) {
        installModelCacheInterceptor();
        interceptorInstalled = true;
      }

      const cached = await isModelCached();
      console.log(`[workoutai] Model files found in cache: ${cached}`);

      _initProgress = 5;
      notifyProgress();

      // ── Step 1: Load TensorFlow.js ─────────────────────────
      _initStatus = 'loading_tf';
      _initProgress = 10;
      notifyProgress();
      console.log('[workoutai] Loading TensorFlow.js...');

      const tf = await import('@tensorflow/tfjs');

      _initProgress = 25;
      notifyProgress();

      // ── Step 2: Set up backend ─────────────────────────────
      _initStatus = 'setting_backend';
      _initProgress = 30;
      notifyProgress();
      console.log('[workoutai] Setting up compute backend...');

      const mobile = isMobileDevice();
      let backendReady = false;

      if (mobile) {
        // Mobile: try WASM first (more reliable), then WebGL, then CPU
        for (const backend of ['wasm', 'webgl', 'cpu']) {
          try {
            if (backend === 'wasm') {
              try {
                const wasmBackend = await import('@tensorflow/tfjs-backend-wasm');
                if (wasmBackend.setWasmPaths) {
                  // Use a fixed version to ensure consistent caching
                  wasmBackend.setWasmPaths(
                    'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs-backend-wasm@4.14.0/dist/'
                  );
                }
              } catch {
                console.log('[workoutai] WASM backend not available, skipping');
                continue;
              }
            }
            await tf.setBackend(backend);
            await tf.ready();
            backendReady = true;
            console.log(`[workoutai] Using backend: ${backend}`);
            break;
          } catch {
            console.log(`[workoutai] Backend ${backend} failed, trying next...`);
            continue;
          }
        }
      } else {
        // Desktop: prefer WebGL
        try {
          await tf.setBackend('webgl');
          await tf.ready();
          backendReady = true;
        } catch {
          /* fallback below */
        }
      }

      if (!backendReady) {
        await tf.ready();
      }

      console.log('[workoutai] TensorFlow.js backend:', tf.getBackend());
      _initProgress = 45;
      notifyProgress();

      // ── Step 3: Load the model ─────────────────────────────
      _initStatus = 'loading_model';
      _initProgress = 50;
      notifyProgress();

      if (cached) {
        console.log('[workoutai] Loading model (should be matched by cache interceptor)...');
      } else {
        console.log('[workoutai] Downloading MoveNet model (will be cached by interceptor)...');
      }

      const poseDetection = await import('@tensorflow-models/pose-detection');

      _initProgress = 60;
      notifyProgress();

      const detectorConfig = {
        modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
      };

      detector = await poseDetection.createDetector(
        poseDetection.SupportedModels.MoveNet,
        detectorConfig
      );

      _initProgress = 85;
      notifyProgress();

      // ── Step 4: Warm-up inference ──────────────────────────
      _initStatus = 'warming_up';
      _initProgress = 90;
      notifyProgress();
      console.log('[workoutai] Running warm-up inference...');

      try {
        const warmupCanvas = document.createElement('canvas');
        warmupCanvas.width = 192;
        warmupCanvas.height = 192;
        const ctx = warmupCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#000';
          ctx.fillRect(0, 0, 192, 192);
          await detector.estimatePoses(warmupCanvas);
          await detector.estimatePoses(warmupCanvas);
        }
      } catch {
        // warm-up is best-effort
      }

      _initProgress = 100;
      _initStatus = 'ready';
      notifyProgress();
      console.log('[workoutai] Pose detection ready ✓');
    } catch (error) {
      _initStatus = 'error';
      notifyProgress();
      console.error('[workoutai] Failed to initialize pose detection:', error);
      throw error;
    } finally {
      isInitializing = false;
    }
  })();

  await initPromise;
}

// ── Eagerly start downloading the model ────────────────────────
let eagerLoadStarted = false;
export function eagerLoadModel(): void {
  if (eagerLoadStarted || typeof window === 'undefined') return;
  eagerLoadStarted = true;
  initializePoseDetection().catch(() => { });
}

// Map MoveNet keypoint indices to names
const KEYPOINT_NAMES = [
  'nose',
  'left_eye',
  'right_eye',
  'left_ear',
  'right_ear',
  'left_shoulder',
  'right_shoulder',
  'left_elbow',
  'right_elbow',
  'left_wrist',
  'right_wrist',
  'left_hip',
  'right_hip',
  'left_knee',
  'right_knee',
  'left_ankle',
  'right_ankle',
];

// Detect poses from a video element or canvas
export async function detectPose(
  input: HTMLVideoElement | HTMLCanvasElement | ImageData
): Promise<PoseDetectionResult> {
  if (!detector) {
    await initializePoseDetection();
  }

  const startTime = performance.now();

  try {
    const poses = await detector!.estimatePoses(input);
    const inferenceTime = performance.now() - startTime;

    const convertedPoses: Pose[] = poses.map((pose: any) => ({
      keypoints: pose.keypoints
        .map((kp: any, index: number) => ({
          x: kp.x || 0,
          y: kp.y || 0,
          score: kp.score || 0,
          name: kp.name || KEYPOINT_NAMES[index] || `keypoint_${index}`,
        }))
        .filter((kp: Keypoint) => kp.score > 0),
      score: pose.score || 0,
      timestamp: Date.now(),
    }));

    return { poses: convertedPoses, inferenceTime, frameNumber: 0 };
  } catch (error) {
    console.error('[workoutai] Pose detection error:', error);
    return { poses: [], inferenceTime: performance.now() - startTime, frameNumber: 0 };
  }
}

// ── Utility functions (unchanged) ──────────────────────────────

export function getKeypoint(pose: Pose, name: string): Keypoint | null {
  return pose.keypoints.find((kp) => kp.name === name) || null;
}

export function calculateAngle(p1: Keypoint, center: Keypoint, p2: Keypoint): number {
  const v1x = p1.x - center.x;
  const v1y = p1.y - center.y;
  const v2x = p2.x - center.x;
  const v2y = p2.y - center.y;
  const dot = v1x * v2x + v1y * v2y;
  const mag1 = Math.sqrt(v1x * v1x + v1y * v1y);
  const mag2 = Math.sqrt(v2x * v2x + v2y * v2y);
  if (mag1 === 0 || mag2 === 0) return 0;
  const cosAngle = dot / (mag1 * mag2);
  return (Math.acos(Math.max(-1, Math.min(1, cosAngle))) * 180) / Math.PI;
}

export function calculateDistance(p1: Keypoint, p2: Keypoint): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function getSegmentLength(pose: Pose, joint1Name: string, joint2Name: string): number {
  const joint1 = getKeypoint(pose, joint1Name);
  const joint2 = getKeypoint(pose, joint2Name);
  if (!joint1 || !joint2 || joint1.score < 0.3 || joint2.score < 0.3) return 0;
  return calculateDistance(joint1, joint2);
}

export function isKeyPointVisible(keypoint: Keypoint | null, minConfidence: number = 0.3): boolean {
  return keypoint !== null && keypoint.score > minConfidence;
}

export function normalizePose(pose: Pose): Pose {
  const ls = getKeypoint(pose, 'left_shoulder');
  const rs = getKeypoint(pose, 'right_shoulder');
  const lh = getKeypoint(pose, 'left_hip');
  const rh = getKeypoint(pose, 'right_hip');
  if (!ls || !rs || !lh || !rh) return pose;
  const torsoHeight = (calculateDistance(ls, lh) + calculateDistance(rs, rh)) / 2;
  if (torsoHeight === 0) return pose;
  return {
    ...pose,
    keypoints: pose.keypoints.map((kp) => ({ ...kp, x: kp.x / torsoHeight, y: kp.y / torsoHeight })),
  };
}

export function isPoseStable(pose: Pose, minKeypoints: number = 12): boolean {
  return pose.keypoints.filter((kp) => kp.score > 0.3).length >= minKeypoints;
}

export async function disposePoseDetection(): Promise<void> {
  if (detector) {
    detector.dispose();
    detector = null;
  }
}
