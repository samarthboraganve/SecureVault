package com.securevault.util;

import org.springframework.stereotype.Component;

import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Lightweight in-memory fixed-window rate limiter used to slow down brute
 * force attempts against share-link tokens and passcodes. Not distributed -
 * fine for a single-instance deployment; swap for Redis/Bucket4j if scaling
 * out horizontally.
 */
@Component
public class RateLimiterService {

    private static final long WINDOW_MILLIS = 60_000; // 1 minute window
    private static final int DEFAULT_MAX_ATTEMPTS = 10;

    private static class Window {
        volatile long windowStart = System.currentTimeMillis();
        final AtomicInteger count = new AtomicInteger(0);
    }

    private final ConcurrentHashMap<String, Window> windows = new ConcurrentHashMap<>();

    public boolean tryAcquire(String key) {
        return tryAcquire(key, DEFAULT_MAX_ATTEMPTS);
    }

    public boolean tryAcquire(String key, int maxAttempts) {
        long now = System.currentTimeMillis();
        Window w = windows.computeIfAbsent(key, k -> new Window());

        synchronized (w) {
            if (now - w.windowStart > WINDOW_MILLIS) {
                w.windowStart = now;
                w.count.set(0);
            }
            return w.count.incrementAndGet() <= maxAttempts;
        }
    }
}
