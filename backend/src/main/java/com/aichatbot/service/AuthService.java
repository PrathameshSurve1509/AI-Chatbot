package com.aichatbot.service;

import com.aichatbot.model.User;
import com.aichatbot.repository.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    // Signup
    public User signup(String name, String email, String password) {

        String cleanName = name.trim();
        String cleanEmail = email.trim().toLowerCase();

        if (userRepository.existsByEmail(cleanEmail)) {
            throw new IllegalArgumentException(
                    "An account with this email already exists"
            );
        }

        String hashedPassword = passwordEncoder.encode(password);

        User user = new User(
                cleanName,
                cleanEmail,
                hashedPassword
        );

        return userRepository.save(user);
    }

    // Login
    public User login(String email, String password) {

        String cleanEmail = email.trim().toLowerCase();

        User user = userRepository.findByEmail(cleanEmail)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Invalid email or password"
                ));

        boolean passwordMatches = passwordEncoder.matches(
                password,
                user.getPassword()
        );

        if (!passwordMatches) {
            throw new IllegalArgumentException(
                    "Invalid email or password"
            );
        }

        return user;
    }

    // Generate JWT after successful login
    public String generateToken(User user) {

        return jwtService.generateToken(user.getId());
    }
}