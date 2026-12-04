package com.aichatbot.service;

import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
public class RateLimitService {

    private static final long MINUTE = 60_000L;
    private static final long DAY = 86_400_000L;

    private static final int MAX_TRACKED_KEYS = 10_000;

    private final Map<String, Counter> counters =
            new HashMap<>();

    private static class Counter {

        private int count;
        private final long expiresAt;

        private Counter(long expiresAt) {
            this.count = 0;
            this.expiresAt = expiresAt;
        }
    }

    private Counter getCounter(
            String key, long duration, long now) {

        Counter counter = counters.get(key);

        if (counter == null) {

            if (counters.size() >= MAX_TRACKED_KEYS) {
                return null;
            }

            counter = new Counter(now + duration);
            counters.put(key, counter);
        }

        return counter;
    }

    private void cleanup(long now) {

        counters.entrySet().removeIf(
                entry -> entry.getValue().expiresAt <= now
        );
    }

    private synchronized boolean allowRequest(
            String key, int limit, long duration) {

        long now = System.currentTimeMillis();

        cleanup(now);

        Counter counter = getCounter(
                key, duration, now);

        if (counter == null || counter.count >= limit) {
            return false;
        }

        counter.count++;

        return true;
    }

    // AI message limits
    public synchronized boolean allowChat(String userId) {

        long now = System.currentTimeMillis();

        cleanup(now);

        Counter minuteCounter = getCounter(
                "chat-minute:" + userId, MINUTE, now);

        Counter dailyCounter = getCounter(
                "chat-day:" + userId, DAY, now);

        Counter globalCounter = getCounter(
                "chat-global", DAY, now);

        if (minuteCounter == null
                || dailyCounter == null
                || globalCounter == null) {
            return false;
        }

        if (minuteCounter.count >= 10
                || dailyCounter.count >= 50
                || globalCounter.count >= 100) {
            return false;
        }

        minuteCounter.count++;
        dailyCounter.count++;
        globalCounter.count++;

        return true;
    }

    // Login: 5 attempts per minute
    public boolean allowLogin(String ipAddress) {

        return allowRequest(
                "login:" + ipAddress,
                5,
                MINUTE
        );
    }

    // Signup: 3 attempts per minute
    public boolean allowSignup(String ipAddress) {

        return allowRequest(
                "signup:" + ipAddress,
                3,
                MINUTE
        );
    }
}