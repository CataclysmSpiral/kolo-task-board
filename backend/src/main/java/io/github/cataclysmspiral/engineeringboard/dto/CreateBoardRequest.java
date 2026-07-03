package io.github.cataclysmspiral.engineeringboard.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * CreateBoardRequest represents the JSON body sent by a client
 * when creating a new board.
 *
 * Example JSON:
 * {
 *   "name": "Saxion Portfolio Plan",
 *   "description": "Tasks for building my admissions portfolio"
 * }
 */
public class CreateBoardRequest {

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
    @Size(max = 500, message = "Description must be at most 500 characters")
    private String description;

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }
}