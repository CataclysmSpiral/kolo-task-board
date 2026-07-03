package io.github.cataclysmspiral.engineeringboard.model;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

/**
 * ActivityEvent represents an important action that happened inside the system.
 *
 * Examples:
 * - A board was created.
 * - A column was created.
 * - A task was created.
 * - A task was moved.
 *
 * This model helps make the project more than a basic task board.
 * It gives the system an event history, which can later support:
 * - activity feeds
 * - audit logs
 * - WebSocket real-time updates
 * - research about synchronization strategies
 */
@Entity
@Table(name = "activity_events")
public class ActivityEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * The type of event that happened.
     *
     * Example:
     * TASK_CREATED
     * COLUMN_CREATED
     * BOARD_CREATED
     */
    @Column(nullable = false, length = 80)
    private String eventType;

    /**
     * A human-readable explanation of the event.
     *
     * Example:
     * Task "Create backend API" was created in column "To Do".
     */
    @Column(nullable = false, length = 500)
    private String message;

    /**
     * Optional board ID connected to this event.
     *
     * Some events may be board-level events, while others may be task-level events.
     */
    private Long boardId;

    /**
     * Optional column ID connected to this event.
     */
    private Long columnId;

    /**
     * Optional task ID connected to this event.
     */
    private Long taskId;

    /**
     * Timestamp showing when the event was created.
     */
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    public ActivityEvent() {
        // Required by JPA.
    }

    public ActivityEvent(
            String eventType,
            String message,
            Long boardId,
            Long columnId,
            Long taskId
    ) {
        this.eventType = eventType;
        this.message = message;
        this.boardId = boardId;
        this.columnId = columnId;
        this.taskId = taskId;
    }

    @PrePersist
    public void beforeCreate() {
        this.createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public String getEventType() {
        return eventType;
    }

    public String getMessage() {
        return message;
    }

    public Long getBoardId() {
        return boardId;
    }

    public Long getColumnId() {
        return columnId;
    }

    public Long getTaskId() {
        return taskId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}