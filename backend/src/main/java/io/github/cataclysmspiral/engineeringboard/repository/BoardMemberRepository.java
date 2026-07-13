package io.github.cataclysmspiral.engineeringboard.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import io.github.cataclysmspiral.engineeringboard.model.BoardMember;

/**
 * BoardMemberRepository provides persistence operations for additional users
 * who have been granted access to shared boards.
 *
 * Board ownership remains stored separately on Board.owner. A BoardMember row
 * represents only an additional collaborator and must not be interpreted as
 * board ownership.
 */
public interface BoardMemberRepository
        extends JpaRepository<BoardMember, Long> {

    /**
     * Checks whether one registered user is already a member of a board.
     *
     * @param boardId board ID
     * @param userAccountId registered user-account ID
     * @return true when the membership already exists
     */
    boolean existsByBoardIdAndUserAccountId(
            Long boardId,
            Long userAccountId
    );

    /**
     * Finds one membership using the board and user-account identifiers.
     *
     * The board, board owner, and member account are fetched because Open
     * Session in View is disabled and the membership service may need safe
     * account information after the repository call returns.
     *
     * @param boardId board ID
     * @param userAccountId registered user-account ID
     * @return matching membership, or empty when no membership exists
     */
    @EntityGraph(
            attributePaths = {
                "board",
                "board.owner",
                "userAccount"
            }
    )
    Optional<BoardMember> findByBoardIdAndUserAccountId(
            Long boardId,
            Long userAccountId
    );

    /**
     * Returns all additional members of one board in the order they were added.
     *
     * @param boardId board ID
     * @return board memberships ordered from oldest to newest
     */
    @EntityGraph(attributePaths = "userAccount")
    List<BoardMember> findByBoardIdOrderByCreatedAtAsc(Long boardId);

    /**
     * Returns all board memberships belonging to one registered user.
     *
     * The associated board and board owner are fetched so accessible-board
     * responses can be created without relying on an open persistence session.
     *
     * @param userAccountId registered user-account ID
     * @return memberships ordered from newest to oldest
     */
    @EntityGraph(
            attributePaths = {
                "board",
                "board.owner"
            }
    )
    List<BoardMember> findByUserAccountIdOrderByCreatedAtDesc(
            Long userAccountId
    );
}
