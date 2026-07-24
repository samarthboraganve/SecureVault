package com.securevault.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class FolderResponse {
    private Long id;
    private String name;
    private LocalDateTime createdAt;
    private long documentCount;
}
