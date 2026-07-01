package com.saxionportfolio.taskboard.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.saxionportfolio.taskboard.model.Board;
import com.saxionportfolio.taskboard.repository.BoardRepository;

/**
 * BoardService contains business logic related to boards.
 *
 * The service layer sits between controllers and repositories.
 * Controllers handle HTTP requests.
 * Services handle application rules.
 * Repositories handle database access.
 */
@Service
public class BoardService {

    private final BoardRepository boardRepository;

    public BoardService(BoardRepository boardRepository) {
        this.boardRepository = boardRepository;
    }

    /**
     * Returns all boards stored in the database.
     *
     * @return a list of all boards
     */
    public List<Board> getAllBoards() {
        return boardRepository.findAll();
    }

    /**
     * Finds one board by its database ID.
     *
     * Optional is used because a board with the requested ID may not exist.
     *
     * @param id the board ID
     * @return an Optional containing the board if found, or empty if not found
     */
    public Optional<Board> getBoardById(Long id) {
        return boardRepository.findById(id);
    }

    /**
     * Creates and saves a new board.
     *
     * @param name the board name
     * @param description optional board description
     * @return the saved board
     */
    public Board createBoard(String name, String description) {
        Board board = new Board(name, description);
        return boardRepository.save(board);
    }
}