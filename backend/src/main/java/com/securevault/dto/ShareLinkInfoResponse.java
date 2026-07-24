package com.securevault.dto;

import lombok.*;

/** Public, pre-download preview of a share link - safe to expose with no auth. */
@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class ShareLinkInfoResponse {
    private String documentName;
    private Long fileSize;
    private String contentType;
    private boolean passwordProtected;
    private boolean valid;
    private String reason; // populated when !valid
}
