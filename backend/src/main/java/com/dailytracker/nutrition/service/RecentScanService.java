package com.dailytracker.nutrition.service;

import com.dailytracker.nutrition.dto.FoodResponse;
import com.dailytracker.nutrition.dto.RecentScanResponse;
import com.dailytracker.nutrition.entity.Food;
import com.dailytracker.nutrition.entity.RecentBarcodeScan;
import com.dailytracker.nutrition.repository.FoodRepository;
import com.dailytracker.nutrition.repository.RecentBarcodeScanRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/** The last products a user found by barcode, kept on the server instead of in the browser. */
@Service
public class RecentScanService {

    static final int LIMIT = 8;
    private static final int MAX_BARCODE = 14;

    private final RecentBarcodeScanRepository scans;
    private final FoodRepository foods;

    public RecentScanService(RecentBarcodeScanRepository scans, FoodRepository foods) {
        this.scans = scans;
        this.foods = foods;
    }

    /** Puts the food first. Older entries beyond the limit are removed. */
    @Transactional
    public void record(UUID userId, UUID foodId, String barcode) {
        String code = barcode.length() > MAX_BARCODE ? barcode.substring(0, MAX_BARCODE) : barcode;
        RecentBarcodeScan scan = scans.findById(new RecentBarcodeScan.Key(userId, foodId))
                .orElseGet(() -> new RecentBarcodeScan(userId, foodId, code));
        scan.touch(code);
        scans.save(scan);
        List<RecentBarcodeScan> all = scans.findByUserIdOrderByScannedAtDesc(userId);
        if (all.size() > LIMIT) {
            scans.deleteAll(all.subList(LIMIT, all.size()));
        }
    }

    @Transactional(readOnly = true)
    public List<RecentScanResponse> list(UUID userId) {
        List<RecentBarcodeScan> recent = scans.findByUserIdOrderByScannedAtDesc(userId).stream().limit(LIMIT).toList();
        Map<UUID, Food> byId = foods.findAllById(recent.stream().map(RecentBarcodeScan::getFoodId).toList()).stream()
                .collect(Collectors.toMap(Food::getId, Function.identity()));
        return recent.stream()
                .filter(scan -> byId.containsKey(scan.getFoodId()))
                .map(scan -> new RecentScanResponse(FoodResponse.from(byId.get(scan.getFoodId())), scan.getBarcode()))
                .filter(Objects::nonNull)
                .toList();
    }
}
