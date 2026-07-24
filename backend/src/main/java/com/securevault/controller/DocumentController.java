package com.securevault.controller;

import com.securevault.dto.*;
import com.securevault.security.UserPrincipal;
import com.securevault.service.DocumentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/documents")
@RequiredArgsConstructor
public class DocumentController {

    private final DocumentService documentService;

    @PostMapping("/upload")
    public ResponseEntity<ApiResponse<DocumentResponse>> uploadDocument(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "folderId", required = false) Long folderId,
            @AuthenticationPrincipal UserPrincipal principal) throws IOException {
        DocumentResponse response = documentService.uploadDocument(file, principal.getId(), folderId);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Document uploaded and encrypted successfully", response));
    }

    @GetMapping("/my")
    public ResponseEntity<ApiResponse<PageResponse<DocumentResponse>>> getMyDocuments(
            @RequestParam(required = false) Long folderId,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @AuthenticationPrincipal UserPrincipal principal) {
        PageResponse<DocumentResponse> docs = documentService.getUserDocuments(
                principal.getId(), folderId, search, page, size);
        return ResponseEntity.ok(ApiResponse.success("Documents retrieved", docs));
    }

    @GetMapping("/trash")
    public ResponseEntity<ApiResponse<PageResponse<DocumentResponse>>> getTrash(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @AuthenticationPrincipal UserPrincipal principal) {
        PageResponse<DocumentResponse> docs = documentService.getTrash(principal.getId(), page, size);
        return ResponseEntity.ok(ApiResponse.success("Trash retrieved", docs));
    }

    @DeleteMapping("/{documentId}")
    public ResponseEntity<ApiResponse<Void>> moveToTrash(
            @PathVariable Long documentId,
            @AuthenticationPrincipal UserPrincipal principal) {
        documentService.moveToTrash(documentId, principal.getId());
        return ResponseEntity.ok(ApiResponse.success("Document moved to trash"));
    }

    @PostMapping("/{documentId}/restore")
    public ResponseEntity<ApiResponse<Void>> restore(
            @PathVariable Long documentId,
            @AuthenticationPrincipal UserPrincipal principal) {
        documentService.restoreFromTrash(documentId, principal.getId());
        return ResponseEntity.ok(ApiResponse.success("Document restored"));
    }

    @DeleteMapping("/{documentId}/permanent")
    public ResponseEntity<ApiResponse<Void>> permanentDelete(
            @PathVariable Long documentId,
            @AuthenticationPrincipal UserPrincipal principal) throws IOException {
        documentService.permanentlyDelete(documentId, principal.getId());
        return ResponseEntity.ok(ApiResponse.success("Document permanently deleted"));
    }

    @PatchMapping("/{documentId}/folder")
    public ResponseEntity<ApiResponse<Void>> moveToFolder(
            @PathVariable Long documentId,
            @RequestBody Map<String, Long> body,
            @AuthenticationPrincipal UserPrincipal principal) {
        documentService.moveToFolder(documentId, body.get("folderId"), principal.getId());
        return ResponseEntity.ok(ApiResponse.success("Document moved"));
    }

    @PostMapping("/{documentId}/versions")
    public ResponseEntity<ApiResponse<DocumentResponse>> uploadNewVersion(
            @PathVariable Long documentId,
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal UserPrincipal principal) throws IOException {
        DocumentResponse response = documentService.uploadNewVersion(documentId, file, principal.getId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("New version uploaded", response));
    }

    @GetMapping("/{documentId}/versions")
    public ResponseEntity<ApiResponse<List<DocumentVersionResponse>>> getVersionHistory(
            @PathVariable Long documentId,
            @AuthenticationPrincipal UserPrincipal principal) {
        List<DocumentVersionResponse> history = documentService.getVersionHistory(documentId, principal.getId());
        return ResponseEntity.ok(ApiResponse.success("Version history retrieved", history));
    }

    @GetMapping("/{documentId}/versions/{versionNumber}/download")
    public ResponseEntity<byte[]> downloadVersion(
            @PathVariable Long documentId,
            @PathVariable Integer versionNumber,
            @AuthenticationPrincipal UserPrincipal principal) throws IOException {
        var document = documentService.getDocumentById(documentId);
        byte[] bytes = documentService.downloadVersion(documentId, versionNumber, principal.getId());
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(
                document.getContentType() != null ? document.getContentType() : "application/octet-stream"));
        headers.setContentDispositionFormData("attachment",
                "v" + versionNumber + "_" + document.getOriginalFileName());
        headers.setContentLength(bytes.length);
        return ResponseEntity.ok().headers(headers).body(bytes);
    }
}
