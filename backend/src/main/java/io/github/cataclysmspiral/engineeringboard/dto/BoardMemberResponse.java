package io.github.cataclysmspiral.engineeringboard.dto;

import java.time.Instant;

import io.github.cataclysmspiral.engineeringboard.model.BoardMember;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;

/**
 * BoardMemberResponse represents one additional registered collaborator
 * returned by the board-membership API.
 *
 * The response exposes safe account information only. Authentication details,
 * including the password hash, are never returned.
 */
public class BoardMemberResponse {

    private Long membershipId;
    private Long userAccountId;
    private String displayName;
    private String email;
    private Instant createdAt;

    public BoardMemberResponse(
            Long membershipId,
            Long userAccountId,
            String displayName,
            String email,
            Instant createdAt
    ) {
        this.membershipId = membershipId;
        this.userAccountId = userAccountId;
        this.displayName = displayName;
        this.email = email;
        this.createdAt = createdAt;
    }

    /**
     * Converts a board-membership entity into a safe API response.
     *
     * @param boardMember persisted board membership
     * @return safe membership response
     */
    public static BoardMemberResponse fromEntity(
            BoardMember boardMember
    ) {
        UserAccount userAccount = boardMember.getUserAccount();

        return new BoardMemberResponse(
                boardMember.getId(),
                userAccount.getId(),
                userAccount.getDisplayName(),
                userAccount.getEmail(),
                boardMember.getCreatedAt()
        );
    }

    public Long getMembershipId() {
        return membershipId;
    }

    public Long getUserAccountId() {
        return userAccountId;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getEmail() {
        return email;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
