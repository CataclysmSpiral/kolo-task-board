package io.github.cataclysmspiral.engineeringboard.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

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
}