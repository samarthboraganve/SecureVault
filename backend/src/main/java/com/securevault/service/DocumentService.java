package com.securevault.service;

import com.securevault.dto.DocumentResponse;
import com.securevault.dto.DocumentVersionResponse;
import com.securevault.dto.PageResponse;
import com.securevault.entity.Document;
import com.securevault.entity.DocumentVersion;
import com.securevault.entity.Folder;
import com.securevault.entity.User;
import com.securevault.exception.BadRequestException;
import com.securevault.exception.ResourceNotFoundException;
import com.securevault.exception.UnauthorizedException;
import com.securevault.repository.DocumentRepository;
import com.securevault.repository.DocumentVersionRepository;
import com.securevault.repository.FolderRepository;
import com.securevault.repository.UserRepository;
import com.securevault.util.FileEncryptionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final DocumentVersionRepository documentVersionRepository;
    private final FolderRepository folderRepository;
    private final UserRepository userRepository;
    private final FileEncryptionService encryptionService;

    @Value("${app.file.upload-dir}")
    private String uploadDir;

    @Value("${app.trash.retention-days}")
    private int trashRetentionDays;

    private static final long MAX_FILE_SIZE = 50L * 1024 * 1024;

    @Transactional
    public DocumentResponse uploadDocument(MultipartFile file, Long userId, Long folderId) throws IOException {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (file.isEmpty()) throw new IllegalArgumentException("File cannot be empty");
        if (file.getSize() > MAX_FILE_SIZE) throw new IllegalArgumentException("File size exceeds 50MB limit");

        Folder folder = null;
        if (folderId != null) {
            folder = folderRepository.findByIdAndUserId(folderId, userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Folder not found"));
        }

        StoredFile stored = storeEncrypted(file);

        Document document = Document.builder()
                .user(user)
                .folder(folder)
                .originalFileName(file.getOriginalFilename())
                .fileName(stored.storedName)
                .filePath(stored.path.toString())
                .contentType(file.getContentType() != null ? file.getContentType() : "application/octet-stream")
                .fileSize(file.getSize())
                .encryptionIv(stored.iv)
                .checksum(stored.checksum)
                .currentVersion(1)
                .deleted(false)
                .build();

        document = documentRepository.save(document);
        log.info("Document uploaded (encrypted at rest): {} by user: {}", document.getOriginalFileName(), user.getEmail());

        return mapToResponse(document);
    }

    @Transactional
    public DocumentResponse uploadNewVersion(Long documentId, MultipartFile file, Long userId) throws IOException {
        Document document = getDocumentById(documentId);
        assertOwner(document, userId);
        if (Boolean.TRUE.equals(document.getDeleted())) {
            throw new BadRequestException("Cannot version a document that is in the trash");
        }
        if (file.isEmpty()) throw new IllegalArgumentException("File cannot be empty");
        if (file.getSize() > MAX_FILE_SIZE) throw new IllegalArgumentException("File size exceeds 50MB limit");

        // Archive current state as a version row (files on disk are left untouched).
        DocumentVersion archived = DocumentVersion.builder()
                .document(document)
                .versionNumber(document.getCurrentVersion())
                .fileName(document.getFileName())
                .filePath(document.getFilePath())
                .contentType(document.getContentType())
                .fileSize(document.getFileSize())
                .encryptionIv(document.getEncryptionIv())
                .checksum(document.getChecksum())
                .build();
        documentVersionRepository.save(archived);

        StoredFile stored = storeEncrypted(file);

        document.setFileName(stored.storedName);
        document.setFilePath(stored.path.toString());
        document.setContentType(file.getContentType() != null ? file.getContentType() : "application/octet-stream");
        document.setFileSize(file.getSize());
        document.setEncryptionIv(stored.iv);
        document.setChecksum(stored.checksum);
        document.setCurrentVersion(document.getCurrentVersion() + 1);

        document = documentRepository.save(document);
        log.info("New version ({}) uploaded for document {} by userId {}", document.getCurrentVersion(), documentId, userId);

        return mapToResponse(document);
    }

    public List<DocumentVersionResponse> getVersionHistory(Long documentId, Long userId) {
        Document document = getDocumentById(documentId);
        assertOwner(document, userId);

        List<DocumentVersionResponse> history = documentVersionRepository
                .findByDocumentIdOrderByVersionNumberDesc(documentId).stream()
                .map(v -> DocumentVersionResponse.builder()
                        .versionNumber(v.getVersionNumber())
                        .fileSize(v.getFileSize())
                        .contentType(v.getContentType())
                        .checksum(v.getChecksum())
                        .timestamp(v.getArchivedAt())
                        .current(false)
                        .build())
                .collect(Collectors.toList());

        history.add(0, DocumentVersionResponse.builder()
                .versionNumber(document.getCurrentVersion())
                .fileSize(document.getFileSize())
                .contentType(document.getContentType())
                .checksum(document.getChecksum())
                .timestamp(document.getUpdatedAt() != null ? document.getUpdatedAt() : document.getUploadTime())
                .current(true)
                .build());

        return history;
    }

    public byte[] downloadVersion(Long documentId, Integer versionNumber, Long userId) throws IOException {
        Document document = getDocumentById(documentId);
        assertOwner(document, userId);

        if (versionNumber == null || versionNumber.equals(document.getCurrentVersion())) {
            return readAndDecrypt(document.getFilePath(), document.getEncryptionIv());
        }

        DocumentVersion version = documentVersionRepository
                .findByDocumentIdAndVersionNumber(documentId, versionNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Version not found"));
        return readAndDecrypt(version.getFilePath(), version.getEncryptionIv());
    }

    public PageResponse<DocumentResponse> getUserDocuments(Long userId, Long folderId, String search, int page, int size) {
        // The repository query already declares its own ORDER BY, so the Pageable
        // here is intentionally unsorted to avoid a duplicate ORDER BY clause.
        Pageable pageable = PageRequest.of(page, size);
        String normalizedSearch = (search != null && !search.isBlank()) ? search.trim() : null;
        Page<Document> results = documentRepository.search(userId, folderId, normalizedSearch, pageable);
        return PageResponse.from(results.map(this::mapToResponse));
    }

    public PageResponse<DocumentResponse> getTrash(Long userId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Document> results = documentRepository.findByUserIdAndDeletedTrueOrderByDeletedAtDesc(userId, pageable);
        return PageResponse.from(results.map(this::mapToResponse));
    }

    public Document getDocumentById(Long documentId) {
        return documentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found with id: " + documentId));
    }

    @Transactional
    public void moveToTrash(Long documentId, Long userId) {
        Document document = getDocumentById(documentId);
        assertOwner(document, userId);
        document.setDeleted(true);
        document.setDeletedAt(LocalDateTime.now());
        documentRepository.save(document);
        log.info("Document moved to trash: {} by userId: {}", document.getOriginalFileName(), userId);
    }

    @Transactional
    public void restoreFromTrash(Long documentId, Long userId) {
        Document document = getDocumentById(documentId);
        assertOwner(document, userId);
        document.setDeleted(false);
        document.setDeletedAt(null);
        documentRepository.save(document);
        log.info("Document restored from trash: {} by userId: {}", document.getOriginalFileName(), userId);
    }

    @Transactional
    public void permanentlyDelete(Long documentId, Long userId) throws IOException {
        Document document = getDocumentById(documentId);
        assertOwner(document, userId);
        deleteFilesForDocument(document);
        documentRepository.delete(document);
        log.info("Document permanently deleted: {} by userId: {}", document.getOriginalFileName(), userId);
    }

    @Transactional
    public void moveToFolder(Long documentId, Long folderId, Long userId) {
        Document document = getDocumentById(documentId);
        assertOwner(document, userId);
        if (folderId == null) {
            document.setFolder(null);
        } else {
            Folder folder = folderRepository.findByIdAndUserId(folderId, userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Folder not found"));
            document.setFolder(folder);
        }
        documentRepository.save(document);
    }

    public byte[] downloadDocument(Document document) throws IOException {
        return readAndDecrypt(document.getFilePath(), document.getEncryptionIv());
    }

    public long countUserDocuments(Long userId) {
        return documentRepository.countByUserId(userId);
    }

    public long countTrashedDocuments(Long userId) {
        return documentRepository.countTrashedByUserId(userId);
    }

    /** Scheduled purge of anything sitting in the trash past the retention window. */
    @org.springframework.scheduling.annotation.Scheduled(fixedRate = 21_600_000) // every 6 hours
    @Transactional
    public void purgeOldTrash() {
        LocalDateTime cutoff = LocalDateTime.now().minusDays(trashRetentionDays);
        List<Document> stale = documentRepository.findTrashOlderThan(cutoff);
        for (Document doc : stale) {
            try {
                deleteFilesForDocument(doc);
                documentRepository.delete(doc);
            } catch (IOException e) {
                log.warn("Failed to purge trashed document {}: {}", doc.getId(), e.getMessage());
            }
        }
        if (!stale.isEmpty()) log.info("Purged {} document(s) from trash past {}-day retention", stale.size(), trashRetentionDays);
    }

    // ---- internal helpers ----

    private void assertOwner(Document document, Long userId) {
        if (!document.getUser().getId().equals(userId)) {
            throw new UnauthorizedException("You don't have permission to access this document");
        }
    }

    private void deleteFilesForDocument(Document document) throws IOException {
        Path current = Paths.get(document.getFilePath());
        if (Files.exists(current)) Files.delete(current);

        for (DocumentVersion v : documentVersionRepository.findByDocumentIdOrderByVersionNumberDesc(document.getId())) {
            Path p = Paths.get(v.getFilePath());
            if (Files.exists(p)) Files.delete(p);
        }
    }

    private byte[] readAndDecrypt(String filePath, String iv) throws IOException {
        Path path = Paths.get(filePath);
        if (!Files.exists(path)) {
            throw new ResourceNotFoundException("Physical file not found on disk");
        }
        byte[] ciphertext = Files.readAllBytes(path);
        return encryptionService.decrypt(ciphertext, iv);
    }

    private StoredFile storeEncrypted(MultipartFile file) throws IOException {
        Path uploadPath = Paths.get(uploadDir);
        if (!Files.exists(uploadPath)) Files.createDirectories(uploadPath);

        String originalFileName = file.getOriginalFilename();
        String extension = getFileExtension(originalFileName);
        String uniqueFileName = UUID.randomUUID() + "_" +
                LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss")) + extension + ".enc";

        byte[] plaintext = file.getBytes();
        String checksum = encryptionService.sha256Hex(plaintext);
        String iv = encryptionService.generateIv();
        byte[] ciphertext = encryptionService.encrypt(plaintext, iv);

        Path filePath = uploadPath.resolve(uniqueFileName);
        Files.write(filePath, ciphertext, StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING);

        return new StoredFile(uniqueFileName, filePath, iv, checksum);
    }

    private DocumentResponse mapToResponse(Document doc) {
        return DocumentResponse.builder()
                .id(doc.getId())
                .fileName(doc.getFileName())
                .originalFileName(doc.getOriginalFileName())
                .contentType(doc.getContentType())
                .fileSize(doc.getFileSize())
                .uploadTime(doc.getUploadTime())
                .updatedAt(doc.getUpdatedAt())
                .userId(doc.getUser().getId())
                .userName(doc.getUser().getName())
                .shareLinksCount(doc.getShareLinks() != null ? doc.getShareLinks().size() : 0)
                .currentVersion(doc.getCurrentVersion())
                .folderId(doc.getFolder() != null ? doc.getFolder().getId() : null)
                .folderName(doc.getFolder() != null ? doc.getFolder().getName() : null)
                .checksum(doc.getChecksum())
                .build();
    }

    private String getFileExtension(String fileName) {
        if (fileName == null || !fileName.contains(".")) return "";
        return fileName.substring(fileName.lastIndexOf("."));
    }

    private record StoredFile(String storedName, Path path, String iv, String checksum) {}
}
