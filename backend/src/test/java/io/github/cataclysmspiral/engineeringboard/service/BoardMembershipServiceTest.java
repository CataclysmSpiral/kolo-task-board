package io.github.cataclysmspiral.engineeringboard.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;

import io.github.cataclysmspiral.engineeringboard.error.ResourceConflictException;
import io.github.cataclysmspiral.engineeringboard.error.ResourceNotFoundException;
import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardMember;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.BoardMemberRepository;
import io.github.cataclysmspiral.engineeringboard.repository.UserAccountRepository;

/**
 * BoardMembershipServiceTest verifies owner-only board-membership
 * administration and membership validation.
 */
@ExtendWith(MockitoExtension.class)
class BoardMembershipServiceTest {

    @Mock
    private BoardMemberRepository boardMemberRepository;

    @Mock
    private UserAccountRepository userAccountRepository;

    @Mock
    private BoardAccessService boardAccessService;

    @Mock
    private ApplicationEventPublisher applicationEventPublisher;

    @InjectMocks
    private BoardMembershipService boardMembershipService;

    /**
     * Verifies that the owner can list additional board members in repository
     * order.
     */
    @Test
    void getMembersShouldReturnMembersForOwnedBoard() {
        UserAccount owner = createUserAccount(
                1L,
                "Board Owner",
                "owner@example.com"
        );
        UserAccount firstMember = createUserAccount(
                2L,
                "First Member",
                "first@example.com"
        );
        UserAccount secondMember = createUserAccount(
                3L,
                "Second Member",
                "second@example.com"
        );
        Board board = createBoard(10L, owner);

        BoardMember firstMembership = createBoardMember(
                100L,
                board,
                firstMember
        );
        BoardMember secondMembership = createBoardMember(
                101L,
                board,
                secondMember
        );

        when(boardAccessService.requireOwnedBoard(10L))
                .thenReturn(board);
        when(boardMemberRepository.findByBoardIdOrderByCreatedAtAsc(10L))
                .thenReturn(List.of(
                        firstMembership,
                        secondMembership
                ));

        List<BoardMember> result =
                boardMembershipService.getMembers(10L);

        assertThat(result).containsExactly(
                firstMembership,
                secondMembership
        );

        verify(boardAccessService).requireOwnedBoard(10L);
        verify(boardMemberRepository)
                .findByBoardIdOrderByCreatedAtAsc(10L);
    }

    /**
     * Verifies that the owner can add an existing registered account and that
     * the supplied email is trimmed and normalized before lookup.
     */
    @Test
    void addMemberShouldNormalizeEmailAndSaveMembership() {
        UserAccount owner = createUserAccount(
                1L,
                "Board Owner",
                "owner@example.com"
        );
        UserAccount member = createUserAccount(
                2L,
                "Board Member",
                "member@example.com"
        );
        Board board = createBoard(10L, owner);

        when(boardAccessService.requireOwnedBoard(10L))
                .thenReturn(board);
        when(userAccountRepository.findByEmail("member@example.com"))
                .thenReturn(Optional.of(member));
        when(
                boardMemberRepository
                        .existsByBoardIdAndUserAccountId(10L, 2L)
        ).thenReturn(false);

        ArgumentCaptor<BoardMember> membershipCaptor =
                ArgumentCaptor.forClass(BoardMember.class);

        when(boardMemberRepository.save(membershipCaptor.capture()))
                .thenAnswer(invocation -> invocation.getArgument(0));

        BoardMember result = boardMembershipService.addMember(
                10L,
                "  MEMBER@EXAMPLE.COM  "
        );

        assertThat(result.getBoard()).isSameAs(board);
        assertThat(result.getUserAccount()).isSameAs(member);

        verify(boardAccessService).requireOwnedBoard(10L);
        verify(userAccountRepository)
                .findByEmail("member@example.com");
        verify(boardMemberRepository)
                .existsByBoardIdAndUserAccountId(10L, 2L);
        verify(boardMemberRepository).save(result);

        BoardMember capturedMembership =
                membershipCaptor.getValue();

        assertThat(capturedMembership.getBoard())
                .isSameAs(board);
        assertThat(capturedMembership.getUserAccount())
                .isSameAs(member);

        ArgumentCaptor<BoardMembershipChangedEvent> eventCaptor =
                ArgumentCaptor.forClass(
                        BoardMembershipChangedEvent.class
                );

        verify(applicationEventPublisher).publishEvent(
                eventCaptor.capture()
        );

        BoardMembershipChangedEvent publishedEvent =
                eventCaptor.getValue();

        assertThat(publishedEvent.eventType())
                .isEqualTo("MEMBER_ADDED");
        assertThat(publishedEvent.message())
                .isEqualTo(
                        "Board Owner added Board Member to board "
                                + "Shared Engineering Board."
                );
        assertThat(publishedEvent.boardId()).isEqualTo(10L);
        assertThat(publishedEvent.affectedUserEmail())
                .isEqualTo("member@example.com");
        assertThat(
                publishedEvent.notifyAffectedUserSeparately()
        ).isFalse();
    }

