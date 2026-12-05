package com.thienpm.footballclub.user.service;

import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.storage.*;
import com.thienpm.footballclub.user.dto.AvatarResponse;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.repository.UserRepository;
import com.thienpm.footballclub.user.support.AvatarUrlResolver;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserAvatarServiceTest {

    private static final Long USER_ID = 10L;
    private static final long MAX_AVATAR_SIZE = 2 * 1024 * 1024;

    @Mock
    private StorageService storage;

    @Mock
    private UserRepository userRepository;

    @Mock
    private AvatarUrlResolver avatarUrlResolver;

    @InjectMocks
    private UserAvatarService userAvatarService;

    private User user;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setId(USER_ID);
        user.setDisplayName("Test User");
        user.setEmail("test@example.com");
    }

    @AfterEach
    void cleanUpTransactionSynchronization() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    // --------------------------------------------------
    // createAvatarTicket()
    // --------------------------------------------------

    @Test
    void createAvatarTicket_shouldThrowWhenContentTypeInvalid() {
        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> userAvatarService.createAvatarTicket(
                        USER_ID,
                        "image/gif",
                        100_000
                )
        );

        assertEquals(
                BusinessErrorCode.INVALID_FILE,
                exception.getErrorCode()
        );

        verifyNoInteractions(storage);
    }

    @Test
    void createAvatarTicket_shouldThrowWhenFileSizeInvalid() {
        assertAll(
                () -> assertThrows(
                        BusinessException.class,
                        () -> userAvatarService.createAvatarTicket(
                                USER_ID,
                                "image/png",
                                0
                        )
                ),
                () -> assertThrows(
                        BusinessException.class,
                        () -> userAvatarService.createAvatarTicket(
                                USER_ID,
                                "image/png",
                                MAX_AVATAR_SIZE + 1
                        )
                )
        );

        verifyNoInteractions(storage);
    }

    @Test
    void createAvatarTicket_shouldCreateTicketWhenFileValid() {
        UploadTicket ticket = mock(UploadTicket.class);

        when(storage.createUploadTicket(any(UploadRequest.class)))
                .thenReturn(ticket);

        UploadTicket result = userAvatarService.createAvatarTicket(
                USER_ID,
                "image/png",
                500_000
        );

        assertSame(ticket, result);

        verify(storage).createUploadTicket(any(UploadRequest.class));
    }

    // --------------------------------------------------
    // completeAvatar()
    // --------------------------------------------------

    @Test
    void completeAvatar_shouldThrowWhenKeyDoesNotBelongToUser() {
        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> userAvatarService.completeAvatar(
                        USER_ID,
                        "avatars/999/invalid-key"
                )
        );

        assertEquals(
                BusinessErrorCode.INVALID_FILE,
                exception.getErrorCode()
        );

        verifyNoInteractions(storage);
        verifyNoInteractions(userRepository);
    }

    @Test
    void completeAvatar_shouldThrowWhenFileNotUploaded() {
        String key = StorageKeys.newAvatarKey(USER_ID);

        when(storage.stat(key, MediaKind.IMAGE))
                .thenReturn(Optional.empty());

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> userAvatarService.completeAvatar(USER_ID, key)
        );

        assertEquals(
                BusinessErrorCode.FILE_NOT_UPLOADED,
                exception.getErrorCode()
        );

        verify(storage).stat(key, MediaKind.IMAGE);
        verify(userRepository, never()).findById(anyLong());
    }

    @Test
    void completeAvatar_shouldDeleteUploadedFileWhenFileInvalid() {
        String key = StorageKeys.newAvatarKey(USER_ID);

        StoredObject storedObject = mock(StoredObject.class);

        when(storedObject.sizeBytes())
                .thenReturn(MAX_AVATAR_SIZE + 1);

        when(storage.stat(key, MediaKind.IMAGE))
                .thenReturn(Optional.of(storedObject));

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> userAvatarService.completeAvatar(USER_ID, key)
        );

        assertEquals(
                BusinessErrorCode.INVALID_FILE,
                exception.getErrorCode()
        );

        verify(storage).delete(key, MediaKind.IMAGE);
        verify(userRepository, never()).findById(anyLong());
    }

    @Test
    void completeAvatar_shouldDeleteUploadedFileWhenContentTypeInvalid() {
        String key = StorageKeys.newAvatarKey(USER_ID);

        StoredObject storedObject = mock(StoredObject.class);

        when(storedObject.sizeBytes()).thenReturn(500_000L);
        when(storedObject.contentType()).thenReturn("image/gif");

        when(storage.stat(key, MediaKind.IMAGE))
                .thenReturn(Optional.of(storedObject));

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> userAvatarService.completeAvatar(USER_ID, key)
        );

        assertEquals(
                BusinessErrorCode.INVALID_FILE,
                exception.getErrorCode()
        );

        verify(storage).delete(key, MediaKind.IMAGE);
        verify(userRepository, never()).findById(anyLong());
    }

    @Test
    void completeAvatar_shouldThrowWhenUserNotFound() {
        String key = StorageKeys.newAvatarKey(USER_ID);

        StoredObject storedObject = mock(StoredObject.class);

        when(storedObject.sizeBytes()).thenReturn(500_000L);
        when(storedObject.contentType()).thenReturn("image/png");

        when(storage.stat(key, MediaKind.IMAGE))
                .thenReturn(Optional.of(storedObject));

        when(userRepository.findById(USER_ID))
                .thenReturn(Optional.empty());

        BusinessException exception = assertThrows(
                BusinessException.class,
                () -> userAvatarService.completeAvatar(USER_ID, key)
        );

        assertEquals(
                BusinessErrorCode.RESOURCE_NOT_FOUND,
                exception.getErrorCode()
        );

        verify(userRepository).findById(USER_ID);
        verify(storage, never()).delete(anyString(), any(MediaKind.class));
    }

    @Test
    void completeAvatar_shouldUpdateAvatarAndDeleteOldFileAfterCommit() {
        String newKey = StorageKeys.newAvatarKey(USER_ID);
        String oldKey = "avatars/10/old-avatar";

        user.setAvatarStorageKey(oldKey);

        StoredObject storedObject = mock(StoredObject.class);

        when(storedObject.sizeBytes()).thenReturn(500_000L);
        when(storedObject.contentType()).thenReturn("image/png");

        when(storage.stat(newKey, MediaKind.IMAGE))
                .thenReturn(Optional.of(storedObject));

        when(userRepository.findById(USER_ID))
                .thenReturn(Optional.of(user));

        when(avatarUrlResolver.resolve(user))
                .thenReturn("https://example.com/avatar.png");

        // Mô phỏng transaction đang hoạt động.
        TransactionSynchronizationManager.initSynchronization();

        AvatarResponse response =
                userAvatarService.completeAvatar(USER_ID, newKey);

        assertNotNull(response);
        assertEquals(newKey, user.getAvatarStorageKey());

        // Avatar cũ chưa được xóa trước khi commit.
        verify(storage, never()).delete(oldKey, MediaKind.IMAGE);

        // Mô phỏng transaction commit thành công.
        for (TransactionSynchronization synchronization :
                TransactionSynchronizationManager.getSynchronizations()) {
            synchronization.afterCommit();
        }

        verify(storage).delete(oldKey, MediaKind.IMAGE);
    }
}

