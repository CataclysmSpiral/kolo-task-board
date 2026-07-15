package io.github.cataclysmspiral.engineeringboard.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;

import javax.crypto.SecretKey;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

/**
 * JwtServiceTest verifies signed-token identity, lifetime, and expiration
 * behavior without loading the Spring application context.
 */
class JwtServiceTest {

    private static final String JWT_SECRET =
            "test-secret-key-for-engineering-board-jwt-validation";
    private static final long SIX_HOURS_MILLIS =
            Duration.ofHours(6).toMillis();

    /**
     * Verifies that a generated token contains the authenticated user's
     * identity and uses the configured six-hour lifetime.
     */
    @Test
    void generateTokenShouldUseConfiguredSixHourLifetime() {
        JwtService jwtService =
                new JwtService(JWT_SECRET, SIX_HOURS_MILLIS);
        UserAccount userAccount = createUserAccount();

        String token = jwtService.generateToken(userAccount);
        Claims claims = parseClaims(token);

        assertThat(claims.getSubject())
                .isEqualTo("student@example.com");
        assertThat(claims.get("userId", Long.class))
                .isEqualTo(1L);
        assertThat(claims.get("displayName", String.class))
                .isEqualTo("Portfolio Student");

        Instant issuedAt = claims.getIssuedAt().toInstant();
        Instant expiresAt = claims.getExpiration().toInstant();

        assertThat(Duration.between(issuedAt, expiresAt))
                .isEqualTo(Duration.ofHours(6));
    }

    /**
     * Verifies that a valid token is accepted only for the account identified
     * by its normalized email subject.
     */
    @Test
    void isTokenValidShouldRequireMatchingUserEmail() {
        JwtService jwtService =
                new JwtService(JWT_SECRET, SIX_HOURS_MILLIS);
        UserAccount matchingUser = createUserAccount();
        UserAccount differentUser = new UserAccount(
                "Different User",
                "different@example.com",
                "hashed-password"
        );

        String token = jwtService.generateToken(matchingUser);

        assertThat(
                jwtService.isTokenValid(token, matchingUser)
        ).isTrue();
        assertThat(
                jwtService.isTokenValid(token, differentUser)
        ).isFalse();
    }

    /**
     * Verifies that a token whose configured lifetime has already elapsed is
     * rejected rather than authenticating the user.
     */
    @Test
    void isTokenValidShouldRejectExpiredToken() {
        JwtService jwtService =
                new JwtService(JWT_SECRET, -1L);
        UserAccount userAccount = createUserAccount();

        String expiredToken =
                jwtService.generateToken(userAccount);

        assertThat(
                jwtService.isTokenValid(
                        expiredToken,
                        userAccount
                )
        ).isFalse();
    }

    private Claims parseClaims(String token) {
        SecretKey signingKey = Keys.hmacShaKeyFor(
                JWT_SECRET.getBytes(StandardCharsets.UTF_8)
        );

        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    private UserAccount createUserAccount() {
        UserAccount userAccount = new UserAccount(
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        ReflectionTestUtils.setField(
                userAccount,
                "id",
                1L
        );

        return userAccount;
    }
}
