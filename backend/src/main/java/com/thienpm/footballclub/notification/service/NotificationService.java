package com.thienpm.footballclub.notification.service;

import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.notification.dto.NotificationCursorResponse;
import com.thienpm.footballclub.notification.dto.NotificationListResponse;
import com.thienpm.footballclub.notification.dto.NotificationResponse;
import com.thienpm.footballclub.notification.entity.Notification;
import com.thienpm.footballclub.notification.enums.NotificationResourceType;
import com.thienpm.footballclub.notification.enums.NotificationType;
import com.thienpm.footballclub.notification.repository.NotificationRepository;
import com.thienpm.footballclub.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationService {

    private static final int DEFAULT_PAGE_SIZE = 10;
    private static final int MAX_PAGE_SIZE = 50;

    private final NotificationRepository notificationRepository;

    /**
     * Tạo thông báo cho một người nhận.
     */
    public void createNotification(
            User recipient,
            User actor,
            NotificationType type,
            String title,
            String content,
            NotificationResourceType resourceType,
            Long resourceId
    ) {
        createNotifications(
                List.of(recipient),
                actor,
                type,
                title,
                content,
                resourceType,
                resourceId
        );
    }

    /**
     * Tạo thông báo cho nhiều người nhận.
     */
    public void createNotifications(
            Collection<User> recipients,
            User actor,
            NotificationType type,
            String title,
            String content,
            NotificationResourceType resourceType,
            Long resourceId
    ) {
        if (recipients == null || recipients.isEmpty()) {
            return;
        }

        List<Notification> notifications = recipients.stream()
                .map(recipient -> {
                    Notification notification = new Notification();
                    notification.setRecipient(recipient);
                    notification.setActor(actor);
                    notification.setType(type);
                    notification.setTitle(title);
                    notification.setContent(content);
                    notification.setRelatedResourceType(resourceType);
                    notification.setRelatedResourceId(resourceId);
                    return notification;
                })
                .toList();

        notificationRepository.saveAll(notifications);
    }

    /**
     * Lấy danh sách thông báo theo cursor.
     */
    @Transactional(readOnly = true)
    public NotificationListResponse getNotifications(
            Long recipientId,
            LocalDateTime cursorCreatedAt,
            Long cursorId,
            Integer requestedSize
    ) {
        validateCursor(cursorCreatedAt, cursorId);

        int size = normalizePageSize(requestedSize);

        List<Notification> notifications =
                notificationRepository.findNextNotifications(
                        recipientId,
                        cursorCreatedAt,
                        cursorId,
                        PageRequest.of(0, size + 1)
                );

        boolean hasNext = notifications.size() > size;

        List<Notification> content = hasNext
                ? notifications.subList(0, size)
                : notifications;

        List<NotificationResponse> responses = content.stream()
                .map(this::toResponse)
                .toList();

        NotificationCursorResponse nextCursor = null;

        if (hasNext && !content.isEmpty()) {
            Notification lastNotification = content.getLast();

            nextCursor = new NotificationCursorResponse(
                    lastNotification.getCreatedAt(),
                    lastNotification.getId()
            );
        }

        return new NotificationListResponse(
                responses,
                nextCursor,
                hasNext
        );
    }

    /**
     * Đếm số thông báo chưa đọc.
     */
    @Transactional(readOnly = true)
    public long getUnreadCount(Long recipientId) {
        return notificationRepository
                .countByRecipient_IdAndReadAtIsNull(recipientId);
    }

    /**
     * Đánh dấu một thông báo đã đọc.
     */
    public NotificationResponse markAsRead(
            Long notificationId,
            Long recipientId
    ) {
        Notification notification = notificationRepository
                .findByIdAndRecipient_Id(notificationId, recipientId)
                .orElseThrow(() ->
                        new BusinessException(
                                BusinessErrorCode.NOTIFICATION_NOT_FOUND
                        )
                );

        if (notification.getReadAt() == null) {
            notification.setReadAt(LocalDateTime.now());
        }

        return toResponse(notification);
    }

    /**
     * Đánh dấu tất cả thông báo đã đọc.
     */
    public int markAllAsRead(Long recipientId) {
        return notificationRepository.markAllAsRead(
                recipientId,
                LocalDateTime.now()
        );
    }

    private void validateCursor(
            LocalDateTime cursorCreatedAt,
            Long cursorId
    ) {
        if ((cursorCreatedAt == null) != (cursorId == null)) {
            throw new BusinessException(
                    BusinessErrorCode.INVALID_NOTIFICATION_CURSOR
            );
        }

        if (cursorId != null && cursorId <= 0) {
            throw new BusinessException(
                    BusinessErrorCode.INVALID_NOTIFICATION_CURSOR
            );
        }
    }

    private int normalizePageSize(Integer requestedSize) {
        return requestedSize == null
                ? DEFAULT_PAGE_SIZE
                : requestedSize;
    }

    private NotificationResponse toResponse(Notification notification) {
        return new NotificationResponse(
                notification.getId(),
                notification.getType(),
                notification.getTitle(),
                notification.getContent(),
                notification.getRelatedResourceType(),
                notification.getRelatedResourceId(),
                notification.isRead(),
                notification.getCreatedAt()
        );
    }
}
