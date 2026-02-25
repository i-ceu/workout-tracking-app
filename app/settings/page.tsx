'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/context/auth-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';

export default function SettingsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [formStrictness, setFormStrictness] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [showStats, setShowStats] = useState(true);

  useEffect(() => {
    if (!user) {
      router.push('/login');
    }
  }, [user, router]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          <Link href="/">
            <Button variant="outline">← Back</Button>
          </Link>
        </div>

        {/* User Profile */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <div className="p-3 bg-gray-100 rounded text-gray-900">{user.displayName || 'Not set'}</div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <div className="p-3 bg-gray-100 rounded text-gray-900">{user.email}</div>
            </div>
          </CardContent>
        </Card>

        {/* Feedback Settings */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Feedback Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Audio Feedback */}
            <div className="border-b pb-6">
              <div className="flex items-center justify-between mb-2">
                <label className="font-medium text-gray-900">Audio Feedback</label>
                <button
                  onClick={() => setAudioEnabled(!audioEnabled)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    audioEnabled ? 'bg-green-500' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      audioEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-sm text-gray-600">
                {audioEnabled ? 'Voice feedback enabled' : 'Voice feedback disabled'}
              </p>
            </div>

            {/* Form Strictness */}
            <div>
              <label className="block font-medium text-gray-900 mb-3">Form Validation Strictness</label>
              <div className="space-y-2">
                {(['easy', 'medium', 'hard'] as const).map((level) => (
                  <label key={level} className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="strictness"
                      value={level}
                      checked={formStrictness === level}
                      onChange={(e) => setFormStrictness(e.target.value as typeof level)}
                      className="w-4 h-4"
                    />
                    <span className="capitalize font-medium text-gray-700">{level}</span>
                    <span className="text-sm text-gray-500">
                      {level === 'easy'
                        ? 'Minimal form requirements'
                        : level === 'medium'
                          ? 'Standard form requirements'
                          : 'Strict form requirements'}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Display Settings */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Display Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Show Skeleton */}
            <div className="flex items-center justify-between">
              <label className="font-medium text-gray-900">Show Pose Skeleton</label>
              <button
                onClick={() => setShowSkeleton(!showSkeleton)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  showSkeleton ? 'bg-blue-500' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    showSkeleton ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Show Stats */}
            <div className="flex items-center justify-between border-t pt-4">
              <label className="font-medium text-gray-900">Show Performance Stats</label>
              <button
                onClick={() => setShowStats(!showStats)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  showStats ? 'bg-blue-500' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    showStats ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </CardContent>
        </Card>

        {/* About */}
        <Card className="mb-6 bg-blue-50 border-blue-200">
          <CardHeader>
            <CardTitle>About WorkoutAI</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-gray-700">
            <p>
              <strong>Version:</strong> 1.0.0
            </p>
            <p>
              <strong>Technology:</strong> Next.js, TensorFlow.js, Firebase
            </p>
            <p>
              <strong>Features:</strong> Real-time pose detection, form validation, rep counting, voice feedback
            </p>
            <p className="text-xs text-gray-600 pt-2">
              WorkoutAI uses AI-powered pose detection to track your exercise form and provide real-time feedback.
              Always consult with a fitness professional before starting a new exercise program.
            </p>
          </CardContent>
        </Card>

        {/* Account Actions */}
        <Card className="border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="text-red-700">Account</CardTitle>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleLogout}
              className="w-full bg-red-600 hover:bg-red-700 text-white"
            >
              Sign Out
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
