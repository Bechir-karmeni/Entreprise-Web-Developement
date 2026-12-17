package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.ai.AnalysisCooldown;
import com.dailytracker.nutrition.dto.HouseholdResponse;
import com.dailytracker.nutrition.entity.Household;
import com.dailytracker.nutrition.entity.HouseholdMember;
import com.dailytracker.nutrition.entity.User;
import com.dailytracker.nutrition.exception.InvalidRequestException;
import com.dailytracker.nutrition.repository.HouseholdMemberRepository;
import com.dailytracker.nutrition.repository.HouseholdRepository;
import com.dailytracker.nutrition.repository.UserPreferenceRepository;
import com.dailytracker.nutrition.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Households: create, join with an invite code, leave. Members share the owner's fridge, shopping list and plan. */
@Service
public class HouseholdService implements HouseholdLookup {

    static final int MAX_MEMBERS = 8;
    /** No 0/O, 1/I/L, so the code is easy to read out loud. */
    private static final String CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    static final int CODE_LENGTH = 8;

    private final HouseholdRepository households;
    private final HouseholdMemberRepository members;
    private final UserRepository users;
    private final AnalysisCooldown cooldown;
    private final UserPreferenceRepository preferences;
    private final SecureRandom random = new SecureRandom();

    public HouseholdService(HouseholdRepository households, HouseholdMemberRepository members, UserRepository users,
                            AnalysisCooldown cooldown, UserPreferenceRepository preferences) {
        this.preferences = preferences;
        this.households = households;
        this.members = members;
        this.users = users;
        this.cooldown = cooldown;
    }

    @Override
    @Transactional(readOnly = true)
    public UUID dataOwner(UUID userId) {
        return members.findById(userId)
                .flatMap(member -> households.findById(member.getHouseholdId()))
                .map(Household::getOwnerUserId)
                .orElse(userId);
    }

    @Override
    @Transactional(readOnly = true)
    public Set<UUID> members(UUID userId) {
        return members.findById(userId)
                .map(member -> members.findByHouseholdIdOrderByJoinedAtAsc(member.getHouseholdId()).stream()
                        .map(HouseholdMember::getUserId)
                        .collect(Collectors.toCollection(LinkedHashSet::new)))
                .map(set -> (Set<UUID>) set)
                .orElse(Set.of(userId));
    }

    /** The user's household, or null when they are not in one. */
    @Transactional(readOnly = true)
    public HouseholdResponse get(UUID userId) {
        return members.findById(userId)
                .flatMap(member -> households.findById(member.getHouseholdId()))
                .map(household -> toResponse(household, userId))
                .orElse(null);
    }

    @Transactional
    public HouseholdResponse create(UUID userId, String name) {
        requireNoHousehold(userId);
        String trimmed = name.trim();
        if (trimmed.isEmpty()) {
            throw new InvalidRequestException("Give the household a name.");
        }
        Household household = households.save(new Household(trimmed, userId, newCode()));
        members.save(new HouseholdMember(userId, household.getId()));
        return toResponse(household, userId);
    }

    @Transactional
    public HouseholdResponse join(UUID userId, String code) {
        requireNoHousehold(userId);
        // A short wait between attempts makes guessing codes impractical.
        cooldown.requireAllowed(userId, "household-join", Duration.ofSeconds(3), "Wait a few seconds before trying another code.");
        Household household = households.findByInviteCode(normalize(code))
                .orElseThrow(() -> new InvalidRequestException("No household has this code. Check it with the person who sent it."));
        if (members.countByHouseholdId(household.getId()) >= MAX_MEMBERS) {
            throw new InvalidRequestException("This household is full (" + MAX_MEMBERS + " people).");
        }
        members.save(new HouseholdMember(userId, household.getId()));
        return toResponse(household, userId);
    }

    /** Leaves the household. When the owner leaves, the household ends and everyone gets their own data back. */
    @Transactional
    public void leave(UUID userId) {
        HouseholdMember member = members.findById(userId)
                .orElseThrow(() -> new InvalidRequestException("You are not in a household."));
        Household household = households.findById(member.getHouseholdId()).orElseThrow();
        if (household.getOwnerUserId().equals(userId)) {
            members.deleteByHouseholdId(household.getId());
            households.delete(household);
        } else {
            members.delete(member);
        }
    }

    /** The owner removes another member. */
    @Transactional
    public HouseholdResponse removeMember(UUID userId, UUID memberId) {
        Household household = ownedBy(userId);
        if (memberId.equals(userId)) {
            throw new InvalidRequestException("Use \"Leave\" to end the household.");
        }
        HouseholdMember member = members.findById(memberId)
                .filter(found -> found.getHouseholdId().equals(household.getId()))
                .orElseThrow(() -> new InvalidRequestException("This person is not in your household."));
        members.delete(member);
        return toResponse(household, userId);
    }

    /** The owner makes a new invite code; the old one stops working. */
    @Transactional
    public HouseholdResponse newInviteCode(UUID userId) {
        Household household = ownedBy(userId);
        household.setInviteCode(newCode());
        return toResponse(households.save(household), userId);
    }

    private Household ownedBy(UUID userId) {
        return members.findById(userId)
                .flatMap(member -> households.findById(member.getHouseholdId()))
                .filter(household -> household.getOwnerUserId().equals(userId))
                .orElseThrow(() -> new InvalidRequestException("Only the person who created the household can do this."));
    }

    private void requireNoHousehold(UUID userId) {
        if (members.existsById(userId)) {
            throw new InvalidRequestException("You are already in a household. Leave it first.");
        }
    }

    private HouseholdResponse toResponse(Household household, UUID userId) {
        List<HouseholdMember> list = members.findByHouseholdIdOrderByJoinedAtAsc(household.getId());
        Map<UUID, User> byId = users.findAllById(list.stream().map(HouseholdMember::getUserId).toList()).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        Map<UUID, String> avatars = new java.util.HashMap<>();
        preferences.findAllById(list.stream().map(HouseholdMember::getUserId).toList()).forEach(preference -> {
            if (preference.getAvatar() != null) {
                avatars.put(preference.getUserId(), preference.getAvatar());
            }
        });
        List<HouseholdResponse.Member> people = list.stream()
                .map(member -> new HouseholdResponse.Member(member.getUserId(),
                        byId.containsKey(member.getUserId()) ? byId.get(member.getUserId()).getFirstName() : "?",
                        member.getUserId().equals(household.getOwnerUserId()), member.getUserId().equals(userId),
                        avatars.get(member.getUserId())))
                .toList();
        return new HouseholdResponse(household.getName(), household.getInviteCode(),
                household.getOwnerUserId().equals(userId), people);
    }

    static String normalize(String code) {
        return code == null ? "" : code.trim().toUpperCase().replace(" ", "").replace("-", "");
    }

    private String newCode() {
        String code;
        do {
            StringBuilder builder = new StringBuilder(CODE_LENGTH);
            for (int i = 0; i < CODE_LENGTH; i++) {
                builder.append(CODE_ALPHABET.charAt(random.nextInt(CODE_ALPHABET.length())));
            }
            code = builder.toString();
        } while (households.existsByInviteCode(code));
        return code;
    }
}
