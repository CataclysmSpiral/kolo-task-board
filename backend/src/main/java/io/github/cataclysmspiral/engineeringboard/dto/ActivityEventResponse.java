package io.github.cataclysmspiral.engineeringboard.dto;

import java.time.Instant;

import io.github.cataclysmspiral.engineeringboard.model.ActivityEvent;

/**
 * ActivityEventResponse represents the JSON response sent to clients
 * when activity history is returned from the API.
 *
 * This DTO keeps the API response separate from the database entity.
 */
public class ActivityEventResponse {

    private Long id;
    private Long actorId;
    private String actorDisplayName;
    private String eventType;
    private String message;
    private Long boardId;
    private Long columnId;
    private Long taskId;
    private Instant createdAt;

    public ActivityEventResponse(
            Long id,
            Long actorId,
            String actorDisplayName,
            String eventType,
            String message,
            Long boardId,
            Long columnId,
            Long taskId,
            Instant createdAt
    ) {
        this.id = id;
        this.actorId = actorId;
        this.actorDisplayName = actorDisplayName;
        this.eventType = eventType;
        this.message = message;
        this.boardId = boardId;
        this.columnId = columnId;
        this.taskId = taskId;
        this.createdAt = createdAt;
    }

    /**
     * Converts an ActivityEvent database entity into an ActivityEventResponse DTO.
     *
     * @param event the ActivityEvent entity from the database
     * @return an ActivityEventResponse suitable for returning from the API
     */
    public static ActivityEventResponse fromEntity(ActivityEvent event) {
        return new ActivityEventResponse(
                event.getId(),
                event.getActor().getId(),
                event.getActor().getDisplayName(),
                event.getEventType(),
                event.getMessage(),
                event.getBoardId(),
                event.getColumnId(),
                event.getTaskId(),
                event.getCreatedAt()
        );
    }

    public Long getId() {
        return id;
    }

    public Long getActorId() {
        return actorId;
    }

    public String getActorDisplayName() {
        return actorDisplayName;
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