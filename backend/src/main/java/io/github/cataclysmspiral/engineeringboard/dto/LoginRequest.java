package io.github.cataclysmspiral.engineeringboard.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * LoginRequest represents the JSON body sent when an existing user logs in.
 *
 * Example JSON:
 * {
 *   "email": "student@example.com",
 *   "password": "strong-password"
 * }
 */
public class LoginRequest {

    /**
     * Email address used as the account's login identity.
     */
    @NotBlank(message = "Email is required")
    @Email(message = "Email must be valid")
    @Size(max = 254, message = "Email must be at most 254 characters")
    private String email;

    /**
     * Plain-text password supplied for authentication.
     *
     * The authentication service compares this value with the stored BCrypt
     * password hash. The plain-text password is never persisted.
     */
    @NotBlank(message = "Password is required")
    @Size(
            max = 72,
            message = "Password must be at most 72 characters"
    )
    private String password;

    public String getEmail() {
        return email;
    }

    public String getPassword() {
        return password;
    }
}
