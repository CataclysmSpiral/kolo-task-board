package io.github.cataclysmspiral.engineeringboard.error;

/**
 * InvalidRequestException represents a request that cannot be processed
 * because a submitted value violates an application-level input rule.
 */
public class InvalidRequestException extends RuntimeException {

    public InvalidRequestException(String message) {
        super(message);
    }
}
