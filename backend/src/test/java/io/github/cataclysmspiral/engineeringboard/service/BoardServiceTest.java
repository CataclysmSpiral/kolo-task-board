package io.github.cataclysmspiral.engineeringboard.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;
import io.github.cataclysmspiral.engineeringboard.model.Task;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.BoardColumnRepository;
import io.github.cataclysmspiral.engineeringboard.repository.BoardRepository;
import io.github.cataclysmspiral.engineeringboard.repository.TaskRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

/**
 * BoardServiceTest verifies business logic inside BoardService.
 *
 * Unlike controller tests, this test does not test HTTP endpoints.
 * It tests whether the service correctly saves, updates, deletes boards,
 * and records activity events.
 */
@ExtendWith(MockitoExtension.class)
class BoardServiceTest {

    @Mock
    private BoardRepository boardRepository;

    @Mock
    private BoardColumnRepository boardColumnRepository;

    @Mock
    private TaskRepository taskRepository;

    @Mock
    private ActivityEventService activityEventService;

    @Mock
    private CurrentUserService currentUserService;

    @Mock
    private BoardAccessService boardAccessService;

    @InjectMocks
    private BoardService boardService;

    /**
     * Verifies that board listing returns every board accessible to the
     * authenticated user.
     */
    @Test
    void getAllBoardsShouldReturnOwnedAndSharedBoards() {
        Board ownedBoard = createBoard(
                1L,
                "Owned Engineering Board",
                "A board owned by the authenticated user"
        );
        Board sharedBoard = createBoard(
                2L,
                "Shared Engineering Board",
                "A board shared with the authenticated user"
        );

        when(currentUserService.requireCurrentUserId()).thenReturn(1L);
        when(boardRepository.findAccessibleBoardsByUserAccountId(1L))
                .thenReturn(List.of(sharedBoard, ownedBoard));

        List<Board> result = boardService.getAllBoards();

        assertThat(result).containsExactly(
                sharedBoard,
                ownedBoard
        );

        verify(boardRepository)
                .findAccessibleBoardsByUserAccountId(1L);
    }

    /**
     * Verifies that createBoard saves a board and records a BOARD_CREATED activity event.
     */
    @Test
    void createBoardShouldSaveBoardAndRecordActivityEvent() {
        Board savedBoard = createBoard(
                1L,
                "Engineering Workflow Board",
                "A board for managing software engineering tasks"
        );

        when(currentUserService.requireCurrentUser())
                .thenReturn(savedBoard.getOwner());
        when(boardRepository.save(org.mockito.ArgumentMatchers.any(Board.class)))
                .thenReturn(savedBoard);

        Board result = boardService.createBoard(
                "Engineering Workflow Board",
                "A board for managing software engineering tasks"
        );

        assertThat(result.getId()).isEqualTo(1L);
        assertThat(result.getName()).isEqualTo("Engineering Workflow Board");
        assertThat(result.getDescription()).isEqualTo("A board for managing software engineering tasks");

        verify(activityEventService).recordEvent(
                "BOARD_CREATED",
                "Board \"Engineering Workflow Board\" was created.",
                1L,
                null,
                null
        );
    }

    /**
     * Verifies that getBoardById returns a board accessible through ownership
     * or membership.
     */
    @Test
    void getBoardByIdShouldReturnAccessibleBoard() {
        Board board = createBoard(
                1L,
                "Engineering Workflow Board",
                "A board for managing software engineering tasks"
        );

        when(boardAccessService.findAccessibleBoard(1L))
                .thenReturn(Optional.of(board));

        Optional<Board> result = boardService.getBoardById(1L);

        assertThat(result).containsSame(board);
        assertThat(result.orElseThrow().getName())
                .isEqualTo("Engineering Workflow Board");

        verify(boardAccessService).findAccessibleBoard(1L);
    }

    /**
     * Verifies that getBoardById returns empty when a board is missing or
     * inaccessible to the authenticated user.
     */
    @Test
    void getBoardByIdShouldReturnEmptyWhenBoardIsInaccessible() {
        when(boardAccessService.findAccessibleBoard(999L))
                .thenReturn(Optional.empty());

        Optional<Board> result = boardService.getBoardById(999L);

        assertThat(result).isEmpty();

        verify(boardAccessService).findAccessibleBoard(999L);
    }

