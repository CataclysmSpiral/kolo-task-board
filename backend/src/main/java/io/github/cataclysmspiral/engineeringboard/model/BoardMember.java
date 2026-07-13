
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
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/**
 * BoardMember represents an additional registered user who can collaborate on
 * a shared board.
 *
 * The authoritative board owner remains stored in Board.owner. Membership does
 * not replace ownership and does not grant membership-management or board-
 * deletion permission.
 *
 * Each board and user-account pair may appear only once.
 */
@Entity
@Table(
        name = "board_members",
        uniqueConstraints = {
            @UniqueConstraint(
                    name = "uk_board_members_board_user",
                    columnNames = {"board_id", "user_account_id"}
            )
        }
)
public class BoardMember {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Shared board that the registered user can access.
     */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "board_id", nullable = false)
    private Board board;

    /**
     * Registered user account that has been granted board access.
     */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_account_id", nullable = false)
    private UserAccount userAccount;

    /**
     * Timestamp showing when access to the board was granted.
     */
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    public BoardMember() {
        // Required by JPA.
    }

    /**
     * Creates a board membership for one registered user.
     *
     * @param board board being shared
     * @param userAccount registered user receiving access
     */
    public BoardMember(Board board, UserAccount userAccount) {
        this.board = board;
        this.userAccount = userAccount;
    }

    @PrePersist
    public void beforeCreate() {
        this.createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Board getBoard() {
        return board;
    }

    public UserAccount getUserAccount() {
        return userAccount;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
