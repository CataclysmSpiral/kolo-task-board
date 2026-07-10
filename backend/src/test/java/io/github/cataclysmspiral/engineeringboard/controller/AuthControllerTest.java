package io.github.cataclysmspiral.engineeringboard.controller;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.Map;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.github.cataclysmspiral.engineeringboard.dto.AuthResponse;
import io.github.cataclysmspiral.engineeringboard.dto.UserAccountResponse;
import io.github.cataclysmspiral.engineeringboard.error.AuthenticationFailedException;
import io.github.cataclysmspiral.engineeringboard.error.ResourceConflictException;
import io.github.cataclysmspiral.engineeringboard.service.AuthService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/**
 * AuthControllerTest verifies the REST API behavior of authentication endpoints.
 */
@AutoConfigureMockMvc(addFilters = false)
@WebMvcTest(AuthController.class)
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private AuthService authService;

    @Test
    void registerShouldReturnAuthResponse() throws Exception {
        AuthResponse authResponse = createAuthResponse();

        when(authService.register(
                eq("Portfolio Student"),
                eq("student@example.com"),
                eq("strong-password")
        )).thenReturn(authResponse);

        Map<String, Object> requestBody = Map.of(
                "displayName", "Portfolio Student",
                "email", "student@example.com",
                "password", "strong-password"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestBody)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("jwt-token"))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.user.id").value(1))
                .andExpect(jsonPath("$.user.displayName").value("Portfolio Student"))
                .andExpect(jsonPath("$.user.email").value("student@example.com"))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());
    }

    @Test
    void registerShouldReturnConflictWhenEmailAlreadyExists() throws Exception {
        when(authService.register(
                eq("Portfolio Student"),
                eq("student@example.com"),
                eq("strong-password")
        )).thenThrow(new ResourceConflictException("Email is already registered"));

        Map<String, Object> requestBody = Map.of(
                "displayName", "Portfolio Student",
                "email", "student@example.com",
                "password", "strong-password"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestBody)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error").value("Conflict"))
                .andExpect(jsonPath("$.message").value("Email is already registered"))
                .andExpect(jsonPath("$.path").value("/api/auth/register"))
                .andExpect(jsonPath("$.timestamp").exists());
    }

    @Test
    void registerShouldReturnValidationErrorsWhenRequestIsInvalid() throws Exception {
        Map<String, Object> requestBody = Map.of(
                "displayName", "",
                "email", "not-an-email",
                "password", "short"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestBody)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.path").value("/api/auth/register"))
                .andExpect(jsonPath("$.timestamp").exists())
                .andExpect(jsonPath("$.fieldErrors.displayName").value("Display name is required"))
                .andExpect(jsonPath("$.fieldErrors.email").value("Email must be valid"))
                .andExpect(jsonPath("$.fieldErrors.password").value("Password must be between 8 and 72 characters"));
    }

    @Test
    void loginShouldReturnAuthResponse() throws Exception {
        AuthResponse authResponse = createAuthResponse();

        when(authService.login(
                eq("student@example.com"),
                eq("strong-password")
        )).thenReturn(authResponse);

        Map<String, Object> requestBody = Map.of(
                "email", "student@example.com",
                "password", "strong-password"
        );

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestBody)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("jwt-token"))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.user.id").value(1))
                .andExpect(jsonPath("$.user.displayName").value("Portfolio Student"))
                .andExpect(jsonPath("$.user.email").value("student@example.com"))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());
    }

    @Test
    void loginShouldReturnUnauthorizedWhenCredentialsAreInvalid() throws Exception {
        when(authService.login(
                eq("student@example.com"),
                eq("wrong-password")
        )).thenThrow(new AuthenticationFailedException("Invalid email or password"));

        Map<String, Object> requestBody = Map.of(
                "email", "student@example.com",
                "password", "wrong-password"
        );

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestBody)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Unauthorized"))
                .andExpect(jsonPath("$.message").value("Invalid email or password"))
                .andExpect(jsonPath("$.path").value("/api/auth/login"))
                .andExpect(jsonPath("$.timestamp").exists());
    }

    private AuthResponse createAuthResponse() {
        UserAccountResponse user = new UserAccountResponse(
                1L,
                "Portfolio Student",
                "student@example.com",
                Instant.parse("2026-07-10T10:00:00Z"),
                Instant.parse("2026-07-10T10:00:00Z")
        );

        return new AuthResponse("jwt-token", user);
    }
}
