'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pose, ExerciseType } from '@/lib/types';
import { CameraView } from '@/components/camera-view';
import { FormFeedbackOverlay } from '@/components/form-feedback-overlay';
import { RepCounter } from '@/components/rep-counter';
import { useWorkoutStore } from '@/lib/store/workout-store';
import { useAuth } from '@/lib/context/auth-context';
import { useFeedback } from '@/lib/hooks/use-feedback';
import { validateExerciseForm } from '@/lib/services/form-validator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type WorkoutPhase = 'setup' | 'exercise' | 'rest' | 'summary';

const EXERCISES = [
    { id: 'pushup' as ExerciseType, name: 'Push-Up', icon: '💪' },
    { id: 'squat' as ExerciseType, name: 'Squat', icon: '🦵' },
    { id: 'pullup' as ExerciseType, name: 'Pull-Up', icon: '⬆️' },
    { id: 'lunge' as ExerciseType, name: 'Lunge', icon: '↗️' },
    { id: 'plank' as ExerciseType, name: 'Plank', icon: '📏' },
    { id: 'crunch' as ExerciseType, name: 'Crunch', icon: '📍' },
];

export default function WorkoutContent() {
    const { user } = useAuth();
    const router = useRouter();
    const [phase, setPhase] = useState<WorkoutPhase>('setup');
    const [selectedExercise, setSelectedExercise] = useState<ExerciseType | null>(null);
    const [targetReps, setTargetReps] = useState(10);
    const [currentPose, setCurrentPose] = useState<Pose | null>(null);
    const [audioEnabled, setAudioEnabled] = useState(true);

    const { formScore, formIssues, isGoodForm, recommendations, setAudioEnabled: setFeedbackAudio } =
        useFeedback({
            exerciseType: selectedExercise,
            enabled: phase === 'exercise',
            strictness: 'medium',
            audioEnabled,
        });

    const {
        currentSession,
        currentSet,
        repCounter,
        startSession,
        startSet,
        endSet,
        endSession,
        resetWorkout,
        getTotalReps,
        getAverageFormScore,
    } = useWorkoutStore();

    // Redirect if not authenticated
    useEffect(() => {
        if (!user) {
            router.push('/login');
        }
    }, [user, router]);

    const handleStartWorkout = () => {
        startSession();
        setPhase('exercise');
    };

    const handleSelectExercise = (exercise: ExerciseType) => {
        setSelectedExercise(exercise);
        startSet(exercise, targetReps);
        setPhase('exercise');
    };

    const handleEndSet = () => {
        endSet();
        setSelectedExercise(null);
        setPhase('setup');
    };

    const handleFinishWorkout = () => {
        endSession();
        setPhase('summary');
    };

    const handleReturnHome = () => {
        resetWorkout();
        router.push('/');
    };

    const handlePoseDetected = (pose: Pose) => {
        setCurrentPose(pose);
        if (selectedExercise) {
            const validation = validateExerciseForm(pose, selectedExercise, 'medium');
            repCounter.formScore && validation.formScore;
        }
    };

    const handleRepCompleted = (repCount: number) => {
        // Rep data is already stored in the workout store
    };

    if (!user) {
        return null;
    }

    return (
        <div className="w-full h-screen flex overflow-hidden">
            {/* Main Camera View */}
            {phase === 'exercise' && selectedExercise ? (
                <div className="flex-1 relative">
                    <CameraView
                        onPoseDetected={handlePoseDetected}
                        showSkeleton={true}
                        showStats={false}
                    />

                    {/* Form Feedback Overlay */}
                    <FormFeedbackOverlay
                        formScore={formScore}
                        issues={formIssues}
                        isGoodForm={isGoodForm}
                        recommendations={recommendations}
                        visible={phase === 'exercise'}
                    />

                    {/* Rep Counter - Center */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="text-center">
                            <RepCounter
                                currentPose={currentPose}
                                exerciseType={selectedExercise}
                                targetReps={currentSet?.targetReps || 10}
                                onRepCompleted={handleRepCompleted}
                                audioEnabled={audioEnabled}
                            />
                        </div>
                    </div>

                    {/* Exercise Info - Top Left HUD */}
                    <div className="absolute top-4 left-4 z-10">
                        <div className="bg-black/50 backdrop-blur-md rounded-xl px-4 py-3 text-white space-y-1">
                            <div className="text-sm font-bold tracking-wide uppercase opacity-70">
                                {EXERCISES.find((e) => e.id === selectedExercise)?.icon}{' '}
                                {EXERCISES.find((e) => e.id === selectedExercise)?.name}
                            </div>
                            <div className="flex items-baseline gap-3">
                                <span className="text-xs opacity-60">Reps</span>
                                <span className="text-lg font-bold tabular-nums">
                                    {currentSet?.completedReps || 0}
                                    <span className="text-xs opacity-50"> / {currentSet?.targetReps || 0}</span>
                                </span>
                            </div>
                            <div className="flex items-baseline gap-3">
                                <span className="text-xs opacity-60">Form</span>
                                <span className={`text-lg font-bold tabular-nums ${repCounter.formScore >= 80 ? 'text-green-400' :
                                        repCounter.formScore >= 60 ? 'text-yellow-400' : 'text-red-400'
                                    }`}>
                                    {Math.round(repCounter.formScore)}%
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Session Stats - Bottom Left HUD */}
                    <div className="absolute bottom-20 left-4 z-10">
                        <div className="bg-black/50 backdrop-blur-md rounded-xl px-4 py-3 text-white text-xs space-y-1">
                            <div className="font-semibold text-[10px] uppercase tracking-wider opacity-60 mb-1">Session</div>
                            <div className="flex justify-between gap-6">
                                <span className="opacity-60">Total Reps</span>
                                <span className="font-bold tabular-nums">{getTotalReps()}</span>
                            </div>
                            <div className="flex justify-between gap-6">
                                <span className="opacity-60">Avg Form</span>
                                <span className="font-bold tabular-nums text-green-400">{Math.round(getAverageFormScore())}%</span>
                            </div>
                            <div className="flex justify-between gap-6">
                                <span className="opacity-60">Time</span>
                                <span className="font-bold tabular-nums">
                                    {currentSession
                                        ? Math.floor((Date.now() - currentSession.startTime) / 1000)
                                        : 0}s
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Keypoints - Bottom Right HUD */}
                    {currentPose && (
                        <div className="absolute bottom-20 right-4 z-10">
                            <div className="bg-black/50 backdrop-blur-md rounded-xl px-4 py-3 text-white text-xs space-y-1 max-h-40 overflow-y-auto">
                                <div className="font-semibold text-[10px] uppercase tracking-wider opacity-60 mb-1">Keypoints</div>
                                {currentPose.keypoints.slice(0, 8).map((kp) => (
                                    <div key={kp.name} className="flex justify-between gap-4">
                                        <span className="opacity-60 truncate">{kp.name}</span>
                                        <span className={`font-bold tabular-nums ${kp.score >= 0.7 ? 'text-green-400' :
                                                kp.score >= 0.4 ? 'text-yellow-400' : 'text-red-400'
                                            }`}>
                                            {Math.round(kp.score * 100)}%
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Overlay Controls */}
                    <div className="absolute bottom-4 left-4 right-4 z-20 flex gap-2">
                        <Button
                            onClick={() => {
                                setAudioEnabled(!audioEnabled);
                                setFeedbackAudio(!audioEnabled);
                            }}
                            variant="outline"
                            className={`${audioEnabled ? 'bg-green-600/80 hover:bg-green-700/80' : 'bg-gray-600/80 hover:bg-gray-700/80'} backdrop-blur-md border-white/20 text-white`}
                        >
                            {audioEnabled ? '🔊' : '🔇'}
                        </Button>
                        <Button
                            onClick={handleEndSet}
                            variant="destructive"
                            className="flex-1 bg-red-600/80 hover:bg-red-700/80 backdrop-blur-md border-white/20"
                        >
                            End Set
                        </Button>
                        <Button
                            onClick={handleFinishWorkout}
                            variant="outline"
                            className="flex-1 bg-white/10 hover:bg-white/20 backdrop-blur-md border-white/20 text-white"
                        >
                            Finish Workout
                        </Button>
                    </div>
                </div>
            ) : phase === 'summary' ? (
                // Workout Summary
                <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100 p-4">
                    <Card className="w-full max-w-md">
                        <CardHeader className="text-center">
                            <CardTitle className="text-3xl">Workout Complete!</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="bg-blue-50 p-4 rounded-lg space-y-2">
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Total Reps:</span>
                                    <span className="font-bold text-lg">{getTotalReps()}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Average Form Score:</span>
                                    <span className="font-bold text-lg text-green-600">
                                        {Math.round(getAverageFormScore())}%
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Duration:</span>
                                    <span className="font-bold text-lg">
                                        {currentSession
                                            ? Math.floor((Date.now() - currentSession.startTime) / 1000)
                                            : 0}
                                        s
                                    </span>
                                </div>
                            </div>

                            <Button
                                onClick={handleReturnHome}
                                className="w-full bg-blue-600 hover:bg-blue-700"
                            >
                                Return Home
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            ) : (
                // Exercise Selection
                <div className="flex-1 bg-gradient-to-br from-blue-50 to-blue-100 p-6 overflow-y-auto">
                    <div className="max-w-4xl mx-auto">
                        <h1 className="text-3xl font-bold mb-2">Select Exercise</h1>
                        <p className="text-gray-600 mb-8">Choose an exercise to begin tracking your form.</p>

                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                            {EXERCISES.map((exercise) => (
                                <button
                                    key={exercise.id}
                                    onClick={() => handleSelectExercise(exercise.id)}
                                    className="p-4 bg-white rounded-lg border-2 border-gray-200 hover:border-blue-500 transition cursor-pointer hover:shadow-lg"
                                >
                                    <div className="text-3xl mb-2">{exercise.icon}</div>
                                    <h3 className="font-semibold text-gray-900">{exercise.name}</h3>
                                </button>
                            ))}
                        </div>

                        {/* Rep Target Setting */}
                        <Card className="mb-6">
                            <CardHeader>
                                <CardTitle>Set Target Reps</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center gap-4">
                                    <input
                                        type="range"
                                        min="1"
                                        max="50"
                                        value={targetReps}
                                        onChange={(e) => setTargetReps(parseInt(e.target.value))}
                                        className="flex-1"
                                    />
                                    <span className="text-2xl font-bold w-12 text-center">{targetReps}</span>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Session Control */}
                        {!currentSession ? (
                            <Button
                                onClick={handleStartWorkout}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-6 text-lg"
                            >
                                Start New Workout
                            </Button>
                        ) : (
                            <Button
                                onClick={() => router.push('/')}
                                variant="outline"
                            >
                                Return Home
                            </Button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
