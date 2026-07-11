package io.github.cataclysmspiral.engineeringboard.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.messaging.support.MessageHeaderAccessor;

import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.UserAccountRepository;
import io.github.cataclysmspiral.engineeringboard.service.JwtService;
import io.jsonwebtoken.MalformedJwtException;

/**
 * Verifies JWT authentication for inbound STOMP messages.
 */
@ExtendWith(MockitoExtension.class)
class WebSocketAuthenticationInterceptorTest {

    @Mock
    private JwtService jwtService;

    @Mock
    private UserAccountRepository userAccountRepository;

    @Mock
    private MessageChannel messageChannel;

    @InjectMocks
    private WebSocketAuthenticationInterceptor interceptor;

    @Test
    void validBearerTokenShouldAuthenticateConnectFrame() {
        UserAccount userAccount = new UserAccount(
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        Message<byte[]> message = createMessage(
                StompCommand.CONNECT,
                "Bearer valid-token"
        );

        when(jwtService.extractEmail("valid-token"))
                .thenReturn("student@example.com");
        when(userAccountRepository.findByEmail("student@example.com"))
                .thenReturn(Optional.of(userAccount));
        when(jwtService.isTokenValid("valid-token", userAccount))
                .thenReturn(true);

        Message<?> result = interceptor.preSend(
                message,
                messageChannel
        );

        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(
                        result,
                        StompHeaderAccessor.class
                );

        assertThat(result).isSameAs(message);
        assertThat(accessor).isNotNull();
        assertThat(accessor.getUser()).isNotNull();
        assertThat(accessor.getUser().getName())
                .isEqualTo("student@example.com");
    }

    @Test
    void missingAuthorizationHeaderShouldRejectConnectFrame() {
        Message<byte[]> message = createMessage(
                StompCommand.CONNECT,
                null
        );

        assertThatThrownBy(
                () -> interceptor.preSend(message, messageChannel)
        )
                .isInstanceOf(
                        org.springframework.messaging.MessagingException.class
                )
                .hasMessage(
                        "JWT bearer token is required for WebSocket connections"
                );

        verifyNoInteractions(
                jwtService,
                userAccountRepository
        );
    }

    @Test
    void blankBearerTokenShouldRejectConnectFrame() {
        Message<byte[]> message = createMessage(
                StompCommand.CONNECT,
                "Bearer "
        );

        assertThatThrownBy(
                () -> interceptor.preSend(message, messageChannel)
        )
                .isInstanceOf(
                        org.springframework.messaging.MessagingException.class
                )
                .hasMessage(
                        "JWT bearer token is required for WebSocket connections"
                );

        verifyNoInteractions(
                jwtService,
                userAccountRepository
        );
    }

    @Test
    void tokenForMissingUserShouldRejectConnectFrame() {
        Message<byte[]> message = createMessage(
                StompCommand.CONNECT,
                "Bearer missing-user-token"
        );

        when(jwtService.extractEmail("missing-user-token"))
                .thenReturn("missing@example.com");
        when(userAccountRepository.findByEmail("missing@example.com"))
                .thenReturn(Optional.empty());

        assertThatThrownBy(
                () -> interceptor.preSend(message, messageChannel)
        )
                .isInstanceOf(
                        org.springframework.messaging.MessagingException.class
                )
                .hasMessage(
                        "Invalid WebSocket authentication token"
                );
    }

    @Test
    void invalidTokenForExistingUserShouldRejectConnectFrame() {
        UserAccount userAccount = new UserAccount(
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        Message<byte[]> message = createMessage(
                StompCommand.CONNECT,
                "Bearer invalid-token"
        );

        when(jwtService.extractEmail("invalid-token"))
                .thenReturn("student@example.com");
        when(userAccountRepository.findByEmail("student@example.com"))
                .thenReturn(Optional.of(userAccount));
        when(jwtService.isTokenValid("invalid-token", userAccount))
                .thenReturn(false);

        assertThatThrownBy(
                () -> interceptor.preSend(message, messageChannel)
        )
                .isInstanceOf(
                        org.springframework.messaging.MessagingException.class
                )
                .hasMessage(
                        "Invalid WebSocket authentication token"
                );
    }

    @Test
    void malformedTokenShouldRejectConnectFrame() {
        Message<byte[]> message = createMessage(
                StompCommand.CONNECT,
                "Bearer malformed-token"
        );

        when(jwtService.extractEmail("malformed-token"))
                .thenThrow(
                        new MalformedJwtException("Malformed JWT")
                );

        assertThatThrownBy(
                () -> interceptor.preSend(message, messageChannel)
        )
                .isInstanceOf(
                        org.springframework.messaging.MessagingException.class
                )
                .hasMessage(
                        "Invalid WebSocket authentication token"
                )
                .hasCauseInstanceOf(MalformedJwtException.class);
    }

    @Test
    void nonConnectFrameShouldPassThroughWithoutAuthentication() {
        Message<byte[]> message = createMessage(
                StompCommand.SUBSCRIBE,
                null
        );

        Message<?> result = interceptor.preSend(
                message,
                messageChannel
        );

        assertThat(result).isSameAs(message);
        verifyNoInteractions(
                jwtService,
                userAccountRepository
        );
    }

    private Message<byte[]> createMessage(
            StompCommand command,
            String authorizationHeader
    ) {
        StompHeaderAccessor accessor =
                StompHeaderAccessor.create(command);

        accessor.setLeaveMutable(true);

        if (authorizationHeader != null) {
            accessor.setNativeHeader(
                    "Authorization",
                    authorizationHeader
            );
        }

        return MessageBuilder.createMessage(
                new byte[0],
                accessor.getMessageHeaders()
        );
    }
}
