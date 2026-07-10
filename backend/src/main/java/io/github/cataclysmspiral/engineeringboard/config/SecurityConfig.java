package io.github.cataclysmspiral.engineeringboard.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import io.github.cataclysmspiral.engineeringboard.repository.UserAccountRepository;
import io.github.cataclysmspiral.engineeringboard.service.JwtService;

/**
 * SecurityConfig defines the stateless Spring Security configuration.
 *
 * JWT bearer tokens can now authenticate incoming requests through
 * JwtAuthenticationFilter. Existing API routes temporarily remain public while
 * frontend bearer-token requests and user-owned board behavior are introduced.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    /**
     * Creates the JWT request-authentication filter.
     *
     * Defining the filter explicitly in the security configuration keeps
     * security infrastructure out of narrow MVC test component scanning.
     *
     * @param jwtService service used to parse and validate JWTs
     * @param userAccountRepository repository used to load authenticated users
     * @return configured JWT authentication filter
     */
    @Bean
    public JwtAuthenticationFilter jwtAuthenticationFilter(
            JwtService jwtService,
            UserAccountRepository userAccountRepository
    ) {
        return new JwtAuthenticationFilter(
                jwtService,
                userAccountRepository
        );
    }

    /**
     * Provides BCrypt password hashing for registered user accounts.
     *
     * @return password encoder used by authentication services
     */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /**
     * Defines the current HTTP security rules.
     *
     * The JWT filter authenticates valid bearer tokens before requests reach
     * controllers. Existing API routes remain public during this integration
     * step so the working frontend is not broken before it sends bearer tokens.
     *
     * @param http Spring Security HTTP configuration
     * @param jwtAuthenticationFilter JWT request-authentication filter
     * @return configured security filter chain
     * @throws Exception if security configuration fails
     */
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationFilter jwtAuthenticationFilter
    ) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> {})
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                )
                .exceptionHandling(exception ->
                        exception.authenticationEntryPoint(
                                new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)
                        )
                )
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(
                                "/api/auth/register",
                                "/api/auth/login",
                                "/api/health",
                                "/ws/**"
                        ).permitAll()
                        .requestMatchers("/api/**").authenticated()
                        .anyRequest().permitAll()
                )
                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class
                )
                .build();
    }
}
