import { useCallback, useRef, useState, useEffect } from 'react';
import { Pose, FormIssue } from '@/lib/types';
import { validateExerciseForm } from '@/lib/services/form-validator';
import { ExerciseType } from '@/lib/types';
import {
  giveFeedback,
  giveMotivation,
  announceRep,
  stopSpeech,
  setAudioSettings,
  getAudioSettings,
} from '@/lib/services/audio-feedback';

interface UseFeedbackOptions {
  exerciseType: ExerciseType | null;
  enabled?: boolean;
  strictness?: 'easy' | 'medium' | 'hard';
  audioEnabled?: boolean;
}

interface UseFeedbackResult {
  formScore: number;
  formIssues: FormIssue[];
  isGoodForm: boolean;
  recommendations: string[];
  lastFeedbackTime: number;
  feedbackFrequency: number; // milliseconds between feedback
  setAudioEnabled: (enabled: boolean) => void;
}

export function useFeedback(options: UseFeedbackOptions = {}): UseFeedbackResult {
  const {
    exerciseType,
    enabled = true,
    strictness = 'medium',
    audioEnabled = true,
  } = options;

  const [formScore, setFormScore] = useState(0);
  const [formIssues, setFormIssues] = useState<FormIssue[]>([]);
  const [isGoodForm, setIsGoodForm] = useState(false);
  const [recommendations, setRecommendations] = useState<string[]>([]);
  const lastFeedbackTimeRef = useRef(0);
  const feedbackFrequency = 2000; // Give feedback every 2 seconds

  // Initialize audio
  useEffect(() => {
    setAudioSettings({
      enabled: audioEnabled,
      volume: 0.7,
      speechRate: 1.0,
    });
  }, [audioEnabled]);

  // Validate pose and provide feedback
  const validateAndFeedback = useCallback(
    async (pose: Pose) => {
      if (!enabled || !exerciseType) {
        return;
      }

      const validation = validateExerciseForm(pose, exerciseType, strictness);

      setFormScore(validation.formScore);
      setFormIssues(validation.issues);
      setIsGoodForm(validation.isGoodForm);
      setRecommendations(validation.recommendations);

      // Provide audio feedback at regular intervals
      const now = Date.now();
      if (now - lastFeedbackTimeRef.current > feedbackFrequency && audioEnabled) {
        lastFeedbackTimeRef.current = now;

        if (validation.issues.length > 0) {
          // Give form correction feedback
          await giveFeedback(validation.issues, {
            enabled: audioEnabled,
            volume: 0.7,
            speechRate: 1.0,
          });
        } else if (validation.formScore > 80) {
          // Give motivational feedback for good form
          await giveMotivation({
            enabled: audioEnabled,
            volume: 0.7,
            speechRate: 1.0,
          });
        }
      }
    },
    [enabled, exerciseType, strictness, audioEnabled, feedbackFrequency]
  );

  const setAudioEnabledCallback = useCallback((enabled: boolean) => {
    setAudioSettings({
      enabled,
      volume: 0.7,
      speechRate: 1.0,
    });
  }, []);

  return {
    formScore,
    formIssues,
    isGoodForm,
    recommendations,
    lastFeedbackTime: lastFeedbackTimeRef.current,
    feedbackFrequency,
    setAudioEnabled: setAudioEnabledCallback,
  };
}
