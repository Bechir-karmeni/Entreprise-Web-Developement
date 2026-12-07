package com.dailytracker.nutrition.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * One chat turn for the assistant: the conversation so far (kept only in the browser's memory) and the language.
 * The last message must be the user's.
 */
public record AssistantChatRequest(
        @NotEmpty @Size(max = 20, message = "The conversation is too long. Start a new one.") List<@Valid Message> messages,
        @Pattern(regexp = "en|de", message = "Language must be en or de.") String language
) {
    public record Message(
            @NotBlank @Pattern(regexp = "user|assistant", message = "Role must be user or assistant.") String role,
            @NotBlank @Size(max = 1000, message = "A message can be at most 1000 characters.") String content
    ) {
    }
}
