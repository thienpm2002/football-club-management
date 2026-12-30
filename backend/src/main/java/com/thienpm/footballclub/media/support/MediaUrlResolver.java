package com.thienpm.footballclub.media.support;

import com.thienpm.footballclub.media.entity.Media;
import com.thienpm.footballclub.media.enums.UploadStatus;
import com.thienpm.footballclub.storage.ImageVariant;
import com.thienpm.footballclub.storage.MediaKind;
import com.thienpm.footballclub.storage.StorageService;
import com.thienpm.footballclub.storage.StorageVisibility;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * Chỉ gọi sau khi đã kiểm tra quyền xem: file PRIVATE trả về URL có chữ ký.
 * Media chưa upload xong (PENDING) chưa có file nên trả null.
 */
@Component
@RequiredArgsConstructor
public class MediaUrlResolver {

    private final StorageService storage;

    public String originalUrl(Media media) {
        if (media.getUploadStatus() != UploadStatus.READY) {
            return null;
        }

        return media.getVisibility() == StorageVisibility.PRIVATE
                ? storage.signedUrl(media.getStorageKey(), media.getMediaType(), ImageVariant.ORIGINAL)
                : storage.publicUrl(media.getStorageKey(), media.getMediaType(), ImageVariant.ORIGINAL);
    }

    /** Ảnh: bản thu nhỏ. Video: khung hình đầu tiên làm poster. */
    public String thumbnailUrl(Media media) {
        if (media.getUploadStatus() != UploadStatus.READY) {
            return null;
        }

        return media.getVisibility() == StorageVisibility.PRIVATE
                ? storage.signedUrl(media.getStorageKey(), media.getMediaType(), ImageVariant.THUMBNAIL)
                : storage.publicUrl(media.getStorageKey(), media.getMediaType(), ImageVariant.THUMBNAIL);
    }

    /** Ảnh: bản xem lớn (1600px, nhẹ hơn ảnh gốc). Video: null. */
    public String previewUrl(Media media) {
        if (media.getUploadStatus() != UploadStatus.READY
                || media.getMediaType() != MediaKind.IMAGE) {
            return null;
        }

        return media.getVisibility() == StorageVisibility.PRIVATE
                ? storage.signedUrl(media.getStorageKey(), MediaKind.IMAGE, ImageVariant.COVER)
                : storage.publicUrl(media.getStorageKey(), MediaKind.IMAGE, ImageVariant.COVER);
    }
}
