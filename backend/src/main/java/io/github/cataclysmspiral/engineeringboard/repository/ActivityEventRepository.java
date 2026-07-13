package io.github.cataclysmspiral.engineeringboard.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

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
    List<ActivityEvent> findByBoardIdOrderByCreatedAtDesc(Long boardId);

    /**
     * Finds all activity events in the system,
     * ordered from newest to oldest.
     *
     * @return all activity events, newest first
     */
    List<ActivityEvent> findAllByOrderByCreatedAtDesc();

    /**
     * Finds all activity events performed by one actor, newest first.
     *
     * @param actorId authenticated actor's user-account ID
     * @return activity events performed by the actor
     */
    List<ActivityEvent> findByActorIdOrderByCreatedAtDesc(Long actorId);

    /**
     * Finds activity events for one board and actor, newest first.
     *
     * @param boardId board ID
     * @param actorId authenticated actor's user-account ID
     * @return activity events for the board performed by the actor
     */
    List<ActivityEvent> findByBoardIdAndActorIdOrderByCreatedAtDesc(
            Long boardId,
            Long actorId
    );
}
