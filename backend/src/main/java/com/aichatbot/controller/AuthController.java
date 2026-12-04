package com.aichatbot.controller;

import com.aichatbot.dto.SignupRequest;
import com.aichatbot.dto.LoginRequest;
import com.aichatbot.model.User;
import com.aichatbot.service.AuthService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:3000")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    // Signup API
    @PostMapping("/signup")
    public ResponseEntity<?> signup(@RequestBody SignupRequest request) {

        if (request.getName() == null
                || request.getName().trim().isEmpty()) {

            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Name is required"));
        }

        if (request.getEmail() == null
                || request.getEmail().trim().isEmpty()) {

            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Email is required"));
        }

        if (request.getPassword() == null
                || request.getPassword().length() < 6) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            "Password must be at least 6 characters"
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
        }
    }

    // Login API
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {

        if (request.getEmail() == null
                || request.getEmail().trim().isEmpty()) {

            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Email is required"));
        }

        if (request.getPassword() == null
                || request.getPassword().isEmpty()) {

            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Password is required"));
        }

        User user;

        try {
            user = authService.login(
                    request.getEmail(),
                    request.getPassword()
            );

        } catch (IllegalArgumentException e) {

            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", e.getMessage()));
        }

        // Generate JWT token after successful login
        String token = authService.generateToken(user);

        Map<String, Object> response = new HashMap<>();

        response.put("message", "Login successful");
        response.put("id", user.getId());
        response.put("name", user.getName());
        response.put("email", user.getEmail());
        response.put("token", token);

        return ResponseEntity.ok(response);
    }
}