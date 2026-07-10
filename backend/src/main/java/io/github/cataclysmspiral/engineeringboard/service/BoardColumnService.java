package io.github.cataclysmspiral.engineeringboard.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;
import io.github.cataclysmspiral.engineeringboard.repository.BoardColumnRepository;
import io.github.cataclysmspiral.engineeringboard.repository.BoardRepository;

/**
 * BoardColumnService contains business logic related to columns inside boards.
 *
 * A board column belongs to one board and has a position so columns can be
 * displayed from left to right. Reads and creation are restricted to boards
 * owned by the authenticated user.
 */
@Service
public class BoardColumnService {

    private final BoardColumnRepository boardColumnRepository;
    private final BoardRepository boardRepository;
    private final ActivityEventService activityEventService;
    private final CurrentUserService currentUserService;

    public BoardColumnService(
            BoardColumnRepository boardColumnRepository,
            BoardRepository boardRepository,
            ActivityEventService activityEventService,
            CurrentUserService currentUserService
    ) {
        this.boardColumnRepository = boardColumnRepository;
        this.boardRepository = boardRepository;
        this.activityEventService = activityEventService;
        this.currentUserService = currentUserService;
    }

    /**
     * Returns all columns belonging to a board, ordered by position.
     *
     * @param boardId the ID of the board
     * @return a list of columns sorted by position
     */
    public List<BoardColumn> getColumnsForBoard(Long boardId) {
        Long ownerId = currentUserService.requireCurrentUserId();

        return boardColumnRepository
                .findByBoardIdAndBoardOwnerIdOrderByPositionAsc(
                        boardId,
                        ownerId
                );
    }

    /**
     * Creates a new column inside an existing board.
     *
     * This method also records an activity event so the system keeps a history
     * of meaningful board changes.
     *
     * Optional is used because the board may not exist.
     *
     * @param boardId the ID of the board where the column should be created
     * @param name the column name
     * @param position the display position of the column
     * @return the created column if the board exists, otherwise Optional.empty()
     */
    public Optional<BoardColumn> createColumn(Long boardId, String name, Integer position) {
        Long ownerId = currentUserService.requireCurrentUserId();

        Optional<Board> boardOptional =
                boardRepository.findByIdAndOwnerId(boardId, ownerId);

        if (boardOptional.isEmpty()) {
            return Optional.empty();
        }

        Board board = boardOptional.get();
        BoardColumn column = new BoardColumn(board, name, position);
        BoardColumn savedColumn = boardColumnRepository.save(column);

        activityEventService.recordEvent(
                "COLUMN_CREATED",
                "Column \"" + savedColumn.getName() + "\" was created in board \"" + board.getName() + "\".",
                board.getId(),
                savedColumn.getId(),
                null
        );

        return Optional.of(savedColumn);
    }
}