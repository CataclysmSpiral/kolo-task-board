package io.github.cataclysmspiral.engineeringboard.service;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import io.github.cataclysmspiral.engineeringboard.dto.ActivityEventResponse;
import io.github.cataclysmspiral.engineeringboard.model.ActivityEvent;
import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardMember;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.BoardMemberRepository;
import io.github.cataclysmspiral.engineeringboard.repository.BoardRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.test.util.ReflectionTestUtils;

/**
 * ActivityEventBroadcasterTest verifies that activity events are sent to
 * the correct authenticated WebSocket/STOMP user destinations.
 *
 * This test is part of the real-time collaboration foundation.
 */
@ExtendWith(MockitoExtension.class)
class ActivityEventBroadcasterTest {

    @Mock
    private SimpMessagingTemplate messagingTemplate;

    @Mock
    private BoardRepository boardRepository;

    @Mock
    private BoardMemberRepository boardMemberRepository;

    @InjectMocks
    private ActivityEventBroadcaster activityEventBroadcaster;

    /**
     * Verifies that a board event is delivered to the authoritative owner and
     * every current board member.
     */
    @Test
    void broadcastShouldSendBoardEventToOwnerAndCurrentMembers() {
        UserAccount owner = createOwner();

        UserAccount actor = new UserAccount(
                "Collaborating Member",
                "MEMBER@EXAMPLE.COM",
                "hashed-password"
        );
        ReflectionTestUtils.setField(actor, "id", 2L);

        UserAccount reviewer = new UserAccount(
                "Reviewing Member",
                "reviewer@example.com",
                "hashed-password"
        );
        ReflectionTestUtils.setField(reviewer, "id", 3L);

        Board board = new Board(
                owner,
                "Shared Engineering Board",
                "A board with real-time collaborators"
        );
        ReflectionTestUtils.setField(board, "id", 1L);

        BoardMember actorMembership =
                new BoardMember(board, actor);
        BoardMember reviewerMembership =
                new BoardMember(board, reviewer);

        ActivityEvent event = new ActivityEvent(
                actor,
                "TASK_MOVED",
                "Task \"Create backend API\" was moved.",
                1L,
                20L,
                100L
        );
        ReflectionTestUtils.setField(event, "id", 5L);
        ReflectionTestUtils.setField(
                event,
                "createdAt",
                Instant.parse("2026-07-03T10:00:00Z")
        );

        when(boardRepository.findWithOwnerById(1L))
                .thenReturn(Optional.of(board));
        when(
                boardMemberRepository
                        .findByBoardIdOrderByCreatedAtAsc(1L)
        ).thenReturn(List.of(
                actorMembership,
                reviewerMembership
        ));

        activityEventBroadcaster.broadcast(event);

        verify(boardRepository).findWithOwnerById(1L);
        verify(boardMemberRepository)
                .findByBoardIdOrderByCreatedAtAsc(1L);

        verifyRecipient("student@example.com", 1L);
        verifyRecipient("member@example.com", 1L);
        verifyRecipient("reviewer@example.com", 1L);
    }

    /**
     * Verifies that an activity event without a board ID is only broadcast
     * to the global activity topic.
     */
    @Test
    void broadcastShouldOnlySendToOwnerGlobalQueueWhenBoardIdIsMissing() {
        UserAccount owner = createOwner();

        ActivityEvent event = new ActivityEvent(
                owner,
                "SYSTEM_EVENT",
                "System event without board context.",
                null,
                null,
                null
        );

        ReflectionTestUtils.setField(event, "id", 6L);
        ReflectionTestUtils.setField(event, "createdAt", Instant.parse("2026-07-03T10:05:00Z"));

        activityEventBroadcaster.broadcast(event);

        verify(messagingTemplate).convertAndSendToUser(
                eq("student@example.com"),
                eq("/queue/activity"),
                org.mockito.ArgumentMatchers.any(ActivityEventResponse.class)
        );

        verifyNoInteractions(
                boardRepository,
                boardMemberRepository
        );
        verifyNoMoreInteractions(messagingTemplate);
    }

    /**
     * Verifies that an event whose board no longer exists is delivered only
     * to the actor without querying current board memberships.
     */
    @Test
    void broadcastShouldSendDeletedBoardEventOnlyToActor() {
        UserAccount actor = new UserAccount(
                "Former Board Owner",
                "  OWNER@EXAMPLE.COM  ",
                "hashed-password"
        );
        ReflectionTestUtils.setField(actor, "id", 1L);

        ActivityEvent event = new ActivityEvent(
                actor,
                "BOARD_DELETED",
                "Board \"Shared Engineering Board\" was deleted.",
                10L,
                null,
                null
        );
        ReflectionTestUtils.setField(event, "id", 7L);
        ReflectionTestUtils.setField(
                event,
                "createdAt",
                Instant.parse("2026-07-03T10:10:00Z")
        );

        when(boardRepository.findWithOwnerById(10L))
                .thenReturn(Optional.empty());

        activityEventBroadcaster.broadcast(event);

        verify(boardRepository).findWithOwnerById(10L);
        verifyNoInteractions(boardMemberRepository);

        verifyRecipient("owner@example.com", 10L);
        verifyNoMoreInteractions(messagingTemplate);
    }

