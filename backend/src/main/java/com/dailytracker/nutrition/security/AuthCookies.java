package com.dailytracker.nutrition.security;

import org.springframework.http.ResponseCookie;

import java.time.Duration;
import java.util.List;

/**
 * The session lives in two httpOnly cookies, so JavaScript on the page cannot read the tokens.
 * SameSite=Strict stops the browser from sending them on cross-site requests, which also protects
 * the state-changing endpoints from cross-site request forgery.
 */
public final class AuthCookies {

    public static final String ACCESS_NAME = "dt_access";
    public static final String REFRESH_NAME = "dt_refresh";

    /** The access cookie goes to every API call. */
    public static final String ACCESS_PATH = "/api";
    /** The refresh cookie is only sent to the auth endpoints (refresh and logout). */
    public static final String REFRESH_PATH = "/api/auth";

    private AuthCookies() {
    }

    public static ResponseCookie access(String token, Duration maxAge, boolean secure) {
        return build(ACCESS_NAME, token, maxAge, ACCESS_PATH, secure);
    }

    public static ResponseCookie refresh(String token, Duration maxAge, boolean secure) {
        return build(REFRESH_NAME, token, maxAge, REFRESH_PATH, secure);
    }

    /** Cookies that tell the browser to delete both tokens. */
    public static List<ResponseCookie> expired(boolean secure) {
        return List.of(
                build(ACCESS_NAME, "", Duration.ZERO, ACCESS_PATH, secure),
                build(REFRESH_NAME, "", Duration.ZERO, REFRESH_PATH, secure));
    }

    private static ResponseCookie build(String name, String value, Duration maxAge, String path, boolean secure) {
        return ResponseCookie.from(name, value)
                .httpOnly(true)
                .secure(secure)
                .sameSite("Strict")
                .path(path)
                .maxAge(maxAge)
                .build();
    }
}
