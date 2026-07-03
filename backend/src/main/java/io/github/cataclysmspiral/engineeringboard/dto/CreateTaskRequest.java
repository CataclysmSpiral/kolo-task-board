package io.github.cataclysmspiral.engineeringboard.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * CreateTaskRequest represents the JSON body sent by a client
 * when creating a new task inside a board column.
 *
 * Example JSON:
 * {
 *   "title": "Create backend API",
 *   "description": "Build REST endpoints for boards, columns, and tasks",
 *   "position": 0
 * }
 */
public class CreateTaskRequest {
    /**
     * Task title is required.
     *
     * @NotBlank means the title cannot be null, empty, or only spaces.
     */
    @NotBlank(message = "Task title is required")
    @Size(max = 160, message = "Task title must be at most 160 characters")
    private String title;

    /**
     * Task description is optional, but if provided,
     * it must not be longer than 1000 characters.
     */
    @Size(max = 1000, message = "Task description must be at most 1000 characters")
    private String description;

    /**
     * Position controls the top-to-bottom order of tasks inside a column.
     *
     * Example:
     * 0 = first task
     * 1 = second task
     * 2 = third task
     */
    @NotNull(message = "Task position is required")
    @Min(value = 0, message = "Task position cannot be negative")
    private Integer position;

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public Integer getPosition() {
        return position;
    }
}