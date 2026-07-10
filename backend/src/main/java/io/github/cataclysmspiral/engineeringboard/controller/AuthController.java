package io.github.cataclysmspiral.engineeringboard.controller;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.github.cataclysmspiral.engineeringboard.dto.AuthResponse;
import io.github.cataclysmspiral.engineeringboard.dto.LoginRequest;
import io.github.cataclysmspiral.engineeringboard.dto.RegisterRequest;
import io.github.cataclysmspiral.engineeringboard.service.AuthService;

import jakarta.validation.Valid;

/**
 * AuthController exposes authentication endpoints for registering and logging in.
 *
 * Authentication is intentionally kept simple for the current project scope:
 * - register with display name, email, and password
 * - login with email and password
 * - receive a JWT bearer token after successful authentication
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    /**
     * Handles POST /api/auth/register.
     *
     * @param request JSON request body containing display name, email, and password
     * @return authentication response containing JWT token and safe user information
     */
    @PostMapping("/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(
                request.getDisplayName(),
                request.getEmail(),
                request.getPassword()
        );
    }

    /**
     * Handles POST /api/auth/login.
     *
     * @param request JSON request body containing email and password
     * @return authentication response containing JWT token and safe user information
     */
    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(
                request.getEmail(),
                request.getPassword()
        );
    }
}
