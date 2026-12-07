package com.dailytracker.nutrition.controller;

import com.dailytracker.nutrition.dto.AssistantChatRequest;
import com.dailytracker.nutrition.dto.AssistantChatResponse;
import com.dailytracker.nutrition.service.AssistantService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/assistant")
public class AssistantController {

    private final AssistantService assistant;

    public AssistantController(AssistantService assistant) {
        this.assistant = assistant;
    }

    /** Whether the assistant can answer (a Gemini key is configured). */
    @GetMapping("/status")
    public Map<String, Boolean> status() {
        return Map.of("available", assistant.isAvailable());
    }

    /** One answer to the conversation so far, grounded in the user's data and the app's recipes. */
    @PostMapping("/chat")
    public AssistantChatResponse chat(@AuthenticationPrincipal UUID userId, @Valid @RequestBody AssistantChatRequest request) {
        return assistant.chat(userId, request);
    }
}
