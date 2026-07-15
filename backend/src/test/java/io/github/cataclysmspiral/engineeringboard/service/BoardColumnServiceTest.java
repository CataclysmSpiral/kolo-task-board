package io.github.cataclysmspiral.engineeringboard.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;
import io.github.cataclysmspiral.engineeringboard.model.Task;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.BoardColumnRepository;
import io.github.cataclysmspiral.engineeringboard.repository.TaskRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

/**
 * BoardColumnServiceTest verifies business logic inside BoardColumnService.
 *
 * These tests check whether columns are loaded, created, and logged correctly.
 */
@ExtendWith(MockitoExtension.class)
class BoardColumnServiceTest {

    @Mock
    private BoardColumnRepository boardColumnRepository;

    @Mock
    private TaskRepository taskRepository;

    @Mock
    private ActivityEventService activityEventService;

    @Mock
    private BoardAccessService boardAccessService;

    @InjectMocks
    private BoardColumnService boardColumnService;

    /**
     * Verifies that an owner or member can load columns from an accessible
     * board in position order.
     */
    @Test
    void getColumnsForBoardShouldReturnColumnsForAccessibleBoard() {
        Board board = createBoard();

        BoardColumn todoColumn =
                createColumn(board, 10L, "To Do", 0);
        BoardColumn inProgressColumn =
                createColumn(board, 11L, "In Progress", 1);

        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(true);
        when(boardColumnRepository.findByBoardIdOrderByPositionAsc(1L))
                .thenReturn(List.of(todoColumn, inProgressColumn));

        List<BoardColumn> result =
                boardColumnService.getColumnsForBoard(1L);

        assertThat(result).containsExactly(
                todoColumn,
                inProgressColumn
        );

        verify(boardAccessService).canAccessBoard(1L);
        verify(boardColumnRepository)
                .findByBoardIdOrderByPositionAsc(1L);
    }

    /**
     * Verifies that an owner or member can create a column in an accessible
     * board and that the change records an activity event.
     */
    @Test
    void createColumnShouldSaveColumnForAccessibleBoard() {
        Board board = createBoard();
        BoardColumn savedColumn =
                createColumn(board, 10L, "To Do", 0);

        when(boardAccessService.findAccessibleBoard(1L))
                .thenReturn(Optional.of(board));
        when(
                boardColumnRepository.save(
                        org.mockito.ArgumentMatchers.any(
                                BoardColumn.class
                        )
                )
        ).thenReturn(savedColumn);

        Optional<BoardColumn> result =
                boardColumnService.createColumn(
                        1L,
                        "To Do",
                        0
                );

        assertThat(result).containsSame(savedColumn);
        assertThat(result.orElseThrow().getId()).isEqualTo(10L);
        assertThat(result.orElseThrow().getName()).isEqualTo("To Do");
        assertThat(result.orElseThrow().getPosition()).isEqualTo(0);

        verify(boardAccessService).findAccessibleBoard(1L);
        verify(activityEventService).recordEvent(
                "COLUMN_CREATED",
                "Column \"To Do\" was created in board "
                        + "\"Engineering Workflow Board\".",
                1L,
                10L,
                null
        );
    }

    /**
     * Verifies that an unrelated account cannot create a column in a missing
     * or inaccessible board.
     */
    @Test
    void createColumnShouldReturnEmptyWhenBoardIsInaccessible() {
        when(boardAccessService.findAccessibleBoard(999L))
                .thenReturn(Optional.empty());

        Optional<BoardColumn> result =
                boardColumnService.createColumn(
                        999L,
                        "To Do",
                        0
                );

        assertThat(result).isEmpty();

        verify(boardAccessService).findAccessibleBoard(999L);
        verifyNoInteractions(
                boardColumnRepository,
                activityEventService
        );
    }

    /**
     * Verifies that an unrelated account receives no columns for a missing or
     * inaccessible board.
     */
    @Test
    void getColumnsForBoardShouldReturnEmptyWhenBoardIsInaccessible() {
        when(boardAccessService.canAccessBoard(999L))
                .thenReturn(false);

        List<BoardColumn> result =
                boardColumnService.getColumnsForBoard(999L);

        assertThat(result).isEmpty();

        verify(boardAccessService).canAccessBoard(999L);
        verifyNoInteractions(boardColumnRepository);
    }

    /**
     * Verifies that changing both column fields records the original and new
     * name and position in the COLUMN_UPDATED activity event.
     */
    @Test
    void updateColumnShouldDescribeNameAndPositionChanges() {
        Board board = createBoard();
        BoardColumn column =
                createColumn(board, 10L, "To Do", 0);

        when(boardColumnRepository.findById(10L))
                .thenReturn(Optional.of(column));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(true);
        when(boardColumnRepository.save(column))
                .thenReturn(column);

        Optional<BoardColumn> result =
                boardColumnService.updateColumn(
                        10L,
                        "Ready",
                        2
                );

        assertThat(result).containsSame(column);
        assertThat(column.getName()).isEqualTo("Ready");
        assertThat(column.getPosition()).isEqualTo(2);

        verify(boardColumnRepository).findById(10L);
        verify(boardAccessService).canAccessBoard(1L);
        verify(boardColumnRepository).save(column);
        verify(activityEventService).recordEvent(
                "COLUMN_UPDATED",
                "Column renamed from \"To Do\" to \"Ready\" "
                        + "and moved from position 0 to position 2 "
                        + "in board \"Engineering Workflow Board\".",
                1L,
                10L,
                null
        );
    }

