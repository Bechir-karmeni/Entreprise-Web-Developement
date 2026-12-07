package com.dailytracker.nutrition.security;

import com.dailytracker.nutrition.dto.AuthResponse;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.Optional;

/**
 * Keeps the tokens in httpOnly cookies, so page scripts cannot read them and nothing is stored in localStorage.
 * The access cookie is sent to every /api call; the refresh cookie only to /api/auth.
 * SameSite=Lax stops other sites from sending the cookies with their requests; CsrfHeaderFilter covers the rest.
 */
@Component
public class AuthCookies {

    public static final String ACCESS = "nd_access";
    public static final String REFRESH = "nd_refresh";
    private static final String ACCESS_PATH = "/api";
    private static final String REFRESH_PATH = "/api/auth";

    private final JwtService jwtService;
    private final boolean secure;
    private final long refreshExpirationMs;

    public AuthCookies(JwtService jwtService,
                       @Value("${app.security.cookie-secure:false}") boolean secure,
                       @Value("${app.security.refresh-token-expiration-ms}") long refreshExpirationMs) {
        this.jwtService = jwtService;
        this.secure = secure;
        this.refreshExpirationMs = refreshExpirationMs;
    }

    public void write(HttpServletResponse response, AuthResponse tokens) {
        add(response, ACCESS, tokens.accessToken(), ACCESS_PATH, Duration.ofSeconds(jwtService.getAccessExpirationSeconds()));
        add(response, REFRESH, tokens.refreshToken(), REFRESH_PATH, Duration.ofMillis(refreshExpirationMs));
    }

    public void clear(HttpServletResponse response) {
        add(response, ACCESS, "", ACCESS_PATH, Duration.ZERO);
        add(response, REFRESH, "", REFRESH_PATH, Duration.ZERO);
    }

    public static Optional<String> read(HttpServletRequest request, String name) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return Optional.empty();
        }
        for (Cookie cookie : cookies) {
            if (name.equals(cookie.getName()) && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                return Optional.of(cookie.getValue());
            }
        }
        return Optional.empty();
    }

    /** Adds a short-lived cookie for the Google sign-in round trip (state check). */
    public void addTemporary(HttpServletResponse response, String name, String value, String path, Duration maxAge) {
        add(response, name, value, path, maxAge);
    }

    private void add(HttpServletResponse response, String name, String value, String path, Duration maxAge) {
        ResponseCookie cookie = ResponseCookie.from(name, value)
                .httpOnly(true)
                .secure(secure)
                .sameSite("Lax")
                .path(path)
                .maxAge(maxAge)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
