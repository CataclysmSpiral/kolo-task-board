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
 * Task represents an individual work item inside a board column.
 *
 * Example:
 * A column named "To Do" may contain tasks such as:
 * - "Create backend API"
 * - "Design frontend layout"
 * - "Write research plan"
 */
@Entity
@Table(name = "tasks")
public class Task {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * The column this task belongs to.
     *
     * Many tasks can belong to one board column.
     */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "column_id", nullable = false)
    private BoardColumn column;

    /**
     * The main title of the task.
     */
    @Column(nullable = false, length = 160)
    private String title;

    /**
     * Optional longer description of the task.
     */
    @Column(length = 1000)
    private String description;

    /**
     * The display order of the task inside its column.
     *
     * Example:
     * 0 = first task
     * 1 = second task
     * 2 = third task
     */
    @Column(nullable = false)
    private Integer position;

    /**
     * Timestamp showing when the task was first created.
     */
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    /**
     * Timestamp showing when the task was last updated.
     */
    @Column(nullable = false)
    private Instant updatedAt;

    public Task() {
        // Required by JPA.
    }

    public Task(BoardColumn column, String title, String description, Integer position) {
        this.column = column;
        this.title = title;
        this.description = description;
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

    public BoardColumn getColumn() {
        return column;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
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

    public void setColumn(BoardColumn column) {
        this.column = column;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setPosition(Integer position) {
        this.position = position;
    }
}