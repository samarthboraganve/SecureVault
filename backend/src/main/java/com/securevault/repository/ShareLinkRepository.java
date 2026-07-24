package com.securevault.repository;

import com.securevault.entity.ShareLink;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ShareLinkRepository extends JpaRepository<ShareLink, Long> {
    Optional<ShareLink> findByToken(String token);
    List<ShareLink> findByDocumentIdOrderByCreatedAtDesc(Long documentId);
    List<ShareLink> findByDocumentUserIdOrderByCreatedAtDesc(Long userId);

    @Modifying
    @Transactional
    @Query("UPDATE ShareLink sl SET sl.active = false WHERE sl.expiryTime < :now AND sl.active = true")
    int deactivateExpiredLinks(LocalDateTime now);

    @Query("SELECT COUNT(sl) FROM ShareLink sl WHERE sl.document.user.id = :userId AND sl.active = true")
    long countActiveByUserId(Long userId);
}
