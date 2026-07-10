package io.github.cataclysmspiral.engineeringboard.service;

import java.util.Locale;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.cataclysmspiral.engineeringboard.dto.AuthResponse;
import io.github.cataclysmspiral.engineeringboard.dto.UserAccountResponse;
import io.github.cataclysmspiral.engineeringboard.error.AuthenticationFailedException;
import io.github.cataclysmspiral.engineeringboard.error.ResourceConflictException;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.UserAccountRepository;

/**
 * AuthService contains registration and login business logic.
 *
 * The service keeps authentication rules outside the controller:
 * - normalize email addresses
 * - reject duplicate registrations
 * - hash passwords with BCrypt
 * - validate login credentials
 * - issue JWT bearer tokens
 */
@Service
public class AuthService {

    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userAccountRepository = userAccountRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    /**
     * Registers a new user account and returns an authentication token.
     *
     * @param displayName user-facing display name
     * @param email submitted email address
     * @param password submitted plain-text password
     * @return authentication response containing token and safe user data
     */
    @Transactional
    public AuthResponse register(String displayName, String email, String password) {
        String normalizedEmail = normalizeEmail(email);

        if (userAccountRepository.existsByEmail(normalizedEmail)) {
            throw new ResourceConflictException("Email is already registered");
        }

        String passwordHash = passwordEncoder.encode(password);

        UserAccount userAccount = new UserAccount(
                displayName.trim(),
                normalizedEmail,
                passwordHash
        );

        UserAccount savedUserAccount = userAccountRepository.save(userAccount);
        String token = jwtService.generateToken(savedUserAccount);

        return new AuthResponse(
                token,
                UserAccountResponse.fromEntity(savedUserAccount)
        );
    }

    /**
     * Authenticates an existing user and returns an authentication token.
     *
     * The error message is intentionally generic so the API does not reveal
     * whether the email address or password was incorrect.
     *
     * @param email submitted email address
     * @param password submitted plain-text password
     * @return authentication response containing token and safe user data
     */
    public AuthResponse login(String email, String password) {
        String normalizedEmail = normalizeEmail(email);

        UserAccount userAccount = userAccountRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new AuthenticationFailedException("Invalid email or password"));

        if (!passwordEncoder.matches(password, userAccount.getPasswordHash())) {
            throw new AuthenticationFailedException("Invalid email or password");
        }

        String token = jwtService.generateToken(userAccount);

        return new AuthResponse(
                token,
                UserAccountResponse.fromEntity(userAccount)
        );
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
