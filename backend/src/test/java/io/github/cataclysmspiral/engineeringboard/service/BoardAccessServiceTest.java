package io.github.cataclysmspiral.engineeringboard.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import io.github.cataclysmspiral.engineeringboard.error.ResourceNotFoundException;
import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardMember;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.BoardMemberRepository;
import io.github.cataclysmspiral.engineeringboard.repository.BoardRepository;

/**
 * BoardAccessServiceTest verifies the distinction between:
 *
 * - owner-or-member board access; and
 * - owner-only board administration.
 *
 * Missing boards and boards belonging to unrelated accounts intentionally use
 * the same not-found behavior.
 */
@ExtendWith(MockitoExtension.class)
class BoardAccessServiceTest {

    @Mock
    private BoardRepository boardRepository;

    @Mock
    private BoardMemberRepository boardMemberRepository;

    @Mock
    private CurrentUserService currentUserService;

    @InjectMocks
    private BoardAccessService boardAccessService;

    @Test
    void findAccessibleBoardShouldReturnOwnedBoardWithoutMembershipLookup() {
        UserAccount owner = createUserAccount(
                1L,
                "Board Owner",
                "owner@example.com"
        );
        Board board = createBoard(10L, owner);

        when(currentUserService.requireCurrentUserId()).thenReturn(1L);
        when(boardRepository.findByIdAndOwnerId(10L, 1L))
                .thenReturn(Optional.of(board));

        Optional<Board> result =
                boardAccessService.findAccessibleBoard(10L);

        assertThat(result).containsSame(board);

        verify(boardRepository).findByIdAndOwnerId(10L, 1L);
        verifyNoInteractions(boardMemberRepository);
    }

    @Test
    void findAccessibleBoardShouldReturnBoardForMember() {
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
        BoardMember boardMember = createBoardMember(
                100L,
                board,
                member
        );

        when(currentUserService.requireCurrentUserId()).thenReturn(2L);
        when(boardRepository.findByIdAndOwnerId(10L, 2L))
                .thenReturn(Optional.empty());
        when(
                boardMemberRepository.findByBoardIdAndUserAccountId(
                        10L,
                        2L
                )
        ).thenReturn(Optional.of(boardMember));

        Optional<Board> result =
                boardAccessService.findAccessibleBoard(10L);

        assertThat(result).containsSame(board);
        assertThat(result.orElseThrow().getOwner()).isSameAs(owner);

        verify(boardRepository).findByIdAndOwnerId(10L, 2L);
        verify(boardMemberRepository)
                .findByBoardIdAndUserAccountId(10L, 2L);
    }

    @Test
    void findAccessibleBoardShouldReturnEmptyForUnrelatedAccount() {
        when(currentUserService.requireCurrentUserId()).thenReturn(3L);
        when(boardRepository.findByIdAndOwnerId(10L, 3L))
                .thenReturn(Optional.empty());
        when(
                boardMemberRepository.findByBoardIdAndUserAccountId(
                        10L,
                        3L
                )
        ).thenReturn(Optional.empty());

        Optional<Board> result =
                boardAccessService.findAccessibleBoard(10L);

        assertThat(result).isEmpty();

        verify(boardRepository).findByIdAndOwnerId(10L, 3L);
        verify(boardMemberRepository)
                .findByBoardIdAndUserAccountId(10L, 3L);
    }

    @Test
    void requireAccessibleBoardShouldRejectMissingOrInaccessibleBoard() {
        when(currentUserService.requireCurrentUserId()).thenReturn(3L);
        when(boardRepository.findByIdAndOwnerId(999L, 3L))
                .thenReturn(Optional.empty());
        when(
                boardMemberRepository.findByBoardIdAndUserAccountId(
                        999L,
                        3L
                )
        ).thenReturn(Optional.empty());

        assertThatThrownBy(
                () -> boardAccessService.requireAccessibleBoard(999L)
        )
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Board not found with ID: 999");

        verify(boardRepository).findByIdAndOwnerId(999L, 3L);
        verify(boardMemberRepository)
                .findByBoardIdAndUserAccountId(999L, 3L);
    }

