package io.github.cataclysmspiral.engineeringboard.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.cataclysmspiral.engineeringboard.dto.UserAccountResponse;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.UserAccountRepository;

/**
 * UserAccountService contains authenticated account-management behavior.
 *
 * Account identity is always resolved from the JWT-backed security context.
 * Clients cannot select another account when changing profile information.
 */
@Service
public class UserAccountService {

    private final CurrentUserService currentUserService;
    private final UserAccountRepository userAccountRepository;

    public UserAccountService(
            CurrentUserService currentUserService,
            UserAccountRepository userAccountRepository
    ) {
        this.currentUserService = currentUserService;
        this.userAccountRepository = userAccountRepository;
    }

    /**
     * Changes the authenticated user's public display name.
     *
     * The submitted value is trimmed before comparison and persistence.
     * Repeating the current normalized name is an idempotent no-op, so the
     * account is returned without a database write or updated timestamp change.
     *
     * @param displayName validated submitted display name
     * @return safe information for the current account
     */
    @Transactional
    public UserAccountResponse updateDisplayName(
            String displayName
    ) {
        UserAccount currentUser =
                currentUserService.requireCurrentUser();

        String normalizedDisplayName =
                displayName.trim();

        if (currentUser.getDisplayName()
                .equals(normalizedDisplayName)) {
            return UserAccountResponse.fromEntity(
                    currentUser
            );
        }

        currentUser.updateDisplayName(
                normalizedDisplayName
        );

        UserAccount updatedUser =
                userAccountRepository.save(currentUser);

        return UserAccountResponse.fromEntity(
                updatedUser
        );
    }
}
