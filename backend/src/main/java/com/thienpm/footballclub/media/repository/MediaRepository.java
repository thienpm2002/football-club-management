package com.thienpm.footballclub.media.repository;

import com.thienpm.footballclub.media.entity.Media;
import com.thienpm.footballclub.media.enums.ModerationStatus;
import com.thienpm.footballclub.media.enums.UploadStatus;
import com.thienpm.footballclub.storage.MediaKind;
import com.thienpm.footballclub.storage.StorageVisibility;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface MediaRepository
        extends JpaRepository<Media, Long>, JpaSpecificationExecutor<Media> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT m FROM Media m WHERE m.id = :id")
    Optional<Media> findByIdForUpdate(@Param("id") Long id);

    long countByUploadedBy_IdAndUploadStatus(Long userId, UploadStatus uploadStatus);

    /** Bỏ cờ trang chủ ở mọi ảnh khác (chỉ có một ảnh trang chủ). */
    @Modifying(flushAutomatically = true)
    @Query("UPDATE Media m SET m.homeHero = false WHERE m.homeHero = true AND m.id <> :keepId")
    int clearHomeHeroExcept(@Param("keepId") Long keepId);

    Optional<Media> findFirstByHomeHeroTrueAndMediaTypeAndVisibilityAndModerationStatusAndUploadStatusOrderByIdDesc(
            MediaKind mediaType,
            StorageVisibility visibility,
            ModerationStatus moderationStatus,
            UploadStatus uploadStatus
    );

}
