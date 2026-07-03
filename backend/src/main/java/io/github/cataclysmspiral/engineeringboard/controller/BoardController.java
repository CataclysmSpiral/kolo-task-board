package io.github.cataclysmspiral.engineeringboard.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.github.cataclysmspiral.engineeringboard.dto.BoardResponse;
import io.github.cataclysmspiral.engineeringboard.dto.CreateBoardRequest;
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
     * If a board with the requested ID exists, the API returns HTTP 200
     * with the board data.
     *
     * If no board exists with that ID, the API returns HTTP 404.
     *
     * @param id the board ID from the URL
     * @return the board response if found, or 404 if not found
     */
    @GetMapping("/{id}")
    public ResponseEntity<BoardResponse> getBoardById(@PathVariable Long id) {
        return boardService.getBoardById(id)
                .map(BoardResponse::fromEntity)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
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
}