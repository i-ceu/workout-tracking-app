'use client';

import { FormIssue } from '@/lib/types';
import { useEffect, useState } from 'react';

interface FormFeedbackOverlayProps {
  formScore: number; // 0-100
  issues: FormIssue[];
  isGoodForm: boolean;
  recommendations: string[];
  visible?: boolean;
}

export function FormFeedbackOverlay({
  formScore,
  issues,
  isGoodForm,
  recommendations,
  visible = true,
}: FormFeedbackOverlayProps) {
  const [displayedIssues, setDisplayedIssues] = useState<FormIssue[]>([]);

  // Show only critical issues, or first issue if none critical
  useEffect(() => {
    const criticalIssues = issues.filter((i) => i.severity === 'critical');
    setDisplayedIssues(criticalIssues.length > 0 ? criticalIssues : issues.slice(0, 2));
  }, [issues]);

  if (!visible) {
    return null;
  }

  // Color based on form score
  const scoreColor =
    formScore >= 80 ? 'bg-green-500' : formScore >= 60 ? 'bg-yellow-500' : 'bg-red-500';
  const scoreTextColor =
    formScore >= 80 ? 'text-green-500' : formScore >= 60 ? 'text-yellow-500' : 'text-red-500';

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4">
      {/* Top: Form Score */}
      <div className="self-end">
        <div className="bg-black/60 backdrop-blur rounded-lg p-4 text-white space-y-2">
          <div className="text-sm font-semibold">Form Score</div>
          <div className="flex items-center gap-3">
            <div className="relative w-24 h-24">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="8" />
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="none"
                  stroke={scoreColor}
                  strokeWidth="8"
                  strokeDasharray={`${(formScore / 100) * 282.7} 282.7`}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className={`text-2xl font-bold ${scoreTextColor}`}>
                  {Math.round(formScore)}
                </span>
              </div>
            </div>
          </div>
          {isGoodForm && <div className="text-xs text-green-300">✓ Good Form!</div>}
        </div>
      </div>

      {/* Bottom: Issues and Recommendations */}
      {displayedIssues.length > 0 && (
        <div className="self-start">
          <div className="bg-black/60 backdrop-blur rounded-lg p-3 text-white space-y-2 max-w-xs">
            {displayedIssues.map((issue, idx) => (
              <div key={idx} className="text-sm">
                <div className="flex items-start gap-2">
                  <span className={issue.severity === 'critical' ? 'text-red-400' : 'text-yellow-400'}>
                    {issue.severity === 'critical' ? '⚠️' : '⚡'}
                  </span>
                  <div>
                    <div className="font-semibold">{issue.joint}</div>
                    <div className="text-xs text-gray-300">{issue.suggestion}</div>
                    <div className="text-xs text-gray-400">
                      Angle: {Math.round(issue.angle)}° (expected: {issue.expected.min}-{issue.expected.max}°)
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Center: Recommendations */}
      {recommendations.length > 0 && (
        <div className="self-center absolute bottom-20">
          <div className="bg-blue-600/80 backdrop-blur text-white px-4 py-2 rounded-full text-sm font-semibold animate-pulse">
            {recommendations[0]}
          </div>
        </div>
      )}
    </div>
  );
}
