package io.github.cataclysmspiral.engineeringboard.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * CorsConfig defines which frontend origins are allowed to call the backend.
 *
 * During local development, the React frontend will likely run on:
 * http://localhost:5173
 *
 * The Spring Boot backend runs on:
 * http://localhost:8080
 *
 * Because these are different origins, browsers require CORS permission.
 */
@Configuration
public class CorsConfig {

    /**
     * Configures CORS rules for REST API requests.
     *
     * This allows the local frontend development server to call backend APIs.
     *
     * @return WebMvcConfigurer with CORS settings
     */
    @Bean
    public WebMvcConfigurer corsConfigurer() {
        return new WebMvcConfigurer() {

            @Override
            public void addCorsMappings(CorsRegistry registry) {
                registry.addMapping("/api/**")
                        .allowedOrigins("http://localhost:5173")
                        .allowedMethods("GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS")
                        .allowedHeaders("*")
                        .allowCredentials(true);
            }
        };
    }
}