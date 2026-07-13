package io.github.cataclysmspiral.engineeringboard.controller;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.ObjectMapper;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

import io.github.cataclysmspiral.engineeringboard.error.ResourceConflictException;
import io.github.cataclysmspiral.engineeringboard.error.ResourceNotFoundException;
import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardMember;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.service.BoardMembershipService;

/**
 * BoardMembershipControllerTest verifies the owner-only board-membership API.
 *
 * The controller tests focus on HTTP routing, response conversion, validation,
 * and structured error responses while mocking the membership service.
 */
@AutoConfigureMockMvc(addFilters = false)
@WebMvcTest(BoardMembershipController.class)
class BoardMembershipControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private BoardMembershipService boardMembershipService;

    /**
     * Verifies that GET /api/boards/{boardId}/members returns safe membership
     * information without exposing authentication data.
     *
     * @throws Exception when the MockMvc request fails
     */
    @Test
    void getMembersShouldReturnSafeMembershipResponses()
            throws Exception {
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

        when(boardMembershipService.getMembers(10L))
                .thenReturn(List.of(membership));

        mockMvc.perform(get("/api/boards/10/members"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].membershipId").value(100))
                .andExpect(jsonPath("$[0].userAccountId").value(2))
                .andExpect(
                        jsonPath("$[0].displayName")
                                .value("Board Member")
                )
                .andExpect(
                        jsonPath("$[0].email")
                                .value("member@example.com")
                )
                .andExpect(
                        jsonPath("$[0].createdAt")
                                .value("2026-07-02T11:00:00Z")
                )
                .andExpect(jsonPath("$[0].password").doesNotExist())
                .andExpect(
                        jsonPath("$[0].passwordHash").doesNotExist()
                );
    }

    /**
     * Verifies that POST /api/boards/{boardId}/members grants access to an
     * existing registered account.
     *
     * @throws Exception when the MockMvc request fails
     */
    @Test
    void addMemberShouldReturnCreatedMembership()
            throws Exception {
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

        when(
                boardMembershipService.addMember(
                        eq(10L),
                        eq("member@example.com")
                )
        ).thenReturn(membership);

        Map<String, Object> requestBody = Map.of(
                "email",
                "member@example.com"
        );

        mockMvc.perform(
                        post("/api/boards/10/members")
                                .contentType(
                                        org.springframework.http
                                                .MediaType
                                                .APPLICATION_JSON
                                )
                                .content(
                                        objectMapper.writeValueAsString(
                                                requestBody
                                        )
                                )
                )
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.membershipId").value(100)
                )
                .andExpect(
                        jsonPath("$.userAccountId").value(2)
                )
                .andExpect(
                        jsonPath("$.displayName")
                                .value("Board Member")
                )
                .andExpect(
                        jsonPath("$.email")
                                .value("member@example.com")
                )
                .andExpect(
                        jsonPath("$.createdAt")
                                .value("2026-07-02T11:00:00Z")
                )
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(
                        jsonPath("$.passwordHash").doesNotExist()
                );
    }

    /**
     * Verifies that a blank member email produces a structured validation
     * response.
     *
     * @throws Exception when the MockMvc request fails
     */
    @Test
    void addMemberShouldRejectBlankEmail()
            throws Exception {
        Map<String, Object> requestBody = Map.of(
                "email",
                ""
        );

        mockMvc.perform(
                        post("/api/boards/10/members")
                                .contentType(
                                        org.springframework.http
                                                .MediaType
                                                .APPLICATION_JSON
                                )
                                .content(
                                        objectMapper.writeValueAsString(
                                                requestBody
                                        )
                                )
                )
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(
                        jsonPath("$.error")
                                .value("Bad Request")
                )
                .andExpect(
                        jsonPath("$.message")
                                .value("Validation failed")
                )
                .andExpect(
                        jsonPath("$.path")
                                .value("/api/boards/10/members")
                )
                .andExpect(jsonPath("$.timestamp").exists())
                .andExpect(
                        jsonPath("$.fieldErrors.email")
                                .value("Member email is required")
                );
    }

    /**
     * Verifies that an invalid member email produces a structured validation
     * response.
     *
     * @throws Exception when the MockMvc request fails
     */
    @Test
    void addMemberShouldRejectInvalidEmail()
            throws Exception {
        Map<String, Object> requestBody = Map.of(
                "email",
                "not-an-email"
        );

        mockMvc.perform(
                        post("/api/boards/10/members")
                                .contentType(
                                        org.springframework.http
                                                .MediaType
                                                .APPLICATION_JSON
                                )
                                .content(
                                        objectMapper.writeValueAsString(
                                                requestBody
                                        )
                                )
                )
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(
                        jsonPath("$.error")
                                .value("Bad Request")
                )
                .andExpect(
                        jsonPath("$.message")
                                .value("Validation failed")
                )
                .andExpect(
                        jsonPath("$.path")
                                .value("/api/boards/10/members")
                )
                .andExpect(jsonPath("$.timestamp").exists())
                .andExpect(
                        jsonPath("$.fieldErrors.email")
                                .value("Member email must be valid")
                );
    }

    /**
     * Verifies that adding an unregistered email returns a structured
     * not-found response.
     *
     * @throws Exception when the MockMvc request fails
     */
    @Test
    void addMemberShouldReturnNotFoundForUnknownAccount()
            throws Exception {
        when(
                boardMembershipService.addMember(
                        eq(10L),
                        eq("missing@example.com")
                )
        ).thenThrow(new ResourceNotFoundException(
                "User account not found with email: "
                        + "missing@example.com"
        ));

        Map<String, Object> requestBody = Map.of(
                "email",
                "missing@example.com"
        );

        mockMvc.perform(
                        post("/api/boards/10/members")
                                .contentType(
                                        org.springframework.http
                                                .MediaType
                                                .APPLICATION_JSON
                                )
                                .content(
                                        objectMapper.writeValueAsString(
                                                requestBody
                                        )
                                )
                )
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(
                        jsonPath("$.error")
                                .value("Not Found")
                )
                .andExpect(
                        jsonPath("$.message").value(
                                "User account not found with email: "
                                        + "missing@example.com"
                        )
                )
                .andExpect(
                        jsonPath("$.path")
                                .value("/api/boards/10/members")
                )
                .andExpect(jsonPath("$.timestamp").exists());
    }

    /**
     * Verifies that duplicate membership produces a structured conflict
     * response.
     *
     * @throws Exception when the MockMvc request fails
     */
    @Test
    void addMemberShouldReturnConflictForDuplicateMembership()
            throws Exception {
        when(
                boardMembershipService.addMember(
                        eq(10L),
                        eq("member@example.com")
                )
        ).thenThrow(new ResourceConflictException(
                "User is already a member of this board"
        ));

        Map<String, Object> requestBody = Map.of(
                "email",
                "member@example.com"
        );

        mockMvc.perform(
                        post("/api/boards/10/members")
                                .contentType(
                                        org.springframework.http
                                                .MediaType
                                                .APPLICATION_JSON
                                )
                                .content(
                                        objectMapper.writeValueAsString(
                                                requestBody
                                        )
                                )
                )
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(
                        jsonPath("$.error")
                                .value("Conflict")
                )
                .andExpect(
                        jsonPath("$.message").value(
                                "User is already a member of this board"
                        )
                )
                .andExpect(
                        jsonPath("$.path")
                                .value("/api/boards/10/members")
                )
                .andExpect(jsonPath("$.timestamp").exists());
    }

    /**
     * Verifies that deleting an existing membership returns HTTP 204.
     *
     * @throws Exception when the MockMvc request fails
     */
    @Test
    void removeMemberShouldReturnNoContentWhenMembershipExists()
            throws Exception {
        when(boardMembershipService.removeMember(10L, 2L))
                .thenReturn(true);

        mockMvc.perform(
                        delete("/api/boards/10/members/2")
                )
                .andExpect(status().isNoContent());
    }

    /**
     * Verifies that deleting a missing membership returns a structured
     * not-found response.
     *
     * @throws Exception when the MockMvc request fails
     */
    @Test
    void removeMemberShouldReturnNotFoundWhenMembershipDoesNotExist()
            throws Exception {
        when(boardMembershipService.removeMember(10L, 999L))
                .thenReturn(false);

        mockMvc.perform(
                        delete("/api/boards/10/members/999")
                )
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(
                        jsonPath("$.error")
                                .value("Not Found")
                )
                .andExpect(
                        jsonPath("$.message").value(
                                "Board membership not found for "
                                        + "user account ID: 999"
                        )
                )
                .andExpect(
                        jsonPath("$.path")
                                .value("/api/boards/10/members/999")
                )
                .andExpect(jsonPath("$.timestamp").exists());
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
