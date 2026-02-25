'use client';

import dynamic from 'next/dynamic';

// Dynamically import the workout content with SSR disabled.
const WorkoutContent = dynamic(() => import('./workout-content'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading workout...</p>
      </div>
    </div>
  ),
});

export default function WorkoutPage() {
  return <WorkoutContent />;
}
