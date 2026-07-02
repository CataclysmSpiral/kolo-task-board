package com.saxionportfolio.taskboard.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.saxionportfolio.taskboard.dto.CreateTaskRequest;
import com.saxionportfolio.taskboard.dto.TaskResponse;
import com.saxionportfolio.taskboard.service.TaskService;

import jakarta.validation.Valid;

/**
 * TaskController exposes REST API endpoints for tasks inside board columns.
 *
 * A task belongs to one column and can later be moved between columns
 * as part of the collaborative task board workflow.
 */
@RestController
@RequestMapping("/api/columns/{columnId}/tasks")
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
    @GetMapping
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
     * If the column does not exist, this returns HTTP 404.
     *
     * @param columnId the ID of the column where the task should be created
     * @param request JSON request body containing task title, description, and position
     * @return created task response, or 404 if the column does not exist
     */
    @PostMapping
    public ResponseEntity<TaskResponse> createTask(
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
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}