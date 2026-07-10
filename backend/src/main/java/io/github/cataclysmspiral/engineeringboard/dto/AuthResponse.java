package io.github.cataclysmspiral.engineeringboard.dto;

/**
 * AuthResponse represents the response returned after successful registration
 * or login.
 *
 * The frontend uses the token for authenticated API requests and uses the
 * user object to display the logged-in user's basic account information.
 */
public class AuthResponse {

    private final String token;
    private final String tokenType;
    private final UserAccountResponse user;

    public AuthResponse(String token, UserAccountResponse user) {
        this.token = token;
        this.tokenType = "Bearer";
        this.user = user;
    }

    public String getToken() {
        return token;
    }

    public String getTokenType() {
        return tokenType;
    }

    public UserAccountResponse getUser() {
        return user;
    }
}
