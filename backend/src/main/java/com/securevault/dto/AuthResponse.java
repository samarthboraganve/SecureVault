package com.securevault.dto;

import lombok.*;

@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class AuthResponse {
    private String token;
    private String refreshToken;
    private String email;
    private String name;
    private Long userId;
    private String role;
    private String message;
}
