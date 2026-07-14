package io.github.cataclysmspiral.engineeringboard.repository;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import io.github.cataclysmspiral.engineeringboard.model.ActivityEvent;

/**
 * ActivityEventRepository provides database access for ActivityEvent entities.
 *
 * Activity events record important actions in the system, such as:
 *
 * - board creation
 * - column creation
 * - task creation
 * - task movement
 *
 * This repository supports the activity history feature and later WebSocket
 * real-time event broadcasting.
 */
public interface ActivityEventRepository extends JpaRepository<ActivityEvent, Long> {

    /**
     * Finds all activity events for a specific board,
     * ordered from newest to oldest.
     *
     * @param boardId the ID of the board
     * @return activity events for the board, newest first
     */
    @EntityGraph(attributePaths = "actor")
    List<ActivityEvent> findByBoardIdOrderByCreatedAtDesc(Long boardId);

    /**
     * Finds all activity events in the system,
     * ordered from newest to oldest.
     *
     * @return all activity events, newest first
     */
    @EntityGraph(attributePaths = "actor")
    List<ActivityEvent> findAllByOrderByCreatedAtDesc();

    /**
     * Finds activity visible across all boards currently accessible to one
     * registered user.
     *
     * Boardless events and orphaned events from deleted boards remain visible
     * only to the actor who performed them.
     *
     * @param userAccountId registered user-account ID
     * @return accessible activity events ordered newest first
     */
    @EntityGraph(attributePaths = "actor")
    @Query("""
            SELECT DISTINCT event
            FROM ActivityEvent event
            WHERE (
                event.boardId IS NOT NULL
                AND EXISTS (
                    SELECT board.id
                    FROM Board board
                    WHERE board.id = event.boardId
                      AND (
                          board.owner.id = :userAccountId
                          OR EXISTS (
                              SELECT boardMember.id
                              FROM BoardMember boardMember
                              WHERE boardMember.board = board
                                AND boardMember.userAccount.id = :userAccountId
                          )
                      )
                )
            )
            OR (
                event.actor.id = :userAccountId
                AND (
                    event.boardId IS NULL
                    OR NOT EXISTS (
                        SELECT deletedBoard.id
                        FROM Board deletedBoard
                        WHERE deletedBoard.id = event.boardId
                    )
                )
            )
            ORDER BY event.createdAt DESC
            """)
    List<ActivityEvent> findAccessibleEventsByUserAccountId(
            @Param("userAccountId") Long userAccountId
    );
}
