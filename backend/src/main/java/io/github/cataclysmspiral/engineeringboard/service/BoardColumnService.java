package io.github.cataclysmspiral.engineeringboard.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;
import io.github.cataclysmspiral.engineeringboard.model.Task;
import io.github.cataclysmspiral.engineeringboard.repository.BoardColumnRepository;
import io.github.cataclysmspiral.engineeringboard.repository.TaskRepository;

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
    private final TaskRepository taskRepository;
    private final ActivityEventService activityEventService;
    private final BoardAccessService boardAccessService;

    public BoardColumnService(
            BoardColumnRepository boardColumnRepository,
            TaskRepository taskRepository,
            ActivityEventService activityEventService,
            BoardAccessService boardAccessService
    ) {
        this.boardColumnRepository = boardColumnRepository;
        this.taskRepository = taskRepository;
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

    /**
     * Updates an existing column in an accessible board.
     *
     * Owners and board members may update collaborative workflow columns. The
     * operation records a COLUMN_UPDATED activity event for real-time
     * synchronization and persisted history.
     *
     * @param columnId column ID
     * @param name updated column name
     * @param position updated display position
     * @return updated column, or empty when missing or inaccessible
     */
    @Transactional
    public Optional<BoardColumn> updateColumn(
            Long columnId,
            String name,
            Integer position
    ) {
        Optional<BoardColumn> columnOptional =
                boardColumnRepository.findById(columnId);

        if (columnOptional.isEmpty()) {
            return Optional.empty();
        }

        BoardColumn column = columnOptional.get();
        Board board = column.getBoard();

        if (!boardAccessService.canAccessBoard(board.getId())) {
            return Optional.empty();
        }

        column.setName(name);
        column.setPosition(position);

        BoardColumn updatedColumn =
                boardColumnRepository.save(column);

        activityEventService.recordEvent(
                "COLUMN_UPDATED",
                "Column \"" + updatedColumn.getName()
                        + "\" was updated in board \""
                        + board.getName() + "\".",
                board.getId(),
                updatedColumn.getId(),
                null
        );

        return Optional.of(updatedColumn);
    }

    /**
     * Deletes an existing column and every task contained in it.
     *
     * Child tasks are deleted explicitly because the database foreign key does
     * not cascade column deletion. One COLUMN_DELETED event is retained for the
     * board history instead of recording a separate event for every child task.
     *
     * @param columnId column ID
     * @return true when an accessible column was deleted
     */
    @Transactional
    public boolean deleteColumn(Long columnId) {
        Optional<BoardColumn> columnOptional =
                boardColumnRepository.findById(columnId);

        if (columnOptional.isEmpty()) {
            return false;
        }

        BoardColumn column = columnOptional.get();
        Board board = column.getBoard();

        if (!boardAccessService.canAccessBoard(board.getId())) {
            return false;
        }

        List<Task> tasks =
                taskRepository.findByColumnIdOrderByPositionAsc(
                        columnId
                );

        activityEventService.recordEvent(
                "COLUMN_DELETED",
                "Column \"" + column.getName()
                        + "\" was deleted from board \""
                        + board.getName() + "\".",
                board.getId(),
                column.getId(),
                null
        );

        taskRepository.deleteAll(tasks);
        boardColumnRepository.delete(column);

        return true;
    }
}
