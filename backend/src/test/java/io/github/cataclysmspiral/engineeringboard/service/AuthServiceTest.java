package io.github.cataclysmspiral.engineeringboard.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;

import io.github.cataclysmspiral.engineeringboard.dto.AuthResponse;
import io.github.cataclysmspiral.engineeringboard.error.AuthenticationFailedException;
import io.github.cataclysmspiral.engineeringboard.error.ResourceConflictException;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.UserAccountRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

/**
 * AuthServiceTest verifies registration and login business logic.
 */
@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserAccountRepository userAccountRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AuthService authService;

    /**
     * Verifies that registration normalizes email, hashes the password,
     * saves the user, and returns a JWT response.
     */
    @Test
    void registerShouldCreateUserAndReturnAuthResponse() {
        UserAccount savedUser = createUserAccount(
                1L,
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        when(userAccountRepository.existsByEmail("student@example.com")).thenReturn(false);
        when(passwordEncoder.encode("strong-password")).thenReturn("hashed-password");
        when(userAccountRepository.save(any(UserAccount.class))).thenReturn(savedUser);
        when(jwtService.generateToken(savedUser)).thenReturn("jwt-token");

        AuthResponse response = authService.register(
                " Portfolio Student ",
                " Student@Example.COM ",
                "strong-password"
        );

        ArgumentCaptor<UserAccount> userCaptor = ArgumentCaptor.forClass(UserAccount.class);
        verify(userAccountRepository).save(userCaptor.capture());

        UserAccount userToSave = userCaptor.getValue();

        assertThat(userToSave.getDisplayName()).isEqualTo("Portfolio Student");
        assertThat(userToSave.getEmail()).isEqualTo("student@example.com");
        assertThat(userToSave.getPasswordHash()).isEqualTo("hashed-password");

        assertThat(response.getToken()).isEqualTo("jwt-token");
        assertThat(response.getTokenType()).isEqualTo("Bearer");
        assertThat(response.getUser().getId()).isEqualTo(1L);
        assertThat(response.getUser().getDisplayName()).isEqualTo("Portfolio Student");
        assertThat(response.getUser().getEmail()).isEqualTo("student@example.com");
    }

    /**
     * Verifies that registration rejects duplicate email addresses.
     */
    @Test
    void registerShouldThrowConflictWhenEmailAlreadyExists() {
        when(userAccountRepository.existsByEmail("student@example.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(
                "Portfolio Student",
                "Student@Example.COM",
                "strong-password"
        ))
                .isInstanceOf(ResourceConflictException.class)
                .hasMessage("Email is already registered");
    }

    /**
     * Verifies that login returns a JWT response when credentials are valid.
     */
    @Test
    void loginShouldReturnAuthResponseWhenCredentialsAreValid() {
        UserAccount user = createUserAccount(
                1L,
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        when(userAccountRepository.findByEmail("student@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("strong-password", "hashed-password")).thenReturn(true);
        when(jwtService.generateToken(user)).thenReturn("jwt-token");

        AuthResponse response = authService.login(
                " Student@Example.COM ",
                "strong-password"
        );

        assertThat(response.getToken()).isEqualTo("jwt-token");
        assertThat(response.getTokenType()).isEqualTo("Bearer");
        assertThat(response.getUser().getId()).isEqualTo(1L);
        assertThat(response.getUser().getDisplayName()).isEqualTo("Portfolio Student");
        assertThat(response.getUser().getEmail()).isEqualTo("student@example.com");
    }

    /**
     * Verifies that login uses a generic error when the email does not exist.
     */
    @Test
    void loginShouldThrowAuthenticationFailedWhenEmailDoesNotExist() {
        when(userAccountRepository.findByEmail("missing@example.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(
                "missing@example.com",
                "strong-password"
        ))
                .isInstanceOf(AuthenticationFailedException.class)
                .hasMessage("Invalid email or password");
    }

    /**
     * Verifies that login uses a generic error when the password is incorrect.
     */
    @Test
    void loginShouldThrowAuthenticationFailedWhenPasswordIsInvalid() {
        UserAccount user = createUserAccount(
                1L,
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        when(userAccountRepository.findByEmail("student@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong-password", "hashed-password")).thenReturn(false);

        assertThatThrownBy(() -> authService.login(
                "student@example.com",
                "wrong-password"
        ))
                .isInstanceOf(AuthenticationFailedException.class)
                .hasMessage("Invalid email or password");
    }

    private UserAccount createUserAccount(
            Long id,
            String displayName,
            String email,
            String passwordHash
    ) {
        UserAccount userAccount = new UserAccount(displayName, email, passwordHash);

        ReflectionTestUtils.setField(userAccount, "id", id);
        ReflectionTestUtils.setField(userAccount, "createdAt", Instant.parse("2026-07-10T10:00:00Z"));
        ReflectionTestUtils.setField(userAccount, "updatedAt", Instant.parse("2026-07-10T10:00:00Z"));

        return userAccount;
    }
}
