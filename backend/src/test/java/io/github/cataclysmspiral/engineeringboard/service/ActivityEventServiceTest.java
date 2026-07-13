package io.github.cataclysmspiral.engineeringboard.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;

import io.github.cataclysmspiral.engineeringboard.error.ResourceNotFoundException;
import io.github.cataclysmspiral.engineeringboard.model.ActivityEvent;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.ActivityEventRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

/**
 * ActivityEventServiceTest verifies business logic inside ActivityEventService.
 *
 * Activity events are important because they support:
 * - activity history
 * - audit trail behavior
 * - future WebSocket real-time updates
 */
@ExtendWith(MockitoExtension.class)
class ActivityEventServiceTest {

    @Mock
    private ActivityEventRepository activityEventRepository;

    @Mock
    private ActivityEventBroadcaster activityEventBroadcaster;

    @Mock
    private CurrentUserService currentUserService;

    @Mock
    private BoardAccessService boardAccessService;

    @InjectMocks
    private ActivityEventService activityEventService;

    /**
     * Verifies that recordEvent saves an ActivityEvent and broadcasts it.
     */
    @Test
    void recordEventShouldSaveAndBroadcastActivityEvent() {
        UserAccount owner = new UserAccount(
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        ReflectionTestUtils.setField(owner, "id", 1L);

        ActivityEvent savedEvent = new ActivityEvent(
                owner,
                "TASK_CREATED",
                "Task \"Create backend API\" was created in column \"To Do\".",
                1L,
                10L,
                100L
        );

        ReflectionTestUtils.setField(savedEvent, "id", 1L);
        ReflectionTestUtils.setField(savedEvent, "createdAt", Instant.parse("2026-07-02T10:00:00Z"));

        when(currentUserService.requireCurrentUser()).thenReturn(owner);
        when(
                activityEventRepository.save(
                        org.mockito.ArgumentMatchers.any(ActivityEvent.class)
                )
        ).thenReturn(savedEvent);

        ActivityEvent result = activityEventService.recordEvent(
                "TASK_CREATED",
                "Task \"Create backend API\" was created in column \"To Do\".",
                1L,
                10L,
                100L
        );

        assertThat(result.getId()).isEqualTo(1L);
        assertThat(result.getActor()).isSameAs(owner);
        assertThat(result.getEventType()).isEqualTo("TASK_CREATED");
        assertThat(result.getMessage()).isEqualTo("Task \"Create backend API\" was created in column \"To Do\".");
        assertThat(result.getBoardId()).isEqualTo(1L);
        assertThat(result.getColumnId()).isEqualTo(10L);
        assertThat(result.getTaskId()).isEqualTo(100L);

        verify(activityEventBroadcaster).broadcast(savedEvent);
    }

    /**
     * Verifies that global history returns activity from every board currently
     * accessible to the authenticated user, regardless of the event actor.
     */
    @Test
    void getAllEventsShouldReturnAccessibleActivityNewestFirst() {
        ActivityEvent ownerEvent = createActivityEvent(
                1L,
                "TASK_MOVED",
                "Task \"Create backend API\" was moved.",
                1L,
                20L,
                100L
        );
        ActivityEvent memberEvent = createActivityEvent(
                2L,
                "COLUMN_CREATED",
                "Column \"Review\" was created.",
                2L,
                30L,
                null
        );
        ReflectionTestUtils.setField(
                memberEvent.getActor(),
                "id",
                2L
        );

        when(currentUserService.requireCurrentUserId())
                .thenReturn(1L);
        when(
                activityEventRepository
                        .findAccessibleEventsByUserAccountId(1L)
        ).thenReturn(List.of(memberEvent, ownerEvent));

        List<ActivityEvent> result =
                activityEventService.getAllEvents();

        assertThat(result).containsExactly(
                memberEvent,
                ownerEvent
        );
        assertThat(result.getFirst().getEventType())
                .isEqualTo("COLUMN_CREATED");
        assertThat(result.getFirst().getBoardId())
                .isEqualTo(2L);
        assertThat(result)
                .extracting(event -> event.getActor().getId())
                .containsExactly(2L, 1L);

        verify(currentUserService).requireCurrentUserId();
        verify(activityEventRepository)
                .findAccessibleEventsByUserAccountId(1L);
    }

    /**
     * Verifies that an owner or member receives all activity for an accessible
     * board, including events performed by another actor.
     */
    @Test
    void getEventsForBoardShouldReturnAllActorsForAccessibleBoard() {
        ActivityEvent ownerEvent = createActivityEvent(
                2L,
                "COLUMN_CREATED",
                "Column \"To Do\" was created.",
                1L,
                10L,
                null
        );
        ActivityEvent memberEvent = createActivityEvent(
                3L,
                "TASK_CREATED",
                "Task \"Review pull request\" was created.",
                1L,
                10L,
                100L
        );
        ReflectionTestUtils.setField(
                memberEvent.getActor(),
                "id",
                2L
        );

        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(true);
        when(
                activityEventRepository
                        .findByBoardIdOrderByCreatedAtDesc(1L)
        ).thenReturn(List.of(memberEvent, ownerEvent));

        List<ActivityEvent> result =
                activityEventService.getEventsForBoard(1L);

        assertThat(result).containsExactly(
                memberEvent,
                ownerEvent
        );
        assertThat(result)
                .extracting(ActivityEvent::getEventType)
                .containsExactly(
                        "TASK_CREATED",
                        "COLUMN_CREATED"
                );
        assertThat(result)
                .extracting(event -> event.getActor().getId())
                .containsExactly(2L, 1L);

        verify(boardAccessService).canAccessBoard(1L);
        verify(activityEventRepository)
                .findByBoardIdOrderByCreatedAtDesc(1L);
    }

    /**
     * Verifies that activity is hidden when the board is missing or
     * inaccessible to the authenticated user.
     */
    @Test
    void getEventsForBoardShouldRejectMissingOrInaccessibleBoard() {
        when(boardAccessService.canAccessBoard(999L))
                .thenReturn(false);

        assertThatThrownBy(
                () -> activityEventService.getEventsForBoard(999L)
        )
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Board not found with ID: 999");

        verify(boardAccessService).canAccessBoard(999L);
        verifyNoInteractions(activityEventRepository);
    }

    private ActivityEvent createActivityEvent(
            Long id,
            String eventType,
            String message,
            Long boardId,
            Long columnId,
            Long taskId
    ) {
        UserAccount owner = new UserAccount(
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        ReflectionTestUtils.setField(owner, "id", 1L);

        ActivityEvent event = new ActivityEvent(
                owner,
                eventType,
                message,
                boardId,
                columnId,
                taskId
        );

        ReflectionTestUtils.setField(event, "id", id);
        ReflectionTestUtils.setField(event, "createdAt", Instant.parse("2026-07-02T10:00:00Z"));

        return event;
    }
}
