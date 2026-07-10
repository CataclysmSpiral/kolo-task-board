package io.github.cataclysmspiral.engineeringboard.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.BoardColumnRepository;
import io.github.cataclysmspiral.engineeringboard.repository.BoardRepository;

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
    private BoardRepository boardRepository;

    @Mock
    private ActivityEventService activityEventService;

    @Mock
    private CurrentUserService currentUserService;

    @InjectMocks
    private BoardColumnService boardColumnService;

    /**
     * Verifies that getColumnsForBoard returns columns ordered by position.
     */
    @Test
    void getColumnsForBoardShouldReturnColumnsOrderedByPosition() {
        Board board = createBoard();

        BoardColumn todoColumn = createColumn(board, 10L, "To Do", 0);
        BoardColumn inProgressColumn = createColumn(board, 11L, "In Progress", 1);

        when(currentUserService.requireCurrentUserId()).thenReturn(1L);
        when(
                boardColumnRepository
                        .findByBoardIdAndBoardOwnerIdOrderByPositionAsc(
                                1L,
                                1L
                        )
        ).thenReturn(List.of(todoColumn, inProgressColumn));

        List<BoardColumn> result = boardColumnService.getColumnsForBoard(1L);

        assertThat(result).hasSize(2);
        assertThat(result.get(0).getName()).isEqualTo("To Do");
        assertThat(result.get(1).getName()).isEqualTo("In Progress");
    }

    /**
     * Verifies that createColumn saves a column and records a COLUMN_CREATED activity event.
     */
    @Test
    void createColumnShouldSaveColumnAndRecordActivityEventWhenBoardExists() {
        Board board = createBoard();
        BoardColumn savedColumn = createColumn(board, 10L, "To Do", 0);

        when(currentUserService.requireCurrentUserId()).thenReturn(1L);
        when(boardRepository.findByIdAndOwnerId(1L, 1L))
                .thenReturn(Optional.of(board));
        when(boardColumnRepository.save(org.mockito.ArgumentMatchers.any(BoardColumn.class)))
                .thenReturn(savedColumn);

        Optional<BoardColumn> result = boardColumnService.createColumn(
                1L,
                "To Do",
                0
        );

        assertThat(result).isPresent();
        assertThat(result.get().getId()).isEqualTo(10L);
        assertThat(result.get().getName()).isEqualTo("To Do");
        assertThat(result.get().getPosition()).isEqualTo(0);

        verify(activityEventService).recordEvent(
                "COLUMN_CREATED",
                "Column \"To Do\" was created in board \"Engineering Workflow Board\".",
                1L,
                10L,
                null
        );
    }

    /**
     * Verifies that createColumn returns Optional.empty when the board does not exist.
     */
    @Test
    void createColumnShouldReturnEmptyWhenBoardDoesNotExist() {
        when(currentUserService.requireCurrentUserId()).thenReturn(1L);
        when(boardRepository.findByIdAndOwnerId(999L, 1L))
                .thenReturn(Optional.empty());

        Optional<BoardColumn> result = boardColumnService.createColumn(
                999L,
                "To Do",
                0
        );

        assertThat(result).isEmpty();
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