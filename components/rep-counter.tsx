'use client';

import { useEffect, useRef, useState } from 'react';
import { Pose, ExerciseType } from '@/lib/types';
import { detectRepPhase, finalizeRep } from '@/lib/services/form-validator';
import { announceRep, giveMotivation } from '@/lib/services/audio-feedback';

interface RepCounterProps {
  currentPose: Pose | null;
  exerciseType: ExerciseType | null;
  targetReps: number;
  onRepCompleted?: (repCount: number) => void;
  onRepStarted?: () => void;
  audioEnabled?: boolean;
}

export function RepCounter({
  currentPose,
  exerciseType,
  targetReps,
  onRepCompleted,
  onRepStarted,
  audioEnabled = true,
}: RepCounterProps) {
  const [repCount, setRepCount] = useState(0);
  const [isInRep, setIsInRep] = useState(false);
  const lastPhaseRef = useRef<string>('idle');
  const repStartedRef = useRef(false);

  useEffect(() => {
    if (!currentPose || !exerciseType) return;

    const { phase, repInProgress } = detectRepPhase(currentPose, exerciseType);

    // Rep just started (transitioned from idle → starting/in_progress)
    if (!repStartedRef.current && phase === 'starting') {
      repStartedRef.current = true;
      setIsInRep(true);
      onRepStarted?.();
    }

    // Rep just completed (phase transitioned to 'completing')
    if (lastPhaseRef.current !== 'completing' && phase === 'completing') {
      const repData = finalizeRep(exerciseType, true);
      if (repData) {
        const newCount = repCount + 1;
        setRepCount(newCount);
        repStartedRef.current = false;
        setIsInRep(false);
        onRepCompleted?.(newCount);

        // Announce rep
        if (audioEnabled) {
          announceRep(newCount);
        }

        // Motivational feedback every 3 reps
        if (newCount % 3 === 0 && audioEnabled) {
          setTimeout(() => {
            giveMotivation();
          }, 500);
        }
      }
    }

    // If we went back to idle without completing (false start), reset
    if (phase === 'idle' && repStartedRef.current) {
      setIsInRep(false);
      repStartedRef.current = false;
    }

    lastPhaseRef.current = phase;
  }, [currentPose, exerciseType, repCount, onRepCompleted, onRepStarted, audioEnabled]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="text-center">
        <div className="text-6xl font-bold text-white">{repCount}</div>
        <div className="text-sm text-gray-300">
          {repCount} / {targetReps}
        </div>
      </div>

      {isInRep && (
        <div className="animate-pulse">
          <div className="w-3 h-3 bg-green-500 rounded-full"></div>
        </div>
      )}

      {repCount >= targetReps && (
        <div className="text-lg font-bold text-green-400">✓ Target Reached!</div>
      )}
    </div>
  );
}
