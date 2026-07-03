package io.github.cataclysmspiral.engineeringboard.error;

import java.time.Instant;

/**
 * ApiErrorResponse represents a structured JSON error response returned by the API.
 *
 * Instead of returning empty error responses, the backend can return useful
 * information that helps frontend clients and developers understand what went wrong.
 */
public class ApiErrorResponse {

    private final int status;
    private final String error;
    private final String message;
    private final String path;
    private final Instant timestamp;

    public ApiErrorResponse(
            int status,
            String error,
            String message,
            String path,
            Instant timestamp
    ) {
        this.status = status;
        this.error = error;
        this.message = message;
        this.path = path;
        this.timestamp = timestamp;
    }

    public int getStatus() {
        return status;
    }

    public String getError() {
        return error;
    }

    public String getMessage() {
        return message;
    }

    public String getPath() {
        return path;
    }

    public Instant getTimestamp() {
        return timestamp;
    }
}