package com.securevault.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class AccessLogResponse {
    private Long id;
    private LocalDateTime accessedAt;
    private String status;
    private String ipAddress;
    private String reason;
    private Long shareLinkId;
    private String documentName;
    private String token;
}
