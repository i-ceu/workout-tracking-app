/**
 * Model Caching Service
 *
 * Uses the CacheStorage API (same API Service Workers use) to
 * locally cache TensorFlow.js model files. This works in ALL
 * browsers — no Service Worker required, works in dev mode too.
 */

const CACHE_NAME = 'workoutai-tf-models-v2'; // Bumped version

// URL patterns that should be cached
const CACHEABLE_PATTERNS = [
    'tfhub.dev',
    'storage.googleapis.com',
    'kaggle.com/models',
    'cdn.jsdelivr.net/npm/@tensorflow',
    'gstatic.com',
];

function shouldCache(url: string): boolean {
    return CACHEABLE_PATTERNS.some((pattern) => url.includes(pattern));
}

/**
 * Install a fetch interceptor that caches model-related requests.
 */
export function installModelCacheInterceptor(): void {
    if (typeof window === 'undefined') return;
    if ((window as any)._tfCacheInstalled) return;
    (window as any)._tfCacheInstalled = true;

    const originalFetch = window.fetch;

    window.fetch = async function cachedFetch(
        input: RequestInfo | URL,
        init?: RequestInit
    ): Promise<Response> {
        const url = typeof input === 'string'
            ? input
            : input instanceof URL
                ? input.toString()
                : input.url;

        // Only intercept cacheable model URLs
        if (!shouldCache(url) || (init && init.method && init.method !== 'GET')) {
            return originalFetch.call(window, input, init);
        }

        try {
            const cache = await caches.open(CACHE_NAME);

            // Check cache first
            const cachedResponse = await cache.match(url);
            if (cachedResponse) {
                console.log(`%c[Cache HIT] %c${url.split('?')[0]}`, 'color: #10b981; font-weight: bold', 'color: #6b7280');
                return cachedResponse.clone();
            }

            // Not in cache — fetch from network
            console.log(`%c[Cache MISS] %c${url.split('?')[0]}`, 'color: #f59e0b; font-weight: bold', 'color: #6b7280');
            const response = await originalFetch.call(window, input, init);

            // Cache all successful responses for model data
            // Note: We cache even if status is 0 (opaque responses) if they are from our known origins
            if (response.ok || response.status === 0) {
                const responseToCache = response.clone();
                cache.put(url, responseToCache).catch((err) => {
                    console.warn('[Cache Error] Failed to put in cache:', err);
                });
            }

            return response;
        } catch (err) {
            console.warn('[Cache Error] Cache API failure, falling back:', err);
            return originalFetch.call(window, input, init);
        }
    };

    console.log('[Cache] Interceptor installed ✓');
}

/**
 * Check if model files are already cached.
 */
export async function isModelCached(): Promise<boolean> {
    if (typeof caches === 'undefined') return false;
    try {
        const cache = await caches.open(CACHE_NAME);
        const keys = await cache.keys();
        // MoveNet lightning usually has a model.json + at least 1 shard
        const modelFiles = keys.filter((req) => shouldCache(req.url));
        return modelFiles.length >= 2;
    } catch {
        return false;
    }
}

/**
 * Clear the model cache.
 */
export async function clearModelCache(): Promise<void> {
    if (typeof caches === 'undefined') return;
    await caches.delete(CACHE_NAME);
    console.log('[Cache] Cleared ✓');
}
