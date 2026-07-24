package com.securevault.service;

import com.securevault.dto.FolderRequest;
import com.securevault.dto.FolderResponse;
import com.securevault.entity.Folder;
import com.securevault.entity.User;
import com.securevault.exception.ResourceNotFoundException;
import com.securevault.repository.DocumentRepository;
import com.securevault.repository.FolderRepository;
import com.securevault.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FolderService {

    private final FolderRepository folderRepository;
    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;

    @Transactional
    public FolderResponse createFolder(FolderRequest request, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Folder folder = Folder.builder().user(user).name(request.getName().trim()).build();
        folder = folderRepository.save(folder);
        return mapToResponse(folder);
    }

    @Transactional(readOnly = true)
    public List<FolderResponse> getUserFolders(Long userId) {
        return folderRepository.findByUserIdOrderByNameAsc(userId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public FolderResponse renameFolder(Long folderId, FolderRequest request, Long userId) {
        Folder folder = folderRepository.findByIdAndUserId(folderId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Folder not found"));
        folder.setName(request.getName().trim());
        folder = folderRepository.save(folder);
        return mapToResponse(folder);
    }

    @Transactional
    public void deleteFolder(Long folderId, Long userId) {
        Folder folder = folderRepository.findByIdAndUserId(folderId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Folder not found"));
        // Documents inside simply become uncategorized rather than being deleted.
        if (folder.getDocuments() != null) {
            folder.getDocuments().forEach(d -> d.setFolder(null));
        }
        folderRepository.delete(folder);
    }

    private FolderResponse mapToResponse(Folder folder) {
        long count = folder.getDocuments() != null
                ? folder.getDocuments().stream().filter(d -> !Boolean.TRUE.equals(d.getDeleted())).count()
                : 0;
        return FolderResponse.builder()
                .id(folder.getId())
                .name(folder.getName())
                .createdAt(folder.getCreatedAt())
                .documentCount(count)
                .build();
    }
}
