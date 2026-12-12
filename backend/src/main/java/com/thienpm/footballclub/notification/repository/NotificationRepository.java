package com.thienpm.footballclub.notification.repository;

import com.thienpm.footballclub.notification.entity.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    /**
     * Lấy thông báo theo cursor.
     * Nếu cursor null thì lấy từ thông báo mới nhất.
     */
    @Query("""
            SELECT n
            FROM Notification n
            WHERE n.recipient.id = :recipientId
              AND (
                    :cursorCreatedAt IS NULL
                    OR n.createdAt < :cursorCreatedAt
                    OR (
                        n.createdAt = :cursorCreatedAt
                        AND n.id < :cursorId
                    )
              )
            ORDER BY n.createdAt DESC, n.id DESC
            """)
    List<Notification> findNextNotifications(
            @Param("recipientId") Long recipientId,
            @Param("cursorCreatedAt") LocalDateTime cursorCreatedAt,
            @Param("cursorId") Long cursorId,
            Pageable pageable
    );

    /**
     * Đếm số thông báo chưa đọc của một người dùng.
     */
    long countByRecipient_IdAndReadAtIsNull(Long recipientId);

    /**
     * Tìm thông báo theo ID và người nhận.
     * Đảm bảo người dùng chỉ có thể truy cập thông báo của mình.
     */
    Optional<Notification> findByIdAndRecipient_Id(
            Long notificationId,
            Long recipientId
    );

    /**
     * Đánh dấu tất cả thông báo chưa đọc của người dùng thành đã đọc.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE Notification n
            SET n.readAt = :readAt
            WHERE n.recipient.id = :recipientId
              AND n.readAt IS NULL
            """)
    int markAllAsRead(
            @Param("recipientId") Long recipientId,
            @Param("readAt") LocalDateTime readAt
    );
}

