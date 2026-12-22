package com.thienpm.footballclub.storage;

import java.util.Optional;

public interface StorageService {

    /** Tạo ticket để client upload thẳng lên nhà cung cấp. Hỗ trợ PUBLIC và PRIVATE. */
    UploadTicket createUploadTicket(UploadRequest request);

    /**
     * Hỏi nhà cung cấp về file thật.
     * Optional.empty() nghĩa là file chưa tồn tại. Lỗi khác ném StorageException.
     */
    Optional<StoredObject> stat(String key, MediaKind kind, StorageVisibility visibility);

    default Optional<StoredObject> stat(String key, MediaKind kind) {
        return stat(key, kind, StorageVisibility.PUBLIC);
    }

    /** Best effort: lỗi chỉ ghi log, không làm hỏng luồng chính. */
    void delete(String key, MediaKind kind, StorageVisibility visibility);

    default void delete(String key, MediaKind kind) {
        delete(key, kind, StorageVisibility.PUBLIC);
    }

    /** Chỉ dùng cho file PUBLIC. */
    String publicUrl(String key, MediaKind kind, ImageVariant variant);

    /** Chỉ dùng cho file PRIVATE: URL có chữ ký, chỉ trả cho người đã qua kiểm tra quyền. */
    String signedUrl(String key, MediaKind kind, ImageVariant variant);
}
