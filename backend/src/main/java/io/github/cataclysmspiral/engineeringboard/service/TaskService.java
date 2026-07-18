package io.github.cataclysmspiral.engineeringboard.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;
import io.github.cataclysmspiral.engineeringboard.model.Task;
import io.github.cataclysmspiral.engineeringboard.repository.BoardColumnRepository;
import io.github.cataclysmspiral.engineeringboard.repository.TaskRepository;

/**
 * TaskService contains business logic related to tasks.
 *
 * A task belongs to one board column and has a position so tasks can be
 * displayed from top to bottom inside that column. Task operations are
 * restricted to boards accessible through ownership or membership.
 */
@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final BoardColumnRepository boardColumnRepository;
    private final ActivityEventService activityEventService;
    private final BoardAccessService boardAccessService;

    public TaskService(
            TaskRepository taskRepository,
            BoardColumnRepository boardColumnRepository,
            ActivityEventService activityEventService,
            BoardAccessService boardAccessService
    ) {
        this.taskRepository = taskRepository;
        this.boardColumnRepository = boardColumnRepository;
        this.activityEventService = activityEventService;
        this.boardAccessService = boardAccessService;
    }

    /**
     * Returns all tasks belonging to a column, ordered by position.
     *
     * @param columnId the ID of the column
     * @return a list of tasks sorted by position
     */
    @Transactional(readOnly = true)
    public List<Task> getTasksForColumn(Long columnId) {
        Optional<BoardColumn> columnOptional =
                boardColumnRepository.findById(columnId);

        if (columnOptional.isEmpty()) {
            return List.of();
        }

        BoardColumn column = columnOptional.get();
        Long boardId = column.getBoard().getId();

        if (!boardAccessService.canAccessBoard(boardId)) {
            return List.of();
        }

        return taskRepository
                .findByColumnIdOrderByPositionAsc(columnId);
    }

    /**
     * Creates a new task inside an existing column.
     *
     * This method also records an activity event so the system keeps a history
     * of meaningful task changes.
     *
     * Optional is used because the column may not exist.
     *
     * @param columnId the ID of the column where the task should be created
     * @param title the task title
     * @param description optional task description
     * @param position the display position of the task inside the column
     * @return the created task if the column exists, otherwise Optional.empty()
     */
    @Transactional
    public Optional<Task> createTask(
            Long columnId,
            String title,
            String description,
            Integer position
    ) {
        Optional<BoardColumn> columnOptional =
                boardColumnRepository.findById(columnId);

        if (columnOptional.isEmpty()) {
            return Optional.empty();
        }

        BoardColumn column = columnOptional.get();
        Long boardId = column.getBoard().getId();

        if (!boardAccessService.canAccessBoard(boardId)) {
            return Optional.empty();
        }

        Task task = new Task(column, title, description, position);
        Task savedTask = taskRepository.save(task);

        activityEventService.recordEvent(
                "TASK_CREATED",
                "Task \"" + savedTask.getTitle() + "\" was created in column \"" + column.getName() + "\".",
                column.getBoard().getId(),
                column.getId(),
                savedTask.getId()
        );

        return Optional.of(savedTask);
    }

    /**
     * Updates an existing task title and description.
     *
     * This method records a TASK_UPDATED activity event so other clients can
     * observe the update through the activity feed and WebSocket subscriptions.
     *
     * @param taskId the ID of the task being updated
     * @param title the updated task title
     * @param description the updated task description
     * @return the updated task if it exists, otherwise Optional.empty()
     */
    @Transactional
    public Optional<Task> updateTask(
            Long taskId,
            String title,
            String description
    ) {
        Optional<Task> taskOptional =
                taskRepository.findById(taskId);

        if (taskOptional.isEmpty()) {
            return Optional.empty();
        }

        Task task = taskOptional.get();
        Long boardId = task.getColumn().getBoard().getId();

        if (!boardAccessService.canAccessBoard(boardId)) {
            return Optional.empty();
        }

        task.setTitle(title);
        task.setDescription(description);

        Task updatedTask = taskRepository.save(task);
        BoardColumn column = updatedTask.getColumn();

        activityEventService.recordEvent(
                "TASK_UPDATED",
                "Task \"" + updatedTask.getTitle() + "\" was updated in column \"" + column.getName() + "\".",
                column.getBoard().getId(),
                column.getId(),
                updatedTask.getId()
        );

        return Optional.of(updatedTask);
    }

    /**
     * Moves an existing task to a target column and position.
     *
     * This method also records a TASK_MOVED activity event. This event history
     * supports real-time WebSocket updates and activity feeds.
     *
     * Optional.empty() is returned if either the task or target column does not exist.
     *
     * @param taskId the ID of the task being moved
     * @param targetColumnId the ID of the column where the task should move
     * @param newPosition the new position of the task inside the target column
     * @return the moved task if both task and column exist, otherwise Optional.empty()
     */
    @Transactional
    public Optional<Task> moveTask(Long taskId, Long targetColumnId, Integer newPosition) {
        Optional<Task> taskOptional =
                taskRepository.findById(taskId);

        if (taskOptional.isEmpty()) {
            return Optional.empty();
        }

        Task task = taskOptional.get();
        BoardColumn originalColumn = task.getColumn();
        Long sourceBoardId = originalColumn.getBoard().getId();

        if (!boardAccessService.canAccessBoard(sourceBoardId)) {
            return Optional.empty();
        }

        Optional<BoardColumn> targetColumnOptional =
                boardColumnRepository.findById(targetColumnId);

        if (targetColumnOptional.isEmpty()) {
            return Optional.empty();
        }

        BoardColumn targetColumn = targetColumnOptional.get();
        Long targetBoardId = targetColumn.getBoard().getId();

        if (!boardAccessService.canAccessBoard(targetBoardId)) {
            return Optional.empty();
        }

        if (originalColumn.getId().equals(targetColumn.getId())) {
            List<Task> orderedTasks =
                    new ArrayList<>(
                            taskRepository.findByColumnIdOrderByPositionAsc(
                                    originalColumn.getId()
                            )
                    );

            int originalPosition = task.getPosition();
            int targetPosition = Math.min(
                    newPosition,
                    Math.max(orderedTasks.size() - 1, 0)
            );

            if (originalPosition == targetPosition) {
                return Optional.of(task);
            }

            orderedTasks.removeIf(
                    currentTask ->
                            currentTask.getId().equals(task.getId())
            );
            orderedTasks.add(targetPosition, task);

            normalizePositions(orderedTasks);

            taskRepository.saveAll(orderedTasks);

            activityEventService.recordEvent(
                    "TASK_MOVED",
                    "Task \"" + task.getTitle()
                            + "\" was moved from position "
                            + (originalPosition + 1)
                            + " to position "
                            + (targetPosition + 1)
                            + " in column \""
                            + originalColumn.getName()
                            + "\".",
                    originalColumn.getBoard().getId(),
                    originalColumn.getId(),
                    task.getId()
            );

            return Optional.of(task);
        }

        int originalPosition = task.getPosition();

        List<Task> sourceTasks =
                new ArrayList<>(
                        taskRepository.findByColumnIdOrderByPositionAsc(
                                originalColumn.getId()
                        )
                );
        List<Task> targetTasks =
                new ArrayList<>(
                        taskRepository.findByColumnIdOrderByPositionAsc(
                                targetColumn.getId()
                        )
                );

        sourceTasks.removeIf(
                currentTask ->
                        currentTask.getId().equals(task.getId())
        );
        normalizePositions(sourceTasks);

        int targetPosition = Math.min(
                newPosition,
                targetTasks.size()
        );

        task.setColumn(targetColumn);
        targetTasks.add(targetPosition, task);
        normalizePositions(targetTasks);

        List<Task> affectedTasks = new ArrayList<>(
                sourceTasks.size() + targetTasks.size()
        );
        affectedTasks.addAll(sourceTasks);
        affectedTasks.addAll(targetTasks);

        taskRepository.saveAll(affectedTasks);

        activityEventService.recordEvent(
                "TASK_MOVED",
                "Task \"" + task.getTitle()
                        + "\" was moved from column \""
                        + originalColumn.getName()
                        + "\" at position "
                        + (originalPosition + 1)
                        + " to column \""
                        + targetColumn.getName()
                        + "\" at position "
                        + (targetPosition + 1)
                        + ".",
                targetColumn.getBoard().getId(),
                targetColumn.getId(),
                task.getId()
        );

        return Optional.of(task);
    }

    /**
     * Rewrites task positions to the contiguous zero-based order represented
     * by the supplied list.
     *
     * @param tasks tasks in their intended top-to-bottom order
     */
    private void normalizePositions(List<Task> tasks) {
        for (int index = 0; index < tasks.size(); index++) {
            tasks.get(index).setPosition(index);
        }
    }

    /**
     * Deletes an existing task.
     *
     * The TASK_DELETED activity event is recorded before deletion so the system
     * can still include task, column, and board information in the event.
     *
     * @param taskId the ID of the task being deleted
     * @return true if the task existed and was deleted, otherwise false
     */
    @Transactional
    public boolean deleteTask(Long taskId) {
        Optional<Task> taskOptional =
                taskRepository.findById(taskId);

        if (taskOptional.isEmpty()) {
            return false;
        }

        Task task = taskOptional.get();
        BoardColumn column = task.getColumn();
        Long boardId = column.getBoard().getId();

        if (!boardAccessService.canAccessBoard(boardId)) {
            return false;
        }

        activityEventService.recordEvent(
                "TASK_DELETED",
                "Task \"" + task.getTitle() + "\" was deleted from column \"" + column.getName() + "\".",
                column.getBoard().getId(),
                column.getId(),
                task.getId()
        );

        taskRepository.delete(task);

        return true;
    }
}