    /**
     * Verifies that membership cannot be granted when no registered account
     * uses the normalized email address.
     */
    @Test
    void addMemberShouldRejectUnknownAccount() {
        UserAccount owner = createUserAccount(
                1L,
                "Board Owner",
                "owner@example.com"
        );
        Board board = createBoard(10L, owner);

        when(boardAccessService.requireOwnedBoard(10L))
                .thenReturn(board);
        when(userAccountRepository.findByEmail("missing@example.com"))
                .thenReturn(Optional.empty());

        assertThatThrownBy(
                () -> boardMembershipService.addMember(
                        10L,
                        "  MISSING@EXAMPLE.COM "
                )
        )
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage(
                        "User account not found with email: "
                                + "missing@example.com"
                );

        verify(boardAccessService).requireOwnedBoard(10L);
        verify(userAccountRepository)
                .findByEmail("missing@example.com");
        verifyNoInteractions(boardMemberRepository);
    }

    /**
     * Verifies that the authoritative board owner cannot also be added as an
     * additional board member.
     */
    @Test
    void addMemberShouldRejectBoardOwner() {
        UserAccount owner = createUserAccount(
                1L,
                "Board Owner",
                "owner@example.com"
        );
        Board board = createBoard(10L, owner);

        when(boardAccessService.requireOwnedBoard(10L))
                .thenReturn(board);
        when(userAccountRepository.findByEmail("owner@example.com"))
                .thenReturn(Optional.of(owner));

        assertThatThrownBy(
                () -> boardMembershipService.addMember(
                        10L,
                        "owner@example.com"
                )
        )
                .isInstanceOf(ResourceConflictException.class)
                .hasMessage(
                        "Board owner cannot be added as a member"
                );

        verify(boardAccessService).requireOwnedBoard(10L);
        verify(userAccountRepository)
                .findByEmail("owner@example.com");
        verifyNoInteractions(boardMemberRepository);
    }

    /**
     * Verifies that one registered account cannot receive duplicate
     * membership on the same board.
     */
    @Test
    void addMemberShouldRejectDuplicateMembership() {
        UserAccount owner = createUserAccount(
                1L,
                "Board Owner",
                "owner@example.com"
        );
        UserAccount member = createUserAccount(
                2L,
                "Board Member",
                "member@example.com"
        );
        Board board = createBoard(10L, owner);

        when(boardAccessService.requireOwnedBoard(10L))
                .thenReturn(board);
        when(userAccountRepository.findByEmail("member@example.com"))
                .thenReturn(Optional.of(member));
        when(
                boardMemberRepository
                        .existsByBoardIdAndUserAccountId(10L, 2L)
        ).thenReturn(true);

        assertThatThrownBy(
                () -> boardMembershipService.addMember(
                        10L,
                        "member@example.com"
                )
        )
                .isInstanceOf(ResourceConflictException.class)
                .hasMessage(
                        "User is already a member of this board"
                );

        verify(boardAccessService).requireOwnedBoard(10L);
        verify(userAccountRepository)
                .findByEmail("member@example.com");
        verify(boardMemberRepository)
                .existsByBoardIdAndUserAccountId(10L, 2L);
    }

