package com.securevault.service;

import com.securevault.dto.*;
import com.securevault.entity.AccessLog;
import com.securevault.entity.Document;
import com.securevault.entity.ShareLink;
import com.securevault.exception.InvalidPasscodeException;
import com.securevault.exception.InvalidTokenException;
import com.securevault.exception.RateLimitExceededException;
import com.securevault.exception.ResourceNotFoundException;
import com.securevault.exception.UnauthorizedException;
import com.securevault.repository.AccessLogRepository;
import com.securevault.repository.ShareLinkRepository;
import com.securevault.util.RateLimiterService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ShareLinkService {

    private final ShareLinkRepository shareLinkRepository;
    private final AccessLogRepository accessLogRepository;
    private final DocumentService documentService;
    private final PasswordEncoder passwordEncoder;
    private final RateLimiterService rateLimiterService;

    @Value("${app.share.default-expiry-hours}")
    private int defaultExpiryHours;

    private static final int MAX_ATTEMPTS_PER_MINUTE = 15;

    @Transactional
    public ShareLinkResponse generateShareLink(Long documentId, Long userId, ShareLinkRequest request) {
        Document document = documentService.getDocumentById(documentId);
        if (!document.getUser().getId().equals(userId)) {
            throw new UnauthorizedException("You can only generate links for your own documents");
        }
        int expiryHours = (request.getExpiryHours() != null && request.getExpiryHours() > 0)
                ? request.getExpiryHours() : defaultExpiryHours;

        String passwordHash = null;
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            passwordHash = passwordEncoder.encode(request.getPassword());
        }

        ShareLink shareLink = ShareLink.builder()
                .document(document).token(UUID.randomUUID().toString())
                .expiryTime(LocalDateTime.now().plusHours(expiryHours))
                .accessCount(0).maxAccessCount(request.getMaxAccessCount()).active(true)
                .passwordHash(passwordHash)
                .build();
        shareLink = shareLinkRepository.save(shareLink);
        log.info("Share link generated for document: {} token: {} (protected: {})",
                documentId, shareLink.getToken(), passwordHash != null);
        return mapToResponse(shareLink);
    }

    /** Public, safe-to-expose preview used by the share landing page before any download happens. */
    public ShareLinkInfoResponse getShareLinkInfo(String token, HttpServletRequest httpRequest) {
        guardRateLimit(token, httpRequest);
        ShareLink shareLink = shareLinkRepository.findByToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Share link not found"));

        if (!shareLink.isValid()) {
            String reason = !shareLink.getActive() ? "This link has been deactivated" :
                    shareLink.isExpired() ? "This link has expired" : "This link's access limit has been reached";
            return ShareLinkInfoResponse.builder().valid(false).reason(reason).build();
        }

        Document doc = shareLink.getDocument();
        return ShareLinkInfoResponse.builder()
                .documentName(doc.getOriginalFileName())
                .fileSize(doc.getFileSize())
                .contentType(doc.getContentType())
                .passwordProtected(shareLink.isPasswordProtected())
                .valid(true)
                .build();
    }

    @Transactional
    public ShareLink validateAndGetShareLink(String token, String suppliedPassword, HttpServletRequest httpRequest) {
        guardRateLimit(token, httpRequest);

        ShareLink shareLink = shareLinkRepository.findByToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Share link not found"));
        String ip = getClientIp(httpRequest);
        String userAgent = httpRequest.getHeader("User-Agent");

        if (!shareLink.isValid()) {
            String reason = !shareLink.getActive() ? "Link has been deactivated" :
                    shareLink.isExpired() ? "Link has expired" : "Access limit reached";
            logAccess(shareLink, AccessLog.AccessStatus.FAILED, ip, userAgent, reason);
            throw new InvalidTokenException(reason);
        }

        if (shareLink.isPasswordProtected()) {
            if (suppliedPassword == null || !passwordEncoder.matches(suppliedPassword, shareLink.getPasswordHash())) {
                logAccess(shareLink, AccessLog.AccessStatus.FAILED, ip, userAgent, "Incorrect or missing passcode");
                throw new InvalidPasscodeException("This link requires the correct passcode");
            }
        }

        shareLink.setAccessCount(shareLink.getAccessCount() + 1);
        shareLinkRepository.save(shareLink);
        logAccess(shareLink, AccessLog.AccessStatus.SUCCESS, ip, userAgent, null);
        return shareLink;
    }

    public List<ShareLinkResponse> getDocumentShareLinks(Long documentId, Long userId) {
        Document document = documentService.getDocumentById(documentId);
        if (!document.getUser().getId().equals(userId)) throw new UnauthorizedException("Access denied");
        return shareLinkRepository.findByDocumentIdOrderByCreatedAtDesc(documentId)
                .stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public List<ShareLinkResponse> getUserShareLinks(Long userId) {
        return shareLinkRepository.findByDocumentUserIdOrderByCreatedAtDesc(userId)
                .stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional
    public void deactivateShareLink(Long linkId, Long userId) {
        ShareLink shareLink = shareLinkRepository.findById(linkId)
                .orElseThrow(() -> new ResourceNotFoundException("Share link not found"));
        if (!shareLink.getDocument().getUser().getId().equals(userId)) throw new UnauthorizedException("Access denied");
        shareLink.setActive(false);
        shareLinkRepository.save(shareLink);
    }

    public List<AccessLogResponse> getAccessLogs(Long linkId) {
        return accessLogRepository.findByShareLinkIdOrderByAccessedAtDesc(linkId)
                .stream().map(this::mapLogToResponse).collect(Collectors.toList());
    }

    public DashboardStats getDashboardStats(Long userId, long folderCount, long trashedCount) {
        long totalDocs = documentService.countUserDocuments(userId);
        long totalLinks = shareLinkRepository.findByDocumentUserIdOrderByCreatedAtDesc(userId).size();
        long activeLinks = shareLinkRepository.countActiveByUserId(userId);
        long successAccess = accessLogRepository.countSuccessfulAccessByUserId(userId);
        return DashboardStats.builder().totalDocuments(totalDocs).totalShareLinks(totalLinks)
                .activeShareLinks(activeLinks).totalSuccessfulAccesses(successAccess)
                .totalFolders(folderCount).trashedDocuments(trashedCount).build();
    }

    @Scheduled(fixedRate = 3600000)
    @Transactional
    public void cleanupExpiredLinks() {
        int count = shareLinkRepository.deactivateExpiredLinks(LocalDateTime.now());
        if (count > 0) log.info("Deactivated {} expired share links", count);
    }

    private void guardRateLimit(String token, HttpServletRequest httpRequest) {
        String key = getClientIp(httpRequest) + ":" + token;
        if (!rateLimiterService.tryAcquire(key, MAX_ATTEMPTS_PER_MINUTE)) {
            log.warn("Rate limit exceeded for share token access from key: {}", key);
            throw new RateLimitExceededException("Too many attempts - please wait a minute and try again");
        }
    }

    private void logAccess(ShareLink link, AccessLog.AccessStatus status, String ip, String ua, String reason) {
        accessLogRepository.save(AccessLog.builder().shareLink(link).status(status).ipAddress(ip)
                .userAgent(ua != null && ua.length() > 500 ? ua.substring(0, 500) : ua).reason(reason).build());
    }

    private String getClientIp(HttpServletRequest request) {
        String xff = request.getHeader("X-Forwarded-For");
        return (xff != null && !xff.isEmpty()) ? xff.split(",")[0].trim() : request.getRemoteAddr();
    }

    public ShareLinkResponse mapToResponse(ShareLink sl) {
        return ShareLinkResponse.builder().id(sl.getId()).token(sl.getToken())
                .shareUrl("http://localhost:3000/s/" + sl.getToken())
                .expiryTime(sl.getExpiryTime()).createdAt(sl.getCreatedAt())
                .accessCount(sl.getAccessCount()).maxAccessCount(sl.getMaxAccessCount())
                .active(sl.getActive()).expired(sl.isExpired()).valid(sl.isValid())
                .passwordProtected(sl.isPasswordProtected())
                .documentId(sl.getDocument().getId()).documentName(sl.getDocument().getOriginalFileName()).build();
    }

    private AccessLogResponse mapLogToResponse(AccessLog log) {
        return AccessLogResponse.builder().id(log.getId()).accessedAt(log.getAccessedAt())
                .status(log.getStatus().name()).ipAddress(log.getIpAddress()).reason(log.getReason())
                .shareLinkId(log.getShareLink().getId())
                .documentName(log.getShareLink().getDocument().getOriginalFileName())
                .token(log.getShareLink().getToken()).build();
    }
}
