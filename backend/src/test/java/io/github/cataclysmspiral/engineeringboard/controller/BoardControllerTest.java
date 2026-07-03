package io.github.cataclysmspiral.engineeringboard.controller;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.service.BoardService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

/**
 * BoardControllerTest verifies the REST API behavior of board endpoints.
 *
 * These tests focus on the controller layer and mock the service layer.
 * This keeps the tests fast and focused.
 */
@WebMvcTest(BoardController.class)
class BoardControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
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
     * Verifies that GET /api/boards/{id} returns HTTP 404
     * when the requested board does not exist.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void getBoardByIdShouldReturnNotFoundWhenBoardDoesNotExist() throws Exception {
        when(boardService.getBoardById(999L)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/boards/999"))
                .andExpect(status().isNotFound());
    }

    /**
     * Verifies that POST /api/boards returns HTTP 200 and the created board data
     * when a valid request body is sent.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void createBoardShouldReturnCreatedBoard() throws Exception {
        Board savedBoard = new Board(
                "Engineering Workflow Board",
                "A board for managing software engineering tasks"
        );

        ReflectionTestUtils.setField(savedBoard, "id", 1L);
        ReflectionTestUtils.setField(savedBoard, "createdAt", Instant.parse("2026-07-02T10:00:00Z"));
        ReflectionTestUtils.setField(savedBoard, "updatedAt", Instant.parse("2026-07-02T10:00:00Z"));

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
}