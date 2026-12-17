package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.ai.AnalysisCooldown;
import com.dailytracker.nutrition.dto.FriendsResponse;
import com.dailytracker.nutrition.entity.Friendship;
import com.dailytracker.nutrition.entity.User;
import com.dailytracker.nutrition.exception.InvalidRequestException;
import com.dailytracker.nutrition.exception.ResourceNotFoundException;
import com.dailytracker.nutrition.repository.FriendshipRepository;
import com.dailytracker.nutrition.repository.UserPreferenceRepository;
import com.dailytracker.nutrition.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Friend requests by email and a weekly XP leaderboard among friends. */
@Service
public class FriendService {

    static final int MAX_FRIENDS = 50;
    static final int MAX_PENDING = 20;

    private final FriendshipRepository friendships;
    private final UserRepository users;
    private final GamificationService gamification;
    private final AnalysisCooldown cooldown;
    private final UserPreferenceRepository preferences;

    public FriendService(FriendshipRepository friendships, UserRepository users, GamificationService gamification,
                         AnalysisCooldown cooldown, UserPreferenceRepository preferences) {
        this.preferences = preferences;
        this.friendships = friendships;
        this.users = users;
        this.gamification = gamification;
        this.cooldown = cooldown;
    }

    /**
     * Sends a request. The answer is the same whether or not the address has an account, so nobody can use this
     * to find out who uses the app. A request to someone who already asked you accepts theirs.
     */
    @Transactional
    public void request(UUID userId, String email) {
        cooldown.requireAllowed(userId, "friend-request", Duration.ofSeconds(5), "Wait a few seconds before sending another request.");
        User me = users.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User not found."));
        String address = email.trim().toLowerCase(Locale.ROOT);
        if (address.equalsIgnoreCase(me.getEmail())) {
            throw new InvalidRequestException("That is your own email address.");
        }
        User other = users.findByEmail(address).orElse(null);
        if (other == null) {
            return;
        }
        List<Friendship> existing = friendships.findBetween(userId, other.getId());
        if (!existing.isEmpty()) {
            Friendship friendship = existing.get(0);
            if (friendship.getStatus() == Friendship.Status.PENDING && friendship.getAddresseeId().equals(userId)) {
                requireRoom(userId);
                friendship.accept();
            }
            return;
        }
        if (friendships.countByRequesterIdAndStatus(userId, Friendship.Status.PENDING) >= MAX_PENDING) {
            throw new InvalidRequestException("You have many open requests. Wait until some are answered.");
        }
        requireRoom(userId);
        friendships.save(new Friendship(userId, other.getId()));
    }

    @Transactional
    public void accept(UUID userId, UUID friendshipId) {
        Friendship friendship = friendships.findById(friendshipId)
                .filter(found -> found.getAddresseeId().equals(userId) && found.getStatus() == Friendship.Status.PENDING)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found."));
        requireRoom(userId);
        friendship.accept();
    }

    /** Declines a request or removes a friend. */
    @Transactional
    public void remove(UUID userId, UUID friendshipId) {
        Friendship friendship = friendships.findById(friendshipId)
                .filter(found -> found.involves(userId))
                .orElseThrow(() -> new ResourceNotFoundException("Friend not found."));
        friendships.delete(friendship);
    }

    @Transactional(readOnly = true)
    public FriendsResponse overview(UUID userId) {
        List<Friendship> all = friendships.findInvolving(userId);
        Map<UUID, User> byId = users.findAllById(all.stream().map(friendship -> friendship.other(userId)).distinct().toList()).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));

        List<FriendsResponse.Request> incoming = all.stream()
                .filter(friendship -> friendship.getStatus() == Friendship.Status.PENDING && friendship.getAddresseeId().equals(userId))
                .filter(friendship -> byId.containsKey(friendship.getRequesterId()))
                .map(friendship -> {
                    User from = byId.get(friendship.getRequesterId());
                    return new FriendsResponse.Request(friendship.getId(), from.getFirstName(), from.getEmail());
                })
                .toList();

        List<FriendsResponse.Entry> board = new ArrayList<>();
        User me = users.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User not found."));
        List<Friendship> accepted = all.stream()
                .filter(friendship -> friendship.getStatus() == Friendship.Status.ACCEPTED)
                .filter(friendship -> byId.containsKey(friendship.other(userId)))
                .toList();
        List<UUID> people = new ArrayList<>(accepted.stream().map(friendship -> friendship.other(userId)).toList());
        people.add(userId);
        Map<UUID, String> avatars = new java.util.HashMap<>();
        preferences.findAllById(people).forEach(preference -> {
            if (preference.getAvatar() != null) {
                avatars.put(preference.getUserId(), preference.getAvatar());
            }
        });
        board.add(entry(null, me, true, avatars.get(userId)));
        accepted.forEach(friendship -> board.add(entry(friendship.getId(), byId.get(friendship.other(userId)), false,
                avatars.get(friendship.other(userId)))));
        return new FriendsResponse(incoming, rank(board));
    }

    static List<FriendsResponse.Entry> rank(List<FriendsResponse.Entry> board) {
        return board.stream()
                .sorted(Comparator.comparingInt(FriendsResponse.Entry::weekXp).reversed()
                        .thenComparing(Comparator.comparingInt(FriendsResponse.Entry::streak).reversed())
                        .thenComparing(FriendsResponse.Entry::firstName, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    private FriendsResponse.Entry entry(UUID friendshipId, User user, boolean you, String avatar) {
        GamificationService.PublicStats stats = gamification.publicStats(user.getId());
        return new FriendsResponse.Entry(friendshipId, user.getFirstName(), you, stats.weekXp(), stats.streak(),
                stats.level().number(), stats.level().name(), avatar);
    }

    private void requireRoom(UUID userId) {
        long friends = friendships.findInvolving(userId).stream().filter(f -> f.getStatus() == Friendship.Status.ACCEPTED).count();
        if (friends >= MAX_FRIENDS) {
            throw new InvalidRequestException("You can have up to " + MAX_FRIENDS + " friends.");
        }
    }
}
