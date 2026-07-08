package io.github.cataclysmspiral.engineeringboard.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import io.github.cataclysmspiral.engineeringboard.dto.CreateTaskRequest;
import io.github.cataclysmspiral.engineeringboard.dto.MoveTaskRequest;
import io.github.cataclysmspiral.engineeringboard.dto.TaskResponse;
import io.github.cataclysmspiral.engineeringboard.dto.UpdateTaskRequest;
import io.github.cataclysmspiral.engineeringboard.error.ResourceNotFoundException;
import io.github.cataclysmspiral.engineeringboard.service.TaskService;

import jakarta.validation.Valid;

/**
 * TaskController exposes REST API endpoints for tasks inside board columns.
 *
 * A task belongs to one column and can be created, updated, moved, or deleted
 * as part of the collaborative task board workflow.
 */
@RestController
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    /**
     * Handles GET /api/columns/{columnId}/tasks.
     *
     * @param columnId the ID of the column
     * @return all tasks for the column, ordered by position
     */
    @GetMapping("/api/columns/{columnId}/tasks")
    public List<TaskResponse> getTasksForColumn(@PathVariable Long columnId) {
        return taskService.getTasksForColumn(columnId)
                .stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    /**
     * Handles POST /api/columns/{columnId}/tasks.
     *
     * If the column exists, this creates a new task inside it.
     *
     * If the column does not exist, this throws ResourceNotFoundException.
     * GlobalExceptionHandler converts that exception into a structured HTTP 404
     * JSON response.
     *
     * @param columnId the ID of the column where the task should be created
     * @param request JSON request body containing task title, description, and position
     * @return created task response
     */
    @PostMapping("/api/columns/{columnId}/tasks")
    public TaskResponse createTask(
            @PathVariable Long columnId,
            @Valid @RequestBody CreateTaskRequest request
    ) {
        return taskService.createTask(
                        columnId,
                        request.getTitle(),
                        request.getDescription(),
                        request.getPosition()
                )
                .map(TaskResponse::fromEntity)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Column not found with ID: " + columnId
                ));
    }

    /**
     * Handles PATCH /api/tasks/{taskId}.
     *
     * This endpoint updates an existing task title and description.
     * The service layer also records a TASK_UPDATED activity event.
     *
     * If the task does not exist, this throws ResourceNotFoundException.
     *
     * @param taskId the ID of the task being updated
     * @param request JSON request body containing updated task title and description
     * @return updated task response
     */
    @PatchMapping("/api/tasks/{taskId}")
    public TaskResponse updateTask(
            @PathVariable Long taskId,
            @Valid @RequestBody UpdateTaskRequest request
    ) {
        return taskService.updateTask(
                        taskId,
                        request.getTitle(),
                        request.getDescription()
                )
                .map(TaskResponse::fromEntity)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Task not found with ID: " + taskId
                ));
    }

    /**
     * Handles PATCH /api/tasks/{taskId}/move.
     *
     * This endpoint moves a task to another column and updates its position.
     * The service layer also records a TASK_MOVED activity event.
     *
     * If the task or target column does not exist, this throws ResourceNotFoundException.
     *
     * @param taskId the ID of the task being moved
     * @param request JSON request body containing target column ID and new position
     * @return moved task response
     */
    @PatchMapping("/api/tasks/{taskId}/move")
    public TaskResponse moveTask(
            @PathVariable Long taskId,
            @Valid @RequestBody MoveTaskRequest request
    ) {
        return taskService.moveTask(
                        taskId,
                        request.getTargetColumnId(),
                        request.getNewPosition()
                )
                .map(TaskResponse::fromEntity)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Task or target column not found for task ID: " + taskId
                ));
    }

    /**
     * Handles DELETE /api/tasks/{taskId}.
     *
     * This endpoint deletes an existing task.
     * The service layer also records a TASK_DELETED activity event before deletion.
     *
     * If the task does not exist, this throws ResourceNotFoundException.
     *
     * @param taskId the ID of the task being deleted
     * @return HTTP 204 when the task was deleted
     */
    @DeleteMapping("/api/tasks/{taskId}")
    public ResponseEntity<Void> deleteTask(@PathVariable Long taskId) {
        boolean deleted = taskService.deleteTask(taskId);

        if (!deleted) {
            throw new ResourceNotFoundException("Task not found with ID: " + taskId);
        }

        return ResponseEntity.noContent().build();
    }
}
