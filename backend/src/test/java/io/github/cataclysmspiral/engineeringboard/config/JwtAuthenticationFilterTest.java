package io.github.cataclysmspiral.engineeringboard.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.io.IOException;
import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.UserAccountRepository;
import io.github.cataclysmspiral.engineeringboard.service.JwtService;
import io.jsonwebtoken.MalformedJwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * JwtAuthenticationFilterTest verifies JWT bearer-token authentication without
 * loading the complete Spring application context.
 */
@ExtendWith(MockitoExtension.class)
class JwtAuthenticationFilterTest {

    @Mock
    private JwtService jwtService;

    @Mock
    private UserAccountRepository userAccountRepository;

    @Mock
    private HttpServletRequest request;

    @Mock
    private HttpServletResponse response;

    @Mock
    private FilterChain filterChain;

    @InjectMocks
    private JwtAuthenticationFilter jwtAuthenticationFilter;

    @BeforeEach
    void clearSecurityContextBeforeTest() {
        SecurityContextHolder.clearContext();
    }

    @AfterEach
    void clearSecurityContextAfterTest() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void validBearerTokenShouldAuthenticateUser()
            throws ServletException, IOException {
        UserAccount userAccount = new UserAccount(
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        when(request.getHeader("Authorization"))
                .thenReturn("Bearer valid-token");
        when(jwtService.extractEmail("valid-token"))
                .thenReturn("student@example.com");
        when(userAccountRepository.findByEmail("student@example.com"))
                .thenReturn(Optional.of(userAccount));
        when(jwtService.isTokenValid("valid-token", userAccount))
                .thenReturn(true);

        jwtAuthenticationFilter.doFilterInternal(
                request,
                response,
                filterChain
        );

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        assertThat(authentication).isNotNull();
        assertThat(authentication.isAuthenticated()).isTrue();
        assertThat(authentication.getPrincipal()).isSameAs(userAccount);

        verify(filterChain).doFilter(request, response);
    }

    @Test
    void missingAuthorizationHeaderShouldRemainAnonymous()
            throws ServletException, IOException {
        when(request.getHeader("Authorization")).thenReturn(null);

        jwtAuthenticationFilter.doFilterInternal(
                request,
                response,
                filterChain
        );

        assertThat(SecurityContextHolder.getContext().getAuthentication())
                .isNull();

        verifyNoInteractions(jwtService, userAccountRepository);
        verify(filterChain).doFilter(request, response);
    }

    @Test
    void nonBearerAuthorizationHeaderShouldRemainAnonymous()
            throws ServletException, IOException {
        when(request.getHeader("Authorization"))
                .thenReturn("Basic credentials");

        jwtAuthenticationFilter.doFilterInternal(
                request,
                response,
                filterChain
        );

        assertThat(SecurityContextHolder.getContext().getAuthentication())
                .isNull();

        verifyNoInteractions(jwtService, userAccountRepository);
        verify(filterChain).doFilter(request, response);
    }

    @Test
    void tokenForMissingUserShouldRemainAnonymous()
            throws ServletException, IOException {
        when(request.getHeader("Authorization"))
                .thenReturn("Bearer valid-token");
        when(jwtService.extractEmail("valid-token"))
                .thenReturn("missing@example.com");
        when(userAccountRepository.findByEmail("missing@example.com"))
                .thenReturn(Optional.empty());

        jwtAuthenticationFilter.doFilterInternal(
                request,
                response,
                filterChain
        );

        assertThat(SecurityContextHolder.getContext().getAuthentication())
                .isNull();

        verify(filterChain).doFilter(request, response);
    }

    @Test
    void invalidTokenForExistingUserShouldRemainAnonymous()
            throws ServletException, IOException {
        UserAccount userAccount = new UserAccount(
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        when(request.getHeader("Authorization"))
                .thenReturn("Bearer invalid-token");
        when(jwtService.extractEmail("invalid-token"))
                .thenReturn("student@example.com");
        when(userAccountRepository.findByEmail("student@example.com"))
                .thenReturn(Optional.of(userAccount));
        when(jwtService.isTokenValid("invalid-token", userAccount))
                .thenReturn(false);

        jwtAuthenticationFilter.doFilterInternal(
                request,
                response,
                filterChain
        );

        assertThat(SecurityContextHolder.getContext().getAuthentication())
                .isNull();

        verify(filterChain).doFilter(request, response);
    }

    @Test
    void malformedTokenShouldRemainAnonymous()
            throws ServletException, IOException {
        when(request.getHeader("Authorization"))
                .thenReturn("Bearer malformed-token");
        when(jwtService.extractEmail("malformed-token"))
                .thenThrow(new MalformedJwtException("Malformed JWT"));

        jwtAuthenticationFilter.doFilterInternal(
                request,
                response,
                filterChain
        );

        assertThat(SecurityContextHolder.getContext().getAuthentication())
                .isNull();

        verify(filterChain).doFilter(request, response);
    }
}
