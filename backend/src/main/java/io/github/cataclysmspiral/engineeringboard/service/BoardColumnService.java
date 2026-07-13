package io.github.cataclysmspiral.engineeringboard.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;
import io.github.cataclysmspiral.engineeringboard.repository.BoardColumnRepository;

/**
 * BoardColumnService contains business logic related to columns inside boards.
 *
 * A board column belongs to one board and has a position so columns can be
 * displayed from left to right. Reads and creation are restricted to boards
 * accessible through ownership or membership.
 */
@Service
public class BoardColumnService {

    private final BoardColumnRepository boardColumnRepository;
    private final ActivityEventService activityEventService;
    private final BoardAccessService boardAccessService;

    public BoardColumnService(
            BoardColumnRepository boardColumnRepository,
            ActivityEventService activityEventService,
            BoardAccessService boardAccessService
    ) {
        this.boardColumnRepository = boardColumnRepository;
        this.activityEventService = activityEventService;
        this.boardAccessService = boardAccessService;
    }

    /**
     * Returns all columns belonging to a board, ordered by position.
     *
     * @param boardId the ID of the board
     * @return a list of columns sorted by position
     */
    public List<BoardColumn> getColumnsForBoard(Long boardId) {
        if (!boardAccessService.canAccessBoard(boardId)) {
            return List.of();
        }

        return boardColumnRepository
                .findByBoardIdOrderByPositionAsc(boardId);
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
    public Optional<BoardColumn> createColumn(
            Long boardId,
            String name,
            Integer position
    ) {
        Optional<Board> boardOptional =
                boardAccessService.findAccessibleBoard(boardId);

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
