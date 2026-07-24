package com.securevault.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class AdminUserResponse {
    private Long id;
    private String name;
    private String email;
    private String role;
    private Boolean enabled;
    private LocalDateTime createdAt;
    private long documentCount;
}
