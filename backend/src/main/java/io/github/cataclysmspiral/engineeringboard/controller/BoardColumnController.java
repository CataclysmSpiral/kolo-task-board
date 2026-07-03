package io.github.cataclysmspiral.engineeringboard.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.github.cataclysmspiral.engineeringboard.dto.BoardColumnResponse;
import io.github.cataclysmspiral.engineeringboard.dto.CreateBoardColumnRequest;
import io.github.cataclysmspiral.engineeringboard.error.ResourceNotFoundException;
import io.github.cataclysmspiral.engineeringboard.service.BoardColumnService;

import jakarta.validation.Valid;

/**
 * BoardColumnController exposes REST API endpoints for columns inside boards.
 *
 * A board can contain multiple columns such as:
 * - To Do
 * - In Progress
 * - Done
 */
@RestController
@RequestMapping("/api/boards/{boardId}/columns")
public class BoardColumnController {

    private final BoardColumnService boardColumnService;

    public BoardColumnController(BoardColumnService boardColumnService) {
        this.boardColumnService = boardColumnService;
    }

    /**
     * Handles GET /api/boards/{boardId}/columns.
     *
     * @param boardId the ID of the board
     * @return all columns for the board, ordered by position
     */
    @GetMapping
    public List<BoardColumnResponse> getColumnsForBoard(@PathVariable Long boardId) {
        return boardColumnService.getColumnsForBoard(boardId)
                .stream()
                .map(BoardColumnResponse::fromEntity)
                .toList();
    }

    /**
     * Handles POST /api/boards/{boardId}/columns.
     *
     * If the board exists, this creates a new column inside it.
     *
     * If the board does not exist, this throws ResourceNotFoundException.
     * GlobalExceptionHandler converts that exception into a structured HTTP 404
     * JSON response.
     *
     * @param boardId the ID of the board where the column should be created
     * @param request JSON request body containing column name and position
     * @return created column response
     */
    @PostMapping
    public BoardColumnResponse createColumn(
            @PathVariable Long boardId,
            @Valid @RequestBody CreateBoardColumnRequest request
    ) {
        return boardColumnService.createColumn(
                        boardId,
                        request.getName(),
                        request.getPosition()
                )
                .map(BoardColumnResponse::fromEntity)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Board not found with ID: " + boardId
                ));
    }
}