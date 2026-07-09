package io.github.cataclysmspiral.engineeringboard.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * UpdateBoardRequest represents the JSON body sent by a client
 * when updating an existing board.
 *
 * Example JSON:
 * {
 *   "name": "Updated Engineering Board",
 *   "description": "Updated board description"
 * }
 */
public class UpdateBoardRequest {

    /**
     * Board name is required.
     *
     * @NotBlank means the name cannot be null, empty, or only spaces.
     */
    @NotBlank(message = "Board name is required")
    @Size(max = 120, message = "Board name must be at most 120 characters")
    private String name;

    /**
     * Board description is optional, but if provided,
     * it must not be longer than 500 characters.
     */
    @Size(max = 500, message = "Board description must be at most 500 characters")
    private String description;

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }
}
