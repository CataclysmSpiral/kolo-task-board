package io.github.cataclysmspiral.engineeringboard.service;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.cataclysmspiral.engineeringboard.dto.ActivityEventResponse;
import io.github.cataclysmspiral.engineeringboard.model.ActivityEvent;
import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardMember;
import io.github.cataclysmspiral.engineeringboard.repository.BoardMemberRepository;
import io.github.cataclysmspiral.engineeringboard.repository.BoardRepository;

/**
 * ActivityEventBroadcaster sends activity events to authenticated WebSocket
 * user destinations.
 *
 * Board events are delivered to the authoritative owner and every current
 * additional member. Boardless events and events whose board has already been
 * deleted are delivered only to the event actor.
 */
@Service
public class ActivityEventBroadcaster {

    private static final String GLOBAL_ACTIVITY_QUEUE =
            "/queue/activity";

    private final SimpMessagingTemplate messagingTemplate;
    private final BoardRepository boardRepository;
    private final BoardMemberRepository boardMemberRepository;

    public ActivityEventBroadcaster(
            SimpMessagingTemplate messagingTemplate,
            BoardRepository boardRepository,
            BoardMemberRepository boardMemberRepository
    ) {
        this.messagingTemplate = messagingTemplate;
        this.boardRepository = boardRepository;
        this.boardMemberRepository = boardMemberRepository;
    }

    /**
     * Sends an activity event to every currently authorized board participant.
     *
     * Recipient emails are normalized and deduplicated before delivery. Current
     * membership is resolved for every board event, so removed members do not
     * receive future activity.
     *
     * @param event activity event to broadcast
     */
    @Transactional(readOnly = true)
    public void broadcast(ActivityEvent event) {
        ActivityEventResponse response =
                ActivityEventResponse.fromEntity(event);

        Set<String> recipientEmails =
                resolveRecipientEmails(event);

        for (String recipientEmail : recipientEmails) {
            messagingTemplate.convertAndSendToUser(
                    recipientEmail,
                    GLOBAL_ACTIVITY_QUEUE,
                    response
            );

            if (event.getBoardId() != null) {
                messagingTemplate.convertAndSendToUser(
                        recipientEmail,
                        boardActivityQueue(event.getBoardId()),
                        response
                );
            }
        }
    }

    /**
     * Sends one activity event only to an authenticated user's global queue.
     *
     * This supports access-revocation notifications. A removed member must
     * refresh the accessible-board list but must not receive a board-specific
     * message after access has been revoked.
     *
     * @param event activity event to send
     * @param recipientEmail affected registered account email
     */
    public void broadcastGlobalToUser(
            ActivityEvent event,
            String recipientEmail
    ) {
        messagingTemplate.convertAndSendToUser(
                normalizeEmail(recipientEmail),
                GLOBAL_ACTIVITY_QUEUE,
                ActivityEventResponse.fromEntity(event)
        );
    }

    private Set<String> resolveRecipientEmails(
            ActivityEvent event
    ) {
        Set<String> recipientEmails = new LinkedHashSet<>();
        String actorEmail = normalizeEmail(
                event.getActor().getEmail()
        );

        recipientEmails.add(actorEmail);

        Long boardId = event.getBoardId();

        if (boardId == null) {
            return recipientEmails;
        }

        Board board = boardRepository
                .findWithOwnerById(boardId)
                .orElse(null);

        if (board == null) {
            return recipientEmails;
        }

        recipientEmails.clear();
        recipientEmails.add(
                normalizeEmail(board.getOwner().getEmail())
        );

        List<BoardMember> boardMembers =
                boardMemberRepository
                        .findByBoardIdOrderByCreatedAtAsc(boardId);

        boardMembers.stream()
                .map(BoardMember::getUserAccount)
                .map(userAccount -> normalizeEmail(
                        userAccount.getEmail()
                ))
                .forEach(recipientEmails::add);

        return recipientEmails;
    }

    private String normalizeEmail(String email) {
        return email
                .trim()
                .toLowerCase(Locale.ROOT);
    }

    private String boardActivityQueue(Long boardId) {
        return "/queue/boards/"
                + boardId
                + "/activity";
    }
}
