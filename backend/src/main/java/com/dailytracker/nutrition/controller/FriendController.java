package com.dailytracker.nutrition.controller;

import com.dailytracker.nutrition.dto.FriendRequest;
import com.dailytracker.nutrition.dto.FriendsResponse;
import com.dailytracker.nutrition.service.FriendService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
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
@RequestMapping("/api/friends")
public class FriendController {

    private final FriendService friends;

    public FriendController(FriendService friends) {
        this.friends = friends;
    }

    @GetMapping
    public FriendsResponse overview(@AuthenticationPrincipal UUID userId) {
        return friends.overview(userId);
    }

    /** Always 202, whether or not the address has an account. */
    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void request(@AuthenticationPrincipal UUID userId, @Valid @RequestBody FriendRequest request) {
        friends.request(userId, request.email());
    }

    @PostMapping("/{id}/accept")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void accept(@AuthenticationPrincipal UUID userId, @PathVariable UUID id) {
        friends.accept(userId, id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@AuthenticationPrincipal UUID userId, @PathVariable UUID id) {
        friends.remove(userId, id);
    }
}
