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
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.service.BoardColumnService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

/**
 * BoardColumnControllerTest verifies the REST API behavior of board-column endpoints.
 *
 * These tests focus on the controller layer and mock the service layer.
 * This keeps the tests fast and focused.
 */
@AutoConfigureMockMvc(addFilters = false)
@WebMvcTest(BoardColumnController.class)
class BoardColumnControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private BoardColumnService boardColumnService;

    /**
     * Verifies that GET /api/boards/{boardId}/columns returns HTTP 200
     * and an empty list when the board has no columns.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void getColumnsForBoardShouldReturnEmptyList() throws Exception {
        when(boardColumnService.getColumnsForBoard(1L)).thenReturn(List.of());

        mockMvc.perform(get("/api/boards/1/columns"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(0));
    }

    /**
     * Verifies that POST /api/boards/{boardId}/columns returns HTTP 200
     * and the created column data when a valid request body is sent.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void createColumnShouldReturnCreatedColumn() throws Exception {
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
        ReflectionTestUtils.setField(board, "createdAt", Instant.parse("2026-07-02T10:00:00Z"));
        ReflectionTestUtils.setField(board, "updatedAt", Instant.parse("2026-07-02T10:00:00Z"));

        BoardColumn savedColumn = new BoardColumn(
                board,
                "To Do",
                0
        );

        ReflectionTestUtils.setField(savedColumn, "id", 10L);
        ReflectionTestUtils.setField(savedColumn, "createdAt", Instant.parse("2026-07-02T10:05:00Z"));
        ReflectionTestUtils.setField(savedColumn, "updatedAt", Instant.parse("2026-07-02T10:05:00Z"));

        when(boardColumnService.createColumn(
                eq(1L),
                eq("To Do"),
                eq(0)
        )).thenReturn(Optional.of(savedColumn));

        Map<String, Object> requestBody = Map.of(
                "name", "To Do",
                "position", 0
        );

        mockMvc.perform(post("/api/boards/1/columns")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestBody)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.boardId").value(1))
                .andExpect(jsonPath("$.name").value("To Do"))
                .andExpect(jsonPath("$.position").value(0));
    }

    /**
     * Verifies that POST /api/boards/{boardId}/columns returns a structured
     * HTTP 404 JSON response when the target board does not exist.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void createColumnShouldReturnStructuredNotFoundResponseWhenBoardDoesNotExist() throws Exception {
        when(boardColumnService.createColumn(
                eq(999L),
                eq("To Do"),
                eq(0)
        )).thenReturn(Optional.empty());

        Map<String, Object> requestBody = Map.of(
                "name", "To Do",
                "position", 0
        );

        mockMvc.perform(post("/api/boards/999/columns")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestBody)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.message").value("Board not found with ID: 999"))
                .andExpect(jsonPath("$.path").value("/api/boards/999/columns"))
                .andExpect(jsonPath("$.timestamp").exists());
    }

    /**
     * Verifies that PATCH /api/columns/{columnId} updates and returns an
     * accessible column.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void updateColumnShouldReturnUpdatedColumn() throws Exception {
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

        BoardColumn updatedColumn = new BoardColumn(
                board,
                "Ready",
                2
        );
        ReflectionTestUtils.setField(updatedColumn, "id", 10L);
        ReflectionTestUtils.setField(
                updatedColumn,
                "createdAt",
                Instant.parse("2026-07-02T10:05:00Z")
        );
        ReflectionTestUtils.setField(
                updatedColumn,
                "updatedAt",
                Instant.parse("2026-07-15T09:00:00Z")
        );

        when(boardColumnService.updateColumn(
                eq(10L),
                eq("Ready"),
                eq(2)
        )).thenReturn(Optional.of(updatedColumn));

        Map<String, Object> requestBody = Map.of(
                "name", "Ready",
                "position", 2
        );

        mockMvc.perform(patch("/api/columns/10")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(
                                objectMapper.writeValueAsString(
                                        requestBody
                                )
                        ))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.boardId").value(1))
                .andExpect(jsonPath("$.name").value("Ready"))
                .andExpect(jsonPath("$.position").value(2));
    }

    /**
     * Verifies that PATCH /api/columns/{columnId} returns the standard
     * structured 404 response for a missing or inaccessible column.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void updateColumnShouldReturnNotFoundWhenColumnIsUnavailable()
            throws Exception {
        when(boardColumnService.updateColumn(
                eq(999L),
                eq("Ready"),
                eq(2)
        )).thenReturn(Optional.empty());

        Map<String, Object> requestBody = Map.of(
                "name", "Ready",
                "position", 2
        );

        mockMvc.perform(patch("/api/columns/999")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(
                                objectMapper.writeValueAsString(
                                        requestBody
                                )
                        ))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(
                        jsonPath("$.message")
                                .value("Column not found with ID: 999")
                )
                .andExpect(jsonPath("$.path").value("/api/columns/999"))
                .andExpect(jsonPath("$.timestamp").exists());
    }

    /**
     * Verifies that DELETE /api/columns/{columnId} returns HTTP 204 when the
     * accessible column and its child tasks are deleted.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void deleteColumnShouldReturnNoContent() throws Exception {
        when(boardColumnService.deleteColumn(10L))
                .thenReturn(true);

        mockMvc.perform(delete("/api/columns/10"))
                .andExpect(status().isNoContent());
    }

    /**
     * Verifies that DELETE /api/columns/{columnId} returns the standard
     * structured 404 response for a missing or inaccessible column.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void deleteColumnShouldReturnNotFoundWhenColumnIsUnavailable()
            throws Exception {
        when(boardColumnService.deleteColumn(999L))
                .thenReturn(false);

        mockMvc.perform(delete("/api/columns/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(
                        jsonPath("$.message")
                                .value("Column not found with ID: 999")
                )
                .andExpect(jsonPath("$.path").value("/api/columns/999"))
                .andExpect(jsonPath("$.timestamp").exists());
    }
}
