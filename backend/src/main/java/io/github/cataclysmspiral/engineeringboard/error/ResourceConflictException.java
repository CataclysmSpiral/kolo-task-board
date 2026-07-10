package io.github.cataclysmspiral.engineeringboard.error;

/**
 * ResourceConflictException is thrown when a request conflicts with existing data.
 *
 * Example:
 * A user tries to register with an email address that is already used by
 * another account.
 */
public class ResourceConflictException extends RuntimeException {

    public ResourceConflictException(String message) {
        super(message);
    }
}
