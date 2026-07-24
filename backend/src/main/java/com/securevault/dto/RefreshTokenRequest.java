package com.securevault.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Data @AllArgsConstructor @NoArgsConstructor
public class RefreshTokenRequest {
    @NotBlank
    private String refreshToken;
}
