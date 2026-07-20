package io.github.cataclysmspiral.engineeringboard.model;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

/**
 * UserAccount represents a registered user of the collaborative board.
 *
 * Each account has a display name, a unique email address, and a BCrypt
 * password hash. Plain-text passwords are never stored in the database.
 */
@Entity
@Table(name = "user_accounts")
public class UserAccount {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Human-readable name shown in the application.
     */
    @Column(nullable = false, length = 120)
    private String displayName;

    /**
     * Unique email address used to register and log in.
     *
     * Email normalization is handled by the authentication service before
     * an account is saved or looked up.
     */
    @Column(nullable = false, unique = true, length = 254)
    private String email;

    /**
     * BCrypt hash of the user's password.
     *
     * The application must never store or return a plain-text password.
     */
    @Column(nullable = false, length = 100)
    private String passwordHash;

    /**
     * Timestamp showing when the account was created.
     */
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    /**
     * Timestamp showing when the account was last updated.
     */
    @Column(nullable = false)
    private Instant updatedAt;

    public UserAccount() {
        // Required by JPA.
    }

    public UserAccount(String displayName, String email, String passwordHash) {
        this.displayName = displayName;
        this.email = email;
        this.passwordHash = passwordHash;
    }

    @PrePersist
    public void beforeCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    public void beforeUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public String getDisplayName() {
        return displayName;
    }

    /**
     * Changes the public name shown in collaborative workflows.
     *
     * Validation and whitespace normalization are handled at the authenticated
     * account-service boundary before this method is called.
     *
     * @param displayName normalized non-blank display name
     */
    public void updateDisplayName(String displayName) {
        this.displayName = displayName;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
