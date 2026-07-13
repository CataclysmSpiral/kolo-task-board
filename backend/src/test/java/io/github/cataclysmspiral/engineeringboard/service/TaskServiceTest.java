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
 * TaskServiceTest verifies business logic inside TaskService.
 *
 * These tests focus on task creation, task movement, and activity-event recording.
 */
@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock
    private TaskRepository taskRepository;

    @Mock
    private BoardColumnRepository boardColumnRepository;

    @Mock
    private ActivityEventService activityEventService;

    @Mock
    private BoardAccessService boardAccessService;

    @InjectMocks
    private TaskService taskService;

    /**
     * Verifies that an owner or member can load tasks from a column whose
     * board is accessible.
     */
    @Test
    void getTasksForColumnShouldReturnTasksForAccessibleBoard() {
        Board board = createBoard();
        BoardColumn column =
                createColumn(board, 10L, "To Do", 0);
        Task firstTask =
                createTask(column, 100L, "Create backend API", 0);
        Task secondTask =
                createTask(column, 101L, "Write backend tests", 1);

        when(boardColumnRepository.findById(10L))
                .thenReturn(Optional.of(column));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(true);
        when(taskRepository.findByColumnIdOrderByPositionAsc(10L))
                .thenReturn(List.of(firstTask, secondTask));

        List<Task> result =
                taskService.getTasksForColumn(10L);

        assertThat(result).containsExactly(
                firstTask,
                secondTask
        );

        verify(boardColumnRepository).findById(10L);
        verify(boardAccessService).canAccessBoard(1L);
        verify(taskRepository)
                .findByColumnIdOrderByPositionAsc(10L);
    }

    /**
     * Verifies that task listing returns empty when the requested column does
     * not exist.
     */
    @Test
    void getTasksForColumnShouldReturnEmptyWhenColumnDoesNotExist() {
        when(boardColumnRepository.findById(999L))
                .thenReturn(Optional.empty());

        List<Task> result =
                taskService.getTasksForColumn(999L);

        assertThat(result).isEmpty();

        verify(boardColumnRepository).findById(999L);
        verifyNoInteractions(
                boardAccessService,
                taskRepository
        );
    }

    /**
     * Verifies that task listing returns empty when the column exists but its
     * board is inaccessible to the authenticated user.
     */
    @Test
    void getTasksForColumnShouldReturnEmptyWhenBoardIsInaccessible() {
        Board board = createBoard();
        BoardColumn column =
                createColumn(board, 10L, "To Do", 0);

        when(boardColumnRepository.findById(10L))
                .thenReturn(Optional.of(column));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(false);

        List<Task> result =
                taskService.getTasksForColumn(10L);

        assertThat(result).isEmpty();

        verify(boardColumnRepository).findById(10L);
        verify(boardAccessService).canAccessBoard(1L);
        verifyNoInteractions(taskRepository);
    }

    /**
     * Verifies that an owner or member can create a task in a column whose
     * board is accessible.
     */
    @Test
    void createTaskShouldSaveTaskForAccessibleBoard() {
        Board board = createBoard();
        BoardColumn column =
                createColumn(board, 10L, "To Do", 0);
        Task savedTask =
                createTask(column, 100L, "Create backend API", 0);

        when(boardColumnRepository.findById(10L))
                .thenReturn(Optional.of(column));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(true);
        when(
                taskRepository.save(
                        org.mockito.ArgumentMatchers.any(Task.class)
                )
        ).thenReturn(savedTask);

        Optional<Task> result =
                taskService.createTask(
                        10L,
                        "Create backend API",
                        "Build REST endpoints for boards, columns, and tasks",
                        0
                );

        assertThat(result).containsSame(savedTask);
        assertThat(result.orElseThrow().getId()).isEqualTo(100L);
        assertThat(result.orElseThrow().getTitle())
                .isEqualTo("Create backend API");
        assertThat(result.orElseThrow().getPosition()).isEqualTo(0);

        verify(boardColumnRepository).findById(10L);
        verify(boardAccessService).canAccessBoard(1L);
        verify(activityEventService).recordEvent(
                "TASK_CREATED",
                "Task \"Create backend API\" was created in column "
                        + "\"To Do\".",
                1L,
                10L,
                100L
        );
    }

    /**
     * Verifies that task creation returns empty when the requested column does
     * not exist.
     */
    @Test
    void createTaskShouldReturnEmptyWhenColumnDoesNotExist() {
        when(boardColumnRepository.findById(999L))
                .thenReturn(Optional.empty());

        Optional<Task> result =
                taskService.createTask(
                        999L,
                        "Create backend API",
                        "Build REST endpoints for boards, columns, and tasks",
                        0
                );

        assertThat(result).isEmpty();

        verify(boardColumnRepository).findById(999L);
        verifyNoInteractions(
                boardAccessService,
                taskRepository,
                activityEventService
        );
    }

    /**
     * Verifies that an unrelated account cannot create a task in an existing
     * column whose board is inaccessible.
     */
    @Test
    void createTaskShouldReturnEmptyWhenBoardIsInaccessible() {
        Board board = createBoard();
        BoardColumn column =
                createColumn(board, 10L, "To Do", 0);

        when(boardColumnRepository.findById(10L))
                .thenReturn(Optional.of(column));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(false);

        Optional<Task> result =
                taskService.createTask(
                        10L,
                        "Create backend API",
                        "Build REST endpoints for boards, columns, and tasks",
                        0
                );

        assertThat(result).isEmpty();

        verify(boardColumnRepository).findById(10L);
        verify(boardAccessService).canAccessBoard(1L);
        verifyNoInteractions(
                taskRepository,
                activityEventService
        );
    }

    /**
     * Verifies that a task can move when both the source board and target
     * board are accessible to the authenticated user.
     */
    @Test
    void moveTaskShouldMoveTaskWhenBothBoardsAreAccessible() {
        Board sourceBoard = createBoard();
        Board targetBoard = createBoard();
        ReflectionTestUtils.setField(targetBoard, "id", 2L);

        BoardColumn originalColumn =
                createColumn(sourceBoard, 10L, "To Do", 0);
        BoardColumn targetColumn =
                createColumn(targetBoard, 20L, "In Progress", 1);

        Task existingTask =
                createTask(
                        originalColumn,
                        100L,
                        "Create backend API",
                        0
                );
        Task movedTask =
                createTask(
                        targetColumn,
                        100L,
                        "Create backend API",
                        0
                );

        when(taskRepository.findById(100L))
                .thenReturn(Optional.of(existingTask));
        when(boardColumnRepository.findById(20L))
                .thenReturn(Optional.of(targetColumn));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(true);
        when(boardAccessService.canAccessBoard(2L))
                .thenReturn(true);
        when(taskRepository.save(existingTask))
                .thenReturn(movedTask);

        Optional<Task> result =
                taskService.moveTask(
                        100L,
                        20L,
                        0
                );

        assertThat(result).containsSame(movedTask);
        assertThat(result.orElseThrow().getColumn().getId())
                .isEqualTo(20L);
        assertThat(result.orElseThrow().getPosition())
                .isEqualTo(0);

        verify(taskRepository).findById(100L);
        verify(boardColumnRepository).findById(20L);
        verify(boardAccessService).canAccessBoard(1L);
        verify(boardAccessService).canAccessBoard(2L);
        verify(activityEventService).recordEvent(
                "TASK_MOVED",
                "Task \"Create backend API\" was moved from column "
                        + "\"To Do\" to column \"In Progress\".",
                2L,
                20L,
                100L
        );
    }

    /**
     * Verifies that movement returns empty immediately when the source task
     * does not exist.
     */
    @Test
    void moveTaskShouldReturnEmptyWhenTaskDoesNotExist() {
        when(taskRepository.findById(999L))
                .thenReturn(Optional.empty());

        Optional<Task> result =
                taskService.moveTask(
                        999L,
                        20L,
                        0
                );

        assertThat(result).isEmpty();

        verify(taskRepository).findById(999L);
        verifyNoInteractions(
                boardColumnRepository,
                boardAccessService,
                activityEventService
        );
    }

    /**
     * Verifies that movement stops before loading the target column when the
     * source task belongs to an inaccessible board.
     */
    @Test
    void moveTaskShouldReturnEmptyWhenSourceBoardIsInaccessible() {
        Board sourceBoard = createBoard();
        BoardColumn originalColumn =
                createColumn(sourceBoard, 10L, "To Do", 0);
        Task existingTask =
                createTask(
                        originalColumn,
                        100L,
                        "Create backend API",
                        0
                );

        when(taskRepository.findById(100L))
                .thenReturn(Optional.of(existingTask));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(false);

        Optional<Task> result =
                taskService.moveTask(
                        100L,
                        20L,
                        0
                );

        assertThat(result).isEmpty();
        assertThat(existingTask.getColumn())
                .isSameAs(originalColumn);
        assertThat(existingTask.getPosition()).isEqualTo(0);

        verify(taskRepository).findById(100L);
        verify(boardAccessService).canAccessBoard(1L);
        verifyNoInteractions(
                boardColumnRepository,
                activityEventService
        );
    }

    /**
     * Verifies that movement returns empty when the source board is accessible
     * but the target column does not exist.
     */
    @Test
    void moveTaskShouldReturnEmptyWhenTargetColumnDoesNotExist() {
        Board sourceBoard = createBoard();
        BoardColumn originalColumn =
                createColumn(sourceBoard, 10L, "To Do", 0);
        Task existingTask =
                createTask(
                        originalColumn,
                        100L,
                        "Create backend API",
                        0
                );

        when(taskRepository.findById(100L))
                .thenReturn(Optional.of(existingTask));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(true);
        when(boardColumnRepository.findById(999L))
                .thenReturn(Optional.empty());

        Optional<Task> result =
                taskService.moveTask(
                        100L,
                        999L,
                        0
                );

        assertThat(result).isEmpty();
        assertThat(existingTask.getColumn())
                .isSameAs(originalColumn);
        assertThat(existingTask.getPosition()).isEqualTo(0);

        verify(taskRepository).findById(100L);
        verify(boardAccessService).canAccessBoard(1L);
        verify(boardColumnRepository).findById(999L);
        verifyNoInteractions(activityEventService);
    }

    /**
     * Verifies that movement is rejected when the source board is accessible
     * but the target column belongs to an inaccessible board.
     */
    @Test
    void moveTaskShouldReturnEmptyWhenTargetBoardIsInaccessible() {
        Board sourceBoard = createBoard();
        Board targetBoard = createBoard();
        ReflectionTestUtils.setField(targetBoard, "id", 2L);

        BoardColumn originalColumn =
                createColumn(sourceBoard, 10L, "To Do", 0);
        BoardColumn targetColumn =
                createColumn(targetBoard, 20L, "In Progress", 1);

        Task existingTask =
                createTask(
                        originalColumn,
                        100L,
                        "Create backend API",
                        0
                );

        when(taskRepository.findById(100L))
                .thenReturn(Optional.of(existingTask));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(true);
        when(boardColumnRepository.findById(20L))
                .thenReturn(Optional.of(targetColumn));
        when(boardAccessService.canAccessBoard(2L))
                .thenReturn(false);

        Optional<Task> result =
                taskService.moveTask(
                        100L,
                        20L,
                        0
                );

        assertThat(result).isEmpty();
        assertThat(existingTask.getColumn())
                .isSameAs(originalColumn);
        assertThat(existingTask.getPosition()).isEqualTo(0);

        verify(taskRepository).findById(100L);
        verify(boardAccessService).canAccessBoard(1L);
        verify(boardColumnRepository).findById(20L);
        verify(boardAccessService).canAccessBoard(2L);
        verifyNoInteractions(activityEventService);
    }

    /**
     * Verifies that an owner or member can update a task whose board is
     * accessible.
     */
    @Test
    void updateTaskShouldUpdateTaskForAccessibleBoard() {
        Board board = createBoard();
        BoardColumn column = createColumn(board, 10L, "To Do", 0);
        Task existingTask = createTask(column, 100L, "Create backend API", 0);

        when(taskRepository.findById(100L))
                .thenReturn(Optional.of(existingTask));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(true);
        when(taskRepository.save(existingTask)).thenReturn(existingTask);

        Optional<Task> result = taskService.updateTask(
                100L,
                "Update backend API",
                "Document task update behavior"
        );

        assertThat(result).isPresent();
        assertThat(result.get().getId()).isEqualTo(100L);
        assertThat(result.get().getTitle()).isEqualTo("Update backend API");
        assertThat(result.get().getDescription()).isEqualTo("Document task update behavior");
        assertThat(result.get().getColumn().getId()).isEqualTo(10L);

        verify(activityEventService).recordEvent(
                "TASK_UPDATED",
                "Task \"Update backend API\" was updated in column \"To Do\".",
                1L,
                10L,
                100L
        );
    }

    /**
     * Verifies that updateTask returns Optional.empty when the task does not exist.
     */
    @Test
    void updateTaskShouldReturnEmptyWhenTaskDoesNotExist() {
        when(taskRepository.findById(999L))
                .thenReturn(Optional.empty());

        Optional<Task> result = taskService.updateTask(
                999L,
                "Update backend API",
                "Document task update behavior"
        );

        assertThat(result).isEmpty();

        verify(taskRepository).findById(999L);
    }

    /**
     * Verifies that an unrelated account cannot update an existing task whose
     * board is inaccessible.
     */
    @Test
    void updateTaskShouldReturnEmptyWhenBoardIsInaccessible() {
        Board board = createBoard();
        BoardColumn column =
                createColumn(board, 10L, "To Do", 0);
        Task existingTask =
                createTask(column, 100L, "Create backend API", 0);

        when(taskRepository.findById(100L))
                .thenReturn(Optional.of(existingTask));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(false);

        Optional<Task> result =
                taskService.updateTask(
                        100L,
                        "Update backend API",
                        "Document task update behavior"
                );

        assertThat(result).isEmpty();
        assertThat(existingTask.getTitle())
                .isEqualTo("Create backend API");

        verify(taskRepository).findById(100L);
        verify(boardAccessService).canAccessBoard(1L);
        verifyNoInteractions(activityEventService);
    }

    /**
     * Verifies that an owner or member can delete a task whose board is
     * accessible and that the deletion records an activity event.
     */
    @Test
    void deleteTaskShouldDeleteTaskForAccessibleBoard() {
        Board board = createBoard();
        BoardColumn column = createColumn(board, 10L, "To Do", 0);
        Task existingTask = createTask(column, 100L, "Create backend API", 0);

        when(taskRepository.findById(100L))
                .thenReturn(Optional.of(existingTask));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(true);

        boolean result = taskService.deleteTask(100L);

        assertThat(result).isTrue();

        verify(activityEventService).recordEvent(
                "TASK_DELETED",
                "Task \"Create backend API\" was deleted from column \"To Do\".",
                1L,
                10L,
                100L
        );

        verify(taskRepository).delete(existingTask);
    }

    /**
     * Verifies that deleteTask returns false when the task does not exist.
     */
    @Test
    void deleteTaskShouldReturnFalseWhenTaskDoesNotExist() {
        when(taskRepository.findById(999L))
                .thenReturn(Optional.empty());

        boolean result = taskService.deleteTask(999L);

        assertThat(result).isFalse();

        verify(taskRepository).findById(999L);
    }

    /**
     * Verifies that an unrelated account cannot delete an existing task whose
     * board is inaccessible.
     */
    @Test
    void deleteTaskShouldReturnFalseWhenBoardIsInaccessible() {
        Board board = createBoard();
        BoardColumn column =
                createColumn(board, 10L, "To Do", 0);
        Task existingTask =
                createTask(column, 100L, "Create backend API", 0);

        when(taskRepository.findById(100L))
                .thenReturn(Optional.of(existingTask));
        when(boardAccessService.canAccessBoard(1L))
                .thenReturn(false);

        boolean result = taskService.deleteTask(100L);

        assertThat(result).isFalse();

        verify(taskRepository).findById(100L);
        verify(boardAccessService).canAccessBoard(1L);
        verifyNoInteractions(activityEventService);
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
