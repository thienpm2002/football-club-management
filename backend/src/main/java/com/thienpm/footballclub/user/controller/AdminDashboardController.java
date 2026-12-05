package com.thienpm.footballclub.user.controller;

import com.thienpm.footballclub.common.response.ApiResponse;
import com.thienpm.footballclub.user.dto.AdminDashboardSummaryResponse;
import com.thienpm.footballclub.user.dto.UserResponse;
import com.thienpm.footballclub.user.service.AdminDashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/dashboard")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminDashboardController {

    private final AdminDashboardService adminDashboardService;

    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<AdminDashboardSummaryResponse>> getSummary() {
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy thống kê Dashboard thành công",
                        adminDashboardService.getSummary()
                )
        );
    }
}
