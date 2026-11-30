package com.dailytracker.nutrition.controller;

import com.dailytracker.nutrition.dto.AuthResponse;
import com.dailytracker.nutrition.dto.GoogleSignInRequest;
import com.dailytracker.nutrition.dto.LoginRequest;
import com.dailytracker.nutrition.dto.PendingVerificationResponse;
import com.dailytracker.nutrition.dto.RegisterRequest;
import com.dailytracker.nutrition.dto.ResetPasswordRequest;
import com.dailytracker.nutrition.dto.ResendCodeRequest;
import com.dailytracker.nutrition.dto.SessionResponse;
import com.dailytracker.nutrition.dto.VerifyEmailRequest;
import com.dailytracker.nutrition.exception.InvalidTokenException;
import com.dailytracker.nutrition.security.AuthCookies;
import com.dailytracker.nutrition.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final Duration refreshExpiration;
    private final boolean secureCookies;

    public AuthController(
            AuthService authService,
            @Value("${app.security.refresh-token-expiration-ms}") long refreshExpirationMs,
            @Value("${app.security.cookie-secure:false}") boolean secureCookies) {
        this.authService = authService;
        this.refreshExpiration = Duration.ofMillis(refreshExpirationMs);
        this.secureCookies = secureCookies;
    }

    /** Creates the account and emails a code. No session is started until the email is confirmed. */
    @PostMapping("/register")
    public ResponseEntity<PendingVerificationResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/verify-email")
    public ResponseEntity<SessionResponse> verifyEmail(@Valid @RequestBody VerifyEmailRequest request) {
        return withSession(authService.verifyEmail(request));
    }

    @PostMapping("/resend-code")
    public ResponseEntity<Void> resendCode(@Valid @RequestBody ResendCodeRequest request) {
        authService.resendCode(request);
        return ResponseEntity.noContent().build();
    }

    /** Google sign-in step 1: checks the Google token, creates the account if needed, and emails a sign-in code. */
    @PostMapping("/google")
    public PendingVerificationResponse googleSignIn(@Valid @RequestBody GoogleSignInRequest request) {
        return authService.googleSignIn(request.idToken());
    }

    /** Google sign-in step 2: the emailed sign-in code starts the session. */
    @PostMapping("/google/verify")
    public ResponseEntity<SessionResponse> googleVerify(@Valid @RequestBody VerifyEmailRequest request) {
        return withSession(authService.verifyGoogleCode(request));
    }

    @PostMapping("/google/resend")
    public ResponseEntity<Void> googleResend(@Valid @RequestBody ResendCodeRequest request) {
        authService.resendGoogleCode(request);
        return ResponseEntity.noContent().build();
    }

    /** Emails a code to reset the password. Same answer for every email, so accounts are not revealed. */
    @PostMapping("/password/forgot")
    public ResponseEntity<Void> forgotPassword(@Valid @RequestBody ResendCodeRequest request) {
        authService.requestPasswordReset(request);
        return ResponseEntity.noContent().build();
    }

    /** Sets a new password with the emailed code. The user then logs in with the new password. */
    @PostMapping("/password/reset")
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/login")
    public ResponseEntity<SessionResponse> login(@Valid @RequestBody LoginRequest request) {
        return withSession(authService.login(request));
    }

    /** Uses the refresh cookie to start a new access cookie. The refresh cookie is renewed too. */
    @PostMapping("/refresh")
    public ResponseEntity<SessionResponse> refresh(
            @CookieValue(name = AuthCookies.REFRESH_NAME, required = false) String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new InvalidTokenException("Please log in again.");
        }
        return withSession(authService.refresh(refreshToken));
    }

    /**
     * Tokens are stateless, so the server cannot revoke them yet. Logout clears both cookies in the browser.
     * Server-side revocation is a planned improvement.
     */
    @PostMapping("/logout")
    public ResponseEntity<Void> logout() {
        ResponseEntity.BodyBuilder response = ResponseEntity.noContent();
        for (ResponseCookie cookie : AuthCookies.expired(secureCookies)) {
            response.header(HttpHeaders.SET_COOKIE, cookie.toString());
        }
        return response.build();
    }

    /** Puts the tokens into httpOnly cookies and returns only the signed-in user. */
    private ResponseEntity<SessionResponse> withSession(AuthResponse tokens) {
        ResponseCookie access = AuthCookies.access(
                tokens.accessToken(), Duration.ofSeconds(tokens.expiresIn()), secureCookies);
        ResponseCookie refresh = AuthCookies.refresh(tokens.refreshToken(), refreshExpiration, secureCookies);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, access.toString())
                .header(HttpHeaders.SET_COOKIE, refresh.toString())
                .body(new SessionResponse(tokens.user()));
    }
}
