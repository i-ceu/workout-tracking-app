'use client';

import { useEffect, useRef, useState } from 'react';
import { Pose } from '@/lib/types';
import { useCamera } from '@/lib/hooks/use-camera';
import { usePoseDetection } from '@/lib/hooks/use-pose-detection';
import { drawSkeleton, clearCanvas } from '@/lib/services/skeleton-renderer';

interface CameraViewProps {
  onPoseDetected?: (pose: Pose) => void;
  showSkeleton?: boolean;
  showStats?: boolean;
  mirrorVideo?: boolean;
}

export function CameraView({
  onPoseDetected,
  showSkeleton = true,
  showStats = true,
  mirrorVideo = true,
}: CameraViewProps) {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);

  // Lower resolution = faster inference. MoveNet internally resizes to
  // 192×192 so anything above ~480px is wasted GPU work.
  const { videoRef, isReady, error: cameraError, fps, captureFrame } = useCamera({
    width: 480,
    height: 360,
    facingMode: 'user',
  });

  const {
    currentPose,
    isDetecting,
    isModelLoading,
    modelLoadProgress,
    modelLoadStatus,
    error: poseError,
    inferenceTime,
    startDetection,
    stopDetection,
  } = usePoseDetection({
    enabled: isReady,
    // FPS auto-selected: 12 on mobile, 24 on desktop
    minConfidence: 0.25,
    processFrame: (pose) => {
      onPoseDetected?.(pose);

      // Draw skeleton overlay
      if (showSkeleton && overlayCanvasRef.current && videoRef.current) {
        const ctx = overlayCanvasRef.current.getContext('2d');
        if (ctx) {
          overlayCanvasRef.current.width = videoRef.current.videoWidth;
          overlayCanvasRef.current.height = videoRef.current.videoHeight;

          clearCanvas(ctx, overlayCanvasRef.current.width, overlayCanvasRef.current.height);
          drawSkeleton(ctx, pose, {
            keypointRadius: 5,
            lineWidth: 3,
            minConfidence: 0.25,
            glowEnabled: true,
            glowIntensity: 8,
          });
        }
      }
    },
  });

  // Start detection when video is ready
  useEffect(() => {
    if (isReady && videoRef.current) {
      startDetection(videoRef.current);
    }

    return () => stopDetection();
  }, [isReady, startDetection, stopDetection]);

  // Track camera permission state reactively
  useEffect(() => {
    let permStatus: PermissionStatus | null = null;

    navigator.permissions
      .query({ name: 'camera' as PermissionName })
      .then((result) => {
        permStatus = result;
        // Map states: 'granted' → true, 'denied' → false, 'prompt' → null (unknown)
        setHasPermission(
          result.state === 'granted' ? true : result.state === 'denied' ? false : null
        );

        // Listen for permission changes (e.g. user taps Allow/Deny in the browser prompt)
        result.onchange = () => {
          setHasPermission(
            result.state === 'granted' ? true : result.state === 'denied' ? false : null
          );
        };
      })
      .catch(() => {
        // Permissions API not supported — rely on getUserMedia result instead
        setHasPermission(null);
      });

    return () => {
      if (permStatus) permStatus.onchange = null;
    };
  }, []);

  // If the camera stream is ready, the user clearly granted permission
  useEffect(() => {
    if (isReady) {
      setHasPermission(true);
    }
  }, [isReady]);

  const error = cameraError || poseError;
  const showLoadingOverlay = !isReady || isModelLoading;

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
      {/* Status Indicator */}
      {showStats && (
        <div className="absolute top-4 left-4 z-10 bg-black/50 text-white p-3 rounded-lg text-sm font-mono">
          <div>Status: {isReady ? 'Ready' : 'Loading...'}</div>
          <div>FPS: {fps}</div>
          <div>Inference: {inferenceTime.toFixed(1)}ms</div>
          {currentPose && <div>Keypoints: {currentPose.keypoints.length}</div>}
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="absolute top-4 right-4 z-10 bg-red-500/80 text-white p-4 rounded-lg max-w-xs">
          <p className="font-semibold">Error</p>
          <p className="text-sm">{error.message}</p>
        </div>
      )}

      {/* Permission Request */}
      {hasPermission === false && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black z-20">
          <div className="bg-red-600 text-white p-6 rounded-lg text-center max-w-sm">
            <h2 className="text-xl font-bold mb-2">Camera Permission Required</h2>
            <p className="mb-4">WorkoutAI needs camera access to detect your exercise form.</p>
            <p className="text-sm text-gray-200">Please allow camera access in your browser settings.</p>
          </div>
        </div>
      )}

      {/* Video Element */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`absolute inset-0 w-full h-full object-cover ${mirrorVideo ? 'scale-x-[-1]' : ''
          }`}
        style={{ display: isReady ? 'block' : 'none' }}
      />

      {/* Skeleton Overlay Canvas */}
      {showSkeleton && (
        <canvas
          ref={overlayCanvasRef}
          className={`absolute inset-0 w-full h-full ${mirrorVideo ? 'scale-x-[-1]' : ''}`}
          style={{ display: isReady ? 'block' : 'none' }}
        />
      )}

      {/* Loading State — now with progress bar */}
      {showLoadingOverlay && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20">
          <div className="text-center max-w-xs px-6">
            {/* Pulsing icon */}
            <div className="mb-6">
              <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center animate-pulse">
                <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              </div>
            </div>

            {/* Status text */}
            <p className="text-white text-lg font-semibold mb-2">
              {!isReady ? 'Starting camera...' : modelLoadStatus}
            </p>
            <p className="text-gray-400 text-xs mb-4">
              {!isReady
                ? 'Please allow camera access when prompted'
                : 'This only takes a moment'}
            </p>

            {/* Progress bar */}
            {isReady && (
              <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${modelLoadProgress}%` }}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
