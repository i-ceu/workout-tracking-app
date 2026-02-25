'use client';

import { RepData, FormIssue } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface RepAnalysisProps {
  rep: RepData;
}

export function RepAnalysis({ rep }: RepAnalysisProps) {
  const formScoreColor =
    rep.formScore >= 80 ? 'text-green-600' : rep.formScore >= 60 ? 'text-yellow-600' : 'text-red-600';

  const formScoreBgColor =
    rep.formScore >= 80 ? 'bg-green-100' : rep.formScore >= 60 ? 'bg-yellow-100' : 'bg-red-100';

  return (
    <div className="space-y-4">
      {/* Form Score Card */}
      <Card className={`border-2 ${formScoreBgColor}`}>
        <CardHeader>
          <CardTitle>Form Score</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className={`text-5xl font-bold ${formScoreColor}`}>{Math.round(rep.formScore)}%</div>
            <div className="text-right">
              <div className={`text-sm font-semibold ${formScoreColor}`}>
                {rep.formScore >= 80
                  ? '✓ Excellent form'
                  : rep.formScore >= 60
                    ? '⚠ Good effort'
                    : '✗ Form needs work'}
              </div>
              <div className="text-xs text-gray-600 mt-2">{rep.durationMs}ms duration</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Rep Stats */}
      <Card>
        <CardHeader>
          <CardTitle>Rep Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-gray-600">Exercise</div>
              <div className="text-lg font-semibold capitalize">{rep.exerciseType}</div>
            </div>
            <div>
              <div className="text-sm text-gray-600">Status</div>
              <div className="text-lg font-semibold">{rep.isValid ? '✓ Valid' : '✗ Invalid'}</div>
            </div>
            <div>
              <div className="text-sm text-gray-600">Duration</div>
              <div className="text-lg font-semibold">{(rep.durationMs / 1000).toFixed(2)}s</div>
            </div>
            <div>
              <div className="text-sm text-gray-600">Poses Tracked</div>
              <div className="text-lg font-semibold">{rep.poses.length}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Form Issues */}
      {rep.formIssues.length > 0 && (
        <Card className="border-l-4 border-red-500">
          <CardHeader>
            <CardTitle className="text-red-600">Form Issues</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {rep.formIssues.map((issue, idx) => (
                <div key={idx} className="p-3 bg-red-50 rounded-lg border border-red-200">
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">⚠️</span>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900">{issue.joint}</h4>
                      <p className="text-sm text-gray-700 mt-1">{issue.suggestion}</p>
                      <div className="text-xs text-gray-500 mt-2">
                        Angle: <span className="font-mono">{Math.round(issue.angle)}°</span> (expected:{' '}
                        <span className="font-mono">
                          {issue.expected.min}° - {issue.expected.max}°
                        </span>
                        )
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Angle Data */}
      {rep.bestAngle && (
        <Card>
          <CardHeader>
            <CardTitle>Angle Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {rep.bestAngle && (
                <div>
                  <div className="text-sm text-gray-600">Best Angle</div>
                  <div className="text-lg font-semibold text-green-600">
                    {rep.bestAngle.jointPair}: {Math.round(rep.bestAngle.angle)}°
                  </div>
                </div>
              )}
              {rep.worstAngle && (
                <div>
                  <div className="text-sm text-gray-600">Needs Work</div>
                  <div className="text-lg font-semibold text-orange-600">
                    {rep.worstAngle.jointPair}: {Math.round(rep.worstAngle.angle)}°
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recommendations */}
      <Card className="border-l-4 border-blue-500 bg-blue-50">
        <CardHeader>
          <CardTitle className="text-blue-900">Tips for Next Rep</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {rep.formIssues.length === 0 ? (
              <li className="text-green-700 font-semibold">✓ Keep up the great form!</li>
            ) : (
              rep.formIssues.map((issue, idx) => (
                <li key={idx} className="text-sm text-blue-900 flex gap-2">
                  <span>→</span>
                  <span>{issue.suggestion}</span>
                </li>
              ))
            )}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
