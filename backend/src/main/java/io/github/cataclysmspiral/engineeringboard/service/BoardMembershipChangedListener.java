package io.github.cataclysmspiral.engineeringboard.service;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import io.github.cataclysmspiral.engineeringboard.model.ActivityEvent;

/**
 * Processes committed board-membership changes.
 *
 * The normal activity broadcast reaches the owner and current members.
 * A removed account receives an additional global-only notification so its
 * accessible-board list can refresh without further board-specific delivery.
 */
@Component
public class BoardMembershipChangedListener {

    private final ActivityEventService activityEventService;
    private final ActivityEventBroadcaster activityEventBroadcaster;

    public BoardMembershipChangedListener(
            ActivityEventService activityEventService,
            ActivityEventBroadcaster activityEventBroadcaster
    ) {
        this.activityEventService = activityEventService;
        this.activityEventBroadcaster = activityEventBroadcaster;
    }

    /**
     * Records and broadcasts one membership change after transaction commit.
     *
     * @param event committed membership-change description
     */
    @TransactionalEventListener(
            phase = TransactionPhase.AFTER_COMMIT
    )
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void handleMembershipChanged(
            BoardMembershipChangedEvent event
    ) {
        ActivityEvent activityEvent =
                activityEventService.recordEvent(
                        event.eventType(),
                        event.message(),
                        event.boardId(),
                        null,
                        null
                );

        if (event.notifyAffectedUserSeparately()) {
            activityEventBroadcaster.broadcastGlobalToUser(
                    activityEvent,
                    event.affectedUserEmail()
            );
        }
    }
}
