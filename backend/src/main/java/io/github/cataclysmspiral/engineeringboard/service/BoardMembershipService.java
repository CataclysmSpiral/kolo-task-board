package io.github.cataclysmspiral.engineeringboard.service;

import java.util.List;
import java.util.Locale;
import java.util.Optional;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.cataclysmspiral.engineeringboard.error.ResourceConflictException;
import io.github.cataclysmspiral.engineeringboard.error.ResourceNotFoundException;
import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardMember;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.BoardMemberRepository;
import io.github.cataclysmspiral.engineeringboard.repository.UserAccountRepository;

/**
 * BoardMembershipService manages additional registered collaborators.
 *
 * Membership administration is owner-only. Board members can collaborate on
 * board content but cannot list, add, or remove other members.
 */
@Service
public class BoardMembershipService {

    private final BoardMemberRepository boardMemberRepository;
    private final UserAccountRepository userAccountRepository;
    private final BoardAccessService boardAccessService;
    private final ApplicationEventPublisher applicationEventPublisher;

    public BoardMembershipService(
            BoardMemberRepository boardMemberRepository,
            UserAccountRepository userAccountRepository,
            BoardAccessService boardAccessService,
            ApplicationEventPublisher applicationEventPublisher
    ) {
        this.boardMemberRepository = boardMemberRepository;
        this.userAccountRepository = userAccountRepository;
        this.boardAccessService = boardAccessService;
        this.applicationEventPublisher = applicationEventPublisher;
    }

    /**
     * Returns all additional members of an owned board in the order they were
     * added.
     *
     * @param boardId board ID
     * @return additional board members ordered from oldest to newest
     */
    @Transactional(readOnly = true)
    public List<BoardMember> getMembers(Long boardId) {
        boardAccessService.requireOwnedBoard(boardId);

        return boardMemberRepository
                .findByBoardIdOrderByCreatedAtAsc(boardId);
    }

    /**
     * Grants board access to one existing registered account.
     *
     * The supplied email is normalized before lookup. The owner cannot be
     * added as a member, and one account cannot receive duplicate membership.
     *
     * @param boardId board ID
     * @param email registered account email
     * @return newly created board membership
     * @throws ResourceNotFoundException when the board or account is missing
     * @throws ResourceConflictException for owner or duplicate membership
     */
    @Transactional
    public BoardMember addMember(
            Long boardId,
            String email
    ) {
        Board board = boardAccessService.requireOwnedBoard(boardId);
        String normalizedEmail = normalizeEmail(email);

        UserAccount userAccount = userAccountRepository
                .findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User account not found with email: "
                                + normalizedEmail
                ));

        if (board.getOwner().getId().equals(userAccount.getId())) {
            throw new ResourceConflictException(
                    "Board owner cannot be added as a member"
            );
        }

        if (
                boardMemberRepository
                        .existsByBoardIdAndUserAccountId(
                                boardId,
                                userAccount.getId()
                        )
        ) {
            throw new ResourceConflictException(
                    "User is already a member of this board"
            );
        }

        BoardMember boardMember =
                new BoardMember(board, userAccount);

        BoardMember savedBoardMember =
                boardMemberRepository.save(boardMember);

        applicationEventPublisher.publishEvent(
                new BoardMembershipChangedEvent(
                        "MEMBER_ADDED",
                        board.getOwner().getDisplayName()
                                + " added "
                                + userAccount.getDisplayName()
                                + " to board "
                                + board.getName()
                                + ".",
                        boardId,
                        normalizedEmail,
                        false
                )
        );

        return savedBoardMember;
    }

    /**
     * Removes one additional member from an owned board.
     *
     * @param boardId board ID
     * @param userAccountId member account ID
     * @return true when a membership was removed
     */
    @Transactional
    public boolean removeMember(
            Long boardId,
            Long userAccountId
    ) {
        boardAccessService.requireOwnedBoard(boardId);

        Optional<BoardMember> boardMember =
                boardMemberRepository
                        .findByBoardIdAndUserAccountId(
                                boardId,
                                userAccountId
                        );

        if (boardMember.isEmpty()) {
            return false;
        }

        BoardMember membership = boardMember.get();
        UserAccount removedUser = membership.getUserAccount();

        boardMemberRepository.delete(membership);

        applicationEventPublisher.publishEvent(
                new BoardMembershipChangedEvent(
                        "MEMBER_REMOVED",
                        membership.getBoard()
                                .getOwner()
                                .getDisplayName()
                                + " removed "
                                + removedUser.getDisplayName()
                                + " from board "
                                + membership.getBoard().getName()
                                + ".",
                        boardId,
                        normalizeEmail(removedUser.getEmail()),
                        true
                )
        );

        return true;
    }

    private String normalizeEmail(String email) {
        return email
                .trim()
                .toLowerCase(Locale.ROOT);
    }
}
