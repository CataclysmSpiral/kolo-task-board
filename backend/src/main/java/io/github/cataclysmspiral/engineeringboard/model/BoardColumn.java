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
 * BoardColumn represents a column inside a board.
 *
 * Example:
 * A board named "Engineering Workflow Plan" may contain columns such as
 * "To Do", "In Progress", and "Done".
 *
 * The class is named BoardColumn instead of Column to avoid confusion
 * with the JPA @Column annotation.
 */
@Entity
@Table(name = "board_columns")
public class BoardColumn {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * The board this column belongs to.
     *
     * Many columns can belong to one board.
     */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "board_id", nullable = false)
    private Board board;

    /**
     * The visible name of the column.
     *
     * Example: "To Do", "In Progress", or "Done".
     */
    @Column(nullable = false, length = 120)
    private String name;

    /**
     * The display order of the column inside the board.
     *
     * Example:
     * 0 = first column
     * 1 = second column
     * 2 = third column
     */
    @Column(nullable = false)
    private Integer position;

    /**
     * Timestamp showing when the column was first created.
     */
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    /**
     * Timestamp showing when the column was last updated.
     */
    @Column(nullable = false)
    private Instant updatedAt;

    public BoardColumn() {
        // Required by JPA.
    }

    public BoardColumn(Board board, String name, Integer position) {
        this.board = board;
        this.name = name;
        this.position = position;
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

    public Board getBoard() {
        return board;
    }

    public String getName() {
        return name;
    }

    public Integer getPosition() {
        return position;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setBoard(Board board) {
        this.board = board;
    }

    public void setName(String name) {
        this.name = name;
    }

    public void setPosition(Integer position) {
        this.position = position;
    }
}