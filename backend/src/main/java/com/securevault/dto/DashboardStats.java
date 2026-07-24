package com.securevault.dto;

import lombok.*;

@Data @AllArgsConstructor @NoArgsConstructor @Builder
public class DashboardStats {
    private long totalDocuments;
    private long totalShareLinks;
    private long activeShareLinks;
    private long totalSuccessfulAccesses;
    private long totalFolders;
    private long trashedDocuments;
}
