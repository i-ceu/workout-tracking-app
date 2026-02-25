// Shim for @mediapipe/pose
// This package is browser-only and loaded via side effects.
// This shim provides an empty export to satisfy Turbopack's static analysis.
// The actual @mediapipe/pose module will be loaded at runtime via the CDN
// by @tensorflow-models/pose-detection when BlazePose is used.
// Since we use MoveNet (not BlazePose), this shim is safe.
export const Pose = {};
export default {};
