package com.securevault.controller;

import com.securevault.dto.ApiResponse;
import com.securevault.dto.FolderRequest;
import com.securevault.dto.FolderResponse;
import com.securevault.security.UserPrincipal;
import com.securevault.service.FolderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/folders")
@RequiredArgsConstructor
public class FolderController {

    private final FolderService folderService;

    @PostMapping
    public ResponseEntity<ApiResponse<FolderResponse>> create(
            @Valid @RequestBody FolderRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        FolderResponse response = folderService.createFolder(request, principal.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Folder created", response));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<FolderResponse>>> getMine(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success("Folders retrieved", folderService.getUserFolders(principal.getId())));
    }

    @PutMapping("/{folderId}")
    public ResponseEntity<ApiResponse<FolderResponse>> rename(
            @PathVariable Long folderId,
            @Valid @RequestBody FolderRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        FolderResponse response = folderService.renameFolder(folderId, request, principal.getId());
        return ResponseEntity.ok(ApiResponse.success("Folder renamed", response));
    }

    @DeleteMapping("/{folderId}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @PathVariable Long folderId,
            @AuthenticationPrincipal UserPrincipal principal) {
        folderService.deleteFolder(folderId, principal.getId());
        return ResponseEntity.ok(ApiResponse.success("Folder deleted"));
    }
}
