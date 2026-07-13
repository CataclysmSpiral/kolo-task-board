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
 * Current authenticated user destinations:
 *
 * /user/queue/activity
 *     Receives activity events currently targeted to the connected user.
 *
 * /user/queue/boards/{boardId}/activity
 *     Receives activity events for one board owned by the connected user.
 */
@Service
public class ActivityEventBroadcaster {

    private final SimpMessagingTemplate messagingTemplate;

    public ActivityEventBroadcaster(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    /**
     * Sends an activity event to WebSocket sessions authenticated as the
     * event actor. Board events are also sent to the actor's board-specific
     * user destination.
     *
     * @param event the activity event that should be broadcast
     */
    public void broadcast(ActivityEvent event) {
        ActivityEventResponse response =
                ActivityEventResponse.fromEntity(event);

        String actorEmail = event.getActor().getEmail();

        messagingTemplate.convertAndSendToUser(
                actorEmail,
                "/queue/activity",
                response
        );

        if (event.getBoardId() != null) {
            messagingTemplate.convertAndSendToUser(
                    actorEmail,
                    "/queue/boards/"
                            + event.getBoardId()
                            + "/activity",
                    response
            );
        }
    }
}