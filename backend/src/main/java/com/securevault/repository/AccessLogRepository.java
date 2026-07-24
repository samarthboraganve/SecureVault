package com.securevault.repository;

import com.securevault.entity.AccessLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface AccessLogRepository extends JpaRepository<AccessLog, Long> {
    List<AccessLog> findByShareLinkIdOrderByAccessedAtDesc(Long shareLinkId);

    @Query("SELECT COUNT(al) FROM AccessLog al WHERE al.shareLink.document.user.id = :userId AND al.status = 'SUCCESS'")
    long countSuccessfulAccessByUserId(Long userId);

    @Query("SELECT al FROM AccessLog al WHERE al.shareLink.document.user.id = :userId ORDER BY al.accessedAt DESC")
    List<AccessLog> findByUserIdOrderByAccessedAtDesc(Long userId);
}
