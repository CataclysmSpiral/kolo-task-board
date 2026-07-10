package io.github.cataclysmspiral.engineeringboard.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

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
}