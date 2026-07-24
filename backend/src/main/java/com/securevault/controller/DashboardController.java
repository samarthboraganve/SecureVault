package com.securevault.controller;

import com.securevault.dto.ApiResponse;
import com.securevault.dto.DashboardStats;
import com.securevault.repository.FolderRepository;
import com.securevault.security.UserPrincipal;
import com.securevault.service.DocumentService;
import com.securevault.service.ShareLinkService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final ShareLinkService shareLinkService;
    private final DocumentService documentService;
    private final FolderRepository folderRepository;

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<DashboardStats>> getStats(
            @AuthenticationPrincipal UserPrincipal principal) {
        long folderCount = folderRepository.findByUserIdOrderByNameAsc(principal.getId()).size();
        long trashedCount = documentService.countTrashedDocuments(principal.getId());
        DashboardStats stats = shareLinkService.getDashboardStats(principal.getId(), folderCount, trashedCount);
        return ResponseEntity.ok(ApiResponse.success("Stats retrieved", stats));
    }
}
