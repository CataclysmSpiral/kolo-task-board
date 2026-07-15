package io.github.cataclysmspiral.engineeringboard.service;

/**
 * BoardMembershipChangedEvent describes one successful membership change.
 *
 * The event is published inside the membership transaction and processed only
 * after that transaction commits. This prevents clients from refreshing board
 * access before the database change becomes visible.
 *
 * @param eventType activity type, such as MEMBER_ADDED or MEMBER_REMOVED
 * @param message human-readable activity message
 * @param boardId affected board ID
 * @param affectedUserEmail normalized email of the affected account
 * @param notifyAffectedUserSeparately whether the affected account requires an
 *                                     additional global notification
 */
public record BoardMembershipChangedEvent(
        String eventType,
        String message,
        Long boardId,
        String affectedUserEmail,
        boolean notifyAffectedUserSeparately
) {
}
