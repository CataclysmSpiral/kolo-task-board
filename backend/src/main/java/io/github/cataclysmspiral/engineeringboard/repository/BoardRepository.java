package io.github.cataclysmspiral.engineeringboard.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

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
}
