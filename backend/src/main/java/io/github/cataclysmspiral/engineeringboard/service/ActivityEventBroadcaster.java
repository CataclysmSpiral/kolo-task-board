package io.github.cataclysmspiral.engineeringboard.service;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import io.github.cataclysmspiral.engineeringboard.dto.ActivityEventResponse;
import io.github.cataclysmspiral.engineeringboard.model.ActivityEvent;

/**
 * ActivityEventBroadcaster sends activity events to connected WebSocket clients.
 *
 * This service connects the activity-event system to the real-time collaboration layer.
 *
 * Current planned destinations:
 *
 * /topic/activity
 *     Receives all activity events.
 *
 * /topic/boards/{boardId}/activity
 *     Receives activity events for one specific board.
 */
@Service
public class ActivityEventBroadcaster {

    private final SimpMessagingTemplate messagingTemplate;

    public ActivityEventBroadcaster(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    /**
     * Broadcasts an activity event to all connected clients and, if possible,
     * to clients subscribed to the specific board activity topic.
     *
     * @param event the activity event that should be broadcast
     */
    public void broadcast(ActivityEvent event) {
        ActivityEventResponse response = ActivityEventResponse.fromEntity(event);

        messagingTemplate.convertAndSend(
                "/topic/activity",
                response
        );

        if (event.getBoardId() != null) {
            messagingTemplate.convertAndSend(
                    "/topic/boards/" + event.getBoardId() + "/activity",
                    response
            );
        }
    }
}