package io.github.cataclysmspiral.engineeringboard.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.github.cataclysmspiral.engineeringboard.dto.BoardResponse;
import io.github.cataclysmspiral.engineeringboard.dto.CreateBoardRequest;
import io.github.cataclysmspiral.engineeringboard.dto.UpdateBoardRequest;
import io.github.cataclysmspiral.engineeringboard.error.ResourceNotFoundException;
import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.service.BoardService;

import jakarta.validation.Valid;

/**
 * BoardController exposes REST API endpoints for board operations.
 *
 * This controller receives HTTP requests from the frontend and delegates
 * business logic to BoardService.
 */
@RestController
@RequestMapping("/api/boards")
public class BoardController {

    private final BoardService boardService;

    public BoardController(BoardService boardService) {
        this.boardService = boardService;
    }

    /**
     * Handles GET /api/boards.
     *
     * @return all boards stored in the database, converted into response DTOs
     */
    @GetMapping
    public List<BoardResponse> getAllBoards() {
        return boardService.getAllBoards()
                .stream()
                .map(BoardResponse::fromEntity)
                .toList();
    }

    /**
     * Handles GET /api/boards/{id}.
     *
     * If a board with the requested ID exists, the API returns the board data.
     *
     * If no board exists with that ID, the API throws ResourceNotFoundException.
     * GlobalExceptionHandler converts that exception into a structured HTTP 404
     * JSON response.
     *
     * @param id the board ID from the URL
     * @return the board response if found
     */
    @GetMapping("/{id}")
    public BoardResponse getBoardById(@PathVariable Long id) {
        return boardService.getBoardById(id)
                .map(BoardResponse::fromEntity)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Board not found with ID: " + id
                ));
    }

    /**
     * Handles POST /api/boards.
     *
     * @param request JSON request body containing board name and description
     * @return the newly created board, converted into a response DTO
     */
    @PostMapping
    public BoardResponse createBoard(@Valid @RequestBody CreateBoardRequest request) {
        Board createdBoard = boardService.createBoard(
                request.getName(),
                request.getDescription()
        );

        return BoardResponse.fromEntity(createdBoard);
    }

    /**
     * Handles PATCH /api/boards/{id}.
     *
     * This endpoint updates an existing board name and description.
     * The service layer also records a BOARD_UPDATED activity event.
     *
     * If the board does not exist, this throws ResourceNotFoundException.
     *
     * @param id the board ID from the URL
     * @param request JSON request body containing updated board name and description
     * @return updated board response
     */
    @PatchMapping("/{id}")
    public BoardResponse updateBoard(
            @PathVariable Long id,
            @Valid @RequestBody UpdateBoardRequest request
    ) {
        return boardService.updateBoard(
                        id,
                        request.getName(),
                        request.getDescription()
                )
                .map(BoardResponse::fromEntity)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Board not found with ID: " + id
                ));
    }

    /**
     * Handles DELETE /api/boards/{id}.
     *
     * This endpoint deletes an existing board and its columns/tasks.
     * The service layer also records a BOARD_DELETED activity event before deletion.
     *
     * If the board does not exist, this throws ResourceNotFoundException.
     *
     * @param id the board ID from the URL
     * @return HTTP 204 when the board was deleted
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBoard(@PathVariable Long id) {
        boolean deleted = boardService.deleteBoard(id);

        if (!deleted) {
            throw new ResourceNotFoundException("Board not found with ID: " + id);
        }

        return ResponseEntity.noContent().build();
    }
}
