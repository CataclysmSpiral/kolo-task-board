package io.github.cataclysmspiral.engineeringboard.service;

import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import io.github.cataclysmspiral.engineeringboard.model.UserAccount;

/**
 * CurrentUserService provides access to the authenticated user account.
 *
 * JwtAuthenticationFilter stores the matching UserAccount as the Spring
 * Security principal. Application services can use this class instead of
 * reading and casting the SecurityContext repeatedly.
 */
@Service
public class CurrentUserService {

    /**
     * Returns the currently authenticated user account.
     *
     * @return authenticated user account
     * @throws AuthenticationCredentialsNotFoundException when the request does
     * not contain an authenticated UserAccount principal
     */
    public UserAccount requireCurrentUser() {
        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || !(authentication.getPrincipal() instanceof UserAccount userAccount)) {
            throw new AuthenticationCredentialsNotFoundException(
                    "Authenticated user account is required"
            );
        }

        return userAccount;
    }

    /**
     * Returns the database ID of the currently authenticated user.
     *
     * @return authenticated user-account ID
     */
    public Long requireCurrentUserId() {
        return requireCurrentUser().getId();
    }
}
