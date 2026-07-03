package io.github.cataclysmspiral.engineeringboard.dto;

import java.time.Instant;

import io.github.cataclysmspiral.engineeringboard.model.Task;

/**
 * TaskResponse represents the JSON response sent to clients
 * when task data is returned from the API.
 *
 * Using a response DTO keeps the API separate from the database entity.
 */
public class TaskResponse {

    private Long id;
    private Long columnId;
    private String title;
    private String description;
    private Integer position;
    private Instant createdAt;
    private Instant updatedAt;

    public TaskResponse(
            Long id,
            Long columnId,
            String title,
            String description,
            Integer position,
            Instant createdAt,
            Instant updatedAt
    ) {
        this.id = id;
        this.columnId = columnId;
        this.title = title;
        this.description = description;
        this.position = position;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    /**
     * Converts a Task database entity into a TaskResponse DTO.
     *
     * @param task the Task entity from the database
     * @return a TaskResponse suitable for returning from the API
     */
    public static TaskResponse fromEntity(Task task) {
        return new TaskResponse(
                task.getId(),
                task.getColumn().getId(),
                task.getTitle(),
                task.getDescription(),
                task.getPosition(),
                task.getCreatedAt(),
                task.getUpdatedAt()
        );
    }

    public Long getId() {
        return id;
    }

    public Long getColumnId() {
        return columnId;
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
}