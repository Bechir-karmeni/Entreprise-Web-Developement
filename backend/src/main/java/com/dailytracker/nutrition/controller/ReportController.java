package com.dailytracker.nutrition.controller;

import com.dailytracker.nutrition.dto.WeeklyReport;
import com.dailytracker.nutrition.service.WeeklyReportService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/reports/weekly")
public class ReportController {

    private final WeeklyReportService reports;

    public ReportController(WeeklyReportService reports) {
        this.reports = reports;
    }

    /** The last 7 days as the weekly email would show them. */
    @GetMapping
    public WeeklyReport preview(@AuthenticationPrincipal UUID userId) {
        return reports.preview(userId);
    }

    /** Sends the report to the user's own address now. */
    @PostMapping("/send")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void send(@AuthenticationPrincipal UUID userId) {
        reports.sendTest(userId);
    }
}