    /**
     * Verifies that the owner can remove an existing board member.
     */
    @Test
    void removeMemberShouldDeleteExistingMembership() {
        UserAccount owner = createUserAccount(
                1L,
                "Board Owner",
                "owner@example.com"
        );
        UserAccount member = createUserAccount(
                2L,
                "Board Member",
                "member@example.com"
        );
        Board board = createBoard(10L, owner);
        BoardMember membership = createBoardMember(
                100L,
                board,
                member
        );

        when(boardAccessService.requireOwnedBoard(10L))
                .thenReturn(board);
        when(
                boardMemberRepository
                        .findByBoardIdAndUserAccountId(10L, 2L)
        ).thenReturn(Optional.of(membership));

        boolean result =
                boardMembershipService.removeMember(10L, 2L);

        assertThat(result).isTrue();

        verify(boardAccessService).requireOwnedBoard(10L);
        verify(boardMemberRepository)
                .findByBoardIdAndUserAccountId(10L, 2L);
        verify(boardMemberRepository).delete(membership);

        ArgumentCaptor<BoardMembershipChangedEvent> eventCaptor =
                ArgumentCaptor.forClass(
                        BoardMembershipChangedEvent.class
                );

        verify(applicationEventPublisher).publishEvent(
                eventCaptor.capture()
        );

        BoardMembershipChangedEvent publishedEvent =
                eventCaptor.getValue();

        assertThat(publishedEvent.eventType())
                .isEqualTo("MEMBER_REMOVED");
        assertThat(publishedEvent.message())
                .isEqualTo(
                        "Board Owner removed Board Member from board "
                                + "Shared Engineering Board."
                );
        assertThat(publishedEvent.boardId()).isEqualTo(10L);
        assertThat(publishedEvent.affectedUserEmail())
                .isEqualTo("member@example.com");
        assertThat(
                publishedEvent.notifyAffectedUserSeparately()
        ).isTrue();
    }

    /**
     * Verifies that removal returns false when the requested account is not a
     * member of the owned board.
     */
    @Test
    void removeMemberShouldReturnFalseWhenMembershipDoesNotExist() {
        UserAccount owner = createUserAccount(
                1L,
                "Board Owner",
                "owner@example.com"
        );
        Board board = createBoard(10L, owner);

        when(boardAccessService.requireOwnedBoard(10L))
                .thenReturn(board);
        when(
                boardMemberRepository
                        .findByBoardIdAndUserAccountId(10L, 999L)
        ).thenReturn(Optional.empty());

        boolean result =
                boardMembershipService.removeMember(10L, 999L);

        assertThat(result).isFalse();

        verify(boardAccessService).requireOwnedBoard(10L);
        verify(boardMemberRepository)
                .findByBoardIdAndUserAccountId(10L, 999L);
    }

    /**
     * Verifies that ownership is checked before membership persistence is
     * accessed.
     */
    @Test
    void removeMemberShouldRejectBoardNotOwnedByCurrentUser() {
        when(boardAccessService.requireOwnedBoard(999L))
                .thenThrow(new ResourceNotFoundException(
                        "Board not found with ID: 999"
                ));

        assertThatThrownBy(
                () -> boardMembershipService.removeMember(
                        999L,
                        2L
                )
        )
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Board not found with ID: 999");

        verify(boardAccessService).requireOwnedBoard(999L);
        verifyNoInteractions(boardMemberRepository);
    }

    private UserAccount createUserAccount(
            Long id,
            String displayName,
            String email
    ) {
        UserAccount userAccount = new UserAccount(
                displayName,
                email,
                "hashed-password"
        );

        ReflectionTestUtils.setField(
                userAccount,
                "id",
                id
        );
        ReflectionTestUtils.setField(
                userAccount,
                "createdAt",
                Instant.parse("2026-07-02T09:00:00Z")
        );
        ReflectionTestUtils.setField(
                userAccount,
                "updatedAt",
                Instant.parse("2026-07-02T09:00:00Z")
        );

        return userAccount;
    }

    private Board createBoard(
            Long id,
            UserAccount owner
    ) {
        Board board = new Board(
                owner,
                "Shared Engineering Board",
                "A board used to test membership administration"
        );

        ReflectionTestUtils.setField(
                board,
                "id",
                id
        );
        ReflectionTestUtils.setField(
                board,
                "createdAt",
                Instant.parse("2026-07-02T10:00:00Z")
        );
        ReflectionTestUtils.setField(
                board,
                "updatedAt",
                Instant.parse("2026-07-02T10:00:00Z")
        );

        return board;
    }

    private BoardMember createBoardMember(
            Long id,
            Board board,
            UserAccount userAccount
    ) {
        BoardMember boardMember =
                new BoardMember(board, userAccount);

        ReflectionTestUtils.setField(
                boardMember,
                "id",
                id
        );
        ReflectionTestUtils.setField(
                boardMember,
                "createdAt",
                Instant.parse("2026-07-02T11:00:00Z")
        );

        return boardMember;
    }
}
