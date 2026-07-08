package io.github.cataclysmspiral.engineeringboard.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * UpdateTaskRequest represents the JSON body sent by a client
 * when updating an existing task.
 *
 * Example JSON:
 * {
 *   "title": "Update backend API documentation",
 *   "description": "Document the task update and delete endpoints"
 * }
 */
public class UpdateTaskRequest {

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

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }
}
