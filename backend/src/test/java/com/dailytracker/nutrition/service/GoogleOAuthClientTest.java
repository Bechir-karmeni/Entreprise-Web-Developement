package com.dailytracker.nutrition.service;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.dailytracker.nutrition.exception.ExternalServiceUnavailableException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

class GoogleOAuthClientTest {

    private static final String REDIRECT = "http://localhost:5173/api/auth/google/callback";

    @Test
    void authorizationUrlCarriesClientRedirectAndState() {
        GoogleOAuthClient client = new GoogleOAuthClient(new ObjectMapper(), "client-1", "secret", REDIRECT);
        String url = client.authorizationUrl("abc123");
        assertTrue(url.startsWith(GoogleOAuthClient.AUTHORIZE_URL + "?"));
        assertTrue(url.contains("client_id=client-1"));
        assertTrue(url.contains("redirect_uri=http%3A%2F%2Flocalhost%3A5173%2Fapi%2Fauth%2Fgoogle%2Fcallback"));
        assertTrue(url.contains("state=abc123"));
        assertTrue(url.contains("response_type=code"));
        assertFalse(url.contains("secret"));
    }

    @Test
    void withoutSecretGoogleSignInIsOff() {
        GoogleOAuthClient client = new GoogleOAuthClient(new ObjectMapper(), "client-1", "", REDIRECT);
        assertFalse(client.isConfigured());
        assertThrows(ExternalServiceUnavailableException.class, () -> client.exchangeCode("code"));
    }
}
