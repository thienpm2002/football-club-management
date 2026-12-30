package com.thienpm.footballclub.media.dto;

import com.thienpm.footballclub.storage.MediaKind;
import com.thienpm.footballclub.storage.StorageVisibility;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/**
 * Bước 1 của upload: khai báo file và ngữ cảnh.
 * visibility mặc định PUBLIC và không đổi được sau khi upload.
 * Chỉ có matchId thì backend tự lấy eventId của trận; có cả hai thì phải khớp nhau.
 * matchId chỉ dành cho video của trận đã COMPLETED; ảnh gắn vào sự kiện.
 */
public record CreateMediaUploadRequest(

        @NotNull(message = "Loại media không được để trống")
        MediaKind mediaType,

        @NotBlank(message = "Content type không được để trống")
        String contentType,

        @NotNull(message = "Dung lượng file không được để trống")
        @Positive(message = "Dung lượng file phải lớn hơn 0")
        Long sizeBytes,

        @Positive(message = "ID sự kiện phải là số nguyên dương")
        Long eventId,

        @Positive(message = "ID trận đấu phải là số nguyên dương")
        Long matchId,

        @Size(max = 150, message = "Tiêu đề không được vượt quá 150 ký tự")
        String title,

        @Size(max = 1000, message = "Mô tả không được vượt quá 1000 ký tự")
        String description,

        StorageVisibility visibility
) {
}
