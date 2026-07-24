package com.securevault.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "documents")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Document {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "folder_id")
    private Folder folder;

    /** Logical/display name of the document (kept stable across versions). */
    @Column(nullable = false)
    private String originalFileName;

    /** Storage name of the CURRENT version's ciphertext on disk. */
    @Column(nullable = false)
    private String fileName;

    /** Path to the CURRENT version's ciphertext on disk. */
    @Column(nullable = false)
    private String filePath;

    @Column(nullable = false)
    private String contentType;

    @Column(nullable = false)
    private Long fileSize;

    /** Base64-encoded AES-GCM IV used to encrypt the current version. */
    @Column(nullable = false)
    private String encryptionIv;

    /** SHA-256 checksum (hex) of the current version's plaintext, for integrity checks. */
    @Column(length = 64)
    private String checksum;

    @Column(nullable = false)
    @Builder.Default
    private Integer currentVersion = 1;

    @Column(nullable = false)
    @Builder.Default
    private Boolean deleted = false;

    private LocalDateTime deletedAt;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime uploadTime;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "document", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<ShareLink> shareLinks;

    @OneToMany(mappedBy = "document", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<DocumentVersion> previousVersions;
}
