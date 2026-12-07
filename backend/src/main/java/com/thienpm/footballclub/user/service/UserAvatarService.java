package com.thienpm.footballclub.user.service;

import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.storage.*;
import com.thienpm.footballclub.user.dto.AvatarResponse;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.repository.UserRepository;
import com.thienpm.footballclub.user.support.AvatarUrlResolver;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserAvatarService {

    private static final long MAX_AVATAR_SIZE = 2 * 1024 * 1024;   // 2MB
    private static final Set<String> AVATAR_TYPES =
            Set.of("image/jpeg", "image/png", "image/webp");

    private final StorageService storage;
    private final UserRepository userRepository;
    private final AvatarUrlResolver avatarUrlResolver;

    /** Bước 1: cấp ticket để client upload. */
    public UploadTicket createAvatarTicket(Long userId, String contentType, long size) {
        if (!AVATAR_TYPES.contains(contentType) || size <= 0 || size > MAX_AVATAR_SIZE) {
            throw new BusinessException(BusinessErrorCode.INVALID_FILE);
        }

        return storage.createUploadTicket(new UploadRequest(
                StorageKeys.newAvatarKey(userId),
                MediaKind.IMAGE,
                StorageVisibility.PUBLIC,
                contentType,
                size,
                AVATAR_TYPES));
    }

    /** Bước 3: xác minh file đã upload, rồi gắn làm avatar. */
    @Transactional
    public AvatarResponse completeAvatar(Long userId, String key) {
        // Chỉ nhận key đúng dạng avatars/{userId}/{uuid} của chính user này
        if (!StorageKeys.isAvatarKeyOf(userId, key)) {
            throw new BusinessException(BusinessErrorCode.INVALID_FILE);
        }

        // Hỏi nhà cung cấp về file thật, không tin client
        StoredObject obj = storage.stat(key, MediaKind.IMAGE)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.FILE_NOT_UPLOADED));

        if (obj.sizeBytes() > MAX_AVATAR_SIZE || !AVATAR_TYPES.contains(obj.contentType())) {
            storage.delete(key, MediaKind.IMAGE);
            throw new BusinessException(BusinessErrorCode.INVALID_FILE);
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.RESOURCE_NOT_FOUND));

        String oldKey = user.getAvatarStorageKey();
        user.setAvatarStorageKey(key);

        // Chỉ xóa avatar cũ SAU KHI transaction commit thành công
        if (oldKey != null && !oldKey.equals(key)) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    storage.delete(oldKey, MediaKind.IMAGE);
                }
            });
        }

        log.info("User avatar updated. userId={}", userId);

        return new AvatarResponse(avatarUrlResolver.resolve(user));
    }

    @Transactional
    public AvatarResponse removeAvatar(Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(BusinessErrorCode.RESOURCE_NOT_FOUND));

        String key = user.getAvatarStorageKey();
        user.setAvatarStorageKey(null);

        // Chỉ gỡ avatar cũ SAU KHI transaction commit thành công
        if (key != null) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    storage.delete(key, MediaKind.IMAGE);
                }
            });
        }

        log.info("User avatar updated. userId={}", userId);

        return new AvatarResponse(avatarUrlResolver.resolve(user));
    }
}
