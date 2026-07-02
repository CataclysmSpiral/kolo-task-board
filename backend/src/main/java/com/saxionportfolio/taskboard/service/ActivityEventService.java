package com.saxionportfolio.taskboard.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.saxionportfolio.taskboard.model.ActivityEvent;
import com.saxionportfolio.taskboard.repository.ActivityEventRepository;

/**
 * ActivityEventService contains business logic for recording and reading
 * important events that happen inside the task board system.
 *
 * This service is part of the event-driven foundation of the project.
 * Later, these events can also be broadcast through WebSockets so connected
 * clients receive real-time updates.
 */
@Service
public class ActivityEventService {

    private final ActivityEventRepository activityEventRepository;

    public ActivityEventService(ActivityEventRepository activityEventRepository) {
        this.activityEventRepository = activityEventRepository;
    }

    /**
     * Records a new activity event.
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

        return activityEventRepository.save(event);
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