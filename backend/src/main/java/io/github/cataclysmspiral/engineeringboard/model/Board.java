package io.github.cataclysmspiral.engineeringboard.model;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

/**
 * Board represents the top-level container in the task board system.
 *
 * Every board belongs to one registered user account. The owner relationship
 * provides the foundation for user-specific board lists and backend access
 * control.
 *
 * Example:
 * A board named "Engineering Workflow Plan" can contain multiple columns such as
 * "To Do", "In Progress", and "Done".
 */
@Entity
@Table(name = "boards")
public class Board {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Registered user account that owns this board.
     *
     * Many boards can belong to one user account.
     */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private UserAccount owner;

    /**
     * The human-readable name of the board.
     *
     * Example: "Engineering Workflow Tasks"
     */
    @Column(nullable = false, length = 120)
    private String name;

    /**
     * Optional short description explaining the purpose of the board.
     */
    @Column(length = 500)
    private String description;

    /**
     * Timestamp showing when the board was first created.
     */
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    /**
     * Timestamp showing when the board was last updated.
     */
    @Column(nullable = false)
    private Instant updatedAt;

    public Board() {
        // Required by JPA.
    }

    /**
     * Creates a board owned by a registered user account.
     *
     * @param owner registered user who owns the board
     * @param name board name
     * @param description optional board description
     */
    public Board(UserAccount owner, String name, String description) {
        this.owner = owner;
        this.name = name;
        this.description = description;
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

    public UserAccount getOwner() {
        return owner;
    }

    public void setOwner(UserAccount owner) {
        this.owner = owner;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
