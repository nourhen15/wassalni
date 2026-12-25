package com.forum.forumservice.controller;

import com.forum.forumservice.config.AuthHelper;
import com.forum.forumservice.dto.ReportRequestDTO;
import com.forum.forumservice.entity.Report;
import com.forum.forumservice.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/forum/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;
    private final AuthHelper authHelper;

    // 🔥 CREATE REPORT — userId extrait du JWT
    @PostMapping
    public ResponseEntity<Report> createReport(@Valid @RequestBody ReportRequestDTO requestDTO) {
        UUID reporterId = authHelper.getCurrentUserId();

        Report report = new Report();
        report.setPostId(requestDTO.getPostId());
        report.setCommentId(requestDTO.getCommentId());
        report.setReason(requestDTO.getReason());
        report.setDescription(requestDTO.getDescription());

        return ResponseEntity.status(201).body(reportService.createReport(report, reporterId));
    }

    // 🔥 GET ALL (admin only)
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Report>> getAllReports() {
        return ResponseEntity.ok(reportService.getAllReports());
    }

    // 🔥 GET PENDING (admin only)
    @GetMapping("/pending")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Report>> getPendingReports() {
        return ResponseEntity.ok(reportService.getPendingReports());
    }

    // 🔥 MARK REVIEWED (admin only)
    @PutMapping("/{id}/review")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Report> markReviewed(@PathVariable UUID id) {
        return ResponseEntity.ok(reportService.markAsReviewed(id));
    }
}