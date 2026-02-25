import { FormIssue } from '@/lib/types';

interface AudioSettings {
  enabled: boolean;
  volume: number; // 0-1
  speechRate: number; // 0.5-2.0
}

const DEFAULT_SETTINGS: AudioSettings = {
  enabled: true,
  volume: 0.7,
  speechRate: 1.0,
};

let audioSettings = { ...DEFAULT_SETTINGS };
let synthesis: SpeechSynthesisUtterance | null = null;

// Motivational phrases
const MOTIVATIONAL_PHRASES = [
  'Great form!',
  'Keep it up!',
  'You\'re doing amazing!',
  'Perfect rep!',
  'Excellent work!',
  'Stay strong!',
];

// Form correction phrases
const FORM_CORRECTIONS: Record<string, string> = {
  'Keep your back straight': 'Keep your back straight',
  'Lower your hips more': 'Lower your hips more',
  'Bring your chest closer': 'Bring your chest closer',
  'Straighten your arms more': 'Straighten your arms more',
  'Keep your knees aligned': 'Keep your knees aligned',
  'Reduce hip sag': 'Reduce hip sag',
  'Adjust your arm position': 'Adjust your arm position',
};

/**
 * Speak text using Web Speech API
 */
export async function speak(text: string, settings: Partial<AudioSettings> = {}): Promise<void> {
  const mergedSettings = { ...audioSettings, ...settings };

  if (!mergedSettings.enabled || !window.speechSynthesis) {
    return;
  }

  // Cancel previous speech
  window.speechSynthesis.cancel();

  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = mergedSettings.speechRate;
    utterance.volume = mergedSettings.volume;

    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();

    window.speechSynthesis.speak(utterance);
  });
}

/**
 * Provide form correction audio feedback
 */
export async function giveFeedback(issues: FormIssue[], settings: Partial<AudioSettings> = {}): Promise<void> {
  const mergedSettings = { ...audioSettings, ...settings };

  if (!mergedSettings.enabled) {
    return;
  }

  // Get critical issues first
  const criticalIssues = issues.filter((i) => i.severity === 'critical');
  const feedbackIssues = criticalIssues.length > 0 ? criticalIssues : issues.slice(0, 1);

  if (feedbackIssues.length === 0) {
    return;
  }

  const feedbackText = feedbackIssues.map((issue) => issue.suggestion).join('. And then ');
  await speak(feedbackText, mergedSettings);
}

/**
 * Give motivational feedback
 */
export async function giveMotivation(settings: Partial<AudioSettings> = {}): Promise<void> {
  const phrase = MOTIVATIONAL_PHRASES[Math.floor(Math.random() * MOTIVATIONAL_PHRASES.length)];
  await speak(phrase, settings);
}

/**
 * Rep count audio announcement
 */
export async function announceRep(count: number, settings: Partial<AudioSettings> = {}): Promise<void> {
  const text = count === 1 ? 'One rep' : `${count} reps`;
  await speak(text, settings);
}

/**
 * Play set completion audio
 */
export async function announceSetComplete(reps: number, settings: Partial<AudioSettings> = {}): Promise<void> {
  const text = `Set complete. ${reps} reps finished. Great work!`;
  await speak(text, settings);
}

/**
 * Play form reminder
 */
export async function reminderFormCheck(settings: Partial<AudioSettings> = {}): Promise<void> {
  await speak('Check your form', settings);
}

/**
 * Update audio settings
 */
export function setAudioSettings(settings: Partial<AudioSettings>): void {
  audioSettings = { ...audioSettings, ...settings };
}

/**
 * Get current audio settings
 */
export function getAudioSettings(): AudioSettings {
  return { ...audioSettings };
}

/**
 * Stop current speech
 */
export function stopSpeech(): void {
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Check if Speech Synthesis is supported
 */
export function isSpeechSynthesisSupported(): boolean {
  return 'speechSynthesis' in window;
}

/**
 * Get available voices
 */
export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (!window.speechSynthesis) {
    return [];
  }
  return window.speechSynthesis.getVoices();
}

/**
 * Set voice for speech synthesis
 */
export function setVoice(voice: SpeechSynthesisVoice): void {
  audioSettings = {
    ...audioSettings,
  };
}
