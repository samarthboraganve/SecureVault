package com.securevault.controller;

import com.securevault.dto.*;
import com.securevault.entity.Document;
import com.securevault.entity.ShareLink;
import com.securevault.exception.UnauthorizedException;
import com.securevault.security.UserPrincipal;
import com.securevault.service.DocumentService;
import com.securevault.service.ShareLinkService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.List;

@RestController
@RequiredArgsConstructor
public class ShareController {

    private final ShareLinkService shareLinkService;
    private final DocumentService documentService;

    @PostMapping("/api/share/{documentId}")
    public ResponseEntity<ApiResponse<ShareLinkResponse>> generateShareLink(
            @PathVariable Long documentId,
            @RequestBody(required = false) ShareLinkRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        if (request == null) request = new ShareLinkRequest();
        ShareLinkResponse response = shareLinkService.generateShareLink(documentId, principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Share link generated successfully", response));
    }

    @GetMapping("/api/share/document/{documentId}")
    public ResponseEntity<ApiResponse<List<ShareLinkResponse>>> getDocumentShareLinks(
            @PathVariable Long documentId, @AuthenticationPrincipal UserPrincipal principal) {
        List<ShareLinkResponse> links = shareLinkService.getDocumentShareLinks(documentId, principal.getId());
        return ResponseEntity.ok(ApiResponse.success("Share links retrieved", links));
    }

    @GetMapping("/api/share/my-links")
    public ResponseEntity<ApiResponse<List<ShareLinkResponse>>> getMyShareLinks(
            @AuthenticationPrincipal UserPrincipal principal) {
        List<ShareLinkResponse> links = shareLinkService.getUserShareLinks(principal.getId());
        return ResponseEntity.ok(ApiResponse.success("Share links retrieved", links));
    }

    @DeleteMapping("/api/share/{linkId}/deactivate")
    public ResponseEntity<ApiResponse<Void>> deactivateShareLink(
            @PathVariable Long linkId, @AuthenticationPrincipal UserPrincipal principal) {
        shareLinkService.deactivateShareLink(linkId, principal.getId());
        return ResponseEntity.ok(ApiResponse.success("Share link deactivated"));
    }

    /** Public, no-auth preview so the frontend share page knows whether to show a passcode prompt. */
    @GetMapping("/api/share/{token}/info")
    public ResponseEntity<ApiResponse<ShareLinkInfoResponse>> getShareLinkInfo(
            @PathVariable String token, HttpServletRequest httpRequest) {
        ShareLinkInfoResponse info = shareLinkService.getShareLinkInfo(token, httpRequest);
        return ResponseEntity.ok(ApiResponse.success("Link info retrieved", info));
    }

    @GetMapping("/api/download/{token}")
    public ResponseEntity<byte[]> downloadFile(
            @PathVariable String token,
            @RequestParam(required = false) String password,
            HttpServletRequest httpRequest) throws IOException {
        ShareLink shareLink = shareLinkService.validateAndGetShareLink(token, password, httpRequest);
        Document document = shareLink.getDocument();
        byte[] fileBytes = documentService.downloadDocument(document);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(
                document.getContentType() != null ? document.getContentType() : "application/octet-stream"));
        headers.setContentDispositionFormData("attachment", document.getOriginalFileName());
        headers.setContentLength(fileBytes.length);
        return ResponseEntity.ok().headers(headers).body(fileBytes);
    }

    @GetMapping("/api/share/{linkId}/logs")
    public ResponseEntity<ApiResponse<List<AccessLogResponse>>> getAccessLogs(
            @PathVariable Long linkId, @AuthenticationPrincipal UserPrincipal principal) {
        boolean owned = shareLinkService.getUserShareLinks(principal.getId())
                .stream().anyMatch(l -> l.getId().equals(linkId));
        if (!owned) throw new UnauthorizedException("Access denied");
        List<AccessLogResponse> logs = shareLinkService.getAccessLogs(linkId);
        return ResponseEntity.ok(ApiResponse.success("Access logs retrieved", logs));
    }
}
