package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.exception.ExternalServiceUnavailableException;
import com.dailytracker.nutrition.exception.InvalidTokenException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Google sign-in with the OAuth authorization code flow. The browser only follows redirects;
 * the backend exchanges the code for an ID token, so no Google script or key runs in the frontend.
 */
@Service
public class GoogleOAuthClient {

    static final String AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
    static final String TOKEN_URL = "https://oauth2.googleapis.com/token";

    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final ObjectMapper mapper;
    private final String clientId;
    private final String clientSecret;
    private final String redirectUri;

    public GoogleOAuthClient(ObjectMapper mapper,
                             @Value("${app.google.client-id:}") String clientId,
                             @Value("${app.google.client-secret:}") String clientSecret,
                             @Value("${app.google.redirect-uri}") String redirectUri) {
        this.mapper = mapper;
        this.clientId = clientId == null ? "" : clientId.trim();
        this.clientSecret = clientSecret == null ? "" : clientSecret.trim();
        this.redirectUri = redirectUri;
    }

    public boolean isConfigured() {
        return !clientId.isBlank() && !clientSecret.isBlank();
    }

    /** The Google page the browser is sent to. The state value is checked again in the callback. */
    public String authorizationUrl(String state) {
        Map<String, String> params = new LinkedHashMap<>();
        params.put("client_id", clientId);
        params.put("redirect_uri", redirectUri);
        params.put("response_type", "code");
        params.put("scope", "openid email profile");
        params.put("state", state);
        params.put("prompt", "select_account");
        return AUTHORIZE_URL + "?" + form(params);
    }

    /** Exchanges the one-time code for Google's ID token. */
    public String exchangeCode(String code) {
        if (!isConfigured()) {
            throw new ExternalServiceUnavailableException("Google sign-in is not set up yet.");
        }
        Map<String, String> params = new LinkedHashMap<>();
        params.put("code", code);
        params.put("client_id", clientId);
        params.put("client_secret", clientSecret);
        params.put("redirect_uri", redirectUri);
        params.put("grant_type", "authorization_code");
        HttpRequest request = HttpRequest.newBuilder(URI.create(TOKEN_URL))
                .timeout(Duration.ofSeconds(10))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(form(params)))
                .build();
        HttpResponse<String> response;
        try {
            response = http.send(request, HttpResponse.BodyHandlers.ofString());
        } catch (IOException e) {
            throw new ExternalServiceUnavailableException("Google could not be reached. Please try again.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ExternalServiceUnavailableException("Google could not be reached. Please try again.");
        }
        if (response.statusCode() != 200) {
            throw new InvalidTokenException("Google sign-in failed. Please try again.");
        }
        try {
            JsonNode body = mapper.readTree(response.body());
            String idToken = body.path("id_token").asText("");
            if (idToken.isBlank()) {
                throw new InvalidTokenException("Google sign-in failed. Please try again.");
            }
            return idToken;
        } catch (IOException e) {
            throw new ExternalServiceUnavailableException("Google returned unreadable data.");
        }
    }

    private static String form(Map<String, String> params) {
        return params.entrySet().stream()
                .map(e -> e.getKey() + "=" + URLEncoder.encode(e.getValue(), StandardCharsets.UTF_8))
                .collect(Collectors.joining("&"));
    }
}
