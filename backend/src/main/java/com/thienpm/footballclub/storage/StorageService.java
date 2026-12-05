package com.thienpm.footballclub.storage;

import java.util.Optional;

public interface StorageService {

    /** Tạo ticket để client upload thẳng lên nhà cung cấp. Giai đoạn này chỉ hỗ trợ PUBLIC. */
    UploadTicket createUploadTicket(UploadRequest request);

    /**
     * Hỏi nhà cung cấp về file thật.
     * Optional.empty() nghĩa là file chưa tồn tại. Lỗi khác ném StorageException.
     */
    Optional<StoredObject> stat(String key, MediaKind kind);

    /** Best effort: lỗi chỉ ghi log, không làm hỏng luồng chính. */
    void delete(String key, MediaKind kind);

    /** Chỉ dùng cho file PUBLIC. File PRIVATE sẽ có hàm signedUrl riêng khi cần. */
    String publicUrl(String key, MediaKind kind, ImageVariant variant);
}
