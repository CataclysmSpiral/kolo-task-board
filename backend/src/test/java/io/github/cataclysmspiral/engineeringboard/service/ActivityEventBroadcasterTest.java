package io.github.cataclysmspiral.engineeringboard.service;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;

import java.time.Instant;

import io.github.cataclysmspiral.engineeringboard.dto.ActivityEventResponse;
import io.github.cataclysmspiral.engineeringboard.model.ActivityEvent;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.test.util.ReflectionTestUtils;

/**
 * ActivityEventBroadcasterTest verifies that activity events are sent to
 * the correct authenticated WebSocket/STOMP user destinations.
 *
 * This test is part of the real-time collaboration foundation.
 */
@ExtendWith(MockitoExtension.class)
class ActivityEventBroadcasterTest {

    @Mock
    private SimpMessagingTemplate messagingTemplate;

    @InjectMocks
    private ActivityEventBroadcaster activityEventBroadcaster;

    /**
     * Verifies that an activity event with a board ID is broadcast to both:
     *
     * - the global activity topic
     * - the board-specific activity topic
     */
    @Test
    void broadcastShouldSendEventToOwnerGlobalAndBoardQueues() {
        UserAccount owner = createOwner();

        ActivityEvent event = new ActivityEvent(
                owner,
                "TASK_MOVED",
                "Task \"Create backend API\" was moved from column \"To Do\" to column \"In Progress\".",
                1L,
                20L,
                100L
        );

        ReflectionTestUtils.setField(event, "id", 5L);
        ReflectionTestUtils.setField(event, "createdAt", Instant.parse("2026-07-03T10:00:00Z"));

        activityEventBroadcaster.broadcast(event);

        ArgumentCaptor<ActivityEventResponse> globalMessageCaptor =
                ArgumentCaptor.forClass(ActivityEventResponse.class);

        verify(messagingTemplate).convertAndSendToUser(
                eq("student@example.com"),
                eq("/queue/activity"),
                globalMessageCaptor.capture()
        );

        ActivityEventResponse globalMessage = globalMessageCaptor.getValue();

        org.assertj.core.api.Assertions.assertThat(globalMessage.getId()).isEqualTo(5L);
        org.assertj.core.api.Assertions.assertThat(globalMessage.getActorId()).isEqualTo(1L);
        org.assertj.core.api.Assertions.assertThat(globalMessage.getActorDisplayName())
                .isEqualTo("Portfolio Student");
        org.assertj.core.api.Assertions.assertThat(globalMessage.getEventType()).isEqualTo("TASK_MOVED");
        org.assertj.core.api.Assertions.assertThat(globalMessage.getBoardId()).isEqualTo(1L);
        org.assertj.core.api.Assertions.assertThat(globalMessage.getColumnId()).isEqualTo(20L);
        org.assertj.core.api.Assertions.assertThat(globalMessage.getTaskId()).isEqualTo(100L);

        verify(messagingTemplate).convertAndSendToUser(
                eq("student@example.com"),
                eq("/queue/boards/1/activity"),
                org.mockito.ArgumentMatchers.any(ActivityEventResponse.class)
        );
    }

    /**
     * Verifies that an activity event without a board ID is only broadcast
     * to the global activity topic.
     */
    @Test
    void broadcastShouldOnlySendToOwnerGlobalQueueWhenBoardIdIsMissing() {
        UserAccount owner = createOwner();

        ActivityEvent event = new ActivityEvent(
                owner,
                "SYSTEM_EVENT",
                "System event without board context.",
                null,
                null,
                null
        );

        ReflectionTestUtils.setField(event, "id", 6L);
        ReflectionTestUtils.setField(event, "createdAt", Instant.parse("2026-07-03T10:05:00Z"));

        activityEventBroadcaster.broadcast(event);

        verify(messagingTemplate).convertAndSendToUser(
                eq("student@example.com"),
                eq("/queue/activity"),
                org.mockito.ArgumentMatchers.any(ActivityEventResponse.class)
        );

        org.mockito.Mockito.verify(
                messagingTemplate,
                org.mockito.Mockito.never()
        ).convertAndSendToUser(
                eq("student@example.com"),
                eq("/queue/boards/null/activity"),
                org.mockito.ArgumentMatchers.any(ActivityEventResponse.class)
        );
    }

    private UserAccount createOwner() {
        UserAccount owner = new UserAccount(
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        ReflectionTestUtils.setField(owner, "id", 1L);

        return owner;
    }

}
