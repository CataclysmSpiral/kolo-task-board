package io.github.cataclysmspiral.engineeringboard.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import io.github.cataclysmspiral.engineeringboard.dto.WorkspaceSummaryResponse;
import io.github.cataclysmspiral.engineeringboard.service.WorkspaceSummaryService;

/**
 * WorkspaceSummaryController exposes the authenticated workspace totals.
 */
@RestController
public class WorkspaceSummaryController {

    private final WorkspaceSummaryService workspaceSummaryService;

    public WorkspaceSummaryController(
            WorkspaceSummaryService workspaceSummaryService
    ) {
        this.workspaceSummaryService = workspaceSummaryService;
    }

    @GetMapping("/api/workspace/summary")
    public WorkspaceSummaryResponse getSummary() {
        return workspaceSummaryService.getSummary();
    }
}
