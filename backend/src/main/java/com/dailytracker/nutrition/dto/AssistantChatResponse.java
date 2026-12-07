package com.dailytracker.nutrition.dto;

import java.util.List;
import java.util.UUID;

/** The assistant's reply and the app recipes it used, so the page can link to them. */
public record AssistantChatResponse(String reply, List<Source> sources) {

    public record Source(UUID id, String name, int calories, int prepMinutes) {
    }
}
