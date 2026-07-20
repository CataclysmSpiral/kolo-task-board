package io.github.cataclysmspiral.engineeringboard.config;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Optional;

import io.github.cataclysmspiral.engineeringboard.controller.BoardController;
import io.github.cataclysmspiral.engineeringboard.controller.HealthController;
import io.github.cataclysmspiral.engineeringboard.controller.UserAccountController;
import io.github.cataclysmspiral.engineeringboard.controller.WorkspaceSearchController;
import io.github.cataclysmspiral.engineeringboard.dto.WorkspaceSearchResponse;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.UserAccountRepository;
import io.github.cataclysmspiral.engineeringboard.service.BoardService;
import io.github.cataclysmspiral.engineeringboard.service.JwtService;
import io.github.cataclysmspiral.engineeringboard.service.UserAccountService;
import io.github.cataclysmspiral.engineeringboard.service.WorkspaceSearchService;
import io.jsonwebtoken.MalformedJwtException;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/**
 * SecurityConfigTest verifies the active Spring Security filter chain.
 *
 * Unlike controller-focused tests that disable filters, these tests confirm
 * which routes are public and whether JWT bearer tokens authenticate protected
 * API requests.
 */
@WebMvcTest({
        HealthController.class,
        BoardController.class,
        UserAccountController.class,
        WorkspaceSearchController.class
})
@Import(SecurityConfig.class)
class SecurityConfigTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private BoardService boardService;

    @MockitoBean
    private UserAccountService userAccountService;

    @MockitoBean
    private WorkspaceSearchService workspaceSearchService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserAccountRepository userAccountRepository;

    @AfterEach
    void clearSecurityContextAfterTest() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void healthEndpointShouldRemainPublic() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value("taskboard-backend"));
    }

    @Test
    void boardsEndpointWithoutTokenShouldReturnUnauthorized() throws Exception {
        mockMvc.perform(get("/api/boards"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void currentUserUpdateWithoutTokenShouldReturnUnauthorized()
            throws Exception {
        mockMvc.perform(
                        patch("/api/users/me")
                                .contentType(
                                        org.springframework.http
                                                .MediaType
                                                .APPLICATION_JSON
                                )
                                .content(
                                        "{\"displayName\":\"Saife\"}"
                                )
                )
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(userAccountService);
    }

    @Test
    void searchEndpointWithoutTokenShouldReturnUnauthorized()
            throws Exception {
        mockMvc.perform(
                        get("/api/search")
                                .queryParam("q", "release")
                )
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(workspaceSearchService);
    }

    @Test
    void searchEndpointWithValidTokenShouldReturnResults()
            throws Exception {
        UserAccount userAccount = new UserAccount(
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        when(jwtService.extractEmail("valid-token"))
                .thenReturn("student@example.com");
        when(userAccountRepository.findByEmail(
                "student@example.com"
        )).thenReturn(Optional.of(userAccount));
        when(jwtService.isTokenValid(
                "valid-token",
                userAccount
        )).thenReturn(true);
        when(workspaceSearchService.search("release"))
                .thenReturn(
                        new WorkspaceSearchResponse(
                                "release",
                                List.of(),
                                List.of(),
                                List.of()
                        )
                );

        mockMvc.perform(
                        get("/api/search")
                                .queryParam("q", "release")
                                .header(
                                        "Authorization",
                                        "Bearer valid-token"
                                )
                )
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.query")
                                .value("release")
                )
                .andExpect(
                        jsonPath("$.boards")
                                .isArray()
                )
                .andExpect(
                        jsonPath("$.columns")
                                .isArray()
                )
                .andExpect(
                        jsonPath("$.tasks")
                                .isArray()
                );
    }

    @Test
    void boardsEndpointWithValidTokenShouldReturnBoards() throws Exception {
        UserAccount userAccount = new UserAccount(
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        when(jwtService.extractEmail("valid-token"))
                .thenReturn("student@example.com");
        when(userAccountRepository.findByEmail("student@example.com"))
                .thenReturn(Optional.of(userAccount));
        when(jwtService.isTokenValid("valid-token", userAccount))
                .thenReturn(true);
        when(boardService.getAllBoards()).thenReturn(List.of());

        mockMvc.perform(get("/api/boards")
                        .header("Authorization", "Bearer valid-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void boardsEndpointWithMalformedTokenShouldReturnUnauthorized()
            throws Exception {
        when(jwtService.extractEmail("malformed-token"))
                .thenThrow(new MalformedJwtException("Malformed JWT"));

        mockMvc.perform(get("/api/boards")
                        .header("Authorization", "Bearer malformed-token"))
                .andExpect(status().isUnauthorized());
    }
}
