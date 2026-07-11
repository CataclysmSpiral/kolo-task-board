package io.github.cataclysmspiral.engineeringboard.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * WebSocketConfig defines the backend WebSocket/STOMP configuration.
 *
 * This configuration is the foundation for real-time collaboration.
 *
 * Planned real-time flow:
 *
 * User creates or moves a task
 *     -> backend saves the change
 *     -> backend records an activity event
 *     -> backend broadcasts the event to subscribed clients
 *     -> connected browsers update automatically
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig
        implements WebSocketMessageBrokerConfigurer {

    private final WebSocketAuthenticationInterceptor
            webSocketAuthenticationInterceptor;

    public WebSocketConfig(
            WebSocketAuthenticationInterceptor
                    webSocketAuthenticationInterceptor
    ) {
        this.webSocketAuthenticationInterceptor =
                webSocketAuthenticationInterceptor;
    }

    /**
     * Configures the in-memory message broker.
     *
     * Authenticated clients subscribe to destinations under /user/queue.
     *
     * Example subscription:
     * /user/queue/activity
     */
    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker(
                "/topic",
                "/queue"
        );
        registry.setApplicationDestinationPrefixes("/app");
        registry.setUserDestinationPrefix("/user");
    }

    /**
     * Authenticates inbound STOMP CONNECT frames before they reach the broker.
     *
     * @param registration inbound client-channel registration
     */
    @Override
    public void configureClientInboundChannel(
            ChannelRegistration registration
    ) {
        registration.interceptors(
                webSocketAuthenticationInterceptor
        );
    }

    /**
     * Registers the WebSocket endpoint that browser clients will connect to.
     *
     * The frontend will later connect to:
     * /ws
     *
     * SockJS is enabled to provide fallback options for clients that do not support
     * native WebSocket connections.
     */
    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws")
                .setAllowedOriginPatterns("*")
                .withSockJS();
    }
}