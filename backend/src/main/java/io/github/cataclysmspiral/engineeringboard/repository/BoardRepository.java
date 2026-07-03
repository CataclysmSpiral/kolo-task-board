package io.github.cataclysmspiral.engineeringboard.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import io.github.cataclysmspiral.engineeringboard.model.Board;

/**
 * BoardRepository provides database access for Board entities.
 *
 * By extending JpaRepository, Spring Data JPA automatically gives us
 * common database operations such as:
 *
 * - findAll()
 * - findById()
 * - save()
 * - deleteById()
 *
 * This keeps the code clean because we do not need to manually write SQL
 * for basic board operations.
 */
public interface BoardRepository extends JpaRepository<Board, Long> {
}
