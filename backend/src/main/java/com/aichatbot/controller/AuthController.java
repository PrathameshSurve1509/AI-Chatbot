package com.aichatbot.controller;

import com.aichatbot.dto.SignupRequest;
import com.aichatbot.dto.LoginRequest;
import com.aichatbot.model.User;
import com.aichatbot.service.AuthService;
import com.aichatbot.service.RateLimitService;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final RateLimitService rateLimitService;

    public AuthController(
            AuthService authService,
            RateLimitService rateLimitService) {

        this.authService = authService;
        this.rateLimitService = rateLimitService;
    }

    // Signup API
    @PostMapping("/signup")
    public ResponseEntity<?> signup(
            @RequestBody SignupRequest request,
            HttpServletRequest httpRequest) {

        String ipAddress = httpRequest.getRemoteAddr();

        // Apply signup rate limit
        if (!rateLimitService.allowSignup(ipAddress)) {

            return ResponseEntity
                    .status(HttpStatus.TOO_MANY_REQUESTS)
                    .header("Retry-After", "60")
                    .body(Map.of(
                            "error",
                            "Too many signup attempts. Please try again later."
                    ));
        }

        // Validate name
        if (request.getName() == null
                || request.getName().trim().isEmpty()) {

            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Name is required"));
        }

        // Validate email
        if (request.getEmail() == null
                || request.getEmail().trim().isEmpty()) {

            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Email is required"));
        }

        // Validate password
        if (request.getPassword() == null
                || request.getPassword().length() < 6) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            "Password must be at least 6 characters"
                    ));
        }

        if (request.getName().length() > 100
                || request.getEmail().length() > 254
                || request.getPassword().getBytes(
                        java.nio.charset.StandardCharsets.UTF_8
                ).length > 72) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            "Input exceeds the allowed length"
                    ));
        }

        try {

            User user = authService.signup(
                    request.getName(),
                    request.getEmail(),
                    request.getPassword()
            );

            Map<String, Object> response = new HashMap<>();

            response.put("message", "Signup successful");
            response.put("id", user.getId());
            response.put("name", user.getName());
            response.put("email", user.getEmail());

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(response);

        } catch (IllegalArgumentException e) {

            return ResponseEntity
                    .status(HttpStatus.CONFLICT)
                    .body(Map.of("error", e.getMessage()));

        } catch (Exception e) {

            System.err.println("Signup failed: "
                    + e.getClass().getSimpleName());

            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Signup failed"));
        }
    }

    // Login API
    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {

        String ipAddress = httpRequest.getRemoteAddr();

        // Apply login rate limit
        if (!rateLimitService.allowLogin(ipAddress)) {

            return ResponseEntity
                    .status(HttpStatus.TOO_MANY_REQUESTS)
                    .header("Retry-After", "60")
                    .body(Map.of(
                            "error",
                            "Too many login attempts. Please try again later."
                    ));
        }

        // Validate email
        if (request.getEmail() == null
                || request.getEmail().trim().isEmpty()) {

            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Email is required"));
        }

        // Validate password
        if (request.getPassword() == null
                || request.getPassword().isEmpty()) {

            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Password is required"));
        }

        if (request.getEmail().length() > 254
                || request.getPassword().getBytes(
                        java.nio.charset.StandardCharsets.UTF_8
                ).length > 72) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            "Input exceeds the allowed length"
                    ));
        }

        try {

            User user = authService.login(
                    request.getEmail(),
                    request.getPassword()
            );

            String token = authService.generateToken(user);

            Map<String, Object> response = new HashMap<>();

            response.put("message", "Login successful");
            response.put("id", user.getId());
            response.put("name", user.getName());
            response.put("email", user.getEmail());
            response.put("token", token);

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException e) {

            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of(
                            "error",
                            "Invalid email or password"
                    ));

        } catch (Exception e) {

            System.err.println("Login failed: "
                    + e.getClass().getSimpleName());

            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Login failed"));
        }
    }
}