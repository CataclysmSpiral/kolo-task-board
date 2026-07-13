package io.github.cataclysmspiral.engineeringboard.service;

import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.cataclysmspiral.engineeringboard.error.ResourceNotFoundException;
import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardMember;
import io.github.cataclysmspiral.engineeringboard.repository.BoardMemberRepository;
import io.github.cataclysmspiral.engineeringboard.repository.BoardRepository;

/**
 * BoardAccessService centralizes board authorization rules.
 *
 * A board is accessible when the authenticated user is either:
 *
 * - the authoritative board owner; or
 * - an additional registered board member.
 *
 * Board ownership remains stronger than membership. Administrative operations,
 * such as editing board metadata, deleting a board, and managing membership,
 * must continue to require ownership.
 */
@Service
public class BoardAccessService {

    private final BoardRepository boardRepository;
    private final BoardMemberRepository boardMemberRepository;
    private final CurrentUserService currentUserService;

    public BoardAccessService(
            BoardRepository boardRepository,
            BoardMemberRepository boardMemberRepository,
            CurrentUserService currentUserService
    ) {
        this.boardRepository = boardRepository;
        this.boardMemberRepository = boardMemberRepository;
        this.currentUserService = currentUserService;
    }

    /**
     * Finds a board when the authenticated user is its owner or a member.
     *
     * Owner lookup is attempted first because ownership is authoritative and
     * must not depend on a membership row.
     *
     * @param boardId board ID
     * @return accessible board, or empty when missing or inaccessible
     */
    @Transactional(readOnly = true)
    public Optional<Board> findAccessibleBoard(Long boardId) {
        Long userAccountId = currentUserService.requireCurrentUserId();

        Optional<Board> ownedBoard =
                boardRepository.findByIdAndOwnerId(
                        boardId,
                        userAccountId
                );

        if (ownedBoard.isPresent()) {
            return ownedBoard;
        }

        return boardMemberRepository
                .findByBoardIdAndUserAccountId(
                        boardId,
                        userAccountId
                )
                .map(BoardMember::getBoard);
    }

    /**
     * Returns an accessible board or throws the standard not-found exception.
     *
     * Missing boards and boards belonging to unrelated accounts intentionally
     * produce the same response so resource existence is not leaked.
     *
     * @param boardId board ID
     * @return board accessible to the authenticated user
     * @throws ResourceNotFoundException when absent or inaccessible
     */
    @Transactional(readOnly = true)
    public Board requireAccessibleBoard(Long boardId) {
        return findAccessibleBoard(boardId)
                .orElseThrow(() -> boardNotFound(boardId));
    }

    /**
     * Finds a board only when the authenticated user is its owner.
     *
     * Use this method for administrative operations such as board editing,
     * board deletion, and membership management.
     *
     * @param boardId board ID
     * @return owned board, or empty when missing or inaccessible
     */
    @Transactional(readOnly = true)
    public Optional<Board> findOwnedBoard(Long boardId) {
        Long ownerId = currentUserService.requireCurrentUserId();

        return boardRepository.findByIdAndOwnerId(
                boardId,
                ownerId
        );
    }

    /**
     * Returns an owned board or throws the standard not-found exception.
     *
     * A member does not satisfy this owner-only authorization check.
     *
     * @param boardId board ID
     * @return board owned by the authenticated user
     * @throws ResourceNotFoundException when absent or not owned
     */
    @Transactional(readOnly = true)
    public Board requireOwnedBoard(Long boardId) {
        return findOwnedBoard(boardId)
                .orElseThrow(() -> boardNotFound(boardId));
    }

    /**
     * Checks whether the authenticated user owns or belongs to a board.
     *
     * This method avoids loading the complete board when the caller needs only
     * a boolean authorization decision.
     *
     * @param boardId board ID
     * @return true when the authenticated user is owner or member
     */
    @Transactional(readOnly = true)
    public boolean canAccessBoard(Long boardId) {
        Long userAccountId = currentUserService.requireCurrentUserId();

        if (boardRepository.existsByIdAndOwnerId(
                boardId,
                userAccountId
        )) {
            return true;
        }

        return boardMemberRepository
                .existsByBoardIdAndUserAccountId(
                        boardId,
                        userAccountId
                );
    }

    private ResourceNotFoundException boardNotFound(Long boardId) {
        return new ResourceNotFoundException(
                "Board not found with ID: " + boardId
        );
    }
}