package io.github.cataclysmspiral.engineeringboard.service;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.Set;

import javax.crypto.SecretKey;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

/**
 * JwtService creates and validates JSON Web Tokens for authenticated users.
 *
 * The application uses signed JWT bearer tokens for stateless authentication.
 * The token subject is the user's normalized email address.
 */
@Service
public class JwtService {

    private static final Logger LOGGER =
            LoggerFactory.getLogger(JwtService.class);

    /**
     * Secrets that are published in the repository for local development
     * and the Docker demo. They must never protect real data.
     */
    private static final Set<String> PUBLIC_DEMO_SECRETS = Set.of(
            "development-secret-key-for-engineering-board-jwt-please-change",
            "local-docker-demo-secret-key-for-kolo-jwt-change-before-production"
    );

    private final SecretKey signingKey;
    private final long expirationMillis;

    public JwtService(
            @Value("${app.jwt.secret:development-secret-key-for-engineering-board-jwt-please-change}") String jwtSecret,
            @Value("${app.jwt.expiration-millis}") long expirationMillis
    ) {
        this.signingKey = Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
        this.expirationMillis = expirationMillis;

        if (PUBLIC_DEMO_SECRETS.contains(jwtSecret)) {
            LOGGER.warn(
                    "JWT signing uses a publicly documented demo secret. "
                            + "Set APP_JWT_SECRET to a long random value "
                            + "before any real deployment."
            );
        }
    }

    /**
     * Generates a signed JWT for the authenticated user.
     *
     * @param userAccount authenticated user account
     * @return signed JWT string
     */
    public String generateToken(UserAccount userAccount) {
        Instant now = Instant.now();
        Instant expiresAt = now.plusMillis(expirationMillis);

        return Jwts.builder()
                .subject(userAccount.getEmail())
                .claim("userId", userAccount.getId())
                .claim("displayName", userAccount.getDisplayName())
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiresAt))
                .signWith(signingKey)
                .compact();
    }

    /**
     * Extracts the email address stored as the token subject.
     *
     * @param token signed JWT string
     * @return normalized email address from the token subject
     */
    public String extractEmail(String token) {
        return parseClaims(token).getSubject();
    }

    /**
     * Checks whether a token is valid for the given user account.
     *
     * @param token signed JWT string
     * @param userAccount user account loaded from the database
     * @return true when the token is valid and belongs to the user
     */
    public boolean isTokenValid(String token, UserAccount userAccount) {
        try {
            String email = extractEmail(token);
            return userAccount.getEmail().equals(email);
        } catch (JwtException | IllegalArgumentException exception) {
            return false;
        }
    }

    private Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
