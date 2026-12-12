package io.github.cataclysmspiral.engineeringboard.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import io.github.cataclysmspiral.engineeringboard.model.Board;

/**
 * BoardRepository provides database access for Board entities.
 *
 * Ownership-aware queries prevent users from loading boards that belong to
 * another account. The owner relationship is explicitly fetched because Open
 * Session in View is disabled.
 */
public interface BoardRepository extends JpaRepository<Board, Long> {

    /**
     * Finds all boards owned by one user, newest boards first.
     *
     * @param ownerId authenticated owner's user-account ID
     * @return boards owned by the user
     */
    @EntityGraph(attributePaths = "owner")
    List<Board> findByOwnerIdOrderByCreatedAtDesc(Long ownerId);

    /**
     * Finds one board with its authoritative owner eagerly loaded.
     *
     * @param id board ID
     * @return board with owner loaded, or empty when missing
     */
    @EntityGraph(attributePaths = "owner")
    Optional<Board> findWithOwnerById(Long id);

    /**
     * Finds every board accessible to one registered user.
     *
     * A board is accessible when the user is either the authoritative owner or
     * an additional board member. DISTINCT provides defensive duplicate
     * protection, while the complete result is ordered newest first.
     *
     * @param userAccountId registered user-account ID
     * @return owned and shared boards ordered from newest to oldest
     */
    @EntityGraph(attributePaths = "owner")
    @Query("""
            SELECT DISTINCT board
            FROM Board board
            WHERE board.owner.id = :userAccountId
               OR EXISTS (
                    SELECT boardMember.id
                    FROM BoardMember boardMember
                    WHERE boardMember.board = board
                      AND boardMember.userAccount.id = :userAccountId
               )
            ORDER BY board.createdAt DESC
            """)
    List<Board> findAccessibleBoardsByUserAccountId(
            @Param("userAccountId") Long userAccountId
    );

    /**
     * Finds one board only when it belongs to the specified owner.
     *
     * @param id board ID
     * @param ownerId authenticated owner's user-account ID
     * @return matching owned board, or empty when absent or inaccessible
     */
    @EntityGraph(attributePaths = "owner")
    Optional<Board> findByIdAndOwnerId(Long id, Long ownerId);

    /**
     * Checks whether a board belongs to the specified owner.
     *
     * @param id board ID
     * @param ownerId authenticated owner's user-account ID
     * @return true when the board exists and belongs to the owner
     */
    boolean existsByIdAndOwnerId(Long id, Long ownerId);

    /**
     * Searches boards accessible to one account by name or description.
     *
     * Authorization is applied inside the query so matches from unrelated
     * accounts are never returned to the service or client.
     *
     * @param userAccountId authenticated user-account ID
     * @param query normalized lowercase search text
     * @param pageable result limit and page definition
     * @return accessible matching boards
     */
    @EntityGraph(attributePaths = "owner")
    @Query("""
            SELECT board
            FROM Board board
            WHERE (
                    board.owner.id = :userAccountId
                    OR EXISTS (
                        SELECT boardMember.id
                        FROM BoardMember boardMember
                        WHERE boardMember.board = board
                          AND boardMember.userAccount.id = :userAccountId
                    )
                  )
              AND (
                    LOWER(board.name) LIKE CONCAT('%', :query, '%')
                    OR LOWER(COALESCE(board.description, ''))
                        LIKE CONCAT('%', :query, '%')
                  )
            ORDER BY LOWER(board.name), board.id
            """)
    List<Board> searchAccessibleBoards(
            @Param("userAccountId") Long userAccountId,
            @Param("query") String query,
            Pageable pageable
    );

    /**
     * Counts boards the user owns or is a member of.
     *
     * @param userAccountId authenticated user-account ID
     * @return number of accessible boards
     */
    @Query("""
            SELECT COUNT(board)
            FROM Board board
            WHERE (
                    board.owner.id = :userAccountId
                    OR EXISTS (
                        SELECT boardMember.id
                        FROM BoardMember boardMember
                        WHERE boardMember.board = board
                          AND boardMember.userAccount.id = :userAccountId
                    )
                  )
            """)
    long countAccessibleBoards(
            @Param("userAccountId") Long userAccountId
    );
}
