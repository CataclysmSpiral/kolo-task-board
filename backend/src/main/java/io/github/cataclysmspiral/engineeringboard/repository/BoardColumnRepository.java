package io.github.cataclysmspiral.engineeringboard.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;

/**
 * BoardColumnRepository provides database access for BoardColumn entities.
 *
 * By extending JpaRepository, Spring Data JPA automatically gives us
 * common database operations such as:
 *
 * - findAll()
 * - findById()
 * - save()
 * - deleteById()
 *
 * The custom method findByBoardIdOrderByPositionAsc lets us retrieve
 * all columns for one board, sorted by their position.
 */
public interface BoardColumnRepository extends JpaRepository<BoardColumn, Long> {

    /**
     * Finds all columns that belong to a specific board,
     * ordered by their position from left to right.
     *
     * @param boardId the ID of the board
     * @return columns belonging to the board, sorted by position
     */
    List<BoardColumn> findByBoardIdOrderByPositionAsc(Long boardId);

    /**
     * Finds columns only when their board belongs to the specified owner.
     *
     * @param boardId board ID
     * @param ownerId authenticated owner's user-account ID
     * @return owned board columns ordered from left to right
     */
    List<BoardColumn> findByBoardIdAndBoardOwnerIdOrderByPositionAsc(
            Long boardId,
            Long ownerId
    );

    /**
     * Finds one column only when its board belongs to the specified owner.
     *
     * @param id column ID
     * @param ownerId authenticated owner's user-account ID
     * @return owned column, or empty when missing or inaccessible
     */
    Optional<BoardColumn> findByIdAndBoardOwnerId(
            Long id,
            Long ownerId
    );

    /**
     * Searches accessible columns by name.
     *
     * The owner-or-member condition is part of the database query, preventing
     * columns from unrelated boards from entering the result set.
     *
     * @param userAccountId authenticated user-account ID
     * @param query normalized lowercase search text
     * @param pageable result limit and page definition
     * @return accessible matching columns
     */
    @EntityGraph(attributePaths = {
            "board",
            "board.owner"
    })
    @Query("""
            SELECT boardColumn
            FROM BoardColumn boardColumn
            JOIN boardColumn.board board
            WHERE (
                    board.owner.id = :userAccountId
                    OR EXISTS (
                        SELECT boardMember.id
                        FROM BoardMember boardMember
                        WHERE boardMember.board = board
                          AND boardMember.userAccount.id = :userAccountId
                    )
                  )
              AND LOWER(boardColumn.name)
                    LIKE CONCAT('%', :query, '%')
            ORDER BY LOWER(boardColumn.name), boardColumn.id
            """)
    List<BoardColumn> searchAccessibleColumns(
            @Param("userAccountId") Long userAccountId,
            @Param("query") String query,
            Pageable pageable
    );

    /**
     * Counts columns on boards the user owns or is a member of.
     *
     * @param userAccountId authenticated user-account ID
     * @return number of accessible columns
     */
    @Query("""
            SELECT COUNT(boardColumn)
            FROM BoardColumn boardColumn
            JOIN boardColumn.board board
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
    long countAccessibleColumns(
            @Param("userAccountId") Long userAccountId
    );
}
