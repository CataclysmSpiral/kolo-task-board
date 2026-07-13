package io.github.cataclysmspiral.engineeringboard.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.github.cataclysmspiral.engineeringboard.dto.AddBoardMemberRequest;
import io.github.cataclysmspiral.engineeringboard.dto.BoardMemberResponse;
import io.github.cataclysmspiral.engineeringboard.error.ResourceNotFoundException;
import io.github.cataclysmspiral.engineeringboard.model.BoardMember;
import io.github.cataclysmspiral.engineeringboard.service.BoardMembershipService;
import jakarta.validation.Valid;

/**
 * BoardMembershipController exposes owner-only membership-administration
 * endpoints.
 *
 * Board members can collaborate on board content, but only the authoritative
 * board owner can list, add, or remove additional members.
 */
@RestController
@RequestMapping("/api/boards/{boardId}/members")
public class BoardMembershipController {

    private final BoardMembershipService boardMembershipService;

    public BoardMembershipController(
            BoardMembershipService boardMembershipService
    ) {
        this.boardMembershipService = boardMembershipService;
    }

    /**
     * Returns all additional members of an owned board.
     *
     * @param boardId board ID
     * @return additional members ordered by membership creation time
     */
    @GetMapping
    public List<BoardMemberResponse> getMembers(
            @PathVariable Long boardId
    ) {
        return boardMembershipService.getMembers(boardId)
                .stream()
                .map(BoardMemberResponse::fromEntity)
                .toList();
    }

    /**
     * Grants board access to one existing registered account.
     *
     * @param boardId board ID
     * @param request request containing the registered account email
     * @return newly created membership
     */
    @PostMapping
    public BoardMemberResponse addMember(
            @PathVariable Long boardId,
            @Valid @RequestBody AddBoardMemberRequest request
    ) {
        BoardMember boardMember =
                boardMembershipService.addMember(
                        boardId,
                        request.getEmail()
                );

        return BoardMemberResponse.fromEntity(boardMember);
    }

    /**
     * Removes one additional member from an owned board.
     *
     * @param boardId board ID
     * @param userAccountId registered member account ID
     * @return HTTP 204 when the membership was removed
     */
    @DeleteMapping("/{userAccountId}")
    public ResponseEntity<Void> removeMember(
            @PathVariable Long boardId,
            @PathVariable Long userAccountId
    ) {
        boolean removed = boardMembershipService.removeMember(
                boardId,
                userAccountId
        );

        if (!removed) {
            throw new ResourceNotFoundException(
                    "Board membership not found for user account ID: "
                            + userAccountId
            );
        }

        return ResponseEntity.noContent().build();
    }
}
