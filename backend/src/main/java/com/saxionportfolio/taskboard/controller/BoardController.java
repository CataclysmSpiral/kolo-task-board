package com.saxionportfolio.taskboard.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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
     * @return all boards stored in the database
     */
    @GetMapping
    public List<Board> getAllBoards() {
        return boardService.getAllBoards();
    }

    /**
     * Handles POST /api/boards.
     *
     * @param request JSON request body containing board name and description
     * @return the newly created board
     */
    @PostMapping
    public Board createBoard(@Valid @RequestBody CreateBoardRequest request) {
        return boardService.createBoard(
                request.getName(),
                request.getDescription()
        );
    }
}