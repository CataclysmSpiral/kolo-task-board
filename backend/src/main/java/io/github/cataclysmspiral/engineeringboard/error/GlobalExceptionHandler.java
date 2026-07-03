package io.github.cataclysmspiral.engineeringboard.error;

import java.time.Instant;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import jakarta.servlet.http.HttpServletRequest;

/**
 * GlobalExceptionHandler converts application exceptions into structured JSON API errors.
 *
 * This gives frontend clients useful error information instead of empty responses.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    /**
     * Handles ResourceNotFoundException and returns a structured HTTP 404 response.
     *
     * Example response:
     *
     * {
     *   "status": 404,
     *   "error": "Not Found",
     *   "message": "Board not found",
     *   "path": "/api/boards/999",
     *   "timestamp": "2026-07-03T12:00:00Z"
     * }
     *
     * @param exception the not-found exception
     * @param request the current HTTP request
     * @return structured 404 JSON response
     */
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleResourceNotFound(
            ResourceNotFoundException exception,
            HttpServletRequest request
    ) {
        ApiErrorResponse response = new ApiErrorResponse(
                HttpStatus.NOT_FOUND.value(),
                HttpStatus.NOT_FOUND.getReasonPhrase(),
                exception.getMessage(),
                request.getRequestURI(),
                Instant.now()
        );

        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
    }
}