package io.github.cataclysmspiral.engineeringboard.error;

/**
 * ResourceNotFoundException is thrown when a requested resource does not exist.
 *
 * Examples:
 * - Board not found
 * - Column not found
 * - Task not found
 *
 * A global exception handler will later convert this exception into a structured
 * JSON error response with HTTP 404 status.
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}