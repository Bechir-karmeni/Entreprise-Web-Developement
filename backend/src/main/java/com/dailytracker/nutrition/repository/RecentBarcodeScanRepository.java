package com.dailytracker.nutrition.repository;

import com.dailytracker.nutrition.entity.RecentBarcodeScan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface RecentBarcodeScanRepository extends JpaRepository<RecentBarcodeScan, RecentBarcodeScan.Key> {

    List<RecentBarcodeScan> findByUserIdOrderByScannedAtDesc(UUID userId);
}
