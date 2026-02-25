import { useEffect, useRef, useState, useCallback } from 'react';

interface CameraOptions {
  width?: number;
  height?: number;
  facingMode?: 'user' | 'environment';
  targetFps?: number;
}

interface UseCameraResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  isReady: boolean;
  error: Error | null;
  frameCount: number;
  fps: number;
  captureFrame: () => ImageData | null;
  toggleCamera: () => Promise<void>;
  stopCamera: () => void;
}

export function useCamera(options: CameraOptions = {}): UseCameraResult {
  const {
    width = 640,
    height = 480,
    facingMode = 'user',
    targetFps = 30,
  } = options;

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [frameCount, setFrameCount] = useState(0);
  const [fps, setFps] = useState(0);
  const fpsTimerRef = useRef<number>(0);
  const frameCounterRef = useRef({ count: 0, lastTime: Date.now() });

  // Start camera stream
  useEffect(() => {
    async function startCamera() {
      try {
        setError(null);
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: width },
            height: { ideal: height },
            facingMode,
          },
          audio: false,
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          streamRef.current = stream;

          // Wait for video to be ready
          await new Promise<void>((resolve) => {
            const onLoadedMetadata = () => {
              videoRef.current?.removeEventListener('loadedmetadata', onLoadedMetadata);
              setIsReady(true);
              resolve();
            };
            videoRef.current!.addEventListener('loadedmetadata', onLoadedMetadata);
          });
        }
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Camera access failed');
        setError(error);
        console.error('[WorkoutAI] Camera error:', error);
      }
    }

    startCamera();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [width, height, facingMode]);

  // Calculate FPS
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const timeDiff = now - frameCounterRef.current.lastTime;
      const calculatedFps = Math.round((frameCounterRef.current.count * 1000) / timeDiff);
      setFps(calculatedFps);
      frameCounterRef.current = { count: 0, lastTime: now };
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Capture frame from video
  const captureFrame = useCallback((): ImageData | null => {
    if (!videoRef.current || !canvasRef.current || !isReady) {
      return null;
    }

    try {
      const ctx = canvasRef.current.getContext('2d');
      if (!ctx) return null;

      // Set canvas size to match video
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;

      // Draw video frame to canvas (mirror it for front camera)
      ctx.scale(-1, 1);
      ctx.drawImage(videoRef.current, -canvasRef.current.width, 0);
      ctx.scale(-1, 1); // Reset scale

      // Get image data
      const imageData = ctx.getImageData(
        0,
        0,
        canvasRef.current.width,
        canvasRef.current.height
      );

      // Update FPS counter
      frameCounterRef.current.count++;
      setFrameCount((prev) => prev + 1);

      return imageData;
    } catch (err) {
      console.error('[WorkoutAI] Frame capture error:', err);
      return null;
    }
  }, [isReady]);

  // Toggle camera on/off
  const toggleCamera = useCallback(async () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.enabled = !track.enabled;
      });
    }
  }, []);

  // Stop camera
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setIsReady(false);
    }
  }, []);

  return {
    videoRef,
    canvasRef,
    isReady,
    error,
    frameCount,
    fps,
    captureFrame,
    toggleCamera,
    stopCamera,
  };
}
