package com.aichatbot.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class RateLimitServiceTest {

    @Test
    void testChatRateLimit() {

        RateLimitService service = new RateLimitService();

        for (int i = 0; i < 10; i++) {
            assertTrue(service.allowChat("user1"));
        }

        assertFalse(service.allowChat("user1"));
    }

    @Test
    void testUserIsolation() {

        RateLimitService service = new RateLimitService();

        for (int i = 0; i < 10; i++) {
            assertTrue(service.allowChat("user1"));
        }

        assertFalse(service.allowChat("user1"));
        assertTrue(service.allowChat("user2"));
    }

    @Test
    void testGlobalRateLimit() {

        RateLimitService service = new RateLimitService();

        for (int i = 0; i < 100; i++) {
            assertTrue(service.allowChat("user" + i));
        }

        assertFalse(service.allowChat("newUser"));
    }
}