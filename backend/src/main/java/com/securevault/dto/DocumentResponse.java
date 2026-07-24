package com.securevault.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class DocumentResponse {
    private Long id;
    private String fileName;
    private String originalFileName;
    private String contentType;
    private Long fileSize;
    private LocalDateTime uploadTime;
    private LocalDateTime updatedAt;
    private Long userId;
    private String userName;
    private int shareLinksCount;
    private Integer currentVersion;
    private Long folderId;
    private String folderName;
    private String checksum;
}
