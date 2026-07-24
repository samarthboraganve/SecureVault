package com.securevault.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class DocumentVersionResponse {
    private Integer versionNumber;
    private Long fileSize;
    private String contentType;
    private String checksum;
    private LocalDateTime timestamp;
    private boolean current;
}