    @Test
    void findOwnedBoardShouldReturnBoardForOwner() {
        UserAccount owner = createUserAccount(
                1L,
                "Board Owner",
                "owner@example.com"
        );
        Board board = createBoard(10L, owner);

        when(currentUserService.requireCurrentUserId()).thenReturn(1L);
        when(boardRepository.findByIdAndOwnerId(10L, 1L))
                .thenReturn(Optional.of(board));

        Optional<Board> result =
                boardAccessService.findOwnedBoard(10L);

        assertThat(result).containsSame(board);

        verify(boardRepository).findByIdAndOwnerId(10L, 1L);
        verifyNoInteractions(boardMemberRepository);
    }

    @Test
    void requireOwnedBoardShouldRejectMemberWithoutOwnership() {
        when(currentUserService.requireCurrentUserId()).thenReturn(2L);
        when(boardRepository.findByIdAndOwnerId(10L, 2L))
                .thenReturn(Optional.empty());

        assertThatThrownBy(
                () -> boardAccessService.requireOwnedBoard(10L)
        )
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Board not found with ID: 10");

        verify(boardRepository).findByIdAndOwnerId(10L, 2L);
        verifyNoInteractions(boardMemberRepository);
    }

    @Test
    void canAccessBoardShouldReturnTrueForOwnerWithoutMembershipCheck() {
        when(currentUserService.requireCurrentUserId()).thenReturn(1L);
        when(boardRepository.existsByIdAndOwnerId(10L, 1L))
                .thenReturn(true);

        boolean result = boardAccessService.canAccessBoard(10L);

        assertThat(result).isTrue();

        verify(boardRepository).existsByIdAndOwnerId(10L, 1L);
        verify(
                boardMemberRepository,
                never()
        ).existsByBoardIdAndUserAccountId(10L, 1L);
    }

    @Test
    void canAccessBoardShouldReturnTrueForMember() {
        when(currentUserService.requireCurrentUserId()).thenReturn(2L);
        when(boardRepository.existsByIdAndOwnerId(10L, 2L))
                .thenReturn(false);
        when(
                boardMemberRepository.existsByBoardIdAndUserAccountId(
                        10L,
                        2L
                )
        ).thenReturn(true);

        boolean result = boardAccessService.canAccessBoard(10L);

        assertThat(result).isTrue();

        verify(boardRepository).existsByIdAndOwnerId(10L, 2L);
        verify(boardMemberRepository)
                .existsByBoardIdAndUserAccountId(10L, 2L);
    }

    @Test
    void canAccessBoardShouldReturnFalseForUnrelatedAccount() {
        when(currentUserService.requireCurrentUserId()).thenReturn(3L);
        when(boardRepository.existsByIdAndOwnerId(10L, 3L))
                .thenReturn(false);
        when(
                boardMemberRepository.existsByBoardIdAndUserAccountId(
                        10L,
                        3L
                )
        ).thenReturn(false);

        boolean result = boardAccessService.canAccessBoard(10L);

        assertThat(result).isFalse();

        verify(boardRepository).existsByIdAndOwnerId(10L, 3L);
        verify(boardMemberRepository)
                .existsByBoardIdAndUserAccountId(10L, 3L);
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

        ReflectionTestUtils.setField(userAccount, "id", id);

        return userAccount;
    }

    private Board createBoard(
            Long id,
            UserAccount owner
    ) {
        Board board = new Board(
                owner,
                "Shared Engineering Board",
                "A board used to test membership access"
        );

        ReflectionTestUtils.setField(board, "id", id);

        return board;
    }

    private BoardMember createBoardMember(
            Long id,
            Board board,
            UserAccount userAccount
    ) {
        BoardMember boardMember =
                new BoardMember(board, userAccount);

        ReflectionTestUtils.setField(boardMember, "id", id);

        return boardMember;
    }
}
