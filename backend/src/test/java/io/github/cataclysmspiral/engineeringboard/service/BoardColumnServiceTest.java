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
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.BoardColumnRepository;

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
