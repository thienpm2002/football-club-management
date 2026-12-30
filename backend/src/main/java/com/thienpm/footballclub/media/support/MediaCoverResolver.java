package com.thienpm.footballclub.media.support;

import com.thienpm.footballclub.event.entity.Event;
import com.thienpm.footballclub.media.entity.Media;
import com.thienpm.footballclub.media.enums.ModerationStatus;
import com.thienpm.footballclub.media.enums.UploadStatus;
import com.thienpm.footballclub.media.repository.MediaRepository;
import com.thienpm.footballclub.storage.ImageVariant;
import com.thienpm.footballclub.storage.MediaKind;
import com.thienpm.footballclub.storage.StorageService;
import com.thienpm.footballclub.storage.StorageVisibility;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Ảnh bìa sự kiện = ảnh do manager chọn (events.cover_media_id).
 * Ảnh đã bị ẩn, xóa hoặc đổi sang riêng tư thì không hiển thị (frontend dùng ảnh mặc định).
 * Một query cho cả trang danh sách, không gọi lặp theo từng sự kiện.
 */
@Component
@RequiredArgsConstructor
public class MediaCoverResolver {

    private final MediaRepository mediaRepository;
    private final StorageService storage;

    /** Ảnh làm được ảnh bìa: là ảnh, công khai, đang hiển thị, đã upload xong. */
    public static boolean isEligibleCover(Media media) {
        return media.getMediaType() == MediaKind.IMAGE
                && media.getVisibility() == StorageVisibility.PUBLIC
                && media.getModerationStatus() == ModerationStatus.VISIBLE
                && media.getUploadStatus() == UploadStatus.READY;
    }

    public Map<Long, String> eventCoverUrls(Collection<Event> events) {
        Map<Long, Long> coverMediaIds = new HashMap<>();
        for (Event event : events) {
            if (event.getCoverMediaId() != null) {
                coverMediaIds.put(event.getId(), event.getCoverMediaId());
            }
        }

        if (coverMediaIds.isEmpty()) {
            return Map.of();
        }

        Map<Long, Media> mediaById = mediaRepository.findAllById(coverMediaIds.values())
                .stream()
                .collect(Collectors.toMap(Media::getId, Function.identity()));

        Map<Long, String> covers = new HashMap<>();
        coverMediaIds.forEach((eventId, mediaId) -> {
            Media media = mediaById.get(mediaId);

            if (media != null && isEligibleCover(media)) {
                covers.put(eventId, storage.publicUrl(
                        media.getStorageKey(), MediaKind.IMAGE, ImageVariant.COVER));
            }
        });

        return covers;
    }

    public String eventCoverUrl(Event event) {
        return eventCoverUrls(List.of(event)).get(event.getId());
    }
}
