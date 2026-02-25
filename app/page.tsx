'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/context/auth-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { signOut } from 'firebase/auth';
import { auth, isDemoMode } from '@/lib/firebase';

export default function HomePage() {
  const { user, loading, isDemoMode: authDemoMode } = useAuth();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  async function handleLogout() {
    try {
      setIsSigningOut(true);
      if (!authDemoMode && auth) {
        await signOut(auth);
      }
      router.push('/login');
    } catch (error) {
      console.error('Logout failed:', error);
      setIsSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 p-4">
      {authDemoMode && (
        <div className="fixed top-0 left-0 right-0 mt-8 bg-amber-500 text-white py-2 px-4 text-center text-sm font-medium z-50">
          Demo Mode: Running without Firebase. Test the camera and AI form detection features.
        </div>
      )}
      <div className={`max-w-4xl mx-auto ${authDemoMode ? 'pt-12' : ''}`}>
        {/* Header */}
        <div className="flex justify-between items-center mb-8 pt-4">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">WorkoutAI</h1>
            <p className="text-gray-600">AI-Powered Form Detection</p>
          </div>
          <Button
            onClick={handleLogout}
            disabled={isSigningOut}
            variant="outline"
            className="text-red-600 border-red-600 hover:bg-red-50"
          >
            {isSigningOut ? 'Signing Out...' : 'Sign Out'}
          </Button>
        </div>

        {/* Welcome Section */}
        <Card className="mb-6 bg-white border-2 border-blue-200">
          <CardHeader>
            <CardTitle className="text-2xl">Welcome, {user.displayName}!</CardTitle>
          </CardHeader>
          <CardContent className="text-gray-600">
            <p>Get instant feedback on your exercise form using AI-powered pose detection.</p>
          </CardContent>
        </Card>

        {/* Main Actions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Start Workout Card */}
          <Card className="bg-white hover:shadow-lg transition cursor-pointer" onClick={() => router.push('/workout')}>
            <CardHeader>
              <CardTitle className="text-xl flex items-center gap-2">
                <span className="text-2xl">🏋️</span>
                Start Workout
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 mb-4">Begin a new workout session with form detection and real-time feedback.</p>
              <Button className="w-full bg-blue-600 hover:bg-blue-700">
                Start Now
              </Button>
            </CardContent>
          </Card>

          {/* Workout History Card */}
          <Card className="bg-white hover:shadow-lg transition cursor-pointer" onClick={() => router.push('/history')}>
            <CardHeader>
              <CardTitle className="text-xl flex items-center gap-2">
                <span className="text-2xl">📊</span>
                Workout History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 mb-4">Review your past workouts and track your progress over time.</p>
              <Button variant="outline" className="w-full">
                View History
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Features Section */}
        <Card className="bg-white">
          <CardHeader>
            <CardTitle>Key Features</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-blue-50 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2">Real-Time Feedback</h3>
                <p className="text-sm text-gray-700">Get instant visual and audio feedback on your exercise form.</p>
              </div>
              <div className="p-4 bg-blue-50 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2">Form Validation</h3>
                <p className="text-sm text-gray-700">Track proper joint angles and movement ranges for each exercise.</p>
              </div>
              <div className="p-4 bg-blue-50 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2">Progress Tracking</h3>
                <p className="text-sm text-gray-700">Monitor your improvement with detailed form scores and statistics.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
