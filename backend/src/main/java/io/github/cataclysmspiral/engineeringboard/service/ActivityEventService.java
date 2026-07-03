package io.github.cataclysmspiral.engineeringboard.service;

import java.util.List;

import org.springframework.stereotype.Service;

import io.github.cataclysmspiral.engineeringboard.model.ActivityEvent;
import io.github.cataclysmspiral.engineeringboard.repository.ActivityEventRepository;

/**
 * ActivityEventService contains business logic for recording and reading
 * important events that happen inside the task board system.
 *
 * This service is part of the event-driven foundation of the project.
 * Events are saved to the database and then broadcast to connected WebSocket clients.
 */
@Service
public class ActivityEventService {

    private final ActivityEventRepository activityEventRepository;
    private final ActivityEventBroadcaster activityEventBroadcaster;

    public ActivityEventService(
            ActivityEventRepository activityEventRepository,
            ActivityEventBroadcaster activityEventBroadcaster
    ) {
        this.activityEventRepository = activityEventRepository;
        this.activityEventBroadcaster = activityEventBroadcaster;
    }

    /**
     * Records a new activity event.
     *
     * The event is first saved to the database.
     * After saving, the event is broadcast to connected WebSocket clients.
     *
     * @param eventType the type of event, such as BOARD_CREATED or TASK_CREATED
     * @param message a human-readable description of what happened
     * @param boardId optional board ID related to the event
     * @param columnId optional column ID related to the event
     * @param taskId optional task ID related to the event
     * @return the saved activity event
     */
    public ActivityEvent recordEvent(
            String eventType,
            String message,
            Long boardId,
            Long columnId,
            Long taskId
    ) {
        ActivityEvent event = new ActivityEvent(
                eventType,
                message,
                boardId,
                columnId,
                taskId
        );

        ActivityEvent savedEvent = activityEventRepository.save(event);

        activityEventBroadcaster.broadcast(savedEvent);

        return savedEvent;
    }

    /**
     * Returns all activity events in the system, ordered from newest to oldest.
     *
     * @return all activity events, newest first
     */
    public List<ActivityEvent> getAllEvents() {
        return activityEventRepository.findAllByOrderByCreatedAtDesc();
    }

    /**
     * Returns activity events for a specific board, ordered from newest to oldest.
     *
     * @param boardId the ID of the board
     * @return activity events for the board, newest first
     */
    public List<ActivityEvent> getEventsForBoard(Long boardId) {
        return activityEventRepository.findByBoardIdOrderByCreatedAtDesc(boardId);
    }
}