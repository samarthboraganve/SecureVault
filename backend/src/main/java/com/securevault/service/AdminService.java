package com.securevault.service;

import com.securevault.dto.AdminUserResponse;
import com.securevault.dto.DocumentResponse;
import com.securevault.dto.PageResponse;
import com.securevault.entity.Document;
import com.securevault.entity.User;
import com.securevault.exception.BadRequestException;
import com.securevault.exception.ResourceNotFoundException;
import com.securevault.repository.DocumentRepository;
import com.securevault.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AdminService {

    private final UserRepository userRepository;
    private final DocumentRepository documentRepository;

    public List<AdminUserResponse> getAllUsers() {
        return userRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(u -> AdminUserResponse.builder()
                        .id(u.getId())
                        .name(u.getName())
                        .email(u.getEmail())
                        .role(u.getRole().name())
                        .enabled(u.getEnabled())
                        .createdAt(u.getCreatedAt())
                        .documentCount(documentRepository.countByUserId(u.getId()))
                        .build())
                .collect(Collectors.toList());
    }

    public PageResponse<DocumentResponse> getAllDocuments(int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Document> docs = documentRepository.findAllForAdmin(pageable);
        return PageResponse.from(docs.map(d -> DocumentResponse.builder()
                .id(d.getId())
                .fileName(d.getFileName())
                .originalFileName(d.getOriginalFileName())
                .contentType(d.getContentType())
                .fileSize(d.getFileSize())
                .uploadTime(d.getUploadTime())
                .updatedAt(d.getUpdatedAt())
                .userId(d.getUser().getId())
                .userName(d.getUser().getName())
                .shareLinksCount(d.getShareLinks() != null ? d.getShareLinks().size() : 0)
                .currentVersion(d.getCurrentVersion())
                .folderId(d.getFolder() != null ? d.getFolder().getId() : null)
                .folderName(d.getFolder() != null ? d.getFolder().getName() : null)
                .checksum(d.getChecksum())
                .build()));
    }

    @Transactional
    public AdminUserResponse setUserEnabled(Long userId, boolean enabled, Long requestingAdminId) {
        if (userId.equals(requestingAdminId) && !enabled) {
            throw new BadRequestException("You cannot disable your own admin account");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        user.setEnabled(enabled);
        user = userRepository.save(user);
        return AdminUserResponse.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole().name())
                .enabled(user.getEnabled())
                .createdAt(user.getCreatedAt())
                .documentCount(documentRepository.countByUserId(user.getId()))
                .build();
    }
}