    /**
     * Verifies that duplicate recipient emails are normalized and receive
     * exactly one global and one board-specific message.
     */
    @Test
    void broadcastShouldDeduplicateRecipientEmails() {
        UserAccount owner = createOwner();

        UserAccount duplicateAccount = new UserAccount(
                "Duplicate Recipient",
                "  STUDENT@EXAMPLE.COM  ",
                "hashed-password"
        );
        ReflectionTestUtils.setField(
                duplicateAccount,
                "id",
                2L
        );

        Board board = new Board(
                owner,
                "Shared Engineering Board",
                "A board with duplicate recipient data"
        );
        ReflectionTestUtils.setField(board, "id", 1L);

        BoardMember duplicateMembership =
                new BoardMember(board, duplicateAccount);

        ActivityEvent event = new ActivityEvent(
                owner,
                "TASK_UPDATED",
                "Task was updated.",
                1L,
                10L,
                100L
        );
        ReflectionTestUtils.setField(event, "id", 8L);
        ReflectionTestUtils.setField(
                event,
                "createdAt",
                Instant.parse("2026-07-03T10:15:00Z")
        );

        when(boardRepository.findWithOwnerById(1L))
                .thenReturn(Optional.of(board));
        when(
                boardMemberRepository
                        .findByBoardIdOrderByCreatedAtAsc(1L)
        ).thenReturn(List.of(duplicateMembership));

        activityEventBroadcaster.broadcast(event);

        verify(boardRepository).findWithOwnerById(1L);
        verify(boardMemberRepository)
                .findByBoardIdOrderByCreatedAtAsc(1L);

        verifyRecipient("student@example.com", 1L);
        verifyNoMoreInteractions(messagingTemplate);
    }

    /**
     * Verifies that only current board members receive future activity after
     * another member has been removed.
     */
    @Test
    void broadcastShouldExcludeRemovedMembers() {
        UserAccount owner = createOwner();

        UserAccount currentMember = new UserAccount(
                "Current Member",
                "current@example.com",
                "hashed-password"
        );
        ReflectionTestUtils.setField(
                currentMember,
                "id",
                2L
        );

        Board board = new Board(
                owner,
                "Shared Engineering Board",
                "A board with a removed former member"
        );
        ReflectionTestUtils.setField(board, "id", 1L);

        BoardMember currentMembership =
                new BoardMember(board, currentMember);

        ActivityEvent event = new ActivityEvent(
                owner,
                "TASK_CREATED",
                "Task was created after membership removal.",
                1L,
                10L,
                100L
        );
        ReflectionTestUtils.setField(event, "id", 9L);
        ReflectionTestUtils.setField(
                event,
                "createdAt",
                Instant.parse("2026-07-03T10:20:00Z")
        );

        when(boardRepository.findWithOwnerById(1L))
                .thenReturn(Optional.of(board));
        when(
                boardMemberRepository
                        .findByBoardIdOrderByCreatedAtAsc(1L)
        ).thenReturn(List.of(currentMembership));

        activityEventBroadcaster.broadcast(event);

        verify(boardRepository).findWithOwnerById(1L);
        verify(boardMemberRepository)
                .findByBoardIdOrderByCreatedAtAsc(1L);

        verifyRecipient("student@example.com", 1L);
        verifyRecipient("current@example.com", 1L);
        verifyNoMoreInteractions(messagingTemplate);
    }

    /**
     * Verifies that an access-change notification is sent only to one
     * authenticated user's global activity queue.
     */
    @Test
    void broadcastGlobalToUserShouldSendOnlyGlobalNotification() {
        UserAccount owner = createOwner();

        ActivityEvent event = new ActivityEvent(
                owner,
                "MEMBER_REMOVED",
                "Board member was removed.",
                10L,
                null,
                null
        );

        ReflectionTestUtils.setField(event, "id", 10L);
        ReflectionTestUtils.setField(
                event,
                "createdAt",
                Instant.parse("2026-07-14T14:30:00Z")
        );

        activityEventBroadcaster.broadcastGlobalToUser(
                event,
                "  REMOVED@EXAMPLE.COM  "
        );

        verify(messagingTemplate).convertAndSendToUser(
                eq("removed@example.com"),
                eq("/queue/activity"),
                org.mockito.ArgumentMatchers.any(
                        ActivityEventResponse.class
                )
        );

        verifyNoInteractions(
                boardRepository,
                boardMemberRepository
        );
        verifyNoMoreInteractions(messagingTemplate);
    }

    private void verifyRecipient(
            String email,
            Long boardId
    ) {
        verify(messagingTemplate).convertAndSendToUser(
                eq(email),
                eq("/queue/activity"),
                org.mockito.ArgumentMatchers.any(
                        ActivityEventResponse.class
                )
        );

        verify(messagingTemplate).convertAndSendToUser(
                eq(email),
                eq(
                        "/queue/boards/"
                                + boardId
                                + "/activity"
                ),
                org.mockito.ArgumentMatchers.any(
                        ActivityEventResponse.class
                )
        );
    }

    private UserAccount createOwner() {
        UserAccount owner = new UserAccount(
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        ReflectionTestUtils.setField(owner, "id", 1L);

        return owner;
    }

}
