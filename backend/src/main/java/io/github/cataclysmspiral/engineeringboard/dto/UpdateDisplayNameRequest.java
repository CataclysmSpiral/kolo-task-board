package io.github.cataclysmspiral.engineeringboard.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * UpdateDisplayNameRequest represents an authenticated request to change the
 * current user's public display name.
 *
 * The authenticated account is resolved from the JWT-backed security context.
 * Clients do not provide or select a user-account ID.
 */
public class UpdateDisplayNameRequest {

    /**
     * Human-readable name shown in collaborative board workflows.
     */
    @NotBlank(message = "Display name is required")
    @Size(
            max = 120,
            message = "Display name must be at most 120 characters"
    )
    private String displayName;

    public String getDisplayName() {
        return displayName;
    }
}
