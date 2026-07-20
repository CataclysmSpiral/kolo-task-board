package io.github.cataclysmspiral.engineeringboard.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.github.cataclysmspiral.engineeringboard.dto.WorkspaceSearchResponse;
import io.github.cataclysmspiral.engineeringboard.error.InvalidRequestException;
import io.github.cataclysmspiral.engineeringboard.service.WorkspaceSearchService;

/**
 * WorkspaceSearchController exposes authenticated workspace search.
 */
@RestController
public class WorkspaceSearchController {

    private final WorkspaceSearchService workspaceSearchService;

    public WorkspaceSearchController(
            WorkspaceSearchService workspaceSearchService
    ) {
        this.workspaceSearchService = workspaceSearchService;
    }

    @GetMapping("/api/search")
    public WorkspaceSearchResponse search(
            @RequestParam(name = "q", required = false)
            String query
    ) {
        if (query == null || query.trim().length() < 2) {
            throw new InvalidRequestException(
                    "Search query must contain at least 2 characters"
            );
        }

        if (query.trim().length() > 120) {
            throw new InvalidRequestException(
                    "Search query must be at most 120 characters"
            );
        }

        return workspaceSearchService.search(query);
    }
}
