package io.github.cataclysmspiral.engineeringboard.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;
import io.github.cataclysmspiral.engineeringboard.model.Task;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.BoardColumnRepository;
import io.github.cataclysmspiral.engineeringboard.repository.BoardRepository;
import io.github.cataclysmspiral.engineeringboard.repository.TaskRepository;

/**
 * BoardService contains ownership-aware board business logic.
 *
 * Every board operation is scoped to the authenticated user. A board owned by
 * another user is treated the same as a missing board so the API does not
 * reveal whether another account's resource exists.
 */
@Service
public class BoardService {

    private final BoardRepository boardRepository;
    private final BoardColumnRepository boardColumnRepository;
    private final TaskRepository taskRepository;
    private final ActivityEventService activityEventService;
    private final CurrentUserService currentUserService;
    private final BoardAccessService boardAccessService;

    public BoardService(
            BoardRepository boardRepository,
            BoardColumnRepository boardColumnRepository,
            TaskRepository taskRepository,
            ActivityEventService activityEventService,
            CurrentUserService currentUserService,
            BoardAccessService boardAccessService
    ) {
        this.boardRepository = boardRepository;
        this.boardColumnRepository = boardColumnRepository;
        this.taskRepository = taskRepository;
        this.activityEventService = activityEventService;
        this.currentUserService = currentUserService;
        this.boardAccessService = boardAccessService;
    }

    /**
     * Returns every board accessible to the authenticated user.
     *
     * Accessible boards include boards owned by the user and boards shared
     * through membership. Results are ordered from newest to oldest.
     *
     * @return current user's owned and shared boards
     */
    public List<Board> getAllBoards() {
        Long userAccountId = currentUserService.requireCurrentUserId();

        return boardRepository.findAccessibleBoardsByUserAccountId(
                userAccountId
        );
    }

    /**
     * Finds a board when the authenticated user is its owner or a member.
     *
     * @param id board ID
     * @return accessible board, or empty when missing or inaccessible
     */
    public Optional<Board> getBoardById(Long id) {
        return boardAccessService.findAccessibleBoard(id);
    }

    /**
     * Creates a board owned by the authenticated user.
     *
     * @param name board name
     * @param description optional board description
     * @return saved owned board
     */
    @Transactional
    public Board createBoard(String name, String description) {
        UserAccount owner = currentUserService.requireCurrentUser();

        Board board = new Board(owner, name, description);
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
     * Updates a board only when it belongs to the authenticated user.
     *
     * @param id board ID
     * @param name updated board name
     * @param description updated board description
     * @return updated board, or empty when missing or inaccessible
     */
    @Transactional
    public Optional<Board> updateBoard(
            Long id,
            String name,
            String description
    ) {
        Long ownerId = currentUserService.requireCurrentUserId();

        Optional<Board> boardOptional =
                boardRepository.findByIdAndOwnerId(id, ownerId);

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
     * Deletes a board and its child data only when it belongs to the
     * authenticated user.
     *
     * Existing activity events are retained because they store identifiers
     * rather than entity relationships.
     *
     * @param id board ID
     * @return true when an owned board was deleted
     */
    @Transactional
    public boolean deleteBoard(Long id) {
        Long ownerId = currentUserService.requireCurrentUserId();

        Optional<Board> boardOptional =
                boardRepository.findByIdAndOwnerId(id, ownerId);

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

        List<BoardColumn> columns =
                boardColumnRepository.findByBoardIdOrderByPositionAsc(
                        board.getId()
                );

        for (BoardColumn column : columns) {
            List<Task> tasks =
                    taskRepository.findByColumnIdOrderByPositionAsc(
                            column.getId()
                    );

            taskRepository.deleteAll(tasks);
        }

        boardColumnRepository.deleteAll(columns);
        boardRepository.delete(board);

        return true;
    }
}
