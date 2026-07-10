package io.github.cataclysmspiral.engineeringboard.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Collections;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;

import io.github.cataclysmspiral.engineeringboard.model.UserAccount;

/**
 * CurrentUserServiceTest verifies authenticated-user lookup from the Spring
 * Security context without loading the complete application context.
 */
class CurrentUserServiceTest {

    private final CurrentUserService currentUserService =
            new CurrentUserService();

    @BeforeEach
    void clearSecurityContextBeforeTest() {
        SecurityContextHolder.clearContext();
    }

    @AfterEach
    void clearSecurityContextAfterTest() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void requireCurrentUserShouldReturnAuthenticatedUserAccount() {
        UserAccount userAccount = createUserAccount();

        setAuthenticatedPrincipal(userAccount);

        UserAccount result = currentUserService.requireCurrentUser();

        assertThat(result).isSameAs(userAccount);
    }

    @Test
    void requireCurrentUserIdShouldReturnAuthenticatedUserId() {
        UserAccount userAccount = createUserAccount();

        setAuthenticatedPrincipal(userAccount);

        Long result = currentUserService.requireCurrentUserId();

        assertThat(result).isEqualTo(1L);
    }

    @Test
    void requireCurrentUserShouldFailWhenAuthenticationIsMissing() {
        assertThatThrownBy(currentUserService::requireCurrentUser)
                .isInstanceOf(AuthenticationCredentialsNotFoundException.class)
                .hasMessage("Authenticated user account is required");
    }

    @Test
    void requireCurrentUserShouldFailWhenPrincipalIsNotUserAccount() {
        setAuthenticatedPrincipal("student@example.com");

        assertThatThrownBy(currentUserService::requireCurrentUser)
                .isInstanceOf(AuthenticationCredentialsNotFoundException.class)
                .hasMessage("Authenticated user account is required");
    }

    private UserAccount createUserAccount() {
        UserAccount userAccount = new UserAccount(
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        ReflectionTestUtils.setField(userAccount, "id", 1L);

        return userAccount;
    }

    private void setAuthenticatedPrincipal(Object principal) {
        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(
                        principal,
                        null,
                        Collections.emptyList()
                );

        SecurityContextHolder.getContext()
                .setAuthentication(authentication);
    }
}