    /**
     * Verifies that updateBoard updates board fields and records a BOARD_UPDATED activity event.
     */
    @Test
    void updateBoardShouldUpdateBoardAndRecordActivityEvent() {
        Board board = createBoard(
                1L,
                "Engineering Workflow Board",
                "A board for managing software engineering tasks"
        );

        when(currentUserService.requireCurrentUserId()).thenReturn(1L);
        when(boardRepository.findByIdAndOwnerId(1L, 1L)).thenReturn(Optional.of(board));
        when(boardRepository.save(board)).thenReturn(board);

        Optional<Board> result = boardService.updateBoard(
                1L,
                "Updated Engineering Board",
                "Updated board description"
        );

        assertThat(result).isPresent();
        assertThat(result.get().getId()).isEqualTo(1L);
        assertThat(result.get().getName()).isEqualTo("Updated Engineering Board");
        assertThat(result.get().getDescription()).isEqualTo("Updated board description");

        verify(activityEventService).recordEvent(
                "BOARD_UPDATED",
                "Board \"Updated Engineering Board\" was updated.",
                1L,
                null,
                null
        );
    }

    /**
     * Verifies that updateBoard returns Optional.empty when the board does not exist.
     */
    @Test
    void updateBoardShouldReturnEmptyWhenBoardDoesNotExist() {
        when(currentUserService.requireCurrentUserId()).thenReturn(1L);
        when(boardRepository.findByIdAndOwnerId(999L, 1L)).thenReturn(Optional.empty());

        Optional<Board> result = boardService.updateBoard(
                999L,
                "Updated Engineering Board",
                "Updated board description"
        );

        assertThat(result).isEmpty();
    }

    /**
     * Verifies that deleteBoard records BOARD_DELETED and deletes child tasks, columns, and the board.
     */
    @Test
    void deleteBoardShouldDeleteBoardColumnsAndTasksAndRecordActivityEvent() {
        Board board = createBoard(
                1L,
                "Engineering Workflow Board",
                "A board for managing software engineering tasks"
        );
        BoardColumn column = createColumn(board, 10L, "To Do", 0);
        Task task = createTask(column, 100L, "Create backend API", 0);

        when(currentUserService.requireCurrentUserId()).thenReturn(1L);
        when(boardRepository.findByIdAndOwnerId(1L, 1L)).thenReturn(Optional.of(board));
        when(boardColumnRepository.findByBoardIdOrderByPositionAsc(1L))
                .thenReturn(List.of(column));
        when(taskRepository.findByColumnIdOrderByPositionAsc(10L))
                .thenReturn(List.of(task));

        boolean result = boardService.deleteBoard(1L);

        assertThat(result).isTrue();

        verify(activityEventService).recordEvent(
                "BOARD_DELETED",
                "Board \"Engineering Workflow Board\" was deleted.",
                1L,
                null,
                null
        );

        verify(taskRepository).deleteAll(List.of(task));
        verify(boardColumnRepository).deleteAll(List.of(column));
        verify(boardRepository).delete(board);
    }

    /**
     * Verifies that deleteBoard returns false when the board does not exist.
     */
    @Test
    void deleteBoardShouldReturnFalseWhenBoardDoesNotExist() {
        when(currentUserService.requireCurrentUserId()).thenReturn(1L);
        when(boardRepository.findByIdAndOwnerId(999L, 1L)).thenReturn(Optional.empty());

        boolean result = boardService.deleteBoard(999L);

        assertThat(result).isFalse();
    }

    private Board createBoard(Long id, String name, String description) {
        UserAccount owner = createUserAccount();

        Board board = new Board(owner, name, description);

        ReflectionTestUtils.setField(board, "id", id);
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

    private UserAccount createUserAccount() {
        UserAccount userAccount = new UserAccount(
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        ReflectionTestUtils.setField(userAccount, "id", 1L);
        ReflectionTestUtils.setField(
                userAccount,
                "createdAt",
                Instant.parse("2026-07-02T09:00:00Z")
        );
        ReflectionTestUtils.setField(
                userAccount,
                "updatedAt",
                Instant.parse("2026-07-02T09:00:00Z")
        );

        return userAccount;
    }

    private BoardColumn createColumn(Board board, Long id, String name, Integer position) {
        BoardColumn column = new BoardColumn(board, name, position);

        ReflectionTestUtils.setField(column, "id", id);
        ReflectionTestUtils.setField(column, "createdAt", Instant.parse("2026-07-02T10:05:00Z"));
        ReflectionTestUtils.setField(column, "updatedAt", Instant.parse("2026-07-02T10:05:00Z"));

        return column;
    }

    private Task createTask(BoardColumn column, Long id, String title, Integer position) {
        Task task = new Task(
                column,
                title,
                "Build REST endpoints for boards, columns, and tasks",
                position
        );

        ReflectionTestUtils.setField(task, "id", id);
        ReflectionTestUtils.setField(task, "createdAt", Instant.parse("2026-07-02T10:10:00Z"));
        ReflectionTestUtils.setField(task, "updatedAt", Instant.parse("2026-07-02T10:10:00Z"));

        return task;
    }
}