    /**
     * Verifies that a name-only update describes the previous and new names
     * without incorrectly reporting a position change.
     */
    @Test
    void updateColumnShouldDescribeNameOnlyChange() {
        Board board = createBoard();
        BoardColumn column =
                createColumn(board, 10L, "To Do", 0);

        when(boardColumnRepository.findById(10L))
                .thenReturn(Optional.of(column));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(true);
        when(boardColumnRepository.save(column))
                .thenReturn(column);

        Optional<BoardColumn> result =
                boardColumnService.updateColumn(
                        10L,
                        "Ready",
                        0
                );

        assertThat(result).containsSame(column);
        assertThat(column.getName()).isEqualTo("Ready");
        assertThat(column.getPosition()).isZero();

        verify(activityEventService).recordEvent(
                "COLUMN_UPDATED",
                "Column renamed from \"To Do\" to \"Ready\" "
                        + "in board \"Engineering Workflow Board\".",
                1L,
                10L,
                null
        );
    }

    /**
     * Verifies that a position-only update records both the original and new
     * positions while retaining the unchanged column name.
     */
    @Test
    void updateColumnShouldDescribePositionOnlyChange() {
        Board board = createBoard();
        BoardColumn column =
                createColumn(board, 10L, "To Do", 0);

        when(boardColumnRepository.findById(10L))
                .thenReturn(Optional.of(column));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(true);
        when(boardColumnRepository.save(column))
                .thenReturn(column);

        Optional<BoardColumn> result =
                boardColumnService.updateColumn(
                        10L,
                        "To Do",
                        2
                );

        assertThat(result).containsSame(column);
        assertThat(column.getName()).isEqualTo("To Do");
        assertThat(column.getPosition()).isEqualTo(2);

        verify(activityEventService).recordEvent(
                "COLUMN_UPDATED",
                "Column \"To Do\" moved from position 0 to position 2 "
                        + "in board \"Engineering Workflow Board\".",
                1L,
                10L,
                null
        );
    }

    /**
     * Verifies that an inaccessible column cannot be updated and does not
     * interact with persistence or activity recording after authorization.
     */
    @Test
    void updateColumnShouldReturnEmptyWhenBoardIsInaccessible() {
        Board board = createBoard();
        BoardColumn column =
                createColumn(board, 10L, "To Do", 0);

        when(boardColumnRepository.findById(10L))
                .thenReturn(Optional.of(column));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(false);

        Optional<BoardColumn> result =
                boardColumnService.updateColumn(
                        10L,
                        "Ready",
                        2
                );

        assertThat(result).isEmpty();
        assertThat(column.getName()).isEqualTo("To Do");
        assertThat(column.getPosition()).isZero();

        verify(boardColumnRepository).findById(10L);
        verify(boardAccessService).canAccessBoard(1L);
        verifyNoInteractions(
                taskRepository,
                activityEventService
        );
    }

    /**
     * Verifies that deleting an accessible column removes its child tasks,
     * records one column deletion event, and then deletes the column.
     */
    @Test
    void deleteColumnShouldDeleteTasksAndRecordActivityEvent() {
        Board board = createBoard();
        BoardColumn column =
                createColumn(board, 10L, "To Do", 0);
        Task task = new Task(
                column,
                "Create backend API",
                "Implement the column endpoints",
                0
        );

        ReflectionTestUtils.setField(task, "id", 100L);

        when(boardColumnRepository.findById(10L))
                .thenReturn(Optional.of(column));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(true);
        when(taskRepository.findByColumnIdOrderByPositionAsc(10L))
                .thenReturn(List.of(task));

        boolean result =
                boardColumnService.deleteColumn(10L);

        assertThat(result).isTrue();

        verify(boardColumnRepository).findById(10L);
        verify(boardAccessService).canAccessBoard(1L);
        verify(taskRepository)
                .findByColumnIdOrderByPositionAsc(10L);
        verify(activityEventService).recordEvent(
                "COLUMN_DELETED",
                "Column \"To Do\" was deleted from board "
                        + "\"Engineering Workflow Board\".",
                1L,
                10L,
                null
        );
        verify(taskRepository).deleteAll(List.of(task));
        verify(boardColumnRepository).delete(column);
    }

    /**
     * Verifies that an inaccessible column cannot be deleted and that no child
     * tasks, activity, or column data are modified.
     */
    @Test
    void deleteColumnShouldReturnFalseWhenBoardIsInaccessible() {
        Board board = createBoard();
        BoardColumn column =
                createColumn(board, 10L, "To Do", 0);

        when(boardColumnRepository.findById(10L))
                .thenReturn(Optional.of(column));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(false);

        boolean result =
                boardColumnService.deleteColumn(10L);

        assertThat(result).isFalse();

        verify(boardColumnRepository).findById(10L);
        verify(boardAccessService).canAccessBoard(1L);
        verifyNoInteractions(
                taskRepository,
                activityEventService
        );
    }

    private Board createBoard() {
        UserAccount owner = new UserAccount(
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        ReflectionTestUtils.setField(owner, "id", 1L);

        Board board = new Board(
                owner,
                "Engineering Workflow Board",
                "A board for managing software engineering tasks"
        );

        ReflectionTestUtils.setField(board, "id", 1L);
        ReflectionTestUtils.setField(
                board,
                "createdAt",
                Instant.parse("2026-07-02T10:00:00Z")
        );
        ReflectionTestUtils.setField(
                board,
                "updatedAt",
                Instant.parse("2026-07-02T10:00:00Z")
        );

        return board;
    }

    private BoardColumn createColumn(Board board, Long id, String name, Integer position) {
        BoardColumn column = new BoardColumn(
                board,
                name,
                position
        );

        ReflectionTestUtils.setField(column, "id", id);
        ReflectionTestUtils.setField(column, "createdAt", Instant.parse("2026-07-02T10:05:00Z"));
        ReflectionTestUtils.setField(column, "updatedAt", Instant.parse("2026-07-02T10:05:00Z"));

        return column;
    }
}
