package com.securevault.repository;

import com.securevault.entity.Document;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface DocumentRepository extends JpaRepository<Document, Long> {

    List<Document> findByUserIdOrderByUploadTimeDesc(Long userId);

    @Query("SELECT d FROM Document d LEFT JOIN d.folder f WHERE d.user.id = :userId AND d.deleted = false " +
           "AND (:folderId IS NULL OR f.id = :folderId) " +
           "AND (:search IS NULL OR LOWER(d.originalFileName) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY d.uploadTime DESC")
    Page<Document> search(@Param("userId") Long userId, @Param("folderId") Long folderId,
                           @Param("search") String search, Pageable pageable);

    Page<Document> findByUserIdAndDeletedTrueOrderByDeletedAtDesc(Long userId, Pageable pageable);

    @Query("SELECT COUNT(d) FROM Document d WHERE d.user.id = :userId AND d.deleted = false")
    long countByUserId(Long userId);

    @Query("SELECT COUNT(d) FROM Document d WHERE d.user.id = :userId AND d.deleted = true")
    long countTrashedByUserId(Long userId);

    @Query("SELECT d FROM Document d WHERE d.deleted = true AND d.deletedAt < :cutoff")
    List<Document> findTrashOlderThan(@Param("cutoff") LocalDateTime cutoff);

    @Query("SELECT d FROM Document d ORDER BY d.uploadTime DESC")
    Page<Document> findAllForAdmin(Pageable pageable);

    long countByDeletedFalse();
}
