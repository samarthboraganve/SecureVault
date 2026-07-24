package com.securevault.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class ShareLinkResponse {
    private Long id;
    private String token;
    private String shareUrl;
    private LocalDateTime expiryTime;
    private LocalDateTime createdAt;
    private Integer accessCount;
    private Integer maxAccessCount;
    private Boolean active;
    private Boolean expired;
    private Boolean valid;
    private Boolean passwordProtected;
    private Long documentId;
    private String documentName;
}
