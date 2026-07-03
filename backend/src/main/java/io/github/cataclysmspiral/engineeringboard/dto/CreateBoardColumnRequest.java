package io.github.cataclysmspiral.engineeringboard.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * CreateBoardColumnRequest represents the JSON body sent by a client
 * when creating a new column inside a board.
 *
 * Example JSON:
 * {
 *   "name": "To Do",
 *   "position": 0
 * }
 */
public class CreateBoardColumnRequest {

    /**
     * Column name is required.
     *
     * @NotBlank means the name cannot be null, empty, or only spaces.
     */
    @NotBlank(message = "Column name is required")
    @Size(max = 120, message = "Column name must be at most 120 characters")
    private String name;

    /**
     * Position controls the left-to-right order of columns inside a board.
     *
     * Example:
     * 0 = first column
     * 1 = second column
     * 2 = third column
     */
    @NotNull(message = "Column position is required")
    @Min(value = 0, message = "Column position cannot be negative")
    private Integer position;

    public String getName() {
        return name;
    }

    public Integer getPosition() {
        return position;
    }
}