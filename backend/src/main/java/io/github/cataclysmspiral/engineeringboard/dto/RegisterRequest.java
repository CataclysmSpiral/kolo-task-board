package io.github.cataclysmspiral.engineeringboard.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * RegisterRequest represents the JSON body sent when creating a user account.
 *
 * Example JSON:
 * {
 *   "displayName": "Portfolio Student",
 *   "email": "student@example.com",
 *   "password": "strong-password"
 * }
 */
public class RegisterRequest {

    /**
     * Display name shown to other users in collaborative board workflows.
     */
    @NotBlank(message = "Display name is required")
    @Size(max = 120, message = "Display name must be at most 120 characters")
    private String displayName;

    /**
     * Email address used as the unique login identity.
     */
    @NotBlank(message = "Email is required")
    @Email(message = "Email must be valid")
    @Size(max = 254, message = "Email must be at most 254 characters")
    private String email;

    /**
     * Plain-text password supplied during registration.
     *
     * The authentication service hashes this password with BCrypt before
     * persisting the user account.
     */
    @NotBlank(message = "Password is required")
    @Size(
            min = 8,
            max = 72,
            message = "Password must be between 8 and 72 characters"
    )
    private String password;

    public String getDisplayName() {
        return displayName;
    }

    public String getEmail() {
        return email;
    }

    public String getPassword() {
        return password;
    }
}
