package io.github.cataclysmspiral.engineeringboard.service;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import io.github.cataclysmspiral.engineeringboard.model.ActivityEvent;

@ExtendWith(MockitoExtension.class)
class BoardMembershipChangedListenerTest {

    @Mock
    private ActivityEventService activityEventService;

    @Mock
    private ActivityEventBroadcaster activityEventBroadcaster;

    @Mock
    private ActivityEvent activityEvent;

    @InjectMocks
    private BoardMembershipChangedListener listener;

    @Test
    void memberAddedShouldRecordActivityOnly() {
        BoardMembershipChangedEvent event =
                new BoardMembershipChangedEvent(
                        "MEMBER_ADDED",
                        "Sai added Saife to board Calculating.",
                        2L,
                        "member@example.com",
                        false
                );

        when(activityEventService.recordEvent(
                event.eventType(),
                event.message(),
                event.boardId(),
                null,
                null
        )).thenReturn(activityEvent);

        listener.handleMembershipChanged(event);

        verify(activityEventService).recordEvent(
                event.eventType(),
                event.message(),
                event.boardId(),
                null,
                null
        );
        verifyNoInteractions(activityEventBroadcaster);
    }

    @Test
    void memberRemovedShouldNotifyAffectedUserSeparately() {
        BoardMembershipChangedEvent event =
                new BoardMembershipChangedEvent(
                        "MEMBER_REMOVED",
                        "Sai removed Saife from board Calculating.",
                        2L,
                        "member@example.com",
                        true
                );

        when(activityEventService.recordEvent(
                event.eventType(),
                event.message(),
                event.boardId(),
                null,
                null
        )).thenReturn(activityEvent);

        listener.handleMembershipChanged(event);

        verify(activityEventService).recordEvent(
                event.eventType(),
                event.message(),
                event.boardId(),
                null,
                null
        );
        verify(activityEventBroadcaster).broadcastGlobalToUser(
                activityEvent,
                "member@example.com"
        );
    }
}
