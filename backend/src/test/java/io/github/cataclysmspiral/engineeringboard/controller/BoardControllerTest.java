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
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.service.BoardService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

/**
 * BoardControllerTest verifies the REST API behavior of board endpoints.
 *
 * These tests focus on the controller layer and mock the service layer.
 * This keeps the tests fast and focused.
 */
@AutoConfigureMockMvc(addFilters = false)
@WebMvcTest(BoardController.class)
class BoardControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private BoardService boardService;

    /**
     * Verifies that GET /api/boards returns HTTP 200 and an empty list
     * when no boards exist.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void getAllBoardsShouldReturnEmptyList() throws Exception {
        when(boardService.getAllBoards()).thenReturn(List.of());

        mockMvc.perform(get("/api/boards"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(0));
    }

    /**
     * Verifies that GET /api/boards/{id} returns a structured HTTP 404 JSON response
     * when the requested board does not exist.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void getBoardByIdShouldReturnStructuredNotFoundResponseWhenBoardDoesNotExist() throws Exception {
        when(boardService.getBoardById(999L)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/boards/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.message").value("Board not found with ID: 999"))
                .andExpect(jsonPath("$.path").value("/api/boards/999"))
                .andExpect(jsonPath("$.timestamp").exists());
    }

    /**
     * Verifies that POST /api/boards returns HTTP 200 and the created board data
     * when a valid request body is sent.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void createBoardShouldReturnCreatedBoard() throws Exception {
        Board savedBoard = createBoard(
                1L,
                "Engineering Workflow Board",
                "A board for managing software engineering tasks"
        );

        when(boardService.createBoard(
                eq("Engineering Workflow Board"),
                eq("A board for managing software engineering tasks")
        )).thenReturn(savedBoard);

        Map<String, Object> requestBody = Map.of(
                "name", "Engineering Workflow Board",
                "description", "A board for managing software engineering tasks"
        );

        mockMvc.perform(post("/api/boards")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestBody)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.name").value("Engineering Workflow Board"))
                .andExpect(jsonPath("$.description").value("A board for managing software engineering tasks"));
    }

    /**
     * Verifies that POST /api/boards returns a structured HTTP 400 JSON response
     * when the request body fails validation.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void createBoardShouldReturnStructuredValidationErrorWhenNameIsBlank() throws Exception {
        Map<String, Object> requestBody = Map.of(
                "name", "",
                "description", "Invalid board"
        );

        mockMvc.perform(post("/api/boards")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestBody)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.path").value("/api/boards"))
                .andExpect(jsonPath("$.timestamp").exists())
                .andExpect(jsonPath("$.fieldErrors.name").value("Board name is required"));
    }

    /**
     * Verifies that PATCH /api/boards/{id} returns HTTP 200 and the updated board data.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void updateBoardShouldReturnUpdatedBoard() throws Exception {
        Board updatedBoard = createBoard(
                1L,
                "Updated Engineering Board",
                "Updated board description"
        );

        when(boardService.updateBoard(
                eq(1L),
                eq("Updated Engineering Board"),
                eq("Updated board description")
        )).thenReturn(Optional.of(updatedBoard));

        Map<String, Object> requestBody = Map.of(
                "name", "Updated Engineering Board",
                "description", "Updated board description"
        );

        mockMvc.perform(patch("/api/boards/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestBody)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.name").value("Updated Engineering Board"))
                .andExpect(jsonPath("$.description").value("Updated board description"));
    }

    /**
     * Verifies that PATCH /api/boards/{id} returns a structured HTTP 404 response
     * when the board does not exist.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void updateBoardShouldReturnStructuredNotFoundResponseWhenBoardDoesNotExist() throws Exception {
        when(boardService.updateBoard(
                eq(999L),
                eq("Updated Engineering Board"),
                eq("Updated board description")
        )).thenReturn(Optional.empty());

        Map<String, Object> requestBody = Map.of(
                "name", "Updated Engineering Board",
                "description", "Updated board description"
        );

        mockMvc.perform(patch("/api/boards/999")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestBody)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.message").value("Board not found with ID: 999"))
                .andExpect(jsonPath("$.path").value("/api/boards/999"))
                .andExpect(jsonPath("$.timestamp").exists());
    }

    /**
     * Verifies that DELETE /api/boards/{id} returns HTTP 204 when the board exists.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void deleteBoardShouldReturnNoContentWhenBoardExists() throws Exception {
        when(boardService.deleteBoard(1L)).thenReturn(true);

        mockMvc.perform(delete("/api/boards/1"))
                .andExpect(status().isNoContent());
    }

    /**
     * Verifies that DELETE /api/boards/{id} returns a structured HTTP 404 response
     * when the board does not exist.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void deleteBoardShouldReturnStructuredNotFoundResponseWhenBoardDoesNotExist() throws Exception {
        when(boardService.deleteBoard(999L)).thenReturn(false);

        mockMvc.perform(delete("/api/boards/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.message").value("Board not found with ID: 999"))
                .andExpect(jsonPath("$.path").value("/api/boards/999"))
                .andExpect(jsonPath("$.timestamp").exists());
    }

    private Board createBoard(Long id, String name, String description) {
        UserAccount owner = new UserAccount(
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        ReflectionTestUtils.setField(owner, "id", 1L);

        Board board = new Board(owner, name, description);

        ReflectionTestUtils.setField(board, "id", id);
        ReflectionTestUtils.setField(board, "createdAt", Instant.parse("2026-07-02T10:00:00Z"));
        ReflectionTestUtils.setField(board, "updatedAt", Instant.parse("2026-07-02T10:00:00Z"));

        return board;
    }
}
