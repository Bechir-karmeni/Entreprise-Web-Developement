package com.dailytracker.nutrition.controller;

import com.dailytracker.nutrition.dto.AuthResponse;
import com.dailytracker.nutrition.dto.LoginRequest;
import com.dailytracker.nutrition.dto.PendingVerificationResponse;
import com.dailytracker.nutrition.dto.RegisterRequest;
import com.dailytracker.nutrition.dto.ResetPasswordRequest;
import com.dailytracker.nutrition.dto.ResendCodeRequest;
import com.dailytracker.nutrition.dto.UserSummary;
import com.dailytracker.nutrition.dto.VerifyEmailRequest;
import com.dailytracker.nutrition.exception.InvalidTokenException;
import com.dailytracker.nutrition.security.AuthCookies;
import com.dailytracker.nutrition.service.AuthService;
import com.dailytracker.nutrition.service.GoogleOAuthClient;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;

/**
 * Sign-up, login and Google sign-in. Tokens are never sent in the response body:
 * they are set as httpOnly cookies, and the body only carries the user.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final String OAUTH_STATE = "nd_oauth_state";
    private static final String OAUTH_PATH = "/api/auth/google";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final AuthService authService;
    private final AuthCookies cookies;
    private final GoogleOAuthClient google;
    private final String frontendUrl;

    public AuthController(AuthService authService, AuthCookies cookies, GoogleOAuthClient google,
                          @Value("${app.frontend-url}") String frontendUrl) {
        this.authService = authService;
        this.cookies = cookies;
        this.google = google;
        this.frontendUrl = frontendUrl;
    }

    /** Tells the login page which sign-in options are switched on. */
    @GetMapping("/providers")
    public Map<String, Boolean> providers() {
        return Map.of("google", google.isConfigured());
    }

    /** Creates the account and emails a code. No tokens are returned until the email is confirmed. */
    @PostMapping("/register")
    public ResponseEntity<PendingVerificationResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/verify-email")
    public UserSummary verifyEmail(@Valid @RequestBody VerifyEmailRequest request, HttpServletResponse response) {
        return signIn(authService.verifyEmail(request), response);
    }

    @PostMapping("/resend-code")
    public ResponseEntity<Void> resendCode(@Valid @RequestBody ResendCodeRequest request) {
        authService.resendCode(request);
        return ResponseEntity.noContent().build();
    }

    /** Google sign-in step 1: sends the browser to Google's account chooser. */
    @GetMapping("/google/start")
    public void googleStart(HttpServletResponse response) throws IOException {
        if (!google.isConfigured()) {
            response.sendRedirect(frontendUrl + "/login?error=google-off");
            return;
        }
        byte[] bytes = new byte[24];
        RANDOM.nextBytes(bytes);
        String state = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        cookies.addTemporary(response, OAUTH_STATE, state, OAUTH_PATH, Duration.ofMinutes(10));
        response.sendRedirect(google.authorizationUrl(state));
    }

    /**
     * Google sign-in step 2: Google sends the browser back here with a one-time code.
     * The backend exchanges it, checks the ID token and emails a sign-in code, then opens the code screen.
     */
    @GetMapping("/google/callback")
    public void googleCallback(@RequestParam(required = false) String code,
                               @RequestParam(required = false) String state,
                               HttpServletRequest request, HttpServletResponse response) throws IOException {
        String expected = AuthCookies.read(request, OAUTH_STATE).orElse(null);
        cookies.addTemporary(response, OAUTH_STATE, "", OAUTH_PATH, Duration.ZERO);
        if (code == null || state == null || expected == null || !expected.equals(state)) {
            response.sendRedirect(frontendUrl + "/login?error=google");
            return;
        }
        try {
            PendingVerificationResponse pending = authService.googleSignIn(google.exchangeCode(code));
            response.sendRedirect(frontendUrl + "/verify-email?mode=google&email="
                    + URLEncoder.encode(pending.email(), StandardCharsets.UTF_8));
        } catch (RuntimeException e) {
            response.sendRedirect(frontendUrl + "/login?error=google");
        }
    }

    /** Google sign-in step 3: the emailed sign-in code signs the user in. */
    @PostMapping("/google/verify")
    public UserSummary googleVerify(@Valid @RequestBody VerifyEmailRequest request, HttpServletResponse response) {
        return signIn(authService.verifyGoogleCode(request), response);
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
    public UserSummary login(@Valid @RequestBody LoginRequest request, HttpServletResponse response) {
        return signIn(authService.login(request), response);
    }

    /** Uses the refresh cookie to issue a new pair of cookies. */
    @PostMapping("/refresh")
    public UserSummary refresh(HttpServletRequest request, HttpServletResponse response) {
        String refreshToken = AuthCookies.read(request, AuthCookies.REFRESH)
                .orElseThrow(() -> new InvalidTokenException("Please log in again."));
        try {
            return signIn(authService.refresh(refreshToken), response);
        } catch (InvalidTokenException e) {
            cookies.clear(response);
            throw e;
        }
    }

    /**
     * Removes the cookies. Tokens are stateless, so a copied token stays valid until it expires;
     * server-side revocation is a planned improvement.
     */
    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletResponse response) {
        cookies.clear(response);
        return ResponseEntity.noContent().build();
    }

    private UserSummary signIn(AuthResponse tokens, HttpServletResponse response) {
        cookies.write(response, tokens);
        return tokens.user();
    }
}
