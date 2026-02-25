'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/context/auth-context';
import { getWorkoutHistory, getExerciseStats } from '@/lib/services/cloud-storage';
import { WorkoutHistory, ExerciseType } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';

const EXERCISE_ICONS: Record<ExerciseType, string> = {
  pushup: '💪',
  squat: '🦵',
  pullup: '⬆️',
  lunge: '↗️',
  plank: '📏',
  crunch: '📍',
};

export default function HistoryPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [history, setHistory] = useState<WorkoutHistory | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedExercise, setSelectedExercise] = useState<ExerciseType | null>(null);
  const [exerciseStats, setExerciseStats] = useState<any>(null);

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }

    loadHistory();
  }, [user, router]);

  async function loadHistory() {
    try {
      const data = await getWorkoutHistory(user!.uid);
      setHistory(data);
    } catch (error) {
      console.error('Failed to load history:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSelectExercise(exercise: ExerciseType) {
    setSelectedExercise(exercise);
    try {
      const stats = await getExerciseStats(user!.uid, exercise);
      setExerciseStats(stats);
    } catch (error) {
      console.error('Failed to load exercise stats:', error);
    }
  }

  if (!user) {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading history...</p>
        </div>
      </div>
    );
  }

  if (!history) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 p-4">
        <div className="max-w-4xl mx-auto">
          <Link href="/">
            <Button variant="outline" className="mb-6">← Back Home</Button>
          </Link>
          <div className="text-center">
            <h1 className="text-3xl font-bold mb-2">No Workouts Yet</h1>
            <p className="text-gray-600">Start your first workout to see your progress!</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">Workout History</h1>
            <p className="text-gray-600">Track your progress and improvements</p>
          </div>
          <Link href="/">
            <Button className="bg-blue-600 hover:bg-blue-700">← Back Home</Button>
          </Link>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card className="bg-white">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="text-4xl font-bold text-blue-600">{history.totalWorkouts}</div>
                <div className="text-sm text-gray-600 mt-2">Total Workouts</div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="text-4xl font-bold text-green-600">{history.totalReps}</div>
                <div className="text-sm text-gray-600 mt-2">Total Reps</div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="text-4xl font-bold text-purple-600">{Math.round(history.averageFormScore)}%</div>
                <div className="text-sm text-gray-600 mt-2">Average Form Score</div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="text-2xl">
                  {history.lastWorkoutDate ? new Date(history.lastWorkoutDate).toLocaleDateString() : 'Never'}
                </div>
                <div className="text-sm text-gray-600 mt-2">Last Workout</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Exercise Stats */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Exercise Statistics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-6">
              {Object.entries(EXERCISE_ICONS).map(([exercise, icon]) => (
                <button
                  key={exercise}
                  onClick={() => handleSelectExercise(exercise as ExerciseType)}
                  className={`p-4 rounded-lg text-center transition ${
                    selectedExercise === exercise
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <div className="text-3xl mb-2">{icon}</div>
                  <div className="text-xs font-semibold">{exercise}</div>
                </button>
              ))}
            </div>

            {selectedExercise && exerciseStats && (
              <div className="bg-blue-50 p-4 rounded-lg space-y-2">
                <h3 className="font-bold text-lg mb-4">{selectedExercise} Statistics</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <div className="text-2xl font-bold text-blue-600">{exerciseStats.totalSessions}</div>
                    <div className="text-sm text-gray-600">Sessions</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-green-600">{exerciseStats.totalReps}</div>
                    <div className="text-sm text-gray-600">Total Reps</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-purple-600">{Math.round(exerciseStats.avgFormScore)}%</div>
                    <div className="text-sm text-gray-600">Avg Form</div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Workouts */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Workouts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {history.sessions.slice(0, 5).map((session) => (
                <div key={session.id} className="border-l-4 border-blue-500 pl-4 py-2 hover:bg-gray-50 rounded transition">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-semibold text-gray-900">
                        {session.sets.map((s) => s.exerciseType).join(', ')}
                      </h4>
                      <p className="text-sm text-gray-600">
                        {new Date(session.startTime).toLocaleDateString()}{' '}
                        {new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-green-600">{Math.round(session.averageFormScore)}%</div>
                      <div className="text-sm text-gray-600">{session.totalReps} reps</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                    {session.sets.map((set, idx) => (
                      <div key={idx} className="bg-gray-100 p-2 rounded">
                        <div className="font-semibold text-gray-700">{EXERCISE_ICONS[set.exerciseType]} {set.exerciseType}</div>
                        <div className="text-gray-600">{set.completedReps} reps @ {Math.round(set.averageFormScore)}%</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
