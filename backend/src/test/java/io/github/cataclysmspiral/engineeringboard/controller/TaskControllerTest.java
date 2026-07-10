package io.github.cataclysmspiral.engineeringboard.controller;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;
import io.github.cataclysmspiral.engineeringboard.model.Task;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.service.TaskService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

/**
 * TaskControllerTest verifies the REST API behavior of task endpoints.
 *
 * These tests focus on the controller layer and mock the service layer.
 * This keeps the tests fast and focused.
 */
@AutoConfigureMockMvc(addFilters = false)
@WebMvcTest(TaskController.class)
class TaskControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private TaskService taskService;

    /**
     * Verifies that GET /api/columns/{columnId}/tasks returns HTTP 200
     * and an empty list when the column has no tasks.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void getTasksForColumnShouldReturnEmptyList() throws Exception {
        when(taskService.getTasksForColumn(1L)).thenReturn(List.of());

        mockMvc.perform(get("/api/columns/1/tasks"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(0));
    }

    /**
     * Verifies that POST /api/columns/{columnId}/tasks returns HTTP 200
     * and the created task data when a valid request body is sent.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void createTaskShouldReturnCreatedTask() throws Exception {
        Board board = createBoard();
        BoardColumn column = createColumn(board, 10L, "To Do", 0);

        Task savedTask = new Task(
                column,
                "Create backend API",
                "Build REST endpoints for boards, columns, and tasks",
                0
        );

        ReflectionTestUtils.setField(savedTask, "id", 100L);
        ReflectionTestUtils.setField(savedTask, "createdAt", Instant.parse("2026-07-02T10:10:00Z"));
        ReflectionTestUtils.setField(savedTask, "updatedAt", Instant.parse("2026-07-02T10:10:00Z"));

        when(taskService.createTask(
                eq(10L),
                eq("Create backend API"),
                eq("Build REST endpoints for boards, columns, and tasks"),
                eq(0)
        )).thenReturn(Optional.of(savedTask));

        Map<String, Object> requestBody = Map.of(
                "title", "Create backend API",
                "description", "Build REST endpoints for boards, columns, and tasks",
                "position", 0
        );

        mockMvc.perform(post("/api/columns/10/tasks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestBody)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(100))
                .andExpect(jsonPath("$.columnId").value(10))
                .andExpect(jsonPath("$.title").value("Create backend API"))
                .andExpect(jsonPath("$.description").value("Build REST endpoints for boards, columns, and tasks"))
                .andExpect(jsonPath("$.position").value(0));
    }

    /**
     * Verifies that POST /api/columns/{columnId}/tasks returns a structured
     * HTTP 404 JSON response when the target column does not exist.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void createTaskShouldReturnStructuredNotFoundResponseWhenColumnDoesNotExist() throws Exception {
        when(taskService.createTask(
                eq(999L),
                eq("Create backend API"),
                eq("Build REST endpoints for boards, columns, and tasks"),
                eq(0)
        )).thenReturn(Optional.empty());

        Map<String, Object> requestBody = Map.of(
                "title", "Create backend API",
                "description", "Build REST endpoints for boards, columns, and tasks",
                "position", 0
        );

        mockMvc.perform(post("/api/columns/999/tasks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestBody)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.message").value("Column not found with ID: 999"))
                .andExpect(jsonPath("$.path").value("/api/columns/999/tasks"))
                .andExpect(jsonPath("$.timestamp").exists());
    }

    /**
     * Verifies that PATCH /api/tasks/{taskId}/move returns HTTP 200
     * and the moved task data when the task and target column exist.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void moveTaskShouldReturnMovedTask() throws Exception {
        Board board = createBoard();
        BoardColumn targetColumn = createColumn(board, 20L, "In Progress", 1);

        Task movedTask = new Task(
                targetColumn,
                "Create backend API",
                "Build REST endpoints for boards, columns, and tasks",
                0
        );

        ReflectionTestUtils.setField(movedTask, "id", 100L);
        ReflectionTestUtils.setField(movedTask, "createdAt", Instant.parse("2026-07-02T10:10:00Z"));
        ReflectionTestUtils.setField(movedTask, "updatedAt", Instant.parse("2026-07-02T10:20:00Z"));

        when(taskService.moveTask(
                eq(100L),
                eq(20L),
                eq(0)
        )).thenReturn(Optional.of(movedTask));

        Map<String, Object> requestBody = Map.of(
                "targetColumnId", 20,
                "newPosition", 0
        );

        mockMvc.perform(patch("/api/tasks/100/move")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestBody)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(100))
                .andExpect(jsonPath("$.columnId").value(20))
                .andExpect(jsonPath("$.title").value("Create backend API"))
                .andExpect(jsonPath("$.position").value(0));
    }

    /**
     * Verifies that PATCH /api/tasks/{taskId}/move returns a structured
     * HTTP 404 JSON response when the task or target column does not exist.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void moveTaskShouldReturnStructuredNotFoundResponseWhenTaskOrTargetColumnDoesNotExist() throws Exception {
        when(taskService.moveTask(
                eq(999L),
                eq(20L),
                eq(0)
        )).thenReturn(Optional.empty());

        Map<String, Object> requestBody = Map.of(
                "targetColumnId", 20,
                "newPosition", 0
        );

        mockMvc.perform(patch("/api/tasks/999/move")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestBody)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.message").value("Task or target column not found for task ID: 999"))
                .andExpect(jsonPath("$.path").value("/api/tasks/999/move"))
                .andExpect(jsonPath("$.timestamp").exists());
    }

    /**
     * Verifies that PATCH /api/tasks/{taskId} returns HTTP 200
     * and the updated task data when the task exists.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void updateTaskShouldReturnUpdatedTask() throws Exception {
        Board board = createBoard();
        BoardColumn column = createColumn(board, 10L, "To Do", 0);

        Task updatedTask = new Task(
                column,
                "Update backend API",
                "Document task update behavior",
                0
        );

        ReflectionTestUtils.setField(updatedTask, "id", 100L);
        ReflectionTestUtils.setField(updatedTask, "createdAt", Instant.parse("2026-07-02T10:10:00Z"));
        ReflectionTestUtils.setField(updatedTask, "updatedAt", Instant.parse("2026-07-02T10:20:00Z"));

        when(taskService.updateTask(
                eq(100L),
                eq("Update backend API"),
                eq("Document task update behavior")
        )).thenReturn(Optional.of(updatedTask));

        Map<String, Object> requestBody = Map.of(
                "title", "Update backend API",
                "description", "Document task update behavior"
        );

        mockMvc.perform(patch("/api/tasks/100")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestBody)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(100))
                .andExpect(jsonPath("$.columnId").value(10))
                .andExpect(jsonPath("$.title").value("Update backend API"))
                .andExpect(jsonPath("$.description").value("Document task update behavior"))
                .andExpect(jsonPath("$.position").value(0));
    }

    /**
     * Verifies that PATCH /api/tasks/{taskId} returns a structured
     * HTTP 404 JSON response when the task does not exist.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void updateTaskShouldReturnStructuredNotFoundResponseWhenTaskDoesNotExist() throws Exception {
        when(taskService.updateTask(
                eq(999L),
                eq("Update backend API"),
                eq("Document task update behavior")
        )).thenReturn(Optional.empty());

        Map<String, Object> requestBody = Map.of(
                "title", "Update backend API",
                "description", "Document task update behavior"
        );

        mockMvc.perform(patch("/api/tasks/999")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestBody)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.message").value("Task not found with ID: 999"))
                .andExpect(jsonPath("$.path").value("/api/tasks/999"))
                .andExpect(jsonPath("$.timestamp").exists());
    }

    /**
     * Verifies that DELETE /api/tasks/{taskId} returns HTTP 204
     * when the task exists and is deleted.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void deleteTaskShouldReturnNoContentWhenTaskExists() throws Exception {
        when(taskService.deleteTask(100L)).thenReturn(true);

        mockMvc.perform(delete("/api/tasks/100"))
                .andExpect(status().isNoContent());
    }

    /**
     * Verifies that DELETE /api/tasks/{taskId} returns a structured
     * HTTP 404 JSON response when the task does not exist.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void deleteTaskShouldReturnStructuredNotFoundResponseWhenTaskDoesNotExist() throws Exception {
        when(taskService.deleteTask(999L)).thenReturn(false);

        mockMvc.perform(delete("/api/tasks/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.message").value("Task not found with ID: 999"))
                .andExpect(jsonPath("$.path").value("/api/tasks/999"))
                .andExpect(jsonPath("$.timestamp").exists());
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
