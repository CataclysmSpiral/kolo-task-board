package io.github.cataclysmspiral.engineeringboard.controller;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.Map;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.github.cataclysmspiral.engineeringboard.dto.UserAccountResponse;
import io.github.cataclysmspiral.engineeringboard.service.UserAccountService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/**
 * UserAccountControllerTest verifies the current-user profile update contract.
 */
@AutoConfigureMockMvc(addFilters = false)
@WebMvcTest(UserAccountController.class)
class UserAccountControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private UserAccountService userAccountService;

    @Test
    void updateCurrentUserShouldReturnSafeUpdatedAccount()
            throws Exception {
        UserAccountResponse updatedUser =
                createUserResponse("Saife");

        when(userAccountService.updateDisplayName(
                "  Saife  "
        )).thenReturn(updatedUser);

        Map<String, Object> requestBody = Map.of(
                "displayName",
                "  Saife  "
        );

        mockMvc.perform(
                        patch("/api/users/me")
                                .contentType(
                                        MediaType.APPLICATION_JSON
                                )
                                .content(
                                        objectMapper
                                                .writeValueAsString(
                                                        requestBody
                                                )
                                )
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(20))
                .andExpect(
                        jsonPath("$.displayName")
                                .value("Saife")
                )
                .andExpect(
                        jsonPath("$.email")
                                .value(
                                        "student@example.com"
                                )
                )
                .andExpect(
                        jsonPath("$.createdAt")
                                .value(
                                        "2026-07-20T10:00:00Z"
                                )
                )
                .andExpect(
                        jsonPath("$.updatedAt")
                                .value(
                                        "2026-07-20T10:05:00Z"
                                )
                )
                .andExpect(
                        jsonPath("$.password")
                                .doesNotExist()
                )
                .andExpect(
                        jsonPath("$.passwordHash")
                                .doesNotExist()
                );

        verify(userAccountService)
                .updateDisplayName("  Saife  ");
    }

    @Test
    void updateCurrentUserShouldRejectBlankDisplayName()
            throws Exception {
        Map<String, Object> requestBody = Map.of(
                "displayName",
                ""
        );

        mockMvc.perform(
                        patch("/api/users/me")
                                .contentType(
                                        MediaType.APPLICATION_JSON
                                )
                                .content(
                                        objectMapper
                                                .writeValueAsString(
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
                                .value("/api/users/me")
                )
                .andExpect(jsonPath("$.timestamp").exists())
                .andExpect(
                        jsonPath(
                                "$.fieldErrors.displayName"
                        ).value(
                                "Display name is required"
                        )
                );

        verifyNoInteractions(userAccountService);
    }

    @Test
    void updateCurrentUserShouldRejectWhitespaceOnlyDisplayName()
            throws Exception {
        Map<String, Object> requestBody = Map.of(
                "displayName",
                "   "
        );

        mockMvc.perform(
                        patch("/api/users/me")
                                .contentType(
                                        MediaType.APPLICATION_JSON
                                )
                                .content(
                                        objectMapper
                                                .writeValueAsString(
                                                        requestBody
                                                )
                                )
                )
                .andExpect(status().isBadRequest())
                .andExpect(
                        jsonPath(
                                "$.fieldErrors.displayName"
                        ).value(
                                "Display name is required"
                        )
                );

        verifyNoInteractions(userAccountService);
    }

    @Test
    void updateCurrentUserShouldRejectOverlongDisplayName()
            throws Exception {
        Map<String, Object> requestBody = Map.of(
                "displayName",
                "A".repeat(121)
        );

        mockMvc.perform(
                        patch("/api/users/me")
                                .contentType(
                                        MediaType.APPLICATION_JSON
                                )
                                .content(
                                        objectMapper
                                                .writeValueAsString(
                                                        requestBody
                                                )
                                )
                )
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(
                        jsonPath("$.path")
                                .value("/api/users/me")
                )
                .andExpect(
                        jsonPath(
                                "$.fieldErrors.displayName"
                        ).value(
                                "Display name must be at most 120 characters"
                        )
                );

        verifyNoInteractions(userAccountService);
    }

    private UserAccountResponse createUserResponse(
            String displayName
    ) {
        return new UserAccountResponse(
                20L,
                displayName,
                "student@example.com",
                Instant.parse(
                        "2026-07-20T10:00:00Z"
                ),
                Instant.parse(
                        "2026-07-20T10:05:00Z"
                )
        );
    }
}
