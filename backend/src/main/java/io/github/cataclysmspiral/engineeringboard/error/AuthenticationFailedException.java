package io.github.cataclysmspiral.engineeringboard.error;

/**
 * AuthenticationFailedException is thrown when login credentials are invalid.
 *
 * The API intentionally returns a generic authentication error instead of
 * revealing whether the email address or password was incorrect.
 */
public class AuthenticationFailedException extends RuntimeException {

    public AuthenticationFailedException(String message) {
        super(message);
    }
}
