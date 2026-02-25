'use client';

import { useEffect, useState } from 'react';
import { onInitProgress, isModelReady } from '@/lib/services/pose-detection';

/**
 * A slim, fixed-position progress bar that sits at the very top of whatever
 * container it's placed in. It subscribes to the global model-initialization
 * progress and auto-hides when loading is complete.
 */
export function ModelLoadingBar() {
    const [progress, setProgress] = useState(0);
    const [status, setStatus] = useState<string>('idle');
    const [visible, setVisible] = useState(!isModelReady());

    useEffect(() => {
        // If already loaded, don't show anything
        if (isModelReady()) {
            setVisible(false);
            return;
        }

        const unsubscribe = onInitProgress((st, pct) => {
            setStatus(st);
            setProgress(pct);

            if (st === 'ready') {
                // Keep visible briefly so the user sees "Ready!" before it fades
                setTimeout(() => setVisible(false), 1200);
            } else if (st === 'error') {
                // Keep showing so user knows something went wrong
            }
        });

        return unsubscribe;
    }, []);

    if (!visible) return null;

    const statusText = (() => {
        switch (status) {
            case 'checking_cache':
                return 'Checking local cache...';
            case 'loading_tf':
                return 'Loading AI engine...';
            case 'setting_backend':
                return 'Setting up GPU...';
            case 'loading_model':
                return progress < 50 ? 'Downloading pose model...' : 'Downloading pose model...';
            case 'warming_up':
                return 'Almost ready...';
            case 'ready':
                return 'AI model ready! ✓';
            case 'error':
                return 'Failed to load AI model';
            default:
                return 'Preparing AI model...';
        }
    })();

    const isComplete = status === 'ready';
    const isError = status === 'error';

    return (
        <div className="fixed top-0 left-0 right-0 z-[100]">
            {/* Progress bar */}
            <div className="h-1 bg-gray-200/30 w-full">
                <div
                    className={`h-full transition-all duration-500 ease-out ${isError
                            ? 'bg-red-500'
                            : isComplete
                                ? 'bg-green-500'
                                : 'bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 bg-[length:200%_100%] animate-shimmer'
                        }`}
                    style={{ width: `${progress}%` }}
                />
            </div>

            {/* Status label */}
            <div
                className={`flex items-center justify-center gap-2 py-1.5 px-4 text-xs font-medium transition-all duration-300 ${isError
                        ? 'bg-red-500/90 text-white'
                        : isComplete
                            ? 'bg-green-500/90 text-white'
                            : 'bg-black/70 backdrop-blur-sm text-white/90'
                    }`}
            >
                {!isComplete && !isError && (
                    <div className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                )}
                <span>{statusText}</span>
                {!isComplete && !isError && (
                    <span className="tabular-nums opacity-60">{Math.round(progress)}%</span>
                )}
            </div>
        </div>
    );
}
