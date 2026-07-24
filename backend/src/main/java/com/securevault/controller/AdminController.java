package com.securevault.controller;

import com.securevault.dto.AdminUserResponse;
import com.securevault.dto.ApiResponse;
import com.securevault.dto.DocumentResponse;
import com.securevault.dto.PageResponse;
import com.securevault.security.UserPrincipal;
import com.securevault.service.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<AdminUserResponse>>> getUsers() {
        return ResponseEntity.ok(ApiResponse.success("Users retrieved", adminService.getAllUsers()));
    }

    @GetMapping("/documents")
    public ResponseEntity<ApiResponse<PageResponse<DocumentResponse>>> getDocuments(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success("Documents retrieved", adminService.getAllDocuments(page, size)));
    }

    @PatchMapping("/users/{userId}/status")
    public ResponseEntity<ApiResponse<AdminUserResponse>> setEnabled(
            @PathVariable Long userId,
            @RequestBody Map<String, Boolean> body,
            @AuthenticationPrincipal UserPrincipal principal) {
        boolean enabled = Boolean.TRUE.equals(body.get("enabled"));
        AdminUserResponse response = adminService.setUserEnabled(userId, enabled, principal.getId());
        return ResponseEntity.ok(ApiResponse.success("User status updated", response));
    }
}
