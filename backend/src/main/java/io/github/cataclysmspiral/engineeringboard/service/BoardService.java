package io.github.cataclysmspiral.engineeringboard.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;
import io.github.cataclysmspiral.engineeringboard.model.Task;
import io.github.cataclysmspiral.engineeringboard.repository.BoardColumnRepository;
import io.github.cataclysmspiral.engineeringboard.repository.BoardRepository;
import io.github.cataclysmspiral.engineeringboard.repository.TaskRepository;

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
    private final BoardColumnRepository boardColumnRepository;
    private final TaskRepository taskRepository;
    private final ActivityEventService activityEventService;

    public BoardService(
            BoardRepository boardRepository,
            BoardColumnRepository boardColumnRepository,
            TaskRepository taskRepository,
            ActivityEventService activityEventService
    ) {
        this.boardRepository = boardRepository;
        this.boardColumnRepository = boardColumnRepository;
        this.taskRepository = taskRepository;
        this.activityEventService = activityEventService;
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
     * This method also records an activity event so the system keeps a history
     * of meaningful actions.
     *
     * @param name the board name
     * @param description optional board description
     * @return the saved board
     */
    public Board createBoard(String name, String description) {
        Board board = new Board(name, description);
        Board savedBoard = boardRepository.save(board);

        activityEventService.recordEvent(
                "BOARD_CREATED",
                "Board \"" + savedBoard.getName() + "\" was created.",
                savedBoard.getId(),
                null,
                null
        );

        return savedBoard;
    }

    /**
     * Updates an existing board name and description.
     *
     * This method records a BOARD_UPDATED activity event so clients can see
     * board-level changes in the activity feed and through WebSocket updates.
     *
     * @param id the board ID
     * @param name the updated board name
     * @param description the updated board description
     * @return the updated board if it exists, otherwise Optional.empty()
     */
    @Transactional
    public Optional<Board> updateBoard(Long id, String name, String description) {
        Optional<Board> boardOptional = boardRepository.findById(id);

        if (boardOptional.isEmpty()) {
            return Optional.empty();
        }

        Board board = boardOptional.get();
        board.setName(name);
        board.setDescription(description);

        Board updatedBoard = boardRepository.save(board);

        activityEventService.recordEvent(
                "BOARD_UPDATED",
                "Board \"" + updatedBoard.getName() + "\" was updated.",
                updatedBoard.getId(),
                null,
                null
        );

        return Optional.of(updatedBoard);
    }

    /**
     * Deletes an existing board and its columns/tasks.
     *
     * Existing activity events are intentionally kept because they store ID
     * values instead of entity relationships. This preserves historical activity.
     *
     * @param id the board ID
     * @return true if the board existed and was deleted, otherwise false
     */
    @Transactional
    public boolean deleteBoard(Long id) {
        Optional<Board> boardOptional = boardRepository.findById(id);

        if (boardOptional.isEmpty()) {
            return false;
        }

        Board board = boardOptional.get();

        activityEventService.recordEvent(
                "BOARD_DELETED",
                "Board \"" + board.getName() + "\" was deleted.",
                board.getId(),
                null,
                null
        );

        List<BoardColumn> columns = boardColumnRepository.findByBoardIdOrderByPositionAsc(board.getId());

        for (BoardColumn column : columns) {
            List<Task> tasks = taskRepository.findByColumnIdOrderByPositionAsc(column.getId());
            taskRepository.deleteAll(tasks);
        }

        boardColumnRepository.deleteAll(columns);
        boardRepository.delete(board);

        return true;
    }
}
