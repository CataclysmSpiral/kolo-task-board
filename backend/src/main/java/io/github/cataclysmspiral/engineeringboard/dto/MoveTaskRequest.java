package io.github.cataclysmspiral.engineeringboard.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * MoveTaskRequest represents the JSON body sent by a client
 * when moving a task to another column or position.
 *
 * Example JSON:
 * {
 *   "targetColumnId": 2,
 *   "newPosition": 0
 * }
 */
public class MoveTaskRequest {

    /**
     * The ID of the column where the task should be moved.
     */
    @NotNull(message = "Target column ID is required")
    private Long targetColumnId;

    /**
     * The new top-to-bottom position of the task inside the target column.
     */
    @NotNull(message = "New task position is required")
    @Min(value = 0, message = "New task position cannot be negative")
    private Integer newPosition;

    public Long getTargetColumnId() {
        return targetColumnId;
    }

    public Integer getNewPosition() {
        return newPosition;
    }
}