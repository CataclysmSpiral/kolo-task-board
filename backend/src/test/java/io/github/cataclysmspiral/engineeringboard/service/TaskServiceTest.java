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
import io.github.cataclysmspiral.engineeringboard.repository.TaskRepository;

import org.junit.jupiter.api.BeforeEach;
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
    private CurrentUserService currentUserService;

    @InjectMocks
    private TaskService taskService;

    @BeforeEach
    void configureAuthenticatedUser() {
        when(currentUserService.requireCurrentUserId()).thenReturn(1L);
    }

    /**
     * Verifies that getTasksForColumn returns tasks ordered by position.
     */
    @Test
    void getTasksForColumnShouldReturnTasksOrderedByPosition() {
        Board board = createBoard();
        BoardColumn column = createColumn(board, 10L, "To Do", 0);

        Task firstTask = createTask(column, 100L, "Create backend API", 0);
        Task secondTask = createTask(column, 101L, "Write backend tests", 1);

        when(taskRepository.findByColumnIdAndColumnBoardOwnerIdOrderByPositionAsc(10L, 1L))
                .thenReturn(List.of(firstTask, secondTask));

        List<Task> result = taskService.getTasksForColumn(10L);

        assertThat(result).hasSize(2);
        assertThat(result.get(0).getTitle()).isEqualTo("Create backend API");
        assertThat(result.get(1).getTitle()).isEqualTo("Write backend tests");
    }

    /**
     * Verifies that createTask saves a task and records a TASK_CREATED activity event.
     */
    @Test
    void createTaskShouldSaveTaskAndRecordActivityEventWhenColumnExists() {
        Board board = createBoard();
        BoardColumn column = createColumn(board, 10L, "To Do", 0);
        Task savedTask = createTask(column, 100L, "Create backend API", 0);

        when(boardColumnRepository.findByIdAndBoardOwnerId(10L, 1L)).thenReturn(Optional.of(column));
        when(taskRepository.save(org.mockito.ArgumentMatchers.any(Task.class)))
                .thenReturn(savedTask);

        Optional<Task> result = taskService.createTask(
                10L,
                "Create backend API",
                "Build REST endpoints for boards, columns, and tasks",
                0
        );

        assertThat(result).isPresent();
        assertThat(result.get().getId()).isEqualTo(100L);
        assertThat(result.get().getTitle()).isEqualTo("Create backend API");
        assertThat(result.get().getPosition()).isEqualTo(0);

        verify(activityEventService).recordEvent(
                "TASK_CREATED",
                "Task \"Create backend API\" was created in column \"To Do\".",
                1L,
                10L,
                100L
        );
    }

    /**
     * Verifies that createTask returns Optional.empty when the column does not exist.
     */
    @Test
    void createTaskShouldReturnEmptyWhenColumnDoesNotExist() {
        when(boardColumnRepository.findByIdAndBoardOwnerId(999L, 1L)).thenReturn(Optional.empty());

        Optional<Task> result = taskService.createTask(
                999L,
                "Create backend API",
                "Build REST endpoints for boards, columns, and tasks",
                0
        );

        assertThat(result).isEmpty();
    }

    /**
     * Verifies that moveTask moves a task to another column and records a TASK_MOVED activity event.
     */
    @Test
    void moveTaskShouldMoveTaskAndRecordActivityEvent() {
        Board board = createBoard();

        BoardColumn originalColumn = createColumn(board, 10L, "To Do", 0);
        BoardColumn targetColumn = createColumn(board, 20L, "In Progress", 1);

        Task existingTask = createTask(originalColumn, 100L, "Create backend API", 0);
        Task movedTask = createTask(targetColumn, 100L, "Create backend API", 0);

        when(taskRepository.findByIdAndColumnBoardOwnerId(100L, 1L)).thenReturn(Optional.of(existingTask));
        when(boardColumnRepository.findByIdAndBoardOwnerId(20L, 1L)).thenReturn(Optional.of(targetColumn));
        when(taskRepository.save(existingTask)).thenReturn(movedTask);

        Optional<Task> result = taskService.moveTask(
                100L,
                20L,
                0
        );

        assertThat(result).isPresent();
        assertThat(result.get().getId()).isEqualTo(100L);
        assertThat(result.get().getColumn().getId()).isEqualTo(20L);
        assertThat(result.get().getPosition()).isEqualTo(0);

        verify(activityEventService).recordEvent(
                "TASK_MOVED",
                "Task \"Create backend API\" was moved from column \"To Do\" to column \"In Progress\".",
                1L,
                20L,
                100L
        );
    }

    /**
     * Verifies that moveTask returns Optional.empty when the task does not exist.
     */
    @Test
    void moveTaskShouldReturnEmptyWhenTaskDoesNotExist() {
        when(taskRepository.findByIdAndColumnBoardOwnerId(999L, 1L)).thenReturn(Optional.empty());
        when(boardColumnRepository.findByIdAndBoardOwnerId(20L, 1L)).thenReturn(Optional.of(createColumn(createBoard(), 20L, "In Progress", 1)));

        Optional<Task> result = taskService.moveTask(
                999L,
                20L,
                0
        );

        assertThat(result).isEmpty();
    }

    /**
     * Verifies that updateTask updates task fields and records a TASK_UPDATED activity event.
     */
    @Test
    void updateTaskShouldUpdateTaskAndRecordActivityEvent() {
        Board board = createBoard();
        BoardColumn column = createColumn(board, 10L, "To Do", 0);
        Task existingTask = createTask(column, 100L, "Create backend API", 0);

        when(taskRepository.findByIdAndColumnBoardOwnerId(100L, 1L)).thenReturn(Optional.of(existingTask));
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
        when(taskRepository.findByIdAndColumnBoardOwnerId(999L, 1L)).thenReturn(Optional.empty());

        Optional<Task> result = taskService.updateTask(
                999L,
                "Update backend API",
                "Document task update behavior"
        );

        assertThat(result).isEmpty();
    }

    /**
     * Verifies that deleteTask records a TASK_DELETED activity event and deletes the task.
     */
    @Test
    void deleteTaskShouldRecordActivityEventAndDeleteTask() {
        Board board = createBoard();
        BoardColumn column = createColumn(board, 10L, "To Do", 0);
        Task existingTask = createTask(column, 100L, "Create backend API", 0);

        when(taskRepository.findByIdAndColumnBoardOwnerId(100L, 1L)).thenReturn(Optional.of(existingTask));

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
        when(taskRepository.findByIdAndColumnBoardOwnerId(999L, 1L)).thenReturn(Optional.empty());

        boolean result = taskService.deleteTask(999L);

        assertThat(result).isFalse();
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
