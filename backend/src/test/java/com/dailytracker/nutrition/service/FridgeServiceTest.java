package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.dto.FridgeItemResponse;
import com.dailytracker.nutrition.dto.FridgeStatsResponse;
import com.dailytracker.nutrition.entity.FridgeItem;
import com.dailytracker.nutrition.entity.FridgeOutcome;
import com.dailytracker.nutrition.exception.InvalidRequestException;
import com.dailytracker.nutrition.repository.FridgeItemRepository;
import com.dailytracker.nutrition.repository.FridgeOutcomeRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class FridgeServiceTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 9);
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-09T10:00:00Z"), ZoneOffset.UTC);
    private final UUID userId = UUID.randomUUID();
    private final FridgeItemRepository items = mock(FridgeItemRepository.class);
    private final FridgeOutcomeRepository outcomes = mock(FridgeOutcomeRepository.class);
    private final FridgeService service = new FridgeService(items, outcomes, CLOCK, HouseholdLookup.SOLO);

    private FridgeItem item(String name, LocalDate expires) {
        return new FridgeItem(userId, name, expires, TODAY.minusDays(2));
    }

    @Test
    void listsTheMostUrgentItemsFirstAndItemsWithoutADateLast() {
        when(items.findByUserIdOrderByNameAsc(userId)).thenReturn(List.of(
                item("apples", TODAY.plusDays(10)), item("milk", TODAY.plusDays(1)), item("rice", null),
                item("spinach", TODAY.minusDays(1)), item("yogurt", TODAY)));

        List<FridgeItemResponse> list = service.list(userId);

        assertThat(list).extracting(FridgeItemResponse::name).containsExactly("spinach", "yogurt", "milk", "apples", "rice");
        assertThat(list).extracting(FridgeItemResponse::status).containsExactly("EXPIRED", "TODAY", "SOON", "FRESH", "NO_DATE");
        assertThat(list.get(0).daysLeft()).isEqualTo(-1);
        assertThat(list.get(4).daysLeft()).isNull();
    }

    @Test
    void useSoonContainsExpiredItemsAndItemsWithAtMostTwoDaysLeft() {
        when(items.findByUserIdOrderByNameAsc(userId)).thenReturn(List.of(
                item("apples", TODAY.plusDays(3)), item("milk", TODAY.plusDays(2)), item("spinach", TODAY.minusDays(4)),
                item("rice", null)));

        assertThat(service.useSoon(userId)).extracting(FridgeItemResponse::name).containsExactly("spinach", "milk");
    }

    @Test
    void addingAnExistingNameUpdatesItsDateInsteadOfDuplicating() {
        FridgeItem milk = item("milk", TODAY.plusDays(1));
        when(items.findByUserIdAndName(userId, "milk")).thenReturn(Optional.of(milk));

        FridgeItemResponse result = service.add(userId, "  Milk ", TODAY.plusDays(6));

        assertThat(result.expiresOn()).isEqualTo(TODAY.plusDays(6));
        assertThat(result.status()).isEqualTo("FRESH");
    }

    @Test
    void rejectsImplausibleDates() {
        assertThatThrownBy(() -> service.add(userId, "milk", TODAY.plusYears(6))).isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> service.add(userId, "milk", TODAY.minusYears(2))).isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void finishingAnItemRecordsTheOutcomeAndRemovesIt() {
        FridgeItem spinach = item("spinach", TODAY);
        when(items.findByIdAndUserId(spinach.getId(), userId)).thenReturn(Optional.of(spinach));

        service.finish(userId, spinach.getId(), "WASTED");

        ArgumentCaptor<FridgeOutcome> saved = ArgumentCaptor.forClass(FridgeOutcome.class);
        verify(outcomes).save(saved.capture());
        assertThat(saved.getValue().getOutcome()).isEqualTo(FridgeOutcome.Kind.WASTED);
        verify(items).delete(spinach);
    }

    @Test
    void statsCountTheLast30DaysAndTheShareThatWasEaten() {
        LocalDate from = TODAY.minusDays(29);
        when(outcomes.countByUserIdAndOutcomeAndRecordedOnGreaterThanEqual(eq(userId), eq(FridgeOutcome.Kind.USED), eq(from))).thenReturn(9L);
        when(outcomes.countByUserIdAndOutcomeAndRecordedOnGreaterThanEqual(eq(userId), eq(FridgeOutcome.Kind.WASTED), eq(from))).thenReturn(3L);
        when(items.findByUserIdOrderByNameAsc(userId)).thenReturn(List.of(
                item("milk", TODAY.plusDays(1)), item("spinach", TODAY.minusDays(1)), item("apples", TODAY.plusDays(9))));

        FridgeStatsResponse stats = service.stats(userId);

        assertThat(stats.used()).isEqualTo(9);
        assertThat(stats.wasted()).isEqualTo(3);
        assertThat(stats.usedPercent()).isEqualTo(75);
        assertThat(stats.useSoon()).isEqualTo(1);
        assertThat(stats.expired()).isEqualTo(1);
        assertThat(FridgeService.usedPercent(0, 0)).isNull();
    }
}
