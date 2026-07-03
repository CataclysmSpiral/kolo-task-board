package io.github.cataclysmspiral.engineeringboard.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;

import io.github.cataclysmspiral.engineeringboard.model.ActivityEvent;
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

    @InjectMocks
    private ActivityEventService activityEventService;

    /**
     * Verifies that recordEvent saves an ActivityEvent and broadcasts it.
     */
    @Test
    void recordEventShouldSaveAndBroadcastActivityEvent() {
        ActivityEvent savedEvent = new ActivityEvent(
                "TASK_CREATED",
                "Task \"Create backend API\" was created in column \"To Do\".",
                1L,
                10L,
                100L
        );

        ReflectionTestUtils.setField(savedEvent, "id", 1L);
        ReflectionTestUtils.setField(savedEvent, "createdAt", Instant.parse("2026-07-02T10:00:00Z"));

        when(activityEventRepository.save(org.mockito.ArgumentMatchers.any(ActivityEvent.class)))
                .thenReturn(savedEvent);

        ActivityEvent result = activityEventService.recordEvent(
                "TASK_CREATED",
                "Task \"Create backend API\" was created in column \"To Do\".",
                1L,
                10L,
                100L
        );

        assertThat(result.getId()).isEqualTo(1L);
        assertThat(result.getEventType()).isEqualTo("TASK_CREATED");
        assertThat(result.getMessage()).isEqualTo("Task \"Create backend API\" was created in column \"To Do\".");
        assertThat(result.getBoardId()).isEqualTo(1L);
        assertThat(result.getColumnId()).isEqualTo(10L);
        assertThat(result.getTaskId()).isEqualTo(100L);

        verify(activityEventBroadcaster).broadcast(savedEvent);
    }

    /**
     * Verifies that getAllEvents returns all activity events newest first.
     */
    @Test
    void getAllEventsShouldReturnEventsNewestFirst() {
        ActivityEvent event = createActivityEvent(
                1L,
                "TASK_MOVED",
                "Task \"Create backend API\" was moved from column \"To Do\" to column \"In Progress\".",
                1L,
                20L,
                100L
        );

        when(activityEventRepository.findAllByOrderByCreatedAtDesc())
                .thenReturn(List.of(event));

        List<ActivityEvent> result = activityEventService.getAllEvents();

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getEventType()).isEqualTo("TASK_MOVED");
        assertThat(result.get(0).getBoardId()).isEqualTo(1L);
    }

    /**
     * Verifies that getEventsForBoard returns only events for a specific board.
     */
    @Test
    void getEventsForBoardShouldReturnBoardSpecificEvents() {
        ActivityEvent event = createActivityEvent(
                2L,
                "COLUMN_CREATED",
                "Column \"To Do\" was created in board \"Engineering Workflow Board\".",
                1L,
                10L,
                null
        );

        when(activityEventRepository.findByBoardIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of(event));

        List<ActivityEvent> result = activityEventService.getEventsForBoard(1L);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getEventType()).isEqualTo("COLUMN_CREATED");
        assertThat(result.get(0).getBoardId()).isEqualTo(1L);
        assertThat(result.get(0).getColumnId()).isEqualTo(10L);
        assertThat(result.get(0).getTaskId()).isNull();
    }

    private ActivityEvent createActivityEvent(
            Long id,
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

        ReflectionTestUtils.setField(event, "id", id);
        ReflectionTestUtils.setField(event, "createdAt", Instant.parse("2026-07-02T10:00:00Z"));

        return event;
    }
}