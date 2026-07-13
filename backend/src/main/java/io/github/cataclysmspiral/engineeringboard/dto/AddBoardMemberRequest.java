package io.github.cataclysmspiral.engineeringboard.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * AddBoardMemberRequest represents the JSON body used to grant one registered
 * account access to a board.
 *
 * Membership can be granted only to an account that already exists. The
 * membership service normalizes the supplied email before account lookup.
 */
public class AddBoardMemberRequest {

    /**
     * Email address belonging to the registered account receiving access.
     */
    @NotBlank(message = "Member email is required")
    @Email(message = "Member email must be valid")
    @Size(
            max = 254,
            message = "Member email must be at most 254 characters"
    )
    private String email;

    public String getEmail() {
        return email;
    }
}
