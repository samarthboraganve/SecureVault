package com.securevault.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Data @AllArgsConstructor @NoArgsConstructor
public class FolderRequest {
    @NotBlank(message = "Folder name is required")
    @Size(max = 100)
    private String name;
}
