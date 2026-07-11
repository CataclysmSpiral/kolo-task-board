package io.github.cataclysmspiral.engineeringboard.config;

import java.util.Collections;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;

import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.UserAccountRepository;
import io.github.cataclysmspiral.engineeringboard.service.JwtService;
import io.jsonwebtoken.JwtException;

/**
 * Authenticates inbound STOMP connections using JWT bearer tokens.
 *
 * The frontend sends its JWT through the native Authorization header in the
 * STOMP CONNECT frame. A successful connection receives an authenticated
 * principal whose name is the registered user's normalized email address.
 */
@Component
public class WebSocketAuthenticationInterceptor
        implements ChannelInterceptor {

    private static final String AUTHORIZATION_HEADER = "Authorization";
    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtService jwtService;
    private final UserAccountRepository userAccountRepository;

    public WebSocketAuthenticationInterceptor(
            JwtService jwtService,
            UserAccountRepository userAccountRepository
    ) {
        this.jwtService = jwtService;
        this.userAccountRepository = userAccountRepository;
    }

    /**
     * Authenticates STOMP CONNECT frames before they reach the message broker.
     *
     * Non-CONNECT frames continue with the principal established during the
     * connection. Missing, malformed, expired, or otherwise invalid tokens
     * reject the STOMP connection.
     *
     * @param message inbound STOMP message
     * @param channel inbound message channel
     * @return authenticated message
     */
    @Override
    public Message<?> preSend(
            Message<?> message,
            MessageChannel channel
    ) {
        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(
                        message,
                        StompHeaderAccessor.class
                );

        if (accessor == null
                || accessor.getCommand() != StompCommand.CONNECT) {
            return message;
        }

        String authorizationHeader =
                accessor.getFirstNativeHeader(AUTHORIZATION_HEADER);

        if (authorizationHeader == null
                || !authorizationHeader.startsWith(BEARER_PREFIX)) {
            throw new MessagingException(
                    "JWT bearer token is required for WebSocket connections"
            );
        }

        String token =
                authorizationHeader.substring(BEARER_PREFIX.length());

        if (token.isBlank()) {
            throw new MessagingException(
                    "JWT bearer token is required for WebSocket connections"
            );
        }

        try {
            String email = jwtService.extractEmail(token);

            UserAccount userAccount = userAccountRepository
                    .findByEmail(email)
                    .filter(account ->
                            jwtService.isTokenValid(token, account)
                    )
                    .orElseThrow(() -> new MessagingException(
                            "Invalid WebSocket authentication token"
                    ));

            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(
                            userAccount.getEmail(),
                            null,
                            Collections.emptyList()
                    );

            accessor.setUser(authentication);

            return message;
        } catch (JwtException | IllegalArgumentException exception) {
            throw new MessagingException(
                    "Invalid WebSocket authentication token",
                    exception
            );
        }
    }
}
