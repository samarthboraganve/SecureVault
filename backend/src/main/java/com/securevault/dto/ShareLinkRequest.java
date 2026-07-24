package com.securevault.dto;

import lombok.*;

@Data @AllArgsConstructor @NoArgsConstructor
public class ShareLinkRequest {
    private Integer expiryHours = 24;
    private Integer maxAccessCount; // null = unlimited
    private String password;        // optional passcode; null/blank = no password
}
