package com.saxionportfolio.taskboard.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.saxionportfolio.taskboard.dto.BoardResponse;
import com.saxionportfolio.taskboard.dto.CreateBoardRequest;
import com.saxionportfolio.taskboard.model.Board;
import com.saxionportfolio.taskboard.service.BoardService;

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