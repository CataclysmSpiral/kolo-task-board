package com.saxionportfolio.taskboard.service;

import java.util.List;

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
