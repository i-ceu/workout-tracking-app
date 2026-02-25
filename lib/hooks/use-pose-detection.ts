import { useEffect, useRef, useState, useCallback } from 'react';
import { Pose } from '@/lib/types';
import {
  detectPose,
  initializePoseDetection,
  disposePoseDetection,
  eagerLoadModel,
  onInitProgress,
  isModelReady,
} from '@/lib/services/pose-detection';

interface UsePoseDetectionOptions {
  enabled?: boolean;
  fps?: number;
  minConfidence?: number;
  processFrame?: (pose: Pose) => void;
  onError?: (error: Error) => void;
}

interface UsePoseDetectionResult {
  currentPose: Pose | null;
  isDetecting: boolean;
  isModelLoading: boolean;
  modelLoadProgress: number;
  modelLoadStatus: string;
  error: Error | null;
  frameCount: number;
  inferenceTime: number;
  startDetection: (videoElement: HTMLVideoElement) => void;
  stopDetection: () => void;
}

function isMobile(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
}

export function usePoseDetection(options: UsePoseDetectionOptions = {}): UsePoseDetectionResult {
  const {
    enabled = true,
    fps: userFps,
    minConfidence = 0.3,
    processFrame,
    onError,
  } = options;

  const fps = userFps ?? (isMobile() ? 12 : 24);

  const [currentPose, setCurrentPose] = useState<Pose | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isModelLoading, setIsModelLoading] = useState(!isModelReady());
  const [modelLoadProgress, setModelLoadProgress] = useState(isModelReady() ? 100 : 0);
  const [modelLoadStatus, setModelLoadStatus] = useState(isModelReady() ? 'Ready!' : 'Starting...');
  const [error, setError] = useState<Error | null>(null);
  const [frameCount, setFrameCount] = useState(0);
  const [inferenceTime, setInferenceTime] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const runningRef = useRef(false);
  const frameIntervalMs = 1000 / fps;

  const processFrameRef = useRef(processFrame);
  processFrameRef.current = processFrame;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  // ── Subscribe to model loading progress ──────────────────────
  useEffect(() => {
    // Ensure eager loading has started
    eagerLoadModel();

    const unsubscribe = onInitProgress((status, progress) => {
      setModelLoadProgress(progress);

      const statusMap: Record<string, string> = {
        checking_cache: 'Checking local cache...',
        loading_tf: 'Loading AI engine...',
        setting_backend: 'Setting up GPU...',
        loading_model: 'Downloading pose model...',
        warming_up: 'Warming up...',
        ready: 'Ready!',
        error: 'Failed to load',
      };

      setModelLoadStatus(statusMap[status] || 'Initializing...');

      if (status === 'ready') {
        setIsModelLoading(false);
      } else if (status === 'error') {
        setIsModelLoading(false);
      }
    });

    return () => {
      unsubscribe();
      // NOTE: We do NOT dispose detection globally here, because we want
      // the model to stay in memory for fast navigation between pages.
    };
  }, []);

  // ── Detection loop ────────────────────────────────────────────
  const loopAsync = useCallback(async () => {
    // Wait for model to be ready before starting the loop
    try {
      await initializePoseDetection();
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to initialize pose detection');
      setError(error);
      onErrorRef.current?.(error);
      return;
    }

    while (runningRef.current) {
      const video = videoRef.current;
      if (!video || !enabled) {
        await sleep(100);
        continue;
      }

      const start = performance.now();

      try {
        const result = await detectPose(video);

        if (result.poses.length > 0 && runningRef.current) {
          const pose = result.poses[0];

          const filteredPose: Pose = {
            ...pose,
            keypoints: pose.keypoints.filter((kp) => kp.score > minConfidence),
          };

          setCurrentPose(filteredPose);
          setInferenceTime(result.inferenceTime);
          setFrameCount((prev) => prev + 1);

          processFrameRef.current?.(filteredPose);
        }
      } catch (err) {
        if (!runningRef.current) break;
        const error = err instanceof Error ? err : new Error('Pose detection failed');
        setError(error);
        onErrorRef.current?.(error);
      }

      const elapsed = performance.now() - start;
      const waitTime = Math.max(0, frameIntervalMs - elapsed);
      if (waitTime > 0) {
        await sleep(waitTime);
      }
    }
  }, [enabled, minConfidence, frameIntervalMs]);

  const startDetection = useCallback(
    (video: HTMLVideoElement) => {
      videoRef.current = video;
      setIsDetecting(true);
      setError(null);
      runningRef.current = true;
      loopAsync();
    },
    [loopAsync]
  );

  const stopDetection = useCallback(() => {
    runningRef.current = false;
    videoRef.current = null;
    setIsDetecting(false);
  }, []);

  return {
    currentPose,
    isDetecting,
    isModelLoading,
    modelLoadProgress,
    modelLoadStatus,
    error,
    frameCount,
    inferenceTime,
    startDetection,
    stopDetection,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
