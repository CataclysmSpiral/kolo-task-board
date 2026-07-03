package io.github.cataclysmspiral.engineeringboard.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import io.github.cataclysmspiral.engineeringboard.dto.ActivityEventResponse;
import io.github.cataclysmspiral.engineeringboard.service.ActivityEventService;

/**
 * ActivityEventController exposes REST API endpoints for reading activity history.
 *
 * Activity history makes the task board more than a basic CRUD application.
 * It gives users and reviewers visibility into what changed inside the system.
 *
 * Later, these same activity events can also be used for WebSocket real-time updates.
 */
@RestController
public class ActivityEventController {

    private final ActivityEventService activityEventService;

    public ActivityEventController(ActivityEventService activityEventService) {
        this.activityEventService = activityEventService;
    }

    /**
     * Handles GET /api/activity.
     *
     * @return all activity events in the system, newest first
     */
    @GetMapping("/api/activity")
    public List<ActivityEventResponse> getAllEvents() {
        return activityEventService.getAllEvents()
                .stream()
                .map(ActivityEventResponse::fromEntity)
                .toList();
    }

    /**
     * Handles GET /api/boards/{boardId}/activity.
     *
     * @param boardId the ID of the board
     * @return activity events for the board, newest first
     */
    @GetMapping("/api/boards/{boardId}/activity")
    public List<ActivityEventResponse> getEventsForBoard(@PathVariable Long boardId) {
        return activityEventService.getEventsForBoard(boardId)
                .stream()
                .map(ActivityEventResponse::fromEntity)
                .toList();
    }
}