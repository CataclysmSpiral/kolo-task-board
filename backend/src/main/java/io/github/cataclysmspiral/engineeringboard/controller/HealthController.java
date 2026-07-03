package io.github.cataclysmspiral.engineeringboard.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * HealthController provides a simple endpoint to verify that the backend is running.
 *
 * This is useful during development because it gives us a quick way to check
 * whether the Spring Boot server is reachable from the browser, curl, or an API client.
 */
@RestController
public class HealthController {

    /**
     * Handles HTTP GET requests to /api/health.
     *
     * @return a small JSON response showing that the backend service is running
     */
    @GetMapping("/api/health")
    public Map<String, String> health() {
        return Map.of(
                "status", "UP",
                "service", "taskboard-backend"
        );
    }
}
