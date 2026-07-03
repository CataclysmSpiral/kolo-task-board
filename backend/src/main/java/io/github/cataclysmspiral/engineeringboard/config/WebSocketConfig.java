package io.github.cataclysmspiral.engineeringboard.config;

import org.springframework.context.annotation.Configuration;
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
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    /**
     * Configures the in-memory message broker.
     *
     * Clients will subscribe to destinations that start with /topic.
     *
     * Example future subscription:
     * /topic/activity
     */
    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/topic");
        registry.setApplicationDestinationPrefixes("/app");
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