'use client';

import { useEffect, useState, useRef } from 'react';

/**
 * ModelPreloader - lives at Root Layout level.
 * 
 * Persistent top-bar that manages the AI model lifecycle.
 * Ensures the model starts loading immediately on mount and
 * stays cached for future visits.
 */
export function ModelPreloader() {
    const [progress, setProgress] = useState(0);
    const [statusText, setStatusText] = useState('Preparing AI model...');
    const [phase, setPhase] = useState<'loading' | 'ready' | 'error' | 'hidden'>('loading');
    const mountRef = useRef(false);

    useEffect(() => {
        // Prevent multiple initializations in dev/strict mode
        if (mountRef.current) return;
        mountRef.current = true;

        async function init() {
            try {
                const { eagerLoadModel, onInitProgress, isModelReady } = await import('@/lib/services/pose-detection');

                // If already ready when we check (e.g. navigation return)
                if (isModelReady()) {
                    setPhase('hidden');
                    return;
                }

                // Subscribe BEFORE triggering load
                onInitProgress((status, pct) => {
                    setProgress(pct);

                    const textMap: Record<string, string> = {
                        idle: 'Preparing AI model...',
                        checking_cache: 'Checking local cache...',
                        loading_tf: 'Loading AI engine...',
                        setting_backend: 'Setting up GPU...',
                        loading_model: 'Downloading pose model...',
                        warming_up: 'Almost ready...',
                        ready: 'AI model ready! ✓',
                        error: 'Failed to load AI model',
                    };

                    const text = textMap[status] || 'Preparing AI model...';
                    setStatusText(text);

                    if (status === 'ready') {
                        setPhase('ready');
                        setTimeout(() => setPhase('hidden'), 2000);
                    } else if (status === 'error') {
                        setPhase('error');
                    } else {
                        setPhase('loading');
                    }
                });

                // Kick off the load
                eagerLoadModel();
            } catch (err) {
                console.error('Failed to init preloader:', err);
                setPhase('error');
            }
        }

        init();
    }, []);

    if (phase === 'hidden') return null;

    const isComplete = phase === 'ready';
    const isError = phase === 'error';

    return (
        <div
            className="fixed top-0 left-0 right-0 z-[9999] pointer-events-none select-none"
            style={{ paddingTop: 'env(safe-area-inset-top)' }}
        >
            {/* Visual Bar */}
            <div className="h-1.5 w-full bg-gray-200/20 backdrop-blur-sm overflow-hidden">
                <div
                    className={`h-full transition-all duration-700 ease-out ${isError ? 'bg-red-500' : isComplete ? 'bg-green-500' : 'bg-blue-500'
                        }`}
                    style={{ width: `${Math.max(progress, 2)}%` }}
                />
                {/* Shimmer effect for loading */}
                {!isComplete && !isError && (
                    <div className="absolute top-0 left-0 w-full h-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-[-20deg]" />
                )}
            </div>

            {/* Floating Status Badge */}
            <div className="flex justify-center mt-2">
                <div
                    className={`px-4 py-1.5 rounded-full text-[10px] font-bold tracking-wider uppercase flex items-center gap-2 shadow-lg transition-all duration-500 ${isError
                        ? 'bg-red-500 text-white'
                        : isComplete
                            ? 'bg-green-500 text-white'
                            : 'bg-black/80 backdrop-blur-md text-white border border-white/10'
                        }`}
                    style={{
                        opacity: 1,
                        transform: 'translateY(0)'
                    }}
                >
                    {!isComplete && !isError && (
                        <div className="w-2.5 h-2.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    )}
                    <span>{statusText}</span>
                    {!isComplete && !isError && (
                        <span className="tabular-nums opacity-70 ml-1">{Math.round(progress)}%</span>
                    )}
                </div>
            </div>

            <style jsx global>{`
        @keyframes shimmer {
          0% { transform: translateX(-150%) skewX(-20deg); }
          100% { transform: translateX(150%) skewX(-20deg); }
        }
      `}</style>
        </div>
    );
}
