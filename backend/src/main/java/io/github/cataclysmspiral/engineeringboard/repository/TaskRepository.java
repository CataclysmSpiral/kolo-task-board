package io.github.cataclysmspiral.engineeringboard.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import io.github.cataclysmspiral.engineeringboard.model.Task;

/**
 * TaskRepository provides database access for Task entities.
 *
 * By extending JpaRepository, Spring Data JPA automatically gives us
 * common database operations such as:
 *
 * - findAll()
 * - findById()
 * - save()
 * - deleteById()
 *
 * The custom method findByColumnIdOrderByPositionAsc lets us retrieve
 * all tasks inside one column, sorted by their position.
 */
public interface TaskRepository extends JpaRepository<Task, Long> {

    /**
     * Finds all tasks that belong to a specific column,
     * ordered by their position from top to bottom.
     *
     * @param columnId the ID of the board column
     * @return tasks belonging to the column, sorted by position
     */
    List<Task> findByColumnIdOrderByPositionAsc(Long columnId);

    /**
     * Finds tasks only when their column's board belongs to the owner.
     *
     * @param columnId column ID
     * @param ownerId authenticated owner's user-account ID
     * @return owned tasks ordered from top to bottom
     */
    List<Task> findByColumnIdAndColumnBoardOwnerIdOrderByPositionAsc(
            Long columnId,
            Long ownerId
    );

    /**
     * Finds one task only when its board belongs to the specified owner.
     *
     * @param id task ID
     * @param ownerId authenticated owner's user-account ID
     * @return owned task, or empty when missing or inaccessible
     */
    Optional<Task> findByIdAndColumnBoardOwnerId(
            Long id,
            Long ownerId
    );

    /**
     * Searches accessible tasks by title or description.
     *
     * Matching tasks are restricted to boards owned by or shared with the
     * authenticated account before the result limit is applied.
     *
     * @param userAccountId authenticated user-account ID
     * @param query normalized lowercase search text
     * @param pageable result limit and page definition
     * @return accessible matching tasks
     */
    @EntityGraph(attributePaths = {
            "column",
            "column.board",
            "column.board.owner"
    })
    @Query("""
            SELECT task
            FROM Task task
            JOIN task.column boardColumn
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
              AND (
                    LOWER(task.title) LIKE CONCAT('%', :query, '%')
                    OR LOWER(COALESCE(task.description, ''))
                        LIKE CONCAT('%', :query, '%')
                  )
            ORDER BY LOWER(task.title), task.id
            """)
    List<Task> searchAccessibleTasks(
            @Param("userAccountId") Long userAccountId,
            @Param("query") String query,
            Pageable pageable
    );

    /**
     * Counts tasks on boards the user owns or is a member of.
     *
     * @param userAccountId authenticated user-account ID
     * @return number of accessible tasks
     */
    @Query("""
            SELECT COUNT(task)
            FROM Task task
            JOIN task.column boardColumn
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
    long countAccessibleTasks(
            @Param("userAccountId") Long userAccountId
    );
}
