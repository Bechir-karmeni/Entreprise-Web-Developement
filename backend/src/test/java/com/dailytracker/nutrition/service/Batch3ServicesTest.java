package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.ai.AnalysisCooldown;
import com.dailytracker.nutrition.dto.FriendsResponse;
import com.dailytracker.nutrition.dto.GamificationResponse;
import com.dailytracker.nutrition.dto.HouseholdResponse;
import com.dailytracker.nutrition.entity.Friendship;
import com.dailytracker.nutrition.entity.Household;
import com.dailytracker.nutrition.entity.HouseholdMember;
import com.dailytracker.nutrition.entity.User;
import com.dailytracker.nutrition.exception.InvalidRequestException;
import com.dailytracker.nutrition.repository.FriendshipRepository;
import com.dailytracker.nutrition.repository.HouseholdMemberRepository;
import com.dailytracker.nutrition.repository.HouseholdRepository;
import com.dailytracker.nutrition.repository.UserRepository;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class Batch3ServicesTest {

    /** Moves a minute forward on every read, so the anti-guessing cooldowns never block these tests. */
    private static final Clock CLOCK = new Clock() {
        private Instant now = Instant.parse("2026-12-09T10:00:00Z");

        @Override
        public java.time.ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override
        public synchronized Instant instant() {
            now = now.plusSeconds(60);
            return now;
        }
    };

    /** In-memory households, so create / join / leave run against real service logic. */
    private static final class Store {
        final Map<UUID, Household> households = new HashMap<>();
        final Map<UUID, HouseholdMember> members = new HashMap<>();
        final HouseholdRepository householdRepo = mock(HouseholdRepository.class);
        final HouseholdMemberRepository memberRepo = mock(HouseholdMemberRepository.class);
        final UserRepository users = mock(UserRepository.class);

        Store() {
            when(householdRepo.save(any())).thenAnswer(call -> {
                Household household = call.getArgument(0);
                households.put(household.getId(), household);
                return household;
            });
            when(householdRepo.findById(any())).thenAnswer(call -> Optional.ofNullable(households.get(call.<UUID>getArgument(0))));
            when(householdRepo.findByInviteCode(anyString())).thenAnswer(call -> households.values().stream()
                    .filter(h -> h.getInviteCode().equals(call.getArgument(0))).findFirst());
            org.mockito.Mockito.doAnswer(call -> households.remove(call.<Household>getArgument(0).getId())).when(householdRepo).delete(any());
            when(memberRepo.save(any())).thenAnswer(call -> {
                HouseholdMember member = call.getArgument(0);
                members.put(member.getUserId(), member);
                return member;
            });
            when(memberRepo.findById(any())).thenAnswer(call -> Optional.ofNullable(members.get(call.<UUID>getArgument(0))));
            when(memberRepo.existsById(any())).thenAnswer(call -> members.containsKey(call.<UUID>getArgument(0)));
            when(memberRepo.findByHouseholdIdOrderByJoinedAtAsc(any())).thenAnswer(call -> members.values().stream()
                    .filter(m -> m.getHouseholdId().equals(call.getArgument(0))).toList());
            when(memberRepo.countByHouseholdId(any())).thenAnswer(call -> members.values().stream()
                    .filter(m -> m.getHouseholdId().equals(call.getArgument(0))).count());
            org.mockito.Mockito.doAnswer(call -> members.remove(call.<HouseholdMember>getArgument(0).getUserId())).when(memberRepo).delete(any());
            org.mockito.Mockito.doAnswer(call -> members.values().removeIf(m -> m.getHouseholdId().equals(call.getArgument(0))))
                    .when(memberRepo).deleteByHouseholdId(any());
            when(users.findAllById(any())).thenReturn(List.of());
        }

        HouseholdService service() {
            return new HouseholdService(householdRepo, memberRepo, users, new AnalysisCooldown(CLOCK), mock(com.dailytracker.nutrition.repository.UserPreferenceRepository.class));
        }
    }

    @Test
    void householdMembersShareTheOwnersDataUntilTheyLeave() {
        Store store = new Store();
        UUID anna = UUID.randomUUID();
        UUID ben = UUID.randomUUID();
        HouseholdService service = store.service();

        HouseholdResponse created = service.create(anna, "  Flat 3 ");
        assertThat(created.name()).isEqualTo("Flat 3");
        assertThat(created.inviteCode()).hasSize(8).doesNotContain("0", "O", "1", "I", "L");
        assertThat(service.dataOwner(ben)).isEqualTo(ben);

        String typed = created.inviteCode().toLowerCase().substring(0, 4) + "-" + created.inviteCode().substring(4);
        service.join(ben, typed);
        assertThat(service.dataOwner(ben)).isEqualTo(anna);
        assertThat(service.members(anna)).containsExactlyInAnyOrder(anna, ben);
        assertThatThrownBy(() -> service.create(ben, "Second")).isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> service.removeMember(ben, anna)).isInstanceOf(InvalidRequestException.class);

        service.leave(ben);
        assertThat(service.dataOwner(ben)).isEqualTo(ben);
        assertThat(service.members(anna)).containsExactly(anna);

        // The owner leaving ends the household for everyone.
        service.join(ben, created.inviteCode());
        service.leave(anna);
        assertThat(service.dataOwner(ben)).isEqualTo(ben);
        assertThat(service.get(ben)).isNull();
    }

    @Test
    void wrongCodesAreRefusedAndANewCodeReplacesTheOldOne() {
        Store store = new Store();
        UUID anna = UUID.randomUUID();
        HouseholdService service = store.service();
        String oldCode = service.create(anna, "Home").inviteCode();
        String newCode = service.newInviteCode(anna).inviteCode();
        assertThat(newCode).isNotEqualTo(oldCode);
        assertThatThrownBy(() -> service.join(UUID.randomUUID(), oldCode)).isInstanceOf(InvalidRequestException.class);
    }

    private static User user(String first, String email) {
        return new User(first, "X", email, "hash");
    }

    @Test
    void friendRequestsNeverRevealWhetherAnAddressHasAnAccount() {
        FriendshipRepository friendships = mock(FriendshipRepository.class);
        UserRepository users = mock(UserRepository.class);
        User me = user("Anna", "anna@example.com");
        User ben = user("Ben", "ben@example.com");
        when(users.findById(me.getId())).thenReturn(Optional.of(me));
        when(users.findByEmail("nobody@example.com")).thenReturn(Optional.empty());
        when(users.findByEmail("ben@example.com")).thenReturn(Optional.of(ben));
        when(friendships.findBetween(any(), any())).thenReturn(List.of());
        List<Friendship> saved = new ArrayList<>();
        when(friendships.save(any())).thenAnswer(call -> {
            saved.add(call.getArgument(0));
            return call.getArgument(0);
        });
        FriendService service = new FriendService(friendships, users, mock(GamificationService.class), new AnalysisCooldown(CLOCK), mock(com.dailytracker.nutrition.repository.UserPreferenceRepository.class));

        service.request(me.getId(), "Nobody@Example.com");
        verify(friendships, never()).save(any());
        assertThatThrownBy(() -> service.request(me.getId(), "anna@example.com")).isInstanceOf(InvalidRequestException.class);

        FriendService fresh = new FriendService(friendships, users, mock(GamificationService.class), new AnalysisCooldown(CLOCK), mock(com.dailytracker.nutrition.repository.UserPreferenceRepository.class));
        fresh.request(me.getId(), "ben@example.com");
        assertThat(saved).hasSize(1);
        assertThat(saved.get(0).getAddresseeId()).isEqualTo(ben.getId());
        assertThat(saved.get(0).getStatus()).isEqualTo(Friendship.Status.PENDING);
    }

    @Test
    void askingSomeoneWhoAlreadyAskedYouAcceptsTheirRequest() {
        FriendshipRepository friendships = mock(FriendshipRepository.class);
        UserRepository users = mock(UserRepository.class);
        User me = user("Anna", "anna@example.com");
        User ben = user("Ben", "ben@example.com");
        Friendship theirs = new Friendship(ben.getId(), me.getId());
        when(users.findById(me.getId())).thenReturn(Optional.of(me));
        when(users.findByEmail("ben@example.com")).thenReturn(Optional.of(ben));
        when(friendships.findBetween(me.getId(), ben.getId())).thenReturn(List.of(theirs));
        when(friendships.findInvolving(me.getId())).thenReturn(List.of(theirs));
        new FriendService(friendships, users, mock(GamificationService.class), new AnalysisCooldown(CLOCK), mock(com.dailytracker.nutrition.repository.UserPreferenceRepository.class)).request(me.getId(), "ben@example.com");
        assertThat(theirs.getStatus()).isEqualTo(Friendship.Status.ACCEPTED);
        verify(friendships, never()).save(any());
    }

    @Test
    void leaderboardRanksByWeeklyXpThenStreak() {
        List<FriendsResponse.Entry> ranked = FriendService.rank(List.of(
                new FriendsResponse.Entry(null, "Anna", true, 80, 3, 2, "SPROUT", null),
                new FriendsResponse.Entry(UUID.randomUUID(), "Ben", false, 120, 1, 1, "SEEDLING", null),
                new FriendsResponse.Entry(UUID.randomUUID(), "Cleo", false, 80, 5, 3, "SAPLING", null)));
        assertThat(ranked).extracting(FriendsResponse.Entry::firstName).containsExactly("Ben", "Cleo", "Anna");
    }

    @Test
    void weeklyXpOnlyCountsThisWeek() {
        LocalDate monday = LocalDate.of(2026, 12, 7);
        GamificationService.Day lastSunday = new GamificationService.Day(monday.minusDays(1), true, true, false, true, true, true, false, false, 0, 0, 0, 2000);
        GamificationService.Day mon = new GamificationService.Day(monday, true, false, false, false, false, false, false, false, 0, 0, 0, 900);
        int xp = GamificationService.weekXp(List.of(lastSunday, mon), monday, monday);
        assertThat(xp).isEqualTo(GamificationService.dayXp(mon));
        assertThat(xp).isEqualTo(GamificationService.XP_LOGGED);
    }
}
