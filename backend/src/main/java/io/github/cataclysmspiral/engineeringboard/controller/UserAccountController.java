package io.github.cataclysmspiral.engineeringboard.controller;

import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import io.github.cataclysmspiral.engineeringboard.dto.UpdateDisplayNameRequest;
import io.github.cataclysmspiral.engineeringboard.dto.UserAccountResponse;
import io.github.cataclysmspiral.engineeringboard.service.UserAccountService;
import jakarta.validation.Valid;

/**
 * UserAccountController exposes authenticated account-management endpoints.
 *
 * Account identity is derived from the JWT-backed security context. No account
 * identifier is accepted from the client for current-user profile updates.
 */
@RestController
public class UserAccountController {

    private final UserAccountService userAccountService;

    public UserAccountController(
            UserAccountService userAccountService
    ) {
        this.userAccountService = userAccountService;
    }

    /**
     * Handles PATCH /api/users/me.
     *
     * @param request validated display-name update
     * @return safe updated account information
     */
    @PatchMapping("/api/users/me")
    public UserAccountResponse updateCurrentUser(
            @Valid @RequestBody
            UpdateDisplayNameRequest request
    ) {
        return userAccountService.updateDisplayName(
                request.getDisplayName()
        );
    }
}
