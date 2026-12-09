package com.dailytracker.nutrition.controller;

import com.dailytracker.nutrition.dto.HouseholdJoinRequest;
import com.dailytracker.nutrition.dto.HouseholdNameRequest;
import com.dailytracker.nutrition.dto.HouseholdResponse;
import com.dailytracker.nutrition.service.HouseholdService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/household")
public class HouseholdController {

    private final HouseholdService households;

    public HouseholdController(HouseholdService households) {
        this.households = households;
    }

    /** The user's household, or 204 when they are not in one. */
    @GetMapping
    public ResponseEntity<HouseholdResponse> get(@AuthenticationPrincipal UUID userId) {
        HouseholdResponse household = households.get(userId);
        return household == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(household);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public HouseholdResponse create(@AuthenticationPrincipal UUID userId, @Valid @RequestBody HouseholdNameRequest request) {
        return households.create(userId, request.name());
    }

    @PostMapping("/join")
    public HouseholdResponse join(@AuthenticationPrincipal UUID userId, @Valid @RequestBody HouseholdJoinRequest request) {
        return households.join(userId, request.code());
    }

    @PostMapping("/leave")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leave(@AuthenticationPrincipal UUID userId) {
        households.leave(userId);
    }

    @PostMapping("/code")
    public HouseholdResponse newCode(@AuthenticationPrincipal UUID userId) {
        return households.newInviteCode(userId);
    }

    @DeleteMapping("/members/{memberId}")
    public HouseholdResponse remove(@AuthenticationPrincipal UUID userId, @PathVariable UUID memberId) {
        return households.removeMember(userId, memberId);
    }
}
