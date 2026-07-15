package io.github.cataclysmspiral.engineeringboard.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * UpdateBoardColumnRequest represents the JSON body sent when updating an
 * existing workflow column.
 *
 * Both the visible name and display position are required so the persisted
 * column remains complete and ready for future column-reordering support.
 */
public class UpdateBoardColumnRequest {

    /**
     * Updated visible column name.
     */
    @NotBlank(message = "Column name is required")
    @Size(
            max = 120,
            message = "Column name must be at most 120 characters"
    )
    private String name;

    /**
     * Updated left-to-right display position.
     */
    @NotNull(message = "Column position is required")
    @Min(
            value = 0,
            message = "Column position cannot be negative"
    )
    private Integer position;

    public String getName() {
        return name;
    }

    public Integer getPosition() {
        return position;
    }
}
