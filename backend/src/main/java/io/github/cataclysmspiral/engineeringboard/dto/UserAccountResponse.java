package io.github.cataclysmspiral.engineeringboard.dto;

import java.time.Instant;

import io.github.cataclysmspiral.engineeringboard.model.UserAccount;

/**
 * UserAccountResponse represents safe user account information returned by the API.
 *
 * Password hashes and other sensitive authentication details are intentionally
 * excluded from this response.
 */
public class UserAccountResponse {

    private final Long id;
    private final String displayName;
    private final String email;
    private final Instant createdAt;
    private final Instant updatedAt;

    public UserAccountResponse(
            Long id,
            String displayName,
            String email,
            Instant createdAt,
            Instant updatedAt
    ) {
        this.id = id;
        this.displayName = displayName;
        this.email = email;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    /**
     * Creates a safe API response from a persisted user account.
     *
     * @param userAccount persisted user account
     * @return response containing non-sensitive account information
     */
    public static UserAccountResponse fromEntity(UserAccount userAccount) {
        return new UserAccountResponse(
                userAccount.getId(),
                userAccount.getDisplayName(),
                userAccount.getEmail(),
                userAccount.getCreatedAt(),
                userAccount.getUpdatedAt()
        );
    }

    public Long getId() {
        return id;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getEmail() {
        return email;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
